import { useRoute, Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ChevronLeft, ChevronRight } from "lucide-react";

type LegalPage = "privacy" | "terms" | "cookie";

const pageConfig: Record<LegalPage, { titleKey: "privacyTitle" | "termsTitle" | "cookieTitle"; contentKey: "privacyContent" | "termsContent" | "cookieContent" }> = {
  privacy: { titleKey: "privacyTitle", contentKey: "privacyContent" },
  terms: { titleKey: "termsTitle", contentKey: "termsContent" },
  cookie: { titleKey: "cookieTitle", contentKey: "cookieContent" },
};

export function PrivacyPage() {
  return <LegalPageContent page="privacy" />;
}

export function TermsPage() {
  return <LegalPageContent page="terms" />;
}

export function CookiePage() {
  return <LegalPageContent page="cookie" />;
}

function LegalPageContent({ page }: { page: LegalPage }) {
  const { lang, isRtl } = useLanguage();
  const config = pageConfig[page];

  return (
    <div className="max-w-3xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1" data-testid="button-back-home">
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {t(lang, "home")}
          </Button>
        </Link>
      </div>

      <h1 className="text-2xl font-bold" data-testid={`text-${page}-title`}>
        {t(lang, config.titleKey)}
      </h1>

      <Card className="p-6">
        <p className="text-sm text-muted-foreground leading-relaxed" data-testid={`text-${page}-content`}>
          {t(lang, config.contentKey)}
        </p>
      </Card>
    </div>
  );
}
