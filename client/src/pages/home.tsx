import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { ChapterCard } from "@/components/ChapterCard";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { Link } from "wouter";
import { Shuffle, BookOpen, AlertCircle, GraduationCap, LogIn } from "lucide-react";
import { MotivationalBanner } from "@/components/MotivationalBanner";
import heroBg from "@/assets/images/hero-bg.png";
import type { Chapter } from "@shared/schema";

interface ChapterWithMeta extends Chapter {
  questionsCount: number;
  progress: number;
}

function getUserInitials(user: { firstName?: string; lastName?: string; username: string }) {
  if (user.firstName || user.lastName) {
    return `${(user.firstName || "")[0] || ""}${(user.lastName || "")[0] || ""}`.toUpperCase();
  }
  return user.username.slice(0, 2).toUpperCase();
}

export default function HomePage() {
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();

  const { data: chapters, isLoading } = useQuery<ChapterWithMeta[]>({
    queryKey: ["/api/chapters"],
  });

  const displayName = user?.firstName || user?.username || "";

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-8">
      <section className="relative overflow-hidden rounded-lg min-h-[240px]" data-testid="hero-section">
        <img
          src={heroBg}
          alt=""
          className="absolute inset-0 w-full h-full object-cover"
          data-testid="img-hero-bg"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/55 to-black/30" />
        <div className="relative z-10 p-6 sm:p-8">
          <div className="flex items-start gap-4 flex-wrap">
            {user ? (
              <Avatar className="w-16 h-16 border-2 border-white/30 shrink-0" data-testid="avatar-hero">
                {user.profileImageUrl && (
                  <AvatarImage src={user.profileImageUrl} alt={displayName} />
                )}
                <AvatarFallback className="text-lg bg-primary text-primary-foreground">
                  {getUserInitials(user)}
                </AvatarFallback>
              </Avatar>
            ) : (
              <div className="w-16 h-16 rounded-full bg-white/15 backdrop-blur-sm flex items-center justify-center shrink-0">
                <GraduationCap className="w-8 h-8 text-white" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              {user ? (
                <>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2" data-testid="text-welcome-greeting">
                    {t(lang, "welcomeBack")}, {displayName}
                  </h1>
                  <p className="text-white/85 text-sm sm:text-base mb-1">
                    {t(lang, "welcomeSubtitle")}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="text-2xl sm:text-3xl font-bold text-white mb-2">
                    {t(lang, "welcomeTitle")}
                  </h1>
                  <p className="text-white/85 text-sm sm:text-base mb-1">
                    {t(lang, "welcomeSubtitle")}
                  </p>
                  <p className="text-white/70 text-sm mt-3">
                    {t(lang, "description")}
                  </p>
                  <p className="text-white/55 text-xs mt-1">
                    {t(lang, "pec")}
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 mt-6 flex-wrap">
            <Link href="/quiz/general">
              <Button variant="secondary" className="gap-2" data-testid="button-general-quiz">
                <Shuffle className="w-4 h-4" />
                {t(lang, "generalQuiz")}
              </Button>
            </Link>
            {!user && (
              <Link href="/login">
                <span className="btn-premium-3d" data-testid="button-hero-login">
                  <LogIn className="w-4 h-4" />
                  {t(lang, "login")}
                </span>
              </Link>
            )}
          </div>
        </div>
      </section>

      <MotivationalBanner />

      {!user && (
        <Card className="p-3 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-muted-foreground shrink-0" />
          <p className="text-sm text-muted-foreground">{t(lang, "guestMode")}</p>
        </Card>
      )}

      <section>
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2 className="text-lg font-semibold flex items-center gap-2">
            <BookOpen className="w-5 h-5" />
            {t(lang, "allChapters")}
          </h2>
          {chapters && (
            <Badge variant="secondary">{chapters.length} {t(lang, "chapters")}</Badge>
          )}
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Card key={i} className="p-4">
                <div className="flex items-start gap-3">
                  <Skeleton className="w-10 h-10 rounded-md" />
                  <div className="flex-1">
                    <Skeleton className="h-4 w-3/4 mb-2" />
                    <Skeleton className="h-3 w-1/2" />
                  </div>
                </div>
                <Skeleton className="h-1.5 w-full mt-3" />
              </Card>
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {chapters?.map((chapter) => (
              <ChapterCard
                key={chapter.id}
                chapter={chapter}
                questionsCount={chapter.questionsCount}
                progress={chapter.progress}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
