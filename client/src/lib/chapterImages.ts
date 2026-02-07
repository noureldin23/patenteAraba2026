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

const chapterImages: Record<number, string> = {
  1: chapter1, 2: chapter2, 3: chapter3, 4: chapter4, 5: chapter5,
  6: chapter6, 7: chapter7, 8: chapter8, 9: chapter9, 10: chapter10,
  11: chapter11, 12: chapter12, 13: chapter13, 14: chapter14, 15: chapter15,
  16: chapter16, 17: chapter17, 18: chapter18, 19: chapter19, 20: chapter20,
  21: chapter21, 22: chapter22, 23: chapter23, 24: chapter24, 25: chapter25,
};

export function getChapterImage(orderNum: number): string | undefined {
  return chapterImages[orderNum];
}
