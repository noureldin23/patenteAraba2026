import { db } from "./db";
import { eq, sql, desc, and, inArray, asc, ne } from "drizzle-orm";
import {
  users, chapters, lessons, questions,
  quizResults, quizAnswers, userLessonProgress, siteSettings,
  teacherStudents, teacherNotifications, teacherMessages,
  type User, type InsertUser, type Chapter, type Lesson,
  type Question, type QuizResult, type QuizAnswer, type SiteSetting,
  type TeacherStudent, type TeacherNotification, type TeacherMessage,
} from "@shared/schema";
import bcrypt from "bcryptjs";

export interface IStorage {
  getUser(id: number): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  getUserByEmail(email: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  updateUserProfile(id: number, data: { firstName?: string; lastName?: string; email?: string; phone?: string; profileImageUrl?: string | null; languagePreference?: string }): Promise<User | undefined>;
  updateUserPassword(id: number, hashedPassword: string): Promise<void>;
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
  markLessonCompleted(userId: number, lessonId: number): Promise<void>;
  isLessonCompleted(userId: number, lessonId: number): Promise<boolean>;
  getCompletedLessonsForChapter(userId: number, chapterId: number): Promise<number[]>;
  getUserProgress(userId: number): Promise<{ chaptersStarted: number; lessonsVisited: number; totalQuizzes: number; avgScore: number; totalTime: number }>;
  getChapterProgress(userId: number, chapterId: number): Promise<number>;
  getAllUsers(): Promise<User[]>;
  blockUser(id: number, blocked: boolean): Promise<User | undefined>;
  deleteUser(id: number): Promise<void>;
  updateUserRole(id: number, role: string): Promise<User | undefined>;
  adminUpdateUser(id: number, data: { username?: string; email?: string; firstName?: string; lastName?: string; role?: string }): Promise<User | undefined>;
  adminCreateUser(data: { username: string; email: string; password: string; firstName?: string; lastName?: string; role?: string }): Promise<User>;
  createChapter(data: Partial<Chapter>): Promise<Chapter>;
  updateChapter(id: number, data: Partial<Chapter>): Promise<Chapter | undefined>;
  deleteChapter(id: number): Promise<void>;
  createLesson(data: Partial<Lesson>): Promise<Lesson>;
  updateLesson(id: number, data: Partial<Lesson>): Promise<Lesson | undefined>;
  deleteLesson(id: number): Promise<void>;
  getAllQuestions(): Promise<Question[]>;
  createQuestion(data: Partial<Question>): Promise<Question>;
  updateQuestion(id: number, data: Partial<Question>): Promise<Question | undefined>;
  deleteQuestion(id: number): Promise<void>;
  getSetting(key: string): Promise<string | undefined>;
  setSetting(key: string, value: string): Promise<void>;
  getAllSettings(): Promise<SiteSetting[]>;
  getGlobalStats(): Promise<any>;
  getMostWrongQuestions(limit?: number): Promise<any[]>;
  seedDatabase(): Promise<void>;
  getTeachers(): Promise<User[]>;
  getTeacherStudents(teacherId: number): Promise<any[]>;
  getPendingRequests(teacherId: number): Promise<any[]>;
  createEnrollmentRequest(teacherId: number, studentId: number): Promise<TeacherStudent>;
  updateEnrollmentStatus(id: number, status: string, teacherId?: number): Promise<TeacherStudent | undefined>;
  getTeacherStudentByIds(teacherId: number, studentId: number): Promise<TeacherStudent | undefined>;
  removeStudent(teacherId: number, studentId: number): Promise<void>;
  toggleExamReady(teacherId: number, studentId: number): Promise<TeacherStudent | undefined>;
  getTeacherNotifications(teacherId: number): Promise<TeacherNotification[]>;
  createTeacherNotification(teacherId: number, studentId: number, type: string, message: string): Promise<TeacherNotification>;
  markNotificationRead(id: number, teacherId: number): Promise<void>;
  getTeacherMessages(teacherId: number, studentId: number): Promise<TeacherMessage[]>;
  sendTeacherMessage(teacherId: number, studentId: number, senderRole: string, message: string): Promise<TeacherMessage>;
  getStudentTeacher(studentId: number): Promise<User | undefined>;
  getStudentMessagesForStudent(studentId: number): Promise<TeacherMessage[]>;
  getUnreadNotificationCount(teacherId: number): Promise<number>;
  getTeachersWithStudentCounts(): Promise<any[]>;
  changeStudentTeacher(studentId: number, newTeacherId: number): Promise<TeacherStudent>;
  getStudentEnrollment(studentId: number): Promise<TeacherStudent | undefined>;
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

  async getUserByEmail(email: string): Promise<User | undefined> {
    const result = await db.select().from(users).where(eq(users.email, email)).limit(1);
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

  async updateUserProfile(id: number, data: { firstName?: string; lastName?: string; email?: string; phone?: string; profileImageUrl?: string | null; languagePreference?: string }): Promise<User | undefined> {
    const updates: Record<string, any> = {};
    if (data.firstName !== undefined) updates.firstName = data.firstName;
    if (data.lastName !== undefined) updates.lastName = data.lastName;
    if (data.email !== undefined) updates.email = data.email;
    if (data.phone !== undefined) updates.phone = data.phone;
    if (data.profileImageUrl !== undefined) updates.profileImageUrl = data.profileImageUrl;
    if (data.languagePreference !== undefined) updates.languagePreference = data.languagePreference;
    if (Object.keys(updates).length === 0) return this.getUser(id);
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  }

  async updateUserPassword(id: number, hashedPassword: string): Promise<void> {
    await db.update(users).set({ password: hashedPassword }).where(eq(users.id, id));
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
    return db.select().from(questions).where(and(eq(questions.chapterId, chapterId), eq(questions.published, true)));
  }

  async getRandomQuestions(limit: number): Promise<Question[]> {
    return db.select().from(questions).where(eq(questions.published, true)).orderBy(sql`RANDOM()`).limit(limit);
  }

  async getQuestionsByIds(ids: number[]): Promise<Question[]> {
    if (ids.length === 0) return [];
    return db.select().from(questions).where(and(inArray(questions.id, ids), eq(questions.published, true)));
  }

  async getQuestionsCount(chapterId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)::int` }).from(questions).where(and(eq(questions.chapterId, chapterId), eq(questions.published, true)));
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

  async markLessonCompleted(userId: number, lessonId: number): Promise<void> {
    const existing = await db.select().from(userLessonProgress)
      .where(and(eq(userLessonProgress.userId, userId), eq(userLessonProgress.lessonId, lessonId)))
      .limit(1);
    if (existing.length === 0) {
      await db.insert(userLessonProgress).values({ userId, lessonId, completed: true });
    } else {
      await db.update(userLessonProgress)
        .set({ completed: true })
        .where(and(eq(userLessonProgress.userId, userId), eq(userLessonProgress.lessonId, lessonId)));
    }
  }

  async isLessonCompleted(userId: number, lessonId: number): Promise<boolean> {
    const result = await db.select().from(userLessonProgress)
      .where(and(eq(userLessonProgress.userId, userId), eq(userLessonProgress.lessonId, lessonId), eq(userLessonProgress.completed, true)))
      .limit(1);
    return result.length > 0;
  }

  async getCompletedLessonsForChapter(userId: number, chapterId: number): Promise<number[]> {
    const result = await db.execute(sql`
      SELECT ulp.lesson_id FROM user_lesson_progress ulp
      JOIN lessons l ON ulp.lesson_id = l.id
      WHERE ulp.user_id = ${userId} AND l.chapter_id = ${chapterId} AND ulp.completed = true
    `);
    return (result.rows as any[]).map(r => r.lesson_id);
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
    const completedLessons = await db.execute(sql`
      SELECT COUNT(DISTINCT ulp.lesson_id)::int as count
      FROM user_lesson_progress ulp
      JOIN lessons l ON ulp.lesson_id = l.id
      WHERE ulp.user_id = ${userId} AND l.chapter_id = ${chapterId} AND ulp.completed = true
    `);
    const total = totalLessons[0]?.count ?? 0;
    const completed = (completedLessons.rows[0] as any)?.count ?? 0;
    if (total === 0) return 0;
    return Math.round((completed / total) * 100);
  }

  async getAllUsers(): Promise<User[]> {
    return db.select().from(users).orderBy(desc(users.createdAt));
  }

  async blockUser(id: number, blocked: boolean): Promise<User | undefined> {
    const result = await db.update(users).set({ isBlocked: blocked }).where(eq(users.id, id)).returning();
    return result[0];
  }

  async deleteUser(id: number): Promise<void> {
    await db.delete(quizAnswers).where(
      inArray(quizAnswers.quizResultId,
        db.select({ id: quizResults.id }).from(quizResults).where(eq(quizResults.userId, id))
      )
    );
    await db.delete(quizResults).where(eq(quizResults.userId, id));
    await db.delete(userLessonProgress).where(eq(userLessonProgress.userId, id));
    await db.delete(users).where(eq(users.id, id));
  }

  async updateUserRole(id: number, role: string): Promise<User | undefined> {
    const result = await db.update(users).set({ role }).where(eq(users.id, id)).returning();
    return result[0];
  }

  async adminUpdateUser(id: number, data: { username?: string; email?: string; firstName?: string; lastName?: string; role?: string }): Promise<User | undefined> {
    const updates: Record<string, any> = {};
    if (data.username !== undefined) updates.username = data.username;
    if (data.email !== undefined) updates.email = data.email;
    if (data.firstName !== undefined) updates.firstName = data.firstName;
    if (data.lastName !== undefined) updates.lastName = data.lastName;
    if (data.role !== undefined) updates.role = data.role;
    if (Object.keys(updates).length === 0) return this.getUser(id);
    const result = await db.update(users).set(updates).where(eq(users.id, id)).returning();
    return result[0];
  }

  async adminCreateUser(data: { username: string; email: string; password: string; firstName?: string; lastName?: string; role?: string }): Promise<User> {
    const hashedPassword = await bcrypt.hash(data.password, 10);
    const result = await db.insert(users).values({
      username: data.username,
      email: data.email,
      password: hashedPassword,
      firstName: data.firstName || "",
      lastName: data.lastName || "",
      role: data.role || "user",
    }).returning();
    return result[0];
  }

  async createChapter(data: Partial<Chapter>): Promise<Chapter> {
    const result = await db.insert(chapters).values(data as any).returning();
    return result[0];
  }

  async updateChapter(id: number, data: Partial<Chapter>): Promise<Chapter | undefined> {
    const { id: _, ...updates } = data as any;
    const result = await db.update(chapters).set(updates).where(eq(chapters.id, id)).returning();
    return result[0];
  }

  async deleteChapter(id: number): Promise<void> {
    const chapterLessons = await db.select({ id: lessons.id }).from(lessons).where(eq(lessons.chapterId, id));
    const lessonIds = chapterLessons.map(l => l.id);
    if (lessonIds.length > 0) {
      await db.delete(userLessonProgress).where(inArray(userLessonProgress.lessonId, lessonIds));
    }
    await db.delete(lessons).where(eq(lessons.chapterId, id));
    const chapterQuestions = await db.select({ id: questions.id }).from(questions).where(eq(questions.chapterId, id));
    const questionIds = chapterQuestions.map(q => q.id);
    if (questionIds.length > 0) {
      await db.delete(quizAnswers).where(inArray(quizAnswers.questionId, questionIds));
    }
    await db.delete(questions).where(eq(questions.chapterId, id));
    await db.delete(chapters).where(eq(chapters.id, id));
  }

  async createLesson(data: Partial<Lesson>): Promise<Lesson> {
    const result = await db.insert(lessons).values(data as any).returning();
    return result[0];
  }

  async updateLesson(id: number, data: Partial<Lesson>): Promise<Lesson | undefined> {
    const { id: _, ...updates } = data as any;
    const result = await db.update(lessons).set(updates).where(eq(lessons.id, id)).returning();
    return result[0];
  }

  async deleteLesson(id: number): Promise<void> {
    await db.delete(userLessonProgress).where(eq(userLessonProgress.lessonId, id));
    await db.delete(lessons).where(eq(lessons.id, id));
  }

  async getAllQuestions(): Promise<Question[]> {
    return db.select().from(questions).orderBy(questions.chapterId, questions.id);
  }

  async createQuestion(data: Partial<Question>): Promise<Question> {
    const result = await db.insert(questions).values(data as any).returning();
    return result[0];
  }

  async updateQuestion(id: number, data: Partial<Question>): Promise<Question | undefined> {
    const { id: _, ...updates } = data as any;
    const result = await db.update(questions).set(updates).where(eq(questions.id, id)).returning();
    return result[0];
  }

  async deleteQuestion(id: number): Promise<void> {
    await db.delete(quizAnswers).where(eq(quizAnswers.questionId, id));
    await db.delete(questions).where(eq(questions.id, id));
  }

  async getSetting(key: string): Promise<string | undefined> {
    const result = await db.select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
    return result[0]?.value;
  }

  async setSetting(key: string, value: string): Promise<void> {
    const existing = await db.select().from(siteSettings).where(eq(siteSettings.key, key)).limit(1);
    if (existing.length === 0) {
      await db.insert(siteSettings).values({ key, value });
    } else {
      await db.update(siteSettings).set({ value }).where(eq(siteSettings.key, key));
    }
  }

  async getAllSettings(): Promise<SiteSetting[]> {
    return db.select().from(siteSettings).orderBy(siteSettings.key);
  }

  async getGlobalStats(): Promise<any> {
    const totalUsers = await db.select({ count: sql<number>`count(*)::int` }).from(users).where(ne(users.role, "admin"));
    const totalQuizzes = await db.select({ count: sql<number>`count(*)::int` }).from(quizResults);
    const totalChapters = await db.select({ count: sql<number>`count(*)::int` }).from(chapters);
    const totalLessons = await db.select({ count: sql<number>`count(*)::int` }).from(lessons);
    const totalQuestions = await db.select({ count: sql<number>`count(*)::int` }).from(questions);
    const avgScore = await db.execute(sql`
      SELECT COALESCE(AVG(score * 100.0 / NULLIF(total, 0)), 0)::int as avg FROM quiz_results
    `);

    return {
      totalUsers: totalUsers[0]?.count ?? 0,
      totalQuizzes: totalQuizzes[0]?.count ?? 0,
      totalChapters: totalChapters[0]?.count ?? 0,
      totalLessons: totalLessons[0]?.count ?? 0,
      totalQuestions: totalQuestions[0]?.count ?? 0,
      averageScore: (avgScore.rows[0] as any)?.avg ?? 0,
    };
  }

  async getMostWrongQuestions(limit = 20): Promise<any[]> {
    const result = await db.execute(sql`
      SELECT qa.question_id as "questionId", q.text_it as "textIt", q.text_ar as "textAr",
             q.chapter_id as "chapterId", q.is_true as "isTrue",
             COUNT(*)::int as "errorCount",
             (COUNT(*)::float / NULLIF((SELECT COUNT(*) FROM quiz_answers WHERE question_id = qa.question_id), 0) * 100)::int as "errorRate"
      FROM quiz_answers qa
      JOIN questions q ON qa.question_id = q.id
      WHERE qa.is_correct = false
      GROUP BY qa.question_id, q.text_it, q.text_ar, q.chapter_id, q.is_true
      ORDER BY "errorCount" DESC
      LIMIT ${limit}
    `);
    return result.rows as any[];
  }

  async seedDatabase(): Promise<void> {
    const existingAdmin = await this.getUserByEmail("khonourkho@gmail.com");
    if (!existingAdmin) {
      const hashedPassword = await bcrypt.hash("Yasmeeen3005@", 10);
      await db.insert(users).values({
        username: "admin",
        email: "khonourkho@gmail.com",
        password: hashedPassword,
        firstName: "Admin",
        lastName: "",
        role: "admin",
      });
    } else if (existingAdmin.role !== "admin") {
      await db.update(users).set({ role: "admin" }).where(eq(users.id, existingAdmin.id));
    }

    const defaultSettings = [
      { key: "exam_pass_threshold", value: "87" },
      { key: "exam_min_quizzes", value: "10" },
      { key: "exam_min_avg_score", value: "85" },
      { key: "home_message_it", value: "" },
      { key: "home_message_ar", value: "" },
      { key: "footer_copyright_it", value: "Tutti i diritti riservati" },
      { key: "footer_copyright_ar", value: "جميع الحقوق محفوظة" },
      { key: "feature_tts_enabled", value: "true" },
      { key: "feature_quiz_enabled", value: "true" },
      { key: "feature_dashboard_enabled", value: "true" },
    ];
    for (const s of defaultSettings) {
      const existing = await this.getSetting(s.key);
      if (existing === undefined) {
        await this.setSetting(s.key, s.value);
      }
    }

    const existingChapters = await db.select().from(chapters).limit(1);
    if (existingChapters.length > 0) return;

    const chaptersData = [
      { titleIt: "Definizioni stradali e di traffico; definizioni e classificazione dei veicoli; doveri del conducente nell'uso della strada", titleAr: "تعريفات الطرق والمرور؛ تعريفات وتصنيف المركبات؛ واجبات السائق في استخدام الطريق", categoryIt: "Definizioni e Veicoli", categoryAr: "التعريفات والمركبات", iconName: "Car", orderNum: 1 },
      { titleIt: "Segnali di pericolo", titleAr: "إشارات الخطر", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "AlertTriangle", orderNum: 2 },
      { titleIt: "Segnali di divieto", titleAr: "إشارات المنع", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Ban", orderNum: 3 },
      { titleIt: "Segnali di obbligo", titleAr: "إشارات الإلزام", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "CircleDot", orderNum: 4 },
      { titleIt: "Segnali di precedenza", titleAr: "إشارات الأولوية", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "ArrowRight", orderNum: 5 },
      { titleIt: "Segnaletica orizzontale; segni sugli ostacoli", titleAr: "العلامات الأرضية؛ علامات على العوائق", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Layers", orderNum: 6 },
      { titleIt: "Segnalazioni semaforiche; segnalazioni degli agenti del traffico", titleAr: "الإشارات الضوئية؛ إشارات شرطة المرور", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "TrafficCone", orderNum: 7 },
      { titleIt: "Segnali di indicazione", titleAr: "إشارات الإرشاد", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Info", orderNum: 8 },
      { titleIt: "Segnali complementari; segnali temporanei e di cantiere", titleAr: "إشارات مكملة؛ إشارات مؤقتة وإشارات أعمال الطرق", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Clock", orderNum: 9 },
      { titleIt: "Pannelli integrativi dei segnali", titleAr: "اللوحات التكميلية للإشارات", categoryIt: "Segnaletica Stradale", categoryAr: "إشارات المرور", iconName: "Layers", orderNum: 10 },
      { titleIt: "Limiti di velocità; pericolo e intralcio alla circolazione; comportamenti ai passaggi a livello", titleAr: "حدود السرعة؛ الخطر وإعاقة حركة المرور؛ السلوك عند معابر السكك الحديدية", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Gauge", orderNum: 11 },
      { titleIt: "Distanza di sicurezza", titleAr: "مسافة الأمان", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Shield", orderNum: 12 },
      { titleIt: "Norme sulla circolazione dei veicoli; posizione dei veicoli sulla carreggiata; cambio di direzione di corsia; comportamento agli incroci; norme sulla precedenza", titleAr: "قواعد حركة المرور؛ موقع المركبات على الطريق؛ تغيير الاتجاه والمسار؛ السلوك عند التقاطعات؛ قواعد الأولوية", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 13 },
      { titleIt: "Esempi di precedenza", titleAr: "أمثلة على الأولوية", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 14 },
      { titleIt: "Norme sul sorpasso", titleAr: "قواعد التجاوز", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "ArrowRight", orderNum: 15 },
      { titleIt: "Fermata, sosta, arresto e partenza", titleAr: "التوقف، الوقوف، الإيقاف والانطلاق", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Ban", orderNum: 16 },
      { titleIt: "Ingombro della carreggiata; segnalazione di veicolo fermo; circolazione in autostrada; trasporto di persone; carico dei veicoli; traino", titleAr: "إعاقة الطريق؛ الإشارة إلى مركبة متوقفة؛ القيادة على الطريق السريع؛ نقل الأشخاص؛ تحميل المركبات؛ السحب", categoryIt: "Norme di Comportamento", categoryAr: "قواعد السلوك", iconName: "Car", orderNum: 17 },
      { titleIt: "Uso delle luci; uso dei dispositivi acustici; spie e simboli", titleAr: "استخدام الأضواء؛ استخدام الأجهزة الصوتية؛ المؤشرات والرموز", categoryIt: "Equipaggiamento", categoryAr: "المعدات", iconName: "Gauge", orderNum: 18 },
      { titleIt: "Dispositivi di equipaggiamento; cinture di sicurezza e sistemi di ritenuta per bambini; casco protettivo", titleAr: "أجهزة التجهيز؛ أحزمة الأمان وأنظمة تثبيت الأطفال؛ الخوذة الواقية", categoryIt: "Equipaggiamento", categoryAr: "المعدات", iconName: "Shield", orderNum: 19 },
      { titleIt: "Patenti di guida; documenti di circolazione; obbligo verso funzionari ed agenti; sistema sanzionatorio; patente a punti", titleAr: "رخص القيادة؛ وثائق المرور؛ الالتزام تجاه الموظفين والأعوان؛ نظام العقوبات؛ رخصة بالنقاط", categoryIt: "Documenti", categoryAr: "الوثائق", iconName: "FileText", orderNum: 20 },
      { titleIt: "Comportamenti per prevenire incidenti stradali; comportamento in caso di incidente; peculiarità della guida di motocicli", titleAr: "سلوكيات الوقاية من الحوادث؛ السلوك في حالة الحادث؛ خصائص قيادة الدراجات النارية", categoryIt: "Incidenti e Sicurezza", categoryAr: "الحوادث والسلامة", iconName: "AlertTriangle", orderNum: 21 },
      { titleIt: "Guida in relazione alle qualità e condizioni fisiche e psichiche; alcool, droga e farmaci; primo soccorso", titleAr: "القيادة والحالة البدنية والنفسية؛ الكحول والمخدرات والأدوية؛ الإسعافات الأولية", categoryIt: "Incidenti e Sicurezza", categoryAr: "الحوادث والسلامة", iconName: "Heart", orderNum: 22 },
      { titleIt: "Responsabilità civile, penale, amministrativa; assicurazione r.c.a.; altre forme assicurative", titleAr: "المسؤولية المدنية والجنائية والإدارية؛ التأمين الإلزامي؛ أشكال التأمين الأخرى", categoryIt: "Responsabilità e Assicurazione", categoryAr: "المسؤولية والتأمين", iconName: "Scale", orderNum: 23 },
      { titleIt: "Limitazione dei consumi; rispetto dell'ambiente; inquinamento", titleAr: "الحد من الاستهلاك؛ احترام البيئة؛ التلوث", categoryIt: "Ambiente", categoryAr: "البيئة", iconName: "Wrench", orderNum: 24 },
      { titleIt: "Elementi costitutivi del veicolo importanti per la sicurezza", titleAr: "العناصر التكوينية للمركبة المهمة للسلامة", categoryIt: "Il Veicolo", categoryAr: "المركبة", iconName: "Car", orderNum: 25 },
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
      { chapterId: chapterMap.get(1)!, titleIt: "Definizioni stradali", titleAr: "تعريفات الطرق", orderNum: 3,
        contentIt: "La strada è un'area aperta alla circolazione di veicoli, pedoni ed animali. Può essere a senso unico o a doppio senso di circolazione. La carreggiata è parte della strada destinata al transito dei veicoli. Può essere suddivisa in corsie. La corsia è una suddivisione della carreggiata larga a sufficienza per la circolazione di una sola fila di veicoli.",
        contentAr: "الطريق هو منطقة مفتوحة لحركة المركبات والمشاة والحيوانات. يمكن أن يكون باتجاه واحد أو باتجاهين. الطريق المسلوك هو الجزء من الطريق المخصص لمرور المركبات. يمكن تقسيمه إلى حارات. الحارة هي قسم من الطريق المسلوك واسع بما يكفي لمرور صف واحد من المركبات." },
      { chapterId: chapterMap.get(2)!, titleIt: "Segnali di pericolo", titleAr: "إشارات الخطر", orderNum: 1,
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
      { chapterId: chapterMap.get(1)!, textIt: "La strada può essere suddivisa in carreggiate", textAr: "يمكن تقسيم الطريق إلى مسارات مرورية", isTrue: true, blockCode: "11012" },
      { chapterId: chapterMap.get(1)!, textIt: "La carreggiata è una parte della strada destinata ai pedoni", textAr: "الطريق المسلوك هو جزء من الطريق مخصص للمشاة", isTrue: false, blockCode: "11012" },
      { chapterId: chapterMap.get(1)!, textIt: "La corsia di emergenza non fa parte della carreggiata", textAr: "حارة الطوارئ ليست جزءًا من الطريق المسلوك", isTrue: true, blockCode: "11012" },
      { chapterId: chapterMap.get(2)!, textIt: "I segnali di pericolo hanno in genere forma triangolare", textAr: "إشارات الخطر عادة ما تكون مثلثة الشكل", isTrue: true, blockCode: "21001" },
      { chapterId: chapterMap.get(2)!, textIt: "I segnali di pericolo sono posti 150 metri prima del pericolo", textAr: "إشارات الخطر توضع على بعد 150 مترًا قبل الخطر", isTrue: true, blockCode: "21001" },
      { chapterId: chapterMap.get(2)!, textIt: "I segnali di pericolo sono a forma circolare", textAr: "إشارات الخطر ذات شكل دائري", isTrue: false, blockCode: "21001" },
    ];

    await db.insert(questions).values(questionsData);
  }

  async getTeachers(): Promise<User[]> {
    return db.select().from(users).where(eq(users.role, "teacher")).orderBy(users.firstName);
  }

  async getTeacherStudents(teacherId: number): Promise<any[]> {
    const result = await db.execute(sql`
      SELECT ts.id as "tsId", ts.status, ts.exam_ready as "examReady", ts.created_at as "enrolledAt",
             u.id, u.username, u.email, u.first_name as "firstName", u.last_name as "lastName",
             u.phone, u.profile_image_url as "profileImageUrl", u.created_at as "createdAt",
             (SELECT MAX(qr.created_at) FROM quiz_results qr WHERE qr.user_id = u.id) as "lastQuizAt",
             (SELECT COUNT(*)::int FROM quiz_results qr WHERE qr.user_id = u.id) as "totalQuizzes",
             (SELECT COALESCE(AVG(qr.score * 100.0 / NULLIF(qr.total, 0)), 0)::int FROM quiz_results qr WHERE qr.user_id = u.id) as "avgScore"
      FROM teacher_students ts
      JOIN users u ON ts.student_id = u.id
      WHERE ts.teacher_id = ${teacherId} AND ts.status = 'accepted'
      ORDER BY u.first_name, u.last_name
    `);
    return result.rows as any[];
  }

  async getPendingRequests(teacherId: number): Promise<any[]> {
    const result = await db.execute(sql`
      SELECT ts.id as "tsId", ts.created_at as "requestedAt",
             u.id, u.username, u.email, u.first_name as "firstName", u.last_name as "lastName", u.phone
      FROM teacher_students ts
      JOIN users u ON ts.student_id = u.id
      WHERE ts.teacher_id = ${teacherId} AND ts.status = 'pending'
      ORDER BY ts.created_at DESC
    `);
    return result.rows as any[];
  }

  async createEnrollmentRequest(teacherId: number, studentId: number): Promise<TeacherStudent> {
    const result = await db.insert(teacherStudents).values({ teacherId, studentId, status: "pending" }).returning();
    return result[0];
  }

  async updateEnrollmentStatus(id: number, status: string, teacherId?: number): Promise<TeacherStudent | undefined> {
    const conditions = [eq(teacherStudents.id, id)];
    if (teacherId !== undefined) {
      conditions.push(eq(teacherStudents.teacherId, teacherId));
    }
    const result = await db.update(teacherStudents).set({ status }).where(and(...conditions)).returning();
    return result[0];
  }

  async getTeacherStudentByIds(teacherId: number, studentId: number): Promise<TeacherStudent | undefined> {
    const result = await db.select().from(teacherStudents)
      .where(and(eq(teacherStudents.teacherId, teacherId), eq(teacherStudents.studentId, studentId)))
      .limit(1);
    return result[0];
  }

  async removeStudent(teacherId: number, studentId: number): Promise<void> {
    await db.delete(teacherStudents)
      .where(and(eq(teacherStudents.teacherId, teacherId), eq(teacherStudents.studentId, studentId)));
  }

  async toggleExamReady(teacherId: number, studentId: number): Promise<TeacherStudent | undefined> {
    const existing = await this.getTeacherStudentByIds(teacherId, studentId);
    if (!existing) return undefined;
    const result = await db.update(teacherStudents)
      .set({ examReady: !existing.examReady })
      .where(and(eq(teacherStudents.teacherId, teacherId), eq(teacherStudents.studentId, studentId)))
      .returning();
    return result[0];
  }

  async getTeacherNotifications(teacherId: number): Promise<TeacherNotification[]> {
    return db.select().from(teacherNotifications)
      .where(eq(teacherNotifications.teacherId, teacherId))
      .orderBy(desc(teacherNotifications.createdAt));
  }

  async createTeacherNotification(teacherId: number, studentId: number, type: string, message: string): Promise<TeacherNotification> {
    const result = await db.insert(teacherNotifications).values({ teacherId, studentId, type, message }).returning();
    return result[0];
  }

  async markNotificationRead(id: number, teacherId: number): Promise<void> {
    await db.update(teacherNotifications)
      .set({ isRead: true })
      .where(and(eq(teacherNotifications.id, id), eq(teacherNotifications.teacherId, teacherId)));
  }

  async getTeacherMessages(teacherId: number, studentId: number): Promise<TeacherMessage[]> {
    return db.select().from(teacherMessages)
      .where(and(eq(teacherMessages.teacherId, teacherId), eq(teacherMessages.studentId, studentId)))
      .orderBy(asc(teacherMessages.createdAt));
  }

  async sendTeacherMessage(teacherId: number, studentId: number, senderRole: string, message: string): Promise<TeacherMessage> {
    const result = await db.insert(teacherMessages).values({ teacherId, studentId, senderRole, message }).returning();
    return result[0];
  }

  async getStudentTeacher(studentId: number): Promise<User | undefined> {
    const result = await db.execute(sql`
      SELECT u.* FROM users u
      JOIN teacher_students ts ON ts.teacher_id = u.id
      WHERE ts.student_id = ${studentId} AND ts.status = 'accepted'
      LIMIT 1
    `);
    return result.rows[0] as User | undefined;
  }

  async getStudentMessagesForStudent(studentId: number): Promise<TeacherMessage[]> {
    return db.select().from(teacherMessages)
      .where(eq(teacherMessages.studentId, studentId))
      .orderBy(asc(teacherMessages.createdAt));
  }

  async getUnreadNotificationCount(teacherId: number): Promise<number> {
    const result = await db.select({ count: sql<number>`count(*)::int` }).from(teacherNotifications)
      .where(and(eq(teacherNotifications.teacherId, teacherId), eq(teacherNotifications.isRead, false)));
    return result[0]?.count ?? 0;
  }

  async getTeachersWithStudentCounts(): Promise<any[]> {
    const result = await db.execute(sql`
      SELECT u.id, u.username, u.first_name, u.last_name, u.email,
        COALESCE((SELECT COUNT(*)::int FROM teacher_students ts WHERE ts.teacher_id = u.id AND ts.status = 'accepted'), 0) as student_count
      FROM users u
      WHERE u.role = 'teacher'
      ORDER BY u.first_name, u.last_name
    `);
    return result.rows as any[];
  }

  async changeStudentTeacher(studentId: number, newTeacherId: number): Promise<TeacherStudent> {
    await db.delete(teacherStudents).where(
      and(eq(teacherStudents.studentId, studentId))
    );
    const result = await db.insert(teacherStudents).values({ teacherId: newTeacherId, studentId, status: "pending" }).returning();
    return result[0];
  }

  async getStudentEnrollment(studentId: number): Promise<TeacherStudent | undefined> {
    const result = await db.select().from(teacherStudents)
      .where(eq(teacherStudents.studentId, studentId))
      .orderBy(desc(teacherStudents.createdAt))
      .limit(1);
    return result[0];
  }
}

export const storage = new DatabaseStorage();
