import { useQuery } from "@tanstack/react-query";
import { useRoute, Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, Play, ChevronLeft, ChevronRight } from "lucide-react";
import { getChapterImage } from "@/lib/chapterImages";
import type { Chapter, Lesson } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";

interface ChapterData {
  chapter: Chapter;
  lessons: Lesson[];
  questionsCount: number;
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

  const { chapter, lessons, questionsCount } = data;
  const title = lang === "ar" ? chapter.titleAr : chapter.titleIt;
  const category = lang === "ar" ? chapter.categoryAr : chapter.categoryIt;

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
        <div className="w-full h-40 sm:h-52 overflow-hidden rounded-md">
          <img
            src={getChapterImage(chapter.orderNum)}
            alt={title}
            className="w-full h-full object-cover"
            data-testid="img-chapter-detail"
          />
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
            return (
              <Link key={lesson.id} href={`/lesson/${lesson.id}`}>
                <Card
                  className="p-4 hover-elevate active-elevate-2 cursor-pointer"
                  data-testid={`card-lesson-${lesson.id}`}
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-md bg-secondary flex items-center justify-center shrink-0 text-sm font-medium text-secondary-foreground">
                      {idx + 1}
                    </div>
                    <h3 className="font-medium text-sm">{lessonTitle}</h3>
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
