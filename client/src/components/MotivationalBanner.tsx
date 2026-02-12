import { useState, useEffect } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { Card } from "@/components/ui/card";
import { BookOpen } from "lucide-react";

const messagesAr = [
  { text: "مَنْ صَلَّى عَلَيَّ صَلَاةً وَاحِدَةً صَلَّى اللَّهُ عَلَيْهِ عَشْرًا", source: "مسلم" },
  { text: "لَا يُؤْمِنُ أَحَدُكُمْ حَتَّى يُحِبَّ لِأَخِيهِ مَا يُحِبُّ لِنَفْسِهِ", source: "البخاري ومسلم" },
  { text: "خَيْرُكُمْ مَنْ تَعَلَّمَ الْقُرْآنَ وَعَلَّمَهُ", source: "البخاري" },
  { text: "مَنْ يَرِدِ اللَّهُ بِهِ خَيْرًا يُفَقِّهْهُ فِي الدِّينِ", source: "البخاري ومسلم" },
  { text: "مَنْ سَلَكَ طَرِيقًا يَلْتَمِسُ فِيهِ عِلْمًا سَهَّلَ اللَّهُ لَهُ بِهِ طَرِيقًا إِلَى الْجَنَّةِ", source: "مسلم" },
  { text: "سَبَقَتْ رَحْمَتِي غَضَبِي", source: "البخاري ومسلم" },
  { text: "الإِيمَانُ بِضْعٌ وَسِتُّونَ شُعْبَةً…", source: "البخاري ومسلم" },
  { text: "مَنْ أَحْصَاهَا دَخَلَ الْجَنَّةَ — أسماء الله الحسنى", source: "البخاري ومسلم" },
  { text: "الظُّلْمُ ظُلُمَاتٌ يَوْمَ الْقِيَامَةِ", source: "البخاري ومسلم" },
  { text: "مَنْ لَا يَرْحَمْ لَا يُرْحَمْ", source: "البخاري ومسلم" },
  { text: "الدِّينُ النَّصِيحَةُ", source: "مسلم" },
  { text: "إِنَّ اللَّهَ لَا يَنْظُرُ إِلَى صُوَرِكُمْ… وَلَكِنْ يَنْظُرُ إِلَى قُلُوبِكُمْ وَأَعْمَالِكُمْ", source: "مسلم" },
  { text: "مَا يُصِيبُ الْمُسْلِمَ مِنْ نَصَبٍ… إِلَّا كَفَّرَ اللَّهُ بِهِ مِنْ خَطَايَاهُ", source: "البخاري ومسلم" },
  { text: "لَا يُلْدَغُ الْمُؤْمِنُ مِنْ جُحْرٍ وَاحِدٍ مَرَّتَيْنِ", source: "البخاري ومسلم" },
  { text: "كُلُّ الْمُسْلِمِ عَلَى الْمُسْلِمِ حَرَامٌ: دَمُهُ وَمَالُهُ وَعِرْضُهُ", source: "مسلم" },
  { text: "مَا زَالَ جِبْرِيلُ يُوصِينِي بِالْجَارِ…", source: "البخاري ومسلم" },
  { text: "مَنْ رَأَى مِنْكُمْ مُنْكَرًا فَلْيُغَيِّرْهُ…", source: "مسلم" },
  { text: "إِيَّاكُمْ وَالظَّنَّ…", source: "البخاري ومسلم" },
  { text: "كَفَى بِالْمَرْءِ كَذِبًا أَنْ يُحَدِّثَ بِكُلِّ مَا سَمِعَ", source: "مسلم" },
  { text: "مَنْ يُرِدِ اللَّهُ بِهِ خَيْرًا يُصِبْ مِنْهُ", source: "البخاري" },
];

const messagesIt = [
  { text: "Chi prega per me una volta, Allah pregherà per lui dieci volte", source: "Muslim" },
  { text: "Nessuno di voi crede veramente finché non desidera per il fratello ciò che desidera per sé stesso", source: "Bukhari e Muslim" },
  { text: "Il migliore di voi è chi impara il Corano e lo insegna", source: "Bukhari" },
  { text: "Quando Allah vuole il bene per qualcuno, gli dona la comprensione della religione", source: "Bukhari e Muslim" },
  { text: "Chi percorre un sentiero in cerca di conoscenza, Allah gli faciliterà un sentiero verso il Paradiso", source: "Muslim" },
  { text: "La Mia misericordia ha preceduto la Mia ira", source: "Bukhari e Muslim" },
  { text: "La fede ha oltre sessanta rami...", source: "Bukhari e Muslim" },
  { text: "Chi li memorizza entrerà in Paradiso — i Nomi più belli di Allah", source: "Bukhari e Muslim" },
  { text: "L'ingiustizia sarà tenebre nel Giorno del Giudizio", source: "Bukhari e Muslim" },
  { text: "Chi non ha misericordia, non riceverà misericordia", source: "Bukhari e Muslim" },
  { text: "La religione è il buon consiglio", source: "Muslim" },
  { text: "Allah non guarda il vostro aspetto... ma guarda i vostri cuori e le vostre azioni", source: "Muslim" },
  { text: "Nessuna fatica colpisce il musulmano... senza che Allah cancelli con essa i suoi peccati", source: "Bukhari e Muslim" },
  { text: "Il credente non viene punto dalla stessa tana due volte", source: "Bukhari e Muslim" },
  { text: "Tutto del musulmano è sacro per un altro musulmano: il suo sangue, i suoi beni e il suo onore", source: "Muslim" },
  { text: "L'Angelo Gabriele non cessava di raccomandarmi il vicino...", source: "Bukhari e Muslim" },
  { text: "Chi di voi vede un male, lo cambi...", source: "Muslim" },
  { text: "Guardatevi dal sospetto...", source: "Bukhari e Muslim" },
  { text: "Basta come menzogna che uno racconti tutto ciò che sente", source: "Muslim" },
  { text: "Quando Allah vuole il bene per qualcuno, lo mette alla prova", source: "Bukhari" },
];

const ROTATION_INTERVAL = 8000;

export function MotivationalBanner() {
  const { lang } = useLanguage();
  const settings = useSiteSettings();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isVisible, setIsVisible] = useState(true);

  const bgColor = settings.color_hadith_bg || "";
  const textColor = settings.color_hadith_text || "";

  const messages = lang === "ar" ? messagesAr : messagesIt;

  useEffect(() => {
    let fadeTimeout: ReturnType<typeof setTimeout>;
    const interval = setInterval(() => {
      setIsVisible(false);
      fadeTimeout = setTimeout(() => {
        setCurrentIndex((prev) => (prev + 1) % messages.length);
        setIsVisible(true);
      }, 400);
    }, ROTATION_INTERVAL);
    return () => {
      clearInterval(interval);
      clearTimeout(fadeTimeout);
    };
  }, [messages.length]);

  useEffect(() => {
    setCurrentIndex(0);
    setIsVisible(true);
  }, [lang]);

  const current = messages[currentIndex];

  const cardStyle = bgColor ? { backgroundColor: bgColor, borderColor: `${bgColor}80` } : {};
  const textStyle = textColor ? { color: textColor } : {};
  const iconBgStyle = bgColor ? { backgroundColor: `${textColor || "#065f46"}20` } : {};

  return (
    <Card
      className={`p-4 ${bgColor ? "" : "border-emerald-300/50 dark:border-emerald-600/30 bg-gradient-to-r from-emerald-100 to-green-100 dark:from-emerald-900 dark:to-green-950"}`}
      style={cardStyle}
      data-testid="banner-motivational"
    >
      <div className="flex items-start gap-3">
        <div
          className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${bgColor ? "" : "bg-emerald-200 dark:bg-emerald-800/50"}`}
          style={iconBgStyle}
        >
          <BookOpen className={`w-4 h-4 ${textColor ? "" : "text-emerald-700 dark:text-emerald-200"}`} style={textStyle} />
        </div>
        <div
          className="flex-1 min-w-0 transition-opacity duration-400"
          style={{
            opacity: isVisible ? 1 : 0,
            transition: "opacity 0.4s ease-in-out",
          }}
        >
          <p
            className={`text-sm leading-relaxed font-medium ${textColor ? "" : "text-emerald-900 dark:text-emerald-50"} ${lang === "ar" ? "font-arabic" : ""}`}
            style={textStyle}
            data-testid="text-motivational-message"
          >
            {lang === "ar" ? `«${current.text}»` : `"${current.text}"`}
          </p>
          <p
            className={`text-xs mt-1 ${textColor ? "" : "text-emerald-600 dark:text-emerald-300/80"}`}
            style={textColor ? { color: `${textColor}99` } : {}}
            data-testid="text-motivational-source"
          >
            — {current.source}
          </p>
        </div>
      </div>
    </Card>
  );
}
