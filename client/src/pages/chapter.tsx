import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Progress } from "@/components/ui/progress";
import { BookOpen, Play, ChevronLeft, ChevronRight, CheckCircle2 } from "lucide-react";
import { getChapterImage } from "@/lib/chapterImages";
import type { Chapter, Lesson } from "@shared/schema";

interface ChapterData {
  chapter: Chapter;
  lessons: Lesson[];
  questionsCount: number;
  completedLessonIds: number[];
}

export default function ChapterPage() {
  const [, params] = useRoute("/chapter/:id");
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();
  const chapterId = params?.id;

  const { data, isLoading } = useQuery<ChapterData>({
    queryKey: ["/api/chapters", chapterId],
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-8 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
        {Array.from({ length: 3 }).map((_, i) => (
          <Card key={i} className="p-4">
            <Skeleton className="h-5 w-3/4 mb-2" />
            <Skeleton className="h-3 w-full" />
            <Skeleton className="h-3 w-2/3 mt-1" />
          </Card>
        ))}
      </div>
    );
  }

  if (!data) return null;

  const { chapter, lessons, questionsCount, completedLessonIds = [] } = data;
  const title = lang === "ar" ? chapter.titleAr : chapter.titleIt;
  const category = lang === "ar" ? chapter.categoryAr : chapter.categoryIt;

  const completedCount = completedLessonIds.length;
  const totalLessons = lessons.length;
  const progressPercent = totalLessons > 0 ? Math.round((completedCount / totalLessons) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center gap-2 mb-2">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1" data-testid="button-back">
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {t(lang, "home")}
          </Button>
        </Link>
      </div>

      {getChapterImage(chapter.orderNum) && (
        <div className="relative w-full h-40 sm:h-52 overflow-hidden rounded-md">
          <img
            src={getChapterImage(chapter.orderNum)}
            alt={title}
            className="w-full h-full object-cover"
            data-testid="img-chapter-detail"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/20 to-transparent" />
        </div>
      )}

      <div>
        <h1 className="text-2xl font-bold mb-1">{title}</h1>
        {category && <p className="text-sm text-muted-foreground">{category}</p>}
        <div className="flex items-center gap-3 mt-3 flex-wrap">
          <Badge variant="outline">{lessons.length} {t(lang, "lessons")}</Badge>
          <Badge variant="outline">{questionsCount} {t(lang, "questionsCount")}</Badge>
        </div>
      </div>

      {user && totalLessons > 0 && (
        <div className="space-y-2" data-testid="chapter-progress-section">
          <div className="flex items-center justify-between gap-2 text-sm">
            <span className="text-muted-foreground">{t(lang, "progress")}</span>
            <span className="font-medium">{completedCount}/{totalLessons} ({progressPercent}%)</span>
          </div>
          <Progress value={progressPercent} className="h-2" />
        </div>
      )}

      {questionsCount > 0 && (
        <Link href={`/quiz/chapter/${chapter.id}`}>
          <Button className="gap-2 w-full sm:w-auto" data-testid="button-start-chapter-quiz">
            <Play className="w-4 h-4" />
            {t(lang, "chapterQuiz")} ({questionsCount} {t(lang, "questionsCount")})
          </Button>
        </Link>
      )}

      <div className="space-y-3">
        <h2 className="text-lg font-semibold flex items-center gap-2">
          <BookOpen className="w-5 h-5" />
          {t(lang, "lessons")}
        </h2>
        {lessons.length === 0 ? (
          <Card className="p-6 text-center text-muted-foreground">
            {lang === "ar" ? "لا توجد دروس متاحة بعد" : "Nessuna lezione disponibile"}
          </Card>
        ) : (
          lessons.map((lesson, idx) => {
            const lessonTitle = lang === "ar" ? lesson.titleAr : lesson.titleIt;
            const isLessonCompleted = completedLessonIds.includes(lesson.id);
            return (
              <Link key={lesson.id} href={`/lesson/${lesson.id}`}>
                <Card
                  className="p-4 hover-elevate active-elevate-2 cursor-pointer"
                  data-testid={`card-lesson-${lesson.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 text-sm font-medium ${
                      isLessonCompleted
                        ? "bg-green-100 dark:bg-green-900/30 text-green-600 dark:text-green-400"
                        : "bg-secondary text-secondary-foreground"
                    }`}>
                      {isLessonCompleted ? <CheckCircle2 className="w-4 h-4" /> : idx + 1}
                    </div>
                    <h3 className="font-medium text-sm flex-1">{lessonTitle}</h3>
                    {isLessonCompleted && (
                      <span className="text-xs text-green-600 dark:text-green-400">{t(lang, "completed")}</span>
                    )}
                  </div>
                </Card>
              </Link>
            );
          })
        )}
      </div>
    </div>
  );
}
