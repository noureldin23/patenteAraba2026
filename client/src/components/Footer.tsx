import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { useSiteSettings } from "@/contexts/SiteSettingsContext";
import { t } from "@/lib/i18n";
import { BookOpen, Mail, User, Phone, MapPin } from "lucide-react";

export function Footer() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const settings = useSiteSettings();
  const currentYear = new Date().getFullYear();

  const footerColor = settings.color_footer || "#1e3a5f";
  const siteName = settings.site_name || t(lang, "appName");
  const siteLogo = settings.site_logo || "";
  const footerEmail = settings.footer_email || t(lang, "emailPec");
  const footerPhone = settings.footer_phone || "";
  const footerAddress = settings.footer_address || "";
  const copyrightIt = settings.footer_copyright_it || "";
  const copyrightAr = settings.footer_copyright_ar || "";

  const footerStyle = { backgroundColor: footerColor };
  const borderStyle = { borderColor: `${footerColor}cc` };

  return (
    <footer className="text-white mt-12 border-t" style={{ ...footerStyle, ...borderStyle }}>
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              {siteLogo ? (
                <img src={siteLogo} alt={siteName} className="h-8 w-auto object-contain" />
              ) : (
                <div className="w-8 h-8 rounded-md bg-white/10 flex items-center justify-center">
                  <BookOpen className="w-4 h-4 text-white/80" />
                </div>
              )}
              <h3 className="font-bold text-lg">{siteName}</h3>
            </div>
            <p className="text-sm text-white/70 leading-relaxed" data-testid="text-footer-description">
              {t(lang, "footerDescription")}
            </p>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">{t(lang, "usefulLinks")}</h3>
            <nav className="flex flex-col gap-2">
              <Link href="/">
                <span className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer" data-testid="link-footer-home">
                  {t(lang, "home")}
                </span>
              </Link>
              <Link href="/chapters">
                <span className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer" data-testid="link-footer-chapters">
                  {t(lang, "chapters")}
                </span>
              </Link>
              <Link href="/quiz/general">
                <span className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer" data-testid="link-footer-quiz">
                  {t(lang, "generalQuiz")}
                </span>
              </Link>
              {user && (
                <Link href="/dashboard">
                  <span className="text-sm text-white/70 hover:text-white transition-colors cursor-pointer" data-testid="link-footer-dashboard">
                    {t(lang, "dashboard")}
                  </span>
                </Link>
              )}
            </nav>
          </div>

          <div className="space-y-3">
            <h3 className="font-bold text-lg">{t(lang, "contacts")}</h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-sm text-white/70">
                <User className="w-4 h-4 shrink-0" />
                <span data-testid="text-footer-author">{t(lang, "whoAmI")}</span>
              </div>
              <div className="flex items-center gap-2 text-sm text-white/70">
                <Mail className="w-4 h-4 shrink-0" />
                <span data-testid="text-footer-email">{footerEmail}</span>
              </div>
              {footerPhone && (
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <Phone className="w-4 h-4 shrink-0" />
                  <span data-testid="text-footer-phone">{footerPhone}</span>
                </div>
              )}
              {footerAddress && (
                <div className="flex items-center gap-2 text-sm text-white/70">
                  <MapPin className="w-4 h-4 shrink-0" />
                  <span data-testid="text-footer-address">{footerAddress}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/20">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/60">
            <span data-testid="text-copyright">
              {(lang === "ar" && copyrightAr) || copyrightIt || `\u00A9 ${currentYear} ${siteName} \u2013 ${t(lang, "allRightsReserved")}`}
            </span>
            <div className="flex items-center gap-4 flex-wrap">
              <Link href="/privacy">
                <span className="hover:text-white transition-colors cursor-pointer" data-testid="link-footer-privacy">
                  {t(lang, "privacyPolicy")}
                </span>
              </Link>
              <Link href="/terms">
                <span className="hover:text-white transition-colors cursor-pointer" data-testid="link-footer-terms">
                  {t(lang, "terms")}
                </span>
              </Link>
              <Link href="/cookie">
                <span className="hover:text-white transition-colors cursor-pointer" data-testid="link-footer-cookie">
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
