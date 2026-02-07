import { db } from "./db";
import { eq, sql, desc, and, inArray } from "drizzle-orm";
import {
  users, chapters, lessons, questions,
  quizResults, quizAnswers, userLessonProgress,
  type User, type InsertUser, type Chapter, type Lesson,
  type Question, type QuizResult, type QuizAnswer,
} from "@shared/schema";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  getAllChapters(): Promise<Chapter[]>;
  getChapter(id: number): Promise<Chapter | undefined>;
  getLessonsByChapter(chapterId: number): Promise<Lesson[]>;
  getLesson(id: number): Promise<Lesson | undefined>;
  getQuestionsByChapter(chapterId: number): Promise<Question[]>;
  getRandomQuestions(limit: number): Promise<Question[]>;
  getQuestionsByIds(ids: number[]): Promise<Question[]>;
  getQuestionsCount(chapterId: number): Promise<number>;
  saveQuizResult(userId: number, mode: string, score: number, total: number, timeSpent: number): Promise<QuizResult>;
  saveQuizAnswers(quizResultId: number, answers: { questionId: number; userAnswer: boolean; isCorrect: boolean }[]): Promise<void>;
  getQuizResults(userId: number, limit?: number): Promise<QuizResult[]>;
  getUserErrors(userId: number, limit?: number): Promise<{ questionId: number; textIt: string; textAr: string; errorCount: number }[]>;
  getUserErrorQuestionIds(userId: number, limit?: number): Promise<number[]>;
  markLessonVisited(userId: number, lessonId: number): Promise<void>;
  getUserProgress(userId: number): Promise<{ chaptersStarted: number; lessonsVisited: number; totalQuizzes: number; avgScore: number; totalTime: number }>;
  getChapterProgress(userId: number, chapterId: number): Promise<number>;
  seedDatabase(): Promise<void>;
}

export class DatabaseStorage implements IStorage {
  async getUser(id: number): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.id, id)).limit(1);
    return result[0];
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.username, username)).limit(1);
    return result[0];
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const hashedPassword = await bcrypt.hash(insertUser.password, 10);
    const result = await db.insert(users).values({
      username: insertUser.username,
      email: insertUser.email,
      password: hashedPassword,
    }).returning();
    return result[0];
  }

  async getAllChapters(): Promise<Chapter[]> {
    return db.select().from(chapters).orderBy(chapters.orderNum);
  }

  async getChapter(id: number): Promise<Chapter | undefined> {
    const result = await db.select().from(chapters).where(eq(chapters.id, id)).limit(1);
    return result[0];
  }

  async getLessonsByChapter(chapterId: number): Promise<Lesson[]> {
    return db.select().from(lessons).where(eq(lessons.chapterId, chapterId)).orderBy(lessons.orderNum);
  }

  async getLesson(id: number): Promise<Lesson | undefined> {
    const result = await db.select().from(lessons).where(eq(lessons.id, id)).limit(1);
    return result[0];
  }

  async getQuestionsByChapter(chapterId: number): Promise<Question[]> {
    return db.select().from(questions).where(eq(questions.chapterId, chapterId));
  }

  async getRandomQuestions(limit: number): Promise<Question[]> {
    return db.select().from(questions).orderBy(sql`RANDOM()`).limit(limit);
  }

  async getQuestionsByIds(ids: number[]): Promise<Question[]> {
    if (ids.length === 0) return [];
    return db.select().from(questions).where(inArray(questions.id, ids));
  }

  async getQuestionsCount(chapterId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)::int` }).from(questions).where(eq(questions.chapterId, chapterId));
    return result[0]?.count ?? 0;
  }

  async saveQuizResult(userId: number, mode: string, score: number, total: number, timeSpent: number): Promise<QuizResult> {
    const result = await db.insert(quizResults).values({ userId, mode, score, total, timeSpent }).returning();
    return result[0];
  }

  async saveQuizAnswers(quizResultId: number, answers: { questionId: number; userAnswer: boolean; isCorrect: boolean }[]): Promise<void> {
    if (answers.length === 0) return;
    await db.insert(quizAnswers).values(
      answers.map((a) => ({ quizResultId, ...a }))
    );
  }

  async getQuizResults(userId: number, limit = 10): Promise<QuizResult[]> {
    return db.select().from(quizResults).where(eq(quizResults.userId, userId)).orderBy(desc(quizResults.createdAt)).limit(limit);
  }

  async getUserErrors(userId: number, limit = 10): Promise<{ questionId: number; textIt: string; textAr: string; errorCount: number }[]> {
    const result = await db.execute(sql`
      SELECT qa.question_id as "questionId", q.text_it as "textIt", q.text_ar as "textAr",
             COUNT(*)::int as "errorCount"
      FROM quiz_answers qa
      JOIN quiz_results qr ON qa.quiz_result_id = qr.id
      JOIN questions q ON qa.question_id = q.id
      WHERE qr.user_id = ${userId} AND qa.is_correct = false
      GROUP BY qa.question_id, q.text_it, q.text_ar
      ORDER BY "errorCount" DESC
      LIMIT ${limit}
    `);
    return result.rows as any;
  }

  async getUserErrorQuestionIds(userId: number, limit = 30): Promise<number[]> {
    const result = await db.execute(sql`
      SELECT qa.question_id as "questionId", COUNT(*)::int as "errorCount"
      FROM quiz_answers qa
      JOIN quiz_results qr ON qa.quiz_result_id = qr.id
      WHERE qr.user_id = ${userId} AND qa.is_correct = false
      GROUP BY qa.question_id
      ORDER BY "errorCount" DESC
      LIMIT ${limit}
    `);
    return (result.rows as any[]).map((r: any) => r.questionId);
  }

  async markLessonVisited(userId: number, lessonId: number): Promise<void> {
    const existing = await db.select().from(userLessonProgress)
      .where(and(eq(userLessonProgress.userId, userId), eq(userLessonProgress.lessonId, lessonId)))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(userLessonProgress).values({ userId, lessonId });
    }
  }

  async getUserProgress(userId: number): Promise<{ chaptersStarted: number; lessonsVisited: number; totalQuizzes: number; avgScore: number; totalTime: number }> {
    const quizStats = await db.execute(sql`
      SELECT COUNT(*)::int as total, COALESCE(AVG(score * 100.0 / NULLIF(total, 0)), 0)::int as avg_score,
             COALESCE(SUM(time_spent), 0)::int as total_time
      FROM quiz_results WHERE user_id = ${userId}
    `);
    const lessonsVisited = await db.execute(sql`
      SELECT COUNT(DISTINCT lesson_id)::int as count FROM user_lesson_progress WHERE user_id = ${userId}
    `);
    const chaptersStarted = await db.execute(sql`
      SELECT COUNT(DISTINCT l.chapter_id)::int as count
      FROM user_lesson_progress ulp
      JOIN lessons l ON ulp.lesson_id = l.id
      WHERE ulp.user_id = ${userId}
    `);

    const stats = quizStats.rows[0] as any;
    return {
      chaptersStarted: (chaptersStarted.rows[0] as any)?.count ?? 0,
      lessonsVisited: (lessonsVisited.rows[0] as any)?.count ?? 0,
      totalQuizzes: stats?.total ?? 0,
      avgScore: stats?.avg_score ?? 0,
      totalTime: stats?.total_time ?? 0,
    };
  }

  async getChapterProgress(userId: number, chapterId: number): Promise<number> {
    const totalLessons = await db.select({ count: sql<number>`count(*)::int` }).from(lessons).where(eq(lessons.chapterId, chapterId));
    const visitedLessons = await db.execute(sql`
      SELECT COUNT(DISTINCT ulp.lesson_id)::int as count
      FROM user_lesson_progress ulp
      JOIN lessons l ON ulp.lesson_id = l.id
      WHERE ulp.user_id = ${userId} AND l.chapter_id = ${chapterId}
    `);
    const total = totalLessons[0]?.count ?? 0;
    const visited = (visitedLessons.rows[0] as any)?.count ?? 0;
    if (total === 0) return 0;
    return Math.round((visited / total) * 100);
  }

  async seedDatabase(): Promise<void> {
    const existingChapters = await db.select().from(chapters).limit(1);
    if (existingChapters.length > 0) return;

    const chaptersData = [
      { titleIt: "Classificazione dei veicoli", titleAr: "تصنيف المركبات", categoryIt: "I Veicoli", categoryAr: "المركبات", iconName: "Car", orderNum: 1 },
      { titleIt: "Definizioni stradali e di traffico", titleAr: "تعريفات الطرق والمرور", categoryIt: "La Strada", categoryAr: "الطريق", iconName: "Info", orderNum: 2 },
      { titleIt: "Segnali di pericolo", titleAr: "إشارات الخطر", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "AlertTriangle", orderNum: 3 },
      { titleIt: "Segnali di precedenza", titleAr: "إشارات الأولوية", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "ArrowRight", orderNum: 4 },
      { titleIt: "Segnali di divieto", titleAr: "إشارات المنع", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Ban", orderNum: 5 },
      { titleIt: "Segnali di obbligo", titleAr: "إشارات الإلزام", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "CircleDot", orderNum: 6 },
      { titleIt: "Segnali di indicazione", titleAr: "إشارات الإرشاد", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Info", orderNum: 7 },
      { titleIt: "Segnali temporanei e complementari", titleAr: "إشارات مؤقتة ومكملة", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Clock", orderNum: 8 },
      { titleIt: "Pannelli integrativi", titleAr: "اللوحات التكميلية", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Layers", orderNum: 9 },
      { titleIt: "Segnalazioni semaforiche e vigile", titleAr: "إشارات المرور الضوئية وشرطي المرور", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "TrafficCone", orderNum: 10 },
      { titleIt: "Segnali orizzontali", titleAr: "العلامات الأرضية", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Layers", orderNum: 11 },
      { titleIt: "Dispositivi di segnalazione visiva e illuminazione", titleAr: "أجهزة الإشارة البصرية والإضاءة", categoryIt: "Equipaggiamento", categoryAr: "المعدات", iconName: "Gauge", orderNum: 12 },
      { titleIt: "Segnale di veicolo fermo e ingombro carreggiata", titleAr: "إشارة المركبة المتوقفة وعائق الطريق", categoryIt: "Equipaggiamento", categoryAr: "المعدات", iconName: "AlertTriangle", orderNum: 13 },
      { titleIt: "Regolazione della velocità", titleAr: "تنظيم السرعة", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Gauge", orderNum: 14 },
      { titleIt: "Limiti di velocità", titleAr: "حدود السرعة", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Gauge", orderNum: 15 },
      { titleIt: "Arresto e distanza di sicurezza", titleAr: "التوقف ومسافة الأمان", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Shield", orderNum: 16 },
      { titleIt: "Posizione sulla carreggiata, cambio di direzione e corsia", titleAr: "الموقع على الطريق، تغيير الاتجاه والمسار", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 17 },
      { titleIt: "Norme sulle precedenze e cortei", titleAr: "قواعد الأولوية والمواكب", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 18 },
      { titleIt: "Sorpasso", titleAr: "التجاوز", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 19 },
      { titleIt: "Arresto, fermata e sosta", titleAr: "التوقف، الوقوف والوقوف المؤقت", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Ban", orderNum: 20 },
      { titleIt: "Circolazione sulle autostrade", titleAr: "القيادة على الطرق السريعة", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Car", orderNum: 21 },
      { titleIt: "Trasporto di persone, sistemazione carico, pannelli e traino", titleAr: "نقل الأشخاص، تحميل البضائع، اللوحات والسحب", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Car", orderNum: 22 },
      { titleIt: "Documenti obbligatori, agenti e targhe", titleAr: "الوثائق الإلزامية، الأعوان واللوحات", categoryIt: "Documenti", categoryAr: "الوثائق", iconName: "FileText", orderNum: 23 },
      { titleIt: "Cause di incidenti", titleAr: "أسباب الحوادث", categoryIt: "Incidenti e Assicurazione", categoryAr: "الحوادث والتأمين", iconName: "AlertTriangle", orderNum: 24 },
      { titleIt: "Responsabilità civile, penale e assicurazione", titleAr: "المسؤولية المدنية والجنائية والتأمين", categoryIt: "Incidenti e Assicurazione", categoryAr: "الحوادث والتأمين", iconName: "Scale", orderNum: 25 },
    ];

    const insertedChapters = await db.insert(chapters).values(chaptersData.map(c => ({
      ...c,
      descriptionIt: "",
      descriptionAr: "",
    }))).returning();

    const chapterMap = new Map(insertedChapters.map(c => [c.orderNum, c.id]));

    const lessonsData = [
      { chapterId: chapterMap.get(1)!, titleIt: "Ciclomotori e Motocicli", titleAr: "الدراجات النارية والدراجات البخارية", orderNum: 1,
        contentIt: "I veicoli a due ruote, con motore termico fino a 50 cm³ di cilindrata e velocità massima di 45 km/h sono ciclomotori. I ciclomotori possono avere due o tre ruote. I motocicli sono veicoli a due ruote con cilindrata superiore a 50 cm³. I motocicli possono essere dotati di cambio automatico. Sono soggetti a revisione dopo quattro anni dalla prima immatricolazione, successivamente ogni due anni.",
        contentAr: "المركبات ذات العجلتين، بمحرك حراري حتى 50 سم مكعب وسرعة قصوى 45 كم/ساعة هي دراجات بخارية. يمكن أن تكون الدراجات البخارية ذات عجلتين أو ثلاث عجلات. الدراجات النارية هي مركبات ذات عجلتين بسعة أسطوانة تزيد عن 50 سم مكعب. يمكن أن تكون الدراجات النارية مزودة بناقل حركة أوتوماتيكي. تخضع للفحص بعد أربع سنوات من أول تسجيل، ثم كل سنتين." },
      { chapterId: chapterMap.get(1)!, titleIt: "Autovetture e Autoveicoli", titleAr: "السيارات والمركبات الآلية", orderNum: 2,
        contentIt: "L'autovettura è un veicolo a motore con quattro ruote, destinato al trasporto di massimo nove persone, compreso il conducente. L'autovettura fa parte degli autoveicoli. Le autovetture possono avere motore elettrico e sono soggette a revisione periodica. Gli autoveicoli sono veicoli a motore con almeno quattro ruote, esclusi i quadricicli.",
        contentAr: "السيارة هي مركبة ذات محرك وأربع عجلات، مخصصة لنقل تسعة أشخاص كحد أقصى بما في ذلك السائق. السيارة جزء من المركبات الآلية. يمكن أن تكون السيارات مزودة بمحرك كهربائي وتخضع للفحص الدوري. المركبات الآلية هي مركبات ذات محرك بأربع عجلات على الأقل، باستثناء رباعيات العجلات." },
      { chapterId: chapterMap.get(2)!, titleIt: "Definizioni stradali", titleAr: "تعريفات الطرق", orderNum: 1,
        contentIt: "La strada è un'area aperta alla circolazione di veicoli, pedoni ed animali. Può essere a senso unico o a doppio senso di circolazione. La carreggiata è parte della strada destinata al transito dei veicoli. Può essere suddivisa in corsie. La corsia è una suddivisione della carreggiata larga a sufficienza per la circolazione di una sola fila di veicoli.",
        contentAr: "الطريق هو منطقة مفتوحة لحركة المركبات والمشاة والحيوانات. يمكن أن يكون باتجاه واحد أو باتجاهين. الطريق المسلوك هو الجزء من الطريق المخصص لمرور المركبات. يمكن تقسيمه إلى حارات. الحارة هي قسم من الطريق المسلوك واسع بما يكفي لمرور صف واحد من المركبات." },
      { chapterId: chapterMap.get(3)!, titleIt: "Segnali di pericolo", titleAr: "إشارات الخطر", orderNum: 1,
        contentIt: "I segnali di pericolo hanno in genere forma triangolare con vertice in alto e sono posti 150 metri prima del pericolo che segnalano. Preavvisano l'utente della strada riguardo a situazioni pericolose e consigliano la riduzione della velocità. Esempi: strada deformata, dosso, cunetta, curve pericolose, passaggio a livello.",
        contentAr: "إشارات الخطر عادة ما تكون مثلثة الشكل مع رأس في الأعلى وتوضع على بعد 150 مترًا قبل الخطر الذي تشير إليه. تحذر مستخدم الطريق من المواقف الخطرة وتنصح بتقليل السرعة. أمثلة: طريق مشوه، مرتفع، منخفض، منعطفات خطيرة، معبر سكة حديد." },
    ];

    await db.insert(lessons).values(lessonsData);

    const questionsData = [
      { chapterId: chapterMap.get(1)!, textIt: "I veicoli a due ruote, con motore termico fino a 50 cm³ di cilindrata e velocità massima di 45 km/h sono ciclomotori", textAr: "المركبات ذات العجلتين، بمحرك حراري حتى 50 سم مكعب وسرعة قصوى 45 كم/ساعة هي دراجات بخارية", isTrue: true, blockCode: "11023" },
      { chapterId: chapterMap.get(1)!, textIt: "I ciclomotori possono avere due o tre ruote", textAr: "يمكن أن تكون الدراجات البخارية ذات عجلتين أو ثلاث عجلات", isTrue: true, blockCode: "11023" },
      { chapterId: chapterMap.get(1)!, textIt: "I ciclomotori non hanno più di due ruote", textAr: "الدراجات البخارية لا تملك أكثر من عجلتين", isTrue: false, blockCode: "11023" },
      { chapterId: chapterMap.get(1)!, textIt: "I ciclomotori possono circolare alla velocità di 60 km/h fuori dai centri urbani", textAr: "يمكن للدراجات البخارية أن تسير بسرعة 60 كم/ساعة خارج المراكز الحضرية", isTrue: false, blockCode: "11023" },
      { chapterId: chapterMap.get(1)!, textIt: "I motocicli sono veicoli a due ruote", textAr: "الدراجات النارية هي مركبات ذات عجلتين", isTrue: true, blockCode: "11030" },
      { chapterId: chapterMap.get(1)!, textIt: "I motocicli hanno cilindrata superiore a 50 cm³", textAr: "الدراجات النارية لها سعة أسطوانة تزيد عن 50 سم مكعب", isTrue: true, blockCode: "11030" },
      { chapterId: chapterMap.get(1)!, textIt: "Tutti i veicoli a motore con tre ruote sono dei motocicli", textAr: "جميع المركبات ذات المحرك وثلاث عجلات هي دراجات نارية", isTrue: false, blockCode: "11030" },
      { chapterId: chapterMap.get(1)!, textIt: "L'autovettura è un veicolo a motore con quattro ruote, destinato al trasporto di massimo nove persone, compreso il conducente", textAr: "السيارة هي مركبة ذات محرك وأربع عجلات، مخصصة لنقل تسعة أشخاص كحد أقصى بما في ذلك السائق", isTrue: true, blockCode: "11032" },
      { chapterId: chapterMap.get(1)!, textIt: "L'autovettura può avere, al massimo, cinque posti", textAr: "يمكن أن تحتوي السيارة على خمسة مقاعد كحد أقصى", isTrue: false, blockCode: "11032" },
      { chapterId: chapterMap.get(1)!, textIt: "Gli autoveicoli sono veicoli a motore con almeno quattro ruote, esclusi i quadricicli", textAr: "المركبات الآلية هي مركبات ذات محرك بأربع عجلات على الأقل، باستثناء رباعيات العجلات", isTrue: true, blockCode: "11031" },

      { chapterId: chapterMap.get(2)!, textIt: "La strada può essere suddivisa in carreggiate", textAr: "يمكن تقسيم الطريق إلى مسارات مرورية", isTrue: true, blockCode: "11012" },
      { chapterId: chapterMap.get(2)!, textIt: "La strada è aperta alla circolazione dei pedoni, degli animali e dei veicoli", textAr: "الطريق مفتوح لحركة المشاة والحيوانات والمركبات", isTrue: true, blockCode: "11012" },
      { chapterId: chapterMap.get(2)!, textIt: "La strada non comprende i marciapiedi", textAr: "الطريق لا يشمل الأرصفة", isTrue: false, blockCode: "11012" },
      { chapterId: chapterMap.get(2)!, textIt: "La carreggiata è la parte della strada destinata normalmente alla circolazione dei veicoli", textAr: "الطريق المسلوك هو الجزء من الطريق المخصص عادة لحركة المركبات", isTrue: true, blockCode: "11014" },
      { chapterId: chapterMap.get(2)!, textIt: "La carreggiata è destinata alla sosta degli autocarri", textAr: "الطريق المسلوك مخصص لوقوف الشاحنات", isTrue: false, blockCode: "11014" },
      { chapterId: chapterMap.get(2)!, textIt: "L'autostrada non ha incroci a raso che l'attraversano", textAr: "الطريق السريع لا يحتوي على تقاطعات مستوية تقطعه", isTrue: true, blockCode: "11013" },
      { chapterId: chapterMap.get(2)!, textIt: "Nelle autostrade possono circolare tutti i tipi di motocicli", textAr: "يمكن لجميع أنواع الدراجات النارية التنقل على الطرق السريعة", isTrue: false, blockCode: "11013" },
      { chapterId: chapterMap.get(2)!, textIt: "La corsia è una parte della carreggiata che consente la circolazione di una sola fila di veicoli", textAr: "الحارة هي جزء من الطريق المسلوك يسمح بمرور صف واحد من المركبات", isTrue: true, blockCode: "11016" },

      { chapterId: chapterMap.get(3)!, textIt: "I segnali di pericolo hanno generalmente forma triangolare con vertice in alto", textAr: "إشارات الخطر عادة ما تكون مثلثة الشكل مع رأس في الأعلى", isTrue: true, blockCode: "segnali_pericolo" },
      { chapterId: chapterMap.get(3)!, textIt: "I segnali di pericolo sono posti 150 metri prima del pericolo", textAr: "توضع إشارات الخطر على بعد 150 مترًا قبل الخطر", isTrue: true, blockCode: "segnali_pericolo" },
      { chapterId: chapterMap.get(3)!, textIt: "Il segnale di dosso indica una strada deformata", textAr: "إشارة المرتفع تشير إلى طريق مشوه", isTrue: false, blockCode: "segnali_pericolo" },
      { chapterId: chapterMap.get(3)!, textIt: "In presenza del segnale di dosso è vietato il sorpasso sul tratto in salita", textAr: "في وجود إشارة المرتفع، يُحظر التجاوز في الجزء الصاعد", isTrue: true, blockCode: "segnali_pericolo" },

      { chapterId: chapterMap.get(4)!, textIt: "Il segnale di dare precedenza obbliga a rallentare e a fermarsi se necessario", textAr: "إشارة إعطاء الأولوية تلزم بالتباطؤ والتوقف إذا لزم الأمر", isTrue: true, blockCode: "precedenza" },
      { chapterId: chapterMap.get(4)!, textIt: "Il segnale di stop obbliga a fermarsi e a dare la precedenza", textAr: "إشارة قف تلزم بالتوقف وإعطاء الأولوية", isTrue: true, blockCode: "precedenza" },
      { chapterId: chapterMap.get(4)!, textIt: "Il segnale di dare precedenza è a forma triangolare con vertice in basso", textAr: "إشارة إعطاء الأولوية هي مثلثة الشكل مع رأس في الأسفل", isTrue: true, blockCode: "precedenza" },

      { chapterId: chapterMap.get(5)!, textIt: "Il segnale di divieto di sorpasso vieta di superare qualsiasi veicolo", textAr: "إشارة حظر التجاوز تمنع تجاوز أي مركبة", isTrue: false, blockCode: "divieto", explanationIt: "Si possono superare veicoli a due ruote non a motore, veicoli a trazione animale, e veicoli fermi", explanationAr: "يمكن تجاوز المركبات ذات العجلتين بدون محرك، والمركبات التي تجرها الحيوانات، والمركبات المتوقفة" },
      { chapterId: chapterMap.get(5)!, textIt: "Il segnale di senso vietato indica che non è consentito proseguire dritto", textAr: "إشارة الطريق الممنوع تشير إلى أنه لا يُسمح بالاستمرار مباشرة", isTrue: true, blockCode: "divieto" },
      { chapterId: chapterMap.get(5)!, textIt: "Il segnale di divieto di transito vieta la circolazione in entrambi i sensi", textAr: "إشارة حظر المرور تمنع المرور في كلا الاتجاهين", isTrue: true, blockCode: "divieto" },

      { chapterId: chapterMap.get(14)!, textIt: "In caso di pioggia bisogna aumentare la distanza di sicurezza", textAr: "في حالة المطر يجب زيادة مسافة الأمان", isTrue: true, blockCode: "velocita" },
      { chapterId: chapterMap.get(14)!, textIt: "La velocità deve essere regolata in relazione alle condizioni della strada", textAr: "يجب تنظيم السرعة وفقًا لأحوال الطريق", isTrue: true, blockCode: "velocita" },
      { chapterId: chapterMap.get(14)!, textIt: "È sempre possibile viaggiare alla velocità massima consentita", textAr: "من الممكن دائمًا السير بالسرعة القصوى المسموح بها", isTrue: false, blockCode: "velocita" },

      { chapterId: chapterMap.get(15)!, textIt: "Il limite di velocità nei centri abitati è di 50 km/h", textAr: "حد السرعة في المراكز الحضرية هو 50 كم/ساعة", isTrue: true, blockCode: "limiti" },
      { chapterId: chapterMap.get(15)!, textIt: "Il limite di velocità sulle autostrade è di 130 km/h per le autovetture", textAr: "حد السرعة على الطرق السريعة هو 130 كم/ساعة للسيارات", isTrue: true, blockCode: "limiti" },
      { chapterId: chapterMap.get(15)!, textIt: "Sulle strade extraurbane secondarie il limite massimo di velocità è di 90 km/h", textAr: "على الطرق الثانوية خارج المدن، الحد الأقصى للسرعة هو 90 كم/ساعة", isTrue: true, blockCode: "limiti" },

      { chapterId: chapterMap.get(24)!, textIt: "La stanchezza può essere causa di incidenti stradali", textAr: "يمكن أن يكون التعب سببًا لحوادث المرور", isTrue: true, blockCode: "incidenti" },
      { chapterId: chapterMap.get(24)!, textIt: "L'uso del telefono cellulare alla guida aumenta il rischio di incidenti", textAr: "استخدام الهاتف المحمول أثناء القيادة يزيد من خطر الحوادث", isTrue: true, blockCode: "incidenti" },
      { chapterId: chapterMap.get(24)!, textIt: "L'alcool non influisce sulla capacità di guida", textAr: "الكحول لا يؤثر على القدرة على القيادة", isTrue: false, blockCode: "incidenti" },
      { chapterId: chapterMap.get(24)!, textIt: "Il mancato rispetto della distanza di sicurezza è causa di tamponamento", textAr: "عدم الالتزام بمسافة الأمان يسبب الاصطدام من الخلف", isTrue: true, blockCode: "incidenti" },
    ];

    await db.insert(questions).values(questionsData.map(q => ({
      ...q,
      explanationIt: (q as any).explanationIt || "",
      explanationAr: (q as any).explanationAr || "",
    })));
  }
}

export const storage = new DatabaseStorage();
