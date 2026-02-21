import { db } from "../server/db";
import { questions, chapters } from "../shared/schema";
import { eq } from "drizzle-orm";
import * as fs from "fs";
import * as path from "path";
import { execSync } from "child_process";

const PDF_PATH = "attached_assets/domande_AB_italiano_23_04_2025_1771673644312.pdf";
const IMAGES_DIR = "client/public/question-images";

const CATEGORY_TO_CHAPTER: Record<string, { titleIt: string; titleAr: string; orderNum: number }> = {
  "Segnali di pericolo": { titleIt: "Segnali di pericolo", titleAr: "إشارات الخطر", orderNum: 1 },
  "Segnali di divieto": { titleIt: "Segnali di divieto", titleAr: "إشارات المنع", orderNum: 2 },
  "Segnali di obbligo": { titleIt: "Segnali di obbligo", titleAr: "إشارات الإلزام", orderNum: 3 },
  "Segnali di precedenza": { titleIt: "Segnali di precedenza", titleAr: "إشارات الأولوية", orderNum: 4 },
  "Segnali di indicazione": { titleIt: "Segnali di indicazione", titleAr: "إشارات الإرشاد", orderNum: 5 },
  "Segnaletica orizzontale; segni sugli ostacoli": { titleIt: "Segnaletica orizzontale", titleAr: "العلامات الأرضية", orderNum: 6 },
  "Segnalazioni semaforiche; segnalazioni degli agenti del traffico": { titleIt: "Segnalazioni semaforiche", titleAr: "إشارات المرور الضوئية", orderNum: 7 },
  "Segnali complementari; segnali temporanei e di cantiere": { titleIt: "Segnali complementari e temporanei", titleAr: "إشارات تكميلية ومؤقتة", orderNum: 8 },
  "Pannelli integrativi dei segnali": { titleIt: "Pannelli integrativi", titleAr: "اللوحات التكميلية", orderNum: 9 },
  "Limiti di velocità; pericolo e intralcio alla circolazione; comportamenti ai passaggi a livello": { titleIt: "Limiti di velocità e passaggi a livello", titleAr: "حدود السرعة ومعابر السكك الحديدية", orderNum: 10 },
  "Distanza di sicurezza": { titleIt: "Distanza di sicurezza", titleAr: "مسافة الأمان", orderNum: 11 },
  "Norme sul sorpasso": { titleIt: "Norme sul sorpasso", titleAr: "قواعد التجاوز", orderNum: 12 },
  "Norme sulla circol. dei veicoli; pos. dei veicoli sulla carreggiata; cambio di direz. di corsia (svolta); comp. in presenza di": { titleIt: "Circolazione e manovre", titleAr: "قواعد السير والمناورات", orderNum: 13 },
  "Fermata, sosta, arresto e partenza": { titleIt: "Fermata, sosta e partenza", titleAr: "التوقف والوقوف والانطلاق", orderNum: 14 },
  "Esempi di precedenza (ordine di precedenza agli incroci)": { titleIt: "Precedenza agli incroci", titleAr: "أولوية المرور عند التقاطعات", orderNum: 15 },
  "Uso delle luci; uso dei dispositivi acustici; spie e simboli": { titleIt: "Uso delle luci e dispositivi", titleAr: "استخدام الأضواء والأجهزة", orderNum: 16 },
  "Ingombro della carreggiata; segnalazione di veicolo fermo; norme sulla circolazione in autostrada e strade extraurbane": { titleIt: "Circolazione in autostrada", titleAr: "القيادة على الطرق السريعة", orderNum: 17 },
  "Responsabilità civile, penale, amministrativa; assicurazione R.C.A.; altre forme assicurative legate al veicolo": { titleIt: "Responsabilità e assicurazione", titleAr: "المسؤولية والتأمين", orderNum: 18 },
  "Patenti di guida; documenti di circolazione del veicolo; obbligo verso funzionari ed agenti; sistema sanzionatorio; patente a": { titleIt: "Patenti e documenti", titleAr: "رخص القيادة والوثائق", orderNum: 19 },
  "Elementi costitutivi del veicolo importanti per la sicurezza; manutenzione ed uso; stabilità e tenuta di strada del veicolo;": { titleIt: "Elementi del veicolo e sicurezza", titleAr: "مكونات المركبة والسلامة", orderNum: 20 },
  "Dispositivi di equipaggiamento: funzione ed uso; cinture di sicurezza e sistemi di ritenuta per bambini; casco protettivo;": { titleIt: "Dispositivi di sicurezza", titleAr: "أجهزة السلامة", orderNum: 21 },
  "Guida in relazione alle qualità e condizioni fisiche e psichiche; alcool, droga e farmaci ; primo soccorso": { titleIt: "Condizioni psicofisiche e primo soccorso", titleAr: "الحالة النفسية والجسدية والإسعافات", orderNum: 22 },
  "Comportamenti per prevenire incidenti stradali; comportamento in caso di incidente stradale; peculiarità della guida di": { titleIt: "Prevenzione incidenti", titleAr: "الوقاية من الحوادث", orderNum: 23 },
  "Limitazione dei consumi; rispetto dell¿ambiente; inquinamento: atmosferico, acustico, da cattivo smaltimento dei rifiuti": { titleIt: "Ambiente e inquinamento", titleAr: "البيئة والتلوث", orderNum: 24 },
  "Definizioni stradali e di traffico; definizioni e classificazione dei veicoli; doveri del conducente nell'uso della strada -": { titleIt: "Definizioni stradali e veicoli", titleAr: "تعريفات الطرق والمركبات", orderNum: 25 },
};

interface ParsedQuestion {
  questionNum: number;
  textIt: string;
  isTrue: boolean;
  category: string;
  hasImage: boolean;
}

function parseQuestions(textContent: string): { questions: ParsedQuestion[]; groups: { category: string; questionNums: number[] }[] } {
  const lines = textContent.split("\n");
  const allQuestions: ParsedQuestion[] = [];
  const groups: { category: string; questionNums: number[] }[] = [];
  let currentCategory = "";
  let currentGroupQuestions: number[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i];

    const qMatch = line.match(/Quesito\s+n°\s*\d+\s*-\s*(.+)/);
    if (qMatch) {
      if (currentGroupQuestions.length > 0) {
        groups.push({ category: currentCategory, questionNums: [...currentGroupQuestions] });
      }
      currentCategory = qMatch[1].trim();
      currentGroupQuestions = [];
      i++;
      continue;
    }

    const numMatch = line.match(/^\s*(\d{4,5})\s+(.+)/);
    if (numMatch) {
      const questionNum = parseInt(numMatch[1]);
      let textPart = numMatch[2].trim();

      let answer = "";
      const answerMatch = textPart.match(/\s+(VERO|FALSO)\s*$/);
      if (answerMatch) {
        answer = answerMatch[1];
        textPart = textPart.substring(0, textPart.length - answerMatch[0].length).trim();
      }

      let j = i + 1;
      while (j < lines.length && !answer) {
        const nextLine = lines[j].trim();
        if (!nextLine || nextLine.match(/^\s*$/)) {
          j++;
          continue;
        }
        if (nextLine.match(/^\d{4,5}\s+/) || nextLine.match(/Quesito\s+n°/) || nextLine.match(/^Numero\s+/) || nextLine.match(/^Ministero/)) {
          break;
        }
        const nextAnswerMatch = nextLine.match(/\s*(VERO|FALSO)\s*$/);
        if (nextAnswerMatch) {
          answer = nextAnswerMatch[1];
          const additionalText = nextLine.substring(0, nextLine.length - nextAnswerMatch[0].length).trim();
          if (additionalText) {
            textPart += " " + additionalText;
          }
          j++;
          break;
        } else {
          textPart += " " + nextLine;
          j++;
        }
      }

      if (!answer) {
        i = j;
        continue;
      }

      while (j < lines.length) {
        const nextLine = lines[j].trim();
        if (!nextLine) {
          j++;
          continue;
        }
        if (nextLine.match(/^\d{4,5}\s+/) || nextLine.match(/Quesito\s+n°/) || nextLine.match(/^Numero\s+/) || nextLine.match(/^Ministero/)) {
          break;
        }
        const contMatch = nextLine.match(/^(.+?)\s*$/);
        if (contMatch && !nextLine.match(/VERO|FALSO/) && !nextLine.match(/^domanda$/)) {
          break;
        }
        j++;
      }

      textPart = textPart.replace(/\s+/g, " ").trim();
      const hasImage = /raffigurat|in figura/i.test(textPart);

      allQuestions.push({
        questionNum,
        textIt: textPart,
        isTrue: answer === "VERO",
        category: currentCategory,
        hasImage,
      });

      currentGroupQuestions.push(questionNum);
      i = j;
      continue;
    }

    i++;
  }

  if (currentGroupQuestions.length > 0) {
    groups.push({ category: currentCategory, questionNums: [...currentGroupQuestions] });
  }

  return { questions: allQuestions, groups };
}

function findBestCategoryMatch(category: string): string | null {
  for (const key of Object.keys(CATEGORY_TO_CHAPTER)) {
    if (category.startsWith(key.substring(0, 20)) || key.startsWith(category.substring(0, 20))) {
      return key;
    }
  }
  for (const key of Object.keys(CATEGORY_TO_CHAPTER)) {
    const keyWords = key.toLowerCase().split(/[\s;,]+/).filter(w => w.length > 3);
    const catWords = category.toLowerCase().split(/[\s;,]+/).filter(w => w.length > 3);
    const commonWords = keyWords.filter(w => catWords.some(cw => cw.includes(w) || w.includes(cw)));
    if (commonWords.length >= 2) {
      return key;
    }
  }
  return null;
}

async function main() {
  console.log("=== Importing Questions from PDF ===\n");

  console.log("1. Extracting text from PDF...");
  const textContent = execSync(`pdftotext -layout "${PDF_PATH}" -`, { maxBuffer: 50 * 1024 * 1024 }).toString();
  console.log(`   Text extracted: ${textContent.length} characters\n`);

  console.log("2. Parsing questions...");
  const { questions: parsedQuestions, groups } = parseQuestions(textContent);
  console.log(`   Found ${parsedQuestions.length} questions in ${groups.length} groups\n`);

  const categoryCounts: Record<string, number> = {};
  parsedQuestions.forEach(q => {
    categoryCounts[q.category] = (categoryCounts[q.category] || 0) + 1;
  });

  console.log("3. Mapping categories to chapters...");
  const unmatchedCategories: string[] = [];
  for (const cat of Object.keys(categoryCounts)) {
    const match = findBestCategoryMatch(cat);
    if (!match) {
      unmatchedCategories.push(cat);
    }
  }

  if (unmatchedCategories.length > 0) {
    console.log("   Adding unmatched categories as new chapters:");
    let orderNum = 26;
    for (const cat of unmatchedCategories) {
      console.log(`   - "${cat}" (${categoryCounts[cat]} questions)`);
      CATEGORY_TO_CHAPTER[cat] = {
        titleIt: cat.length > 60 ? cat.substring(0, 60) + "..." : cat,
        titleAr: cat,
        orderNum: orderNum++,
      };
    }
  }

  console.log("\n4. Creating/updating chapters in database...");
  const chapterMap: Record<string, number> = {};
  const existingChapters = await db.select().from(chapters);

  for (const [catKey, chapData] of Object.entries(CATEGORY_TO_CHAPTER)) {
    const existing = existingChapters.find(c => c.titleIt === chapData.titleIt);
    if (existing) {
      chapterMap[catKey] = existing.id;
      console.log(`   Chapter exists: "${chapData.titleIt}" (id: ${existing.id})`);
    } else {
      const [newChapter] = await db.insert(chapters).values({
        titleIt: chapData.titleIt,
        titleAr: chapData.titleAr,
        orderNum: chapData.orderNum,
        published: true,
      }).returning();
      chapterMap[catKey] = newChapter.id;
      console.log(`   Created chapter: "${chapData.titleIt}" (id: ${newChapter.id})`);
    }
  }

  console.log("\n5. Building image mapping...");
  const imageFiles = fs.readdirSync(IMAGES_DIR)
    .filter(f => f.endsWith(".jpg") || f.endsWith(".png") || f.endsWith(".jpeg"))
    .sort((a, b) => {
      const numA = parseInt(a.match(/(\d+)/)?.[1] || "0");
      const numB = parseInt(b.match(/(\d+)/)?.[1] || "0");
      return numA - numB;
    });
  console.log(`   Found ${imageFiles.length} images\n`);

  let imageIndex = 0;
  const questionImageMap: Record<number, string> = {};

  for (const group of groups) {
    const groupHasImages = group.questionNums.some(qn => {
      const q = parsedQuestions.find(pq => pq.questionNum === qn);
      return q?.hasImage;
    });

    if (groupHasImages && imageIndex < imageFiles.length) {
      const imageFile = imageFiles[imageIndex];
      for (const qn of group.questionNums) {
        questionImageMap[qn] = `/question-images/${imageFile}`;
      }
      imageIndex++;
    }
  }
  console.log(`   Mapped ${Object.keys(questionImageMap).length} questions to images\n`);

  console.log("6. Inserting questions into database...");
  let inserted = 0;
  let skipped = 0;
  const batchSize = 100;

  for (let batchStart = 0; batchStart < parsedQuestions.length; batchStart += batchSize) {
    const batch = parsedQuestions.slice(batchStart, batchStart + batchSize);
    const values = [];

    for (const q of batch) {
      const catMatch = findBestCategoryMatch(q.category);
      const catKey = catMatch || q.category;
      const chapterId = chapterMap[catKey];

      if (!chapterId) {
        skipped++;
        continue;
      }

      values.push({
        chapterId,
        textIt: q.textIt,
        textAr: "",
        isTrue: q.isTrue,
        explanationIt: "",
        explanationAr: "",
        imageUrl: questionImageMap[q.questionNum] || null,
        blockCode: String(q.questionNum),
        published: true,
      });
    }

    if (values.length > 0) {
      await db.insert(questions).values(values);
      inserted += values.length;
    }

    if ((batchStart + batchSize) % 500 === 0 || batchStart + batchSize >= parsedQuestions.length) {
      console.log(`   Progress: ${Math.min(batchStart + batchSize, parsedQuestions.length)}/${parsedQuestions.length} processed, ${inserted} inserted`);
    }
  }

  console.log(`\n=== Import Complete ===`);
  console.log(`Total questions parsed: ${parsedQuestions.length}`);
  console.log(`Questions inserted: ${inserted}`);
  console.log(`Questions skipped: ${skipped}`);
  console.log(`Images mapped: ${Object.keys(questionImageMap).length}`);
  console.log(`Chapters created/used: ${Object.keys(chapterMap).length}`);

  process.exit(0);
}

main().catch(err => {
  console.error("Import error:", err);
  process.exit(1);
});
