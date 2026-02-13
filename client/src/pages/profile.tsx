import { useState, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { Camera, Trash2, Check, X, Eye, EyeOff, User, Lock, Upload, Globe } from "lucide-react";
import { Redirect } from "wouter";

function getUserInitials(user: { firstName?: string; lastName?: string; username: string }) {
  if (user.firstName || user.lastName) {
    return `${(user.firstName || "")[0] || ""}${(user.lastName || "")[0] || ""}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

function getPasswordStrength(pw: string) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(pw)) score++;
  return score;
}

function getStrengthLabel(score: number, lang: "it" | "ar") {
  if (score <= 1) return { label: t(lang, "passwordWeak"), color: "bg-red-500" };
  if (score === 2) return { label: t(lang, "passwordFair"), color: "bg-orange-500" };
  if (score === 3) return { label: t(lang, "passwordGood"), color: "bg-yellow-500" };
  if (score >= 4) return { label: t(lang, "passwordStrong"), color: "bg-green-500" };
  return { label: "", color: "" };
}

export default function ProfilePage() {
  const { lang, setLang } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [firstName, setFirstName] = useState(user?.firstName || "");
  const [lastName, setLastName] = useState(user?.lastName || "");
  const [email, setEmail] = useState(user?.email || "");
  const [profileSaving, setProfileSaving] = useState(false);

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmNewPassword, setConfirmNewPassword] = useState("");
  const [showCurrentPw, setShowCurrentPw] = useState(false);
  const [showNewPw, setShowNewPw] = useState(false);
  const [passwordSaving, setPasswordSaving] = useState(false);

  const [uploading, setUploading] = useState(false);

  if (!user) return <Redirect to="/login" />;

  const displayName = user.firstName || user.username;
  const strength = getPasswordStrength(newPassword);
  const strengthInfo = getStrengthLabel(strength, lang);
  const passwordsMatch = confirmNewPassword === "" || newPassword === confirmNewPassword;

  const pwReqs = [
    { met: newPassword.length >= 8, label: t(lang, "passwordReqLength") },
    { met: /[A-Z]/.test(newPassword), label: t(lang, "passwordReqUpper") },
    { met: /[a-z]/.test(newPassword), label: t(lang, "passwordReqLower") },
    { met: /\d/.test(newPassword), label: t(lang, "passwordReqNumber") },
    { met: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(newPassword), label: t(lang, "passwordReqSpecial") },
  ];

  async function handleProfileSave() {
    setProfileSaving(true);
    try {
      await apiRequest("PUT", "/api/profile", { firstName, lastName, email });
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: t(lang, "profileUpdated") });
    } catch (err: any) {
      toast({ title: err.message || "Error", variant: "destructive" });
    }
    setProfileSaving(false);
  }

  async function handlePasswordChange() {
    if (newPassword !== confirmNewPassword) {
      toast({ title: t(lang, "passwordMismatch"), variant: "destructive" });
      return;
    }
    setPasswordSaving(true);
    try {
      await apiRequest("PUT", "/api/profile/password", { currentPassword, newPassword });
      toast({ title: t(lang, "passwordChanged") });
      setCurrentPassword("");
      setNewPassword("");
      setConfirmNewPassword("");
    } catch (err: any) {
      toast({ title: err.message || "Error", variant: "destructive" });
    }
    setPasswordSaving(false);
  }

  async function handlePhotoUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const formData = new FormData();
      formData.append("photo", file);
      const res = await fetch("/api/profile/photo", {
        method: "POST",
        body: formData,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Upload failed");
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: t(lang, "photoUploaded") });
    } catch (err: any) {
      toast({ title: err.message || "Error", variant: "destructive" });
    }
    setUploading(false);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  async function handlePhotoRemove() {
    setUploading(true);
    try {
      await apiRequest("DELETE", "/api/profile/photo");
      await queryClient.invalidateQueries({ queryKey: ["/api/auth/me"] });
      toast({ title: t(lang, "photoRemoved") });
    } catch (err: any) {
      toast({ title: err.message || "Error", variant: "destructive" });
    }
    setUploading(false);
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2" data-testid="text-profile-title">
        <User className="w-6 h-6" />
        {t(lang, "profile")}
      </h1>

      <Card className="p-6" data-testid="card-profile-photo">
        <h2 className="text-lg font-semibold mb-4">{t(lang, "profilePhoto")}</h2>
        <div className="flex items-center gap-4 flex-wrap">
          <Avatar className="w-20 h-20 border-2" data-testid="avatar-profile">
            {user.profileImageUrl && (
              <AvatarImage src={user.profileImageUrl} alt={displayName} />
            )}
            <AvatarFallback className="text-xl bg-primary text-primary-foreground">
              {getUserInitials(user)}
            </AvatarFallback>
          </Avatar>
          <div className="flex gap-2 flex-wrap">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              className="hidden"
              onChange={handlePhotoUpload}
              data-testid="input-photo-file"
            />
            <Button
              variant="outline"
              size="sm"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
              className="gap-2"
              data-testid="button-upload-photo"
            >
              <Upload className="w-4 h-4" />
              {t(lang, "uploadPhoto")}
            </Button>
            {user.profileImageUrl && (
              <Button
                variant="outline"
                size="sm"
                onClick={handlePhotoRemove}
                disabled={uploading}
                className="gap-2 text-destructive"
                data-testid="button-remove-photo"
              >
                <Trash2 className="w-4 h-4" />
                {t(lang, "removePhoto")}
              </Button>
            )}
          </div>
        </div>
      </Card>

      <Card className="p-6" data-testid="card-language-preference">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Globe className="w-5 h-5" />
          {lang === "ar" ? "اللغة المفضلة" : "Lingua preferita"}
        </h2>
        <div className="grid grid-cols-2 gap-3">
          <Button
            variant={lang === "it" ? "default" : "outline"}
            onClick={() => setLang("it")}
            data-testid="button-profile-lang-it"
          >
            Italiano
          </Button>
          <Button
            variant={lang === "ar" ? "default" : "outline"}
            onClick={() => setLang("ar")}
            data-testid="button-profile-lang-ar"
          >
            العربية
          </Button>
        </div>
      </Card>

      <Card className="p-6" data-testid="card-personal-info">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <User className="w-5 h-5" />
          {t(lang, "personalInfo")}
        </h2>
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="firstName">{t(lang, "firstName")}</Label>
              <Input
                id="firstName"
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                placeholder={t(lang, "firstName")}
                data-testid="input-first-name"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="lastName">{t(lang, "lastName")}</Label>
              <Input
                id="lastName"
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                placeholder={t(lang, "lastName")}
                data-testid="input-last-name"
              />
            </div>
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">{t(lang, "email")}</Label>
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t(lang, "email")}
              data-testid="input-email"
            />
          </div>
          <div className="space-y-2">
            <Label>{t(lang, "username")}</Label>
            <Input value={user.username} disabled data-testid="input-username-disabled" />
          </div>
          <Button
            onClick={handleProfileSave}
            disabled={profileSaving}
            className="gap-2"
            data-testid="button-save-profile"
          >
            {t(lang, "saveChanges")}
          </Button>
        </div>
      </Card>

      <Card className="p-6" data-testid="card-change-password">
        <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
          <Lock className="w-5 h-5" />
          {t(lang, "changePassword")}
        </h2>
        <div className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="currentPassword">{t(lang, "currentPassword")}</Label>
            <div className="relative">
              <Input
                id="currentPassword"
                type={showCurrentPw ? "text" : "password"}
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                placeholder={t(lang, "currentPassword")}
                data-testid="input-current-password"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-0 end-0"
                onClick={() => setShowCurrentPw(!showCurrentPw)}
                data-testid="button-toggle-current-pw"
              >
                {showCurrentPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">{t(lang, "newPassword")}</Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPw ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder={t(lang, "newPassword")}
                data-testid="input-new-password"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="absolute top-0 end-0"
                onClick={() => setShowNewPw(!showNewPw)}
                data-testid="button-toggle-new-pw"
              >
                {showNewPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </Button>
            </div>
          </div>

          {newPassword && (
            <div className="space-y-2" data-testid="password-strength-section">
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm text-muted-foreground">{t(lang, "passwordStrength")}</span>
                <span className="text-sm font-medium" data-testid="text-password-strength">{strengthInfo.label}</span>
              </div>
              <Progress value={(strength / 5) * 100} className="h-2" />
              <ul className="space-y-1 mt-2">
                {pwReqs.map((req, i) => (
                  <li key={i} className="flex items-center gap-2 text-sm">
                    {req.met ? (
                      <Check className="w-3.5 h-3.5 text-green-500 shrink-0" />
                    ) : (
                      <X className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
                    )}
                    <span className={req.met ? "text-green-600 dark:text-green-400" : "text-muted-foreground"}>
                      {req.label}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="space-y-2">
            <Label htmlFor="confirmNewPassword">{t(lang, "confirmNewPassword")}</Label>
            <Input
              id="confirmNewPassword"
              type="password"
              value={confirmNewPassword}
              onChange={(e) => setConfirmNewPassword(e.target.value)}
              placeholder={t(lang, "confirmNewPassword")}
              data-testid="input-confirm-new-password"
            />
            {!passwordsMatch && (
              <p className="text-sm text-destructive" data-testid="text-password-mismatch">
                {t(lang, "passwordMismatch")}
              </p>
            )}
          </div>

          <Button
            onClick={handlePasswordChange}
            disabled={passwordSaving || !currentPassword || !newPassword || !confirmNewPassword || !passwordsMatch || strength < 4}
            className="gap-2"
            data-testid="button-change-password"
          >
            {t(lang, "changePassword")}
          </Button>
        </div>
      </Card>
    </div>
  );
}
