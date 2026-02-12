import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { BookOpen, Mail, User } from "lucide-react";

export function Footer() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const currentYear = new Date().getFullYear();

  return (
    <footer className="border-t border-blue-200/60 dark:border-blue-800/40 bg-blue-50 dark:bg-blue-950/60 text-foreground mt-12">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-md bg-primary/10 flex items-center justify-center">
                <BookOpen className="w-4 h-4 text-primary" />
              </div>
              <h3 className="font-bold text-lg">{t(lang, "appName")}</h3>
            </div>
            <p className="text-sm text-muted-foreground leading-relaxed" data-testid="text-footer-description">
              {t(lang, "footerDescription")}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">{t(lang, "usefulLinks")}</h3>
            <nav className="flex flex-col gap-2">
              <Link href="/">
                <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-home">
                  {t(lang, "home")}
                </span>
              </Link>
              <Link href="/chapters">
                <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-chapters">
                  {t(lang, "chapters")}
                </span>
              </Link>
              <Link href="/quiz/general">
                <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-quiz">
                  {t(lang, "generalQuiz")}
                </span>
              </Link>
              {user && (
                <Link href="/dashboard">
                  <span className="text-sm text-muted-foreground hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-dashboard">
                    {t(lang, "dashboard")}
                  </span>
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">{t(lang, "contacts")}</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <User className="w-4 h-4 shrink-0" />
                <span data-testid="text-footer-author">{t(lang, "whoAmI")}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Mail className="w-4 h-4 shrink-0" />
                <span data-testid="text-footer-email">{t(lang, "emailPec")}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
            <span data-testid="text-copyright">
              &copy; {currentYear} {t(lang, "appName")} &ndash; {t(lang, "allRightsReserved")}
            </span>
            <div className="flex items-center gap-4 flex-wrap">
              <Link href="/privacy">
                <span className="hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-privacy">
                  {t(lang, "privacyPolicy")}
                </span>
              </Link>
              <Link href="/terms">
                <span className="hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-terms">
                  {t(lang, "terms")}
                </span>
              </Link>
              <Link href="/cookie">
                <span className="hover:text-foreground transition-colors cursor-pointer" data-testid="link-footer-cookie">
                  {t(lang, "cookiePolicy")}
                </span>
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
