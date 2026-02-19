import { useState, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Link, useLocation } from "wouter";
import { UserPlus, Loader2, Camera, X, Eye, EyeOff, Check, Circle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { queryClient } from "@/lib/queryClient";
import { useQuery } from "@tanstack/react-query";

export default function RegisterPage() {
  const { lang, setLang } = useLanguage();
  const { register } = useAuth();
  const { toast } = useToast();
  const [, setLocation] = useLocation();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [selectedLang, setSelectedLang] = useState<"it" | "ar">(lang === "ar" ? "ar" : "it");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>("");
  const [showPassword, setShowPassword] = useState(false);
  const [usernameError, setUsernameError] = useState("");
  const [emailError, setEmailError] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: teachers = [] } = useQuery<{ id: number; username: string; first_name: string; last_name: string; email: string; student_count: number }[]>({
    queryKey: ["/api/teachers"],
  });

  const pwCriteria = [
    { key: "len", met: password.length >= 8, it: "Almeno 8 caratteri", ar: "8 أحرف على الأقل" },
    { key: "upper", met: /[A-Z]/.test(password), it: "Una lettera maiuscola", ar: "حرف كبير واحد" },
    { key: "lower", met: /[a-z]/.test(password), it: "Una lettera minuscola", ar: "حرف صغير واحد" },
    { key: "num", met: /[0-9]/.test(password), it: "Un numero", ar: "رقم واحد" },
    { key: "special", met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password), it: "Un carattere speciale (@, !, #...)", ar: "حرف خاص (@، !، #...)" },
  ];
  const allPwMet = pwCriteria.every((c) => c.met);
  const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const initials = `${(firstName || "")[0] || ""}${(lastName || "")[0] || ""}`.toUpperCase() || username.slice(0, 2).toUpperCase();

  function handlePhotoSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(reader.result as string);
    reader.readAsDataURL(file);
  }

  function removePhoto() {
    setPhotoFile(null);
    setPhotoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim()) {
      return;
    }
    setLoading(true);
    setUsernameError("");
    setEmailError("");
    try {
      const teacherIdNum = selectedTeacherId && selectedTeacherId !== "none" ? parseInt(selectedTeacherId) : undefined;
      await register(username, email, password, firstName, lastName, selectedLang, phone || undefined, teacherIdNum);

      if (photoFile) {
        try {
          const formData = new FormData();
          formData.append("photo", photoFile);
          const photoRes = await fetch("/api/profile/photo", {
            method: "POST",
            body: formData,
            credentials: "include",
          });
          if (!photoRes.ok) {
            toast({
              variant: "destructive",
              title: lang === "ar" ? "خطأ في رفع الصورة" : "Errore nel caricamento foto",
            });
          }
          await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
        } catch {
          toast({
            variant: "destructive",
            title: lang === "ar" ? "خطأ في رفع الصورة" : "Errore nel caricamento foto",
          });
        }
      }

      setLocation("/");
    } catch (err: any) {
      const msg = err.message || "";
      if (msg.includes("USERNAME_TAKEN") || msg.includes("Username already exists")) {
        setUsernameError(lang === "ar" ? "اسم المستخدم مستخدم بالفعل" : "Nome utente già in uso");
      } else if (msg.includes("EMAIL_TAKEN") || msg.includes("Email already registered") || msg.includes("users_email_unique")) {
        setEmailError(lang === "ar" ? "البريد الإلكتروني مسجل بالفعل" : "Email già registrata");
      } else {
        toast({
          variant: "destructive",
          title: lang === "ar" ? "خطأ في التسجيل" : "Errore di registrazione",
          description: lang === "ar" ? "حاول مرة أخرى" : "Riprova",
        });
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <Card className="w-full max-w-sm p-6">
        <div className="text-center mb-6">
          <div className="relative inline-block mb-3">
            <Avatar className="w-20 h-20 border-2" data-testid="avatar-register-preview">
              {photoPreview ? (
                <AvatarImage src={photoPreview} alt="Preview" />
              ) : null}
              <AvatarFallback className="text-xl bg-primary/10 text-primary">
                {initials || <UserPlus className="w-8 h-8" />}
              </AvatarFallback>
            </Avatar>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handlePhotoSelect}
              data-testid="input-register-photo"
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="absolute bottom-0 end-0 w-7 h-7 rounded-full bg-primary text-primary-foreground flex items-center justify-center shadow-md transition-transform hover:scale-105"
              data-testid="button-register-add-photo"
            >
              <Camera className="w-3.5 h-3.5" />
            </button>
            {photoPreview && (
              <button
                type="button"
                onClick={removePhoto}
                className="absolute top-0 end-0 w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-md"
                data-testid="button-register-remove-photo"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>
          <h1 className="text-xl font-bold">{t(lang, "registerTitle")}</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>{lang === "ar" ? "اختر اللغة" : "Scegli la lingua"}</Label>
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant={selectedLang === "it" ? "default" : "outline"}
                onClick={() => setSelectedLang("it")}
                data-testid="button-lang-it"
              >
                Italiano
              </Button>
              <Button
                type="button"
                variant={selectedLang === "ar" ? "default" : "outline"}
                onClick={() => setSelectedLang("ar")}
                data-testid="button-lang-ar"
              >
                العربية
              </Button>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label htmlFor="firstName">{t(lang, "firstName")} *</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t(lang, "firstName")}
                required
                className={!firstName.trim() && username ? "border-destructive" : ""}
                data-testid="input-register-first-name"
              />
              {!firstName.trim() && username && <p className="text-xs text-destructive">{lang === "ar" ? "الاسم مطلوب" : "Nome obbligatorio"}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">{t(lang, "lastName")} *</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={t(lang, "lastName")}
                required
                className={!lastName.trim() && username ? "border-destructive" : ""}
                data-testid="input-register-last-name"
              />
              {!lastName.trim() && username && <p className="text-xs text-destructive">{lang === "ar" ? "الكنية مطلوبة" : "Cognome obbligatorio"}</p>}
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="username">{t(lang, "username")}</Label>
            <Input
              id="username"
              value={username}
              onChange={(e) => { setUsername(e.target.value); setUsernameError(""); }}
              required
              className={usernameError ? "border-destructive" : ""}
              data-testid="input-username"
            />
            {usernameError && (
              <p className="text-sm text-destructive" data-testid="text-username-error">{usernameError}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t(lang, "email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => { setEmail(e.target.value); setEmailError(""); }}
              required
              className={emailError ? "border-destructive" : ""}
              data-testid="input-email"
            />
            {emailError && (
              <p className="text-sm text-destructive" data-testid="text-email-error">{emailError}</p>
            )}
          </div>
          <div className="space-y-2">
            <Label htmlFor="phone">{t(lang, "phone")}</Label>
            <Input
              id="phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder={lang === "ar" ? "+39 ..." : "+39 ..."}
              data-testid="input-register-phone"
            />
          </div>
          {teachers.length > 0 && (
            <div className="space-y-2">
              <Label>{t(lang, "selectTeacher")}</Label>
              <Select value={selectedTeacherId} onValueChange={setSelectedTeacherId}>
                <SelectTrigger data-testid="select-teacher">
                  <SelectValue placeholder={t(lang, "noTeacher")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t(lang, "noTeacher")}</SelectItem>
                  {teachers.map((teacher) => (
                    <SelectItem key={teacher.id} value={String(teacher.id)} data-testid={`option-teacher-${teacher.id}`}>
                      {teacher.first_name || teacher.last_name ? `${teacher.first_name || ""} ${teacher.last_name || ""}`.trim() : teacher.username}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="password">{t(lang, "password")}</Label>
            <div className="relative">
              <Input
                id="password"
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="pe-10"
                data-testid="input-password"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute top-1/2 -translate-y-1/2 end-2 p-1 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
                data-testid="button-toggle-password"
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            {password.length > 0 && (
              <ul className="space-y-1 mt-2" data-testid="password-criteria-list">
                {pwCriteria.map((c) => (
                  <li key={c.key} className={`flex items-center gap-1.5 text-xs ${c.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}`}>
                    {c.met ? <Check className="w-3 h-3" /> : <Circle className="w-3 h-3" />}
                    {lang === "ar" ? c.ar : c.it}
                  </li>
                ))}
              </ul>
            )}
          </div>
          {email && !emailValid && (
            <p className="text-sm text-destructive" data-testid="text-email-invalid">
              {lang === "ar" ? "البريد الإلكتروني غير صالح" : "Email non valida"}
            </p>
          )}
          <Button type="submit" className="w-full" disabled={loading || !allPwMet || !emailValid || !username || !email} data-testid="button-submit-register">
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : t(lang, "register")}
          </Button>
        </form>

        <p className="text-sm text-center text-muted-foreground mt-4">
          {t(lang, "hasAccount")}{" "}
          <Link href="/login" className="text-primary font-medium" data-testid="link-to-login">
            {t(lang, "login")}
          </Link>
        </p>
      </Card>
    </div>
  );
}
