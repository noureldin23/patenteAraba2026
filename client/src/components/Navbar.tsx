import { Link, useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { LanguageSwitch } from "@/components/LanguageSwitch";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Car,
  Home,
  BookOpen,
  BarChart3,
  LogOut,
  Menu,
  X,
  User,
  ChevronDown,
  Shield,
} from "lucide-react";
import { useState } from "react";

function getUserInitials(user: {
  firstName?: string;
  lastName?: string;
  username: string;
}) {
  if (user.firstName || user.lastName) {
    return `${(user.firstName || "")[0] || ""}${(user.lastName || "")[0] || ""}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

export function Navbar() {
  const { lang, isRtl } = useLanguage();
  const { user, logout } = useAuth();
  const [location, setLocation] = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { path: "/", label: t(lang, "home"), icon: Home },
    { path: "/chapters", label: t(lang, "chapters"), icon: BookOpen },
    ...(user
      ? [{ path: "/dashboard", label: t(lang, "dashboard"), icon: BarChart3 }]
      : []),
  ];

  const displayName = user?.firstName || user?.username || "";

  return (
    <nav
      className="sticky top-0 z-50 bg-blue-900 dark:bg-blue-950 border-b border-blue-800 dark:border-blue-900 text-white"
    >
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between gap-4 h-14">
          <Link
            href="/"
            className="flex items-center gap-2.5 shrink-0"
            data-testid="link-home-logo"
          >
            <div className="w-9 h-9 rounded-md bg-gradient-to-br from-primary to-primary/80 flex items-center justify-center">
              <Car className="w-5 h-5 text-primary-foreground" />
            </div>
            <span className="font-bold text-sm hidden sm:block tracking-tight">
              {t(lang, "appName")}
            </span>
          </Link>

          <div className="hidden md:flex items-center gap-1">
            {navItems.map((item) => (
              <Link key={item.path} href={item.path}>
                <Button
                  variant={location === item.path ? "secondary" : "ghost"}
                  size="sm"
                  className={`gap-2 ${location === item.path ? "bg-blue-800 text-white" : "text-blue-100 hover:text-white"}`}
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
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="gap-2 text-blue-100 hover:text-white"
                    data-testid="button-profile-dropdown"
                  >
                    <Avatar className="w-7 h-7">
                      {user.profileImageUrl && (
                        <AvatarImage
                          src={user.profileImageUrl}
                          alt={displayName}
                        />
                      )}
                      <AvatarFallback className="text-xs bg-primary text-primary-foreground">
                        {getUserInitials(user)}
                      </AvatarFallback>
                    </Avatar>
                    <span className="hidden sm:inline text-sm max-w-[100px] truncate">
                      {displayName}
                    </span>
                    <ChevronDown className="w-3 h-3 hidden sm:block" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align={isRtl ? "start" : "end"}
                  className="w-48"
                >
                  <DropdownMenuItem
                    onClick={() => setLocation("/dashboard")}
                    className="gap-2 cursor-pointer"
                    data-testid="menu-dashboard"
                  >
                    <BarChart3 className="w-4 h-4" />
                    {t(lang, "dashboard")}
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setLocation("/profile")}
                    className="gap-2 cursor-pointer"
                    data-testid="menu-profile"
                  >
                    <User className="w-4 h-4" />
                    {t(lang, "profile")}
                  </DropdownMenuItem>
                  {user.role === "admin" && (
                    <DropdownMenuItem
                      onClick={() => setLocation("/admin")}
                      className="gap-2 cursor-pointer"
                      data-testid="menu-admin"
                    >
                      <Shield className="w-4 h-4" />
                      Pannello Admin
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    onClick={logout}
                    className="gap-2 cursor-pointer text-destructive"
                    data-testid="menu-logout"
                  >
                    <LogOut className="w-4 h-4" />
                    {t(lang, "logout")}
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="text-blue-100 hover:text-white" data-testid="link-login">
                    {t(lang, "login")}
                  </Button>
                </Link>
                <Link href="/register">
                  <Button size="sm" className="bg-white text-blue-900" data-testid="link-register">
                    {t(lang, "register")}
                  </Button>
                </Link>
              </div>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="md:hidden text-blue-100"
              onClick={() => setMobileOpen(!mobileOpen)}
              data-testid="button-mobile-menu"
            >
              {mobileOpen ? (
                <X className="w-5 h-5" />
              ) : (
                <Menu className="w-5 h-5" />
              )}
            </Button>
          </div>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-blue-800 bg-blue-900 px-4 py-3 space-y-1">
          {navItems.map((item) => (
            <Link
              key={item.path}
              href={item.path}
              onClick={() => setMobileOpen(false)}
            >
              <Button
                variant={location === item.path ? "secondary" : "ghost"}
                className={`w-full justify-start gap-2 ${location === item.path ? "bg-blue-800 text-white" : "text-blue-100"}`}
                size="sm"
              >
                <item.icon className="w-4 h-4" />
                {item.label}
              </Button>
            </Link>
          ))}
          {user && (
            <Link href="/profile" onClick={() => setMobileOpen(false)}>
              <Button
                variant="ghost"
                size="sm"
                className="w-full justify-start gap-2"
              >
                <User className="w-4 h-4" />
                {t(lang, "profile")}
              </Button>
            </Link>
          )}
          {!user && (
            <>
              <Link href="/login" onClick={() => setMobileOpen(false)}>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-start"
                >
                  {t(lang, "login")}
                </Button>
              </Link>
              <Link href="/register" onClick={() => setMobileOpen(false)}>
                <Button size="sm" className="w-full justify-start">
                  {t(lang, "register")}
                </Button>
              </Link>
            </>
          )}
        </div>
      )}
    </nav>
  );
}
