import { Link, useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Car, Home, BookOpen, BarChart3, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";

export function Navbar() {
  const { lang, isRtl } = useLanguage();
  const { user, logout } = useAuth();
  const [location] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: "/", label: t(lang, "home"), icon: Home },
    { path: "/chapters", label: t(lang, "chapters"), icon: BookOpen },
    ...(user ? [{ path: "/dashboard", label: t(lang, "dashboard"), icon: BarChart3 }] : []),
  ];

  return (
    <nav className="sticky top-0 z-50 bg-background/95 backdrop-blur border-b">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between gap-4 h-14">
          <Link href="/" className="flex items-center gap-2 shrink-0" data-testid="link-home-logo">
            <div className="w-8 h-8 rounded-md bg-primary flex items-center justify-center">
              <Car className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-semibold text-sm hidden sm:block">{t(lang, "appName")}</span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <Button
                  variant={location === item.path ? "secondary" : "ghost"}
                  size="sm"
                  className="gap-2"
                  data-testid={`link-nav-${item.path.replace("/", "") || "home"}`}
                >
                  <item.icon className="w-4 h-4" />
                  {item.label}
                </Button>
              </Link>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <LanguageSwitch />
            {user ? (
              <Button variant="ghost" size="sm" onClick={logout} data-testid="button-logout" className="gap-2">
                <LogOut className="w-4 h-4" />
                <span className="hidden sm:inline">{t(lang, "logout")}</span>
              </Button>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm" data-testid="link-login">{t(lang, "login")}</Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" data-testid="link-register">{t(lang, "register")}</Button>
                </Link>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden"
              onClick={() => setMobileOpen(!mobileOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </Button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t bg-background px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <Link key={item.path} href={item.path} onClick={() => setMobileOpen(false)}>
              <Button
                variant={location === item.path ? "secondary" : "ghost"}
                className="w-full justify-start gap-2"
                size="sm"
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Button>
            </Link>
          ))}
          {!user && (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button variant="ghost" size="sm" className="w-full justify-start">{t(lang, "login")}</Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full justify-start">{t(lang, "register")}</Button>
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
