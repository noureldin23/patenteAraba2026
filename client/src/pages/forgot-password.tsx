import { useState } from "react";
import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Loader2, ArrowLeft, Mail, CheckCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function ForgotPasswordPage() {
  const { lang } = useLanguage();
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSent(true);
      } else {
        const data = await res.json();
        toast({ title: data.message || "Errore", variant: "destructive" });
      }
    } catch {
      toast({ title: "Errore di connessione", variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  const titleText = lang === "ar" ? "إعادة تعيين كلمة المرور" : "Reimposta password";
  const descText = lang === "ar"
    ? "أدخل بريدك الإلكتروني وسنرسل طلب إعادة تعيين كلمة المرور للمسؤول"
    : "Inserisci la tua email e invieremo una richiesta di reimpostazione password all'amministratore";
  const successText = lang === "ar"
    ? "تم إرسال الطلب! سيقوم المسؤول بإعادة تعيين كلمة المرور قريبًا. ستتلقى إشعارًا عند اكتمال العملية."
    : "Richiesta inviata! L'amministratore reimposterà la tua password a breve. Contatta l'amministratore per la nuova password.";
  const emailLabel = lang === "ar" ? "البريد الإلكتروني" : "Email";
  const submitText = lang === "ar" ? "إرسال الطلب" : "Invia richiesta";
  const backText = lang === "ar" ? "العودة إلى تسجيل الدخول" : "Torna al login";

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <CardTitle className="text-xl">{titleText}</CardTitle>
          {!sent && (
            <p className="text-sm text-muted-foreground mt-2">{descText}</p>
          )}
        </CardHeader>
        <CardContent>
          {sent ? (
            <div className="text-center space-y-4">
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-900/30 flex items-center justify-center">
                  <CheckCircle className="w-8 h-8 text-green-600 dark:text-green-400" />
                </div>
              </div>
              <p className="text-sm text-muted-foreground">{successText}</p>
              <Link href="/login">
                <Button variant="outline" className="gap-2" data-testid="link-back-login">
                  <ArrowLeft className="w-4 h-4" />
                  {backText}
                </Button>
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid gap-2">
                <Label htmlFor="email">{emailLabel}</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-9"
                    placeholder="nome@esempio.it"
                    required
                    data-testid="input-forgot-email"
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={loading || !email} data-testid="button-forgot-submit">
                {loading && <Loader2 className="w-4 h-4 animate-spin" />}
                {submitText}
              </Button>
              <div className="text-center">
                <Link href="/login">
                  <Button variant="ghost" size="sm" className="gap-1" data-testid="link-back-login-form">
                    <ArrowLeft className="w-3 h-3" />
                    {backText}
                  </Button>
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
