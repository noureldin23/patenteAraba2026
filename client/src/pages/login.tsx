import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Link, useLocation } from "wouter";
import { LogIn, Loader2, Eye, EyeOff } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function LoginPage() {
  const { lang } = useLanguage();
  const { login } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      await login(username, password);
      setLocation("/");
    } catch (err: any) {
      toast({
        variant: "destructive",
        title: lang === "ar" ? "خطأ في تسجيل الدخول" : "Errore di accesso",
        description: err.message || (lang === "ar" ? "تحقق من بيانات الدخول" : "Controlla le credenziali"),
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="w-14 h-14 rounded-full bg-gradient-to-br from-primary/15 to-primary/5 flex items-center justify-center mx-auto mb-3">
            <LogIn className="w-6 h-6 text-primary" />
          </div>
          <h1 className="text-xl font-bold">{t(lang, "loginTitle")}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="username">{t(lang, "username")}</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
              data-testid="input-username"
            />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">{t(lang, "password")}</Label>
            <div className="relative flex items-center">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pr-10"
                data-testid="input-password"
              />
              <button
                type="button"
                className="absolute right-2 text-muted-foreground hover:text-foreground transition-colors p-1"
                onClick={() => setShowPassword(!showPassword)}
                tabIndex={-1}
                data-testid="button-toggle-password"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
          <Button type="submit" className="w-full" disabled={loading} data-testid="button-submit-login">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t(lang, "login")}
          </Button>
        </form>

        <div className="text-center mt-3">
          <Link href="/forgot-password" className="text-sm text-muted-foreground hover:text-primary transition-colors" data-testid="link-forgot-password">
            {lang === "ar" ? "هل نسيت كلمة المرور؟" : "Password dimenticata?"}
          </Link>
        </div>

        <p className="text-sm text-center text-muted-foreground mt-4">
          {t(lang, "noAccount")}{" "}
          <Link href="/register" className="text-primary font-medium" data-testid="link-to-register">
            {t(lang, "register")}
          </Link>
        </p>
      </Card>
    </div>
  );
}
