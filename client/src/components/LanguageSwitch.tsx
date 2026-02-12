import { useLanguage } from "@/contexts/LanguageContext";
import { Button } from "@/components/ui/button";
import { Languages } from "lucide-react";

export function LanguageSwitch() {
  const { lang, setLang } = useLanguage();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() => setLang(lang === "it" ? "ar" : "it")}
      data-testid="button-language-switch"
      className="gap-2 border-blue-300/30 text-blue-100 hover:text-white"
    >
      <Languages className="w-4 h-4" />
      <span>{lang === "it" ? "العربية" : "Italiano"}</span>
    </Button>
  );
}
