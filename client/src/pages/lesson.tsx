import { useQuery, useMutation } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { ChevronLeft, ChevronRight, CheckCircle2, BookOpenCheck } from "lucide-react";
import type { Lesson, Chapter } from "@shared/schema";
import { useEffect } from "react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { TextToSpeech } from "@/components/TextToSpeech";

interface LessonData {
  lesson: Lesson;
  chapter: Chapter;
}

export default function LessonPage() {
  const [, params] = useRoute("/lesson/:id");
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();
  const { toast } = useToast();
  const lessonId = params?.id;

  const { data, isLoading } = useQuery<LessonData>({
    queryKey: ["/api/lessons", lessonId],
  });

  const { data: statusData, isLoading: statusLoading } = useQuery<{ completed: boolean }>({
    queryKey: ["/api/lessons", lessonId, "status"],
    queryFn: () => fetch(`/api/lessons/${lessonId}/status`, { credentials: "include" }).then(r => r.json()),
    enabled: !!user && !!lessonId,
  });

  const completeMutation = useMutation({
    mutationFn: () => apiRequest("POST", `/api/lessons/${lessonId}/complete`),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/lessons", lessonId, "status"] });
      queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
      toast({ title: t(lang, "studyConfirmed") });
    },
  });

  useEffect(() => {
    if (user && lessonId) {
      apiRequest("POST", `/api/lessons/${lessonId}/visit`).catch(() => {});
    }
  }, [user, lessonId]);

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-6 w-1/3" />
        <Skeleton className="h-8 w-2/3" />
        <Card className="p-6">
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-full mb-2" />
          <Skeleton className="h-4 w-3/4" />
        </Card>
      </div>
    );
  }

  if (!data) return null;

  const { lesson, chapter } = data;
  const chapterTitle = lang === "ar" ? chapter.titleAr : chapter.titleIt;
  const lessonTitle = lang === "ar" ? lesson.titleAr : lesson.titleIt;

  const primaryContent = lang === "ar" ? lesson.contentAr : lesson.contentIt;
  const secondaryContent = lang === "ar" ? lesson.contentIt : lesson.contentAr;
  const secondaryLabel = lang === "ar" ? t(lang, "italianVersion") : t(lang, "arabicVersion");

  const isCompleted = statusData?.completed === true;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-2">
        <Link href={`/chapter/${chapter.id}`}>
          <Button variant="ghost" size="sm" className="gap-1" data-testid="button-back-chapter">
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {chapterTitle}
          </Button>
        </Link>
      </div>

      <h1 className="text-2xl font-bold">{lessonTitle}</h1>

      <TextToSpeech text={primaryContent} speechLang={lang} />

      <Card className="p-6">
        <div className="prose prose-sm dark:prose-invert max-w-none" dir={lang === "ar" ? "rtl" : "ltr"}>
          {primaryContent.split("\n").map((p, i) => (
            p.trim() ? <p key={i}>{p}</p> : null
          ))}
        </div>
      </Card>

      {secondaryContent && (
        <Card className="p-6">
          <h3 className="text-sm font-medium text-muted-foreground mb-3">{secondaryLabel}</h3>
          <div className="prose prose-sm dark:prose-invert max-w-none" dir={lang === "ar" ? "ltr" : "rtl"}>
            {secondaryContent.split("\n").map((p, i) => (
              p.trim() ? <p key={i}>{p}</p> : null
            ))}
          </div>
        </Card>
      )}

      {user && (
        <div className="pt-2">
          {isCompleted ? (
            <div className="flex items-center gap-2 text-green-600 dark:text-green-400 font-medium" data-testid="text-lesson-completed">
              <CheckCircle2 className="w-5 h-5" />
              {t(lang, "studyConfirmed")}
            </div>
          ) : (
            <Button
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
              className="gap-2"
              data-testid="button-confirm-study"
            >
              <BookOpenCheck className="w-4 h-4" />
              {t(lang, "confirmStudy")}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
