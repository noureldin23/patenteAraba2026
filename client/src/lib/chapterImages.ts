import chapter1 from "@/assets/images/chapter-1.png";
import chapter2 from "@/assets/images/chapter-2.png";
import chapter3 from "@/assets/images/chapter-3.png";
import chapter4 from "@/assets/images/chapter-4.png";
import chapter5 from "@/assets/images/chapter-5.png";
import chapter6 from "@/assets/images/chapter-6.png";
import chapter7 from "@/assets/images/chapter-7.png";
import chapter8 from "@/assets/images/chapter-8.png";
import chapter9 from "@/assets/images/chapter-9.png";
import chapter10 from "@/assets/images/chapter-10.png";
import chapter11 from "@/assets/images/chapter-11.png";
import chapter12 from "@/assets/images/chapter-12.png";
import chapter13 from "@/assets/images/chapter-13.png";
import chapter14 from "@/assets/images/chapter-14.png";
import chapter15 from "@/assets/images/chapter-15.png";
import chapter16 from "@/assets/images/chapter-16.png";
import chapter17 from "@/assets/images/chapter-17.png";
import chapter18 from "@/assets/images/chapter-18.png";
import chapter19 from "@/assets/images/chapter-19.png";
import chapter20 from "@/assets/images/chapter-20.png";
import chapter21 from "@/assets/images/chapter-21.png";
import chapter22 from "@/assets/images/chapter-22.png";
import chapter23 from "@/assets/images/chapter-23.png";
import chapter24 from "@/assets/images/chapter-24.png";
import chapter25 from "@/assets/images/chapter-25.png";

const chapterImagesById: Record<number, string> = {
  43: chapter1,   // Definizioni stradali e veicoli
  2:  chapter2,   // Segnali di pericolo
  3:  chapter3,   // Segnali di divieto
  4:  chapter4,   // Segnali di obbligo
  5:  chapter5,   // Segnali di precedenza
  8:  chapter8,   // Segnali di indicazione
  26: chapter6,   // Segnaletica orizzontale
  27: chapter7,   // Segnalazioni semaforiche
  28: chapter9,   // Segnali complementari e temporanei
  29: chapter10,  // Pannelli integrativi
  30: chapter11,  // Limiti di velocità
  12: chapter12,  // Distanza di sicurezza
  31: chapter13,  // Circolazione e manovre
  33: chapter14,  // Precedenza agli incroci
  15: chapter15,  // Norme sul sorpasso
  32: chapter16,  // Fermata, sosta e partenza
  35: chapter17,  // Circolazione in autostrada
  34: chapter18,  // Uso delle luci e dispositivi
  39: chapter19,  // Dispositivi di sicurezza
  37: chapter20,  // Patenti e documenti
  36: chapter23,  // Responsabilità e assicurazione
  40: chapter22,  // Condizioni psicofisiche e primo soccorso
  41: chapter21,  // Prevenzione incidenti
  42: chapter24,  // Ambiente e inquinamento
  38: chapter25,  // Elementi del veicolo
};

export function getChapterImage(chapterId: number): string | undefined {
  return chapterImagesById[chapterId];
}
