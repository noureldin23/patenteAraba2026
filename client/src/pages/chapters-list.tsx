import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { ChapterCard } from "@/components/ChapterCard";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen } from "lucide-react";
import type { Chapter } from "@shared/schema";

interface ChapterWithMeta extends Chapter {
  questionsCount: number;
  progress: number;
}

export default function ChaptersListPage() {
  const { lang } = useLanguage();

  const { data: chapters, isLoading } = useQuery<ChapterWithMeta[]>({
    queryKey: ["/api/chapters"],
  });

  const grouped = chapters?.reduce((acc, ch) => {
    const cat = lang === "ar" ? ch.categoryAr : ch.categoryIt;
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(ch);
    return acc;
  }, {} as Record<string, ChapterWithMeta[]>);

  return (
    <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="w-6 h-6" />
          {t(lang, "allChapters")}
        </h1>
        {chapters && (
          <Badge variant="secondary">{chapters.length} {t(lang, "chapters")}</Badge>
        )}
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {Array.from({ length: 9 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-10 w-10 rounded-md mb-3" />
              <Skeleton className="h-4 w-3/4 mb-2" />
              <Skeleton className="h-3 w-1/2" />
            </Card>
          ))}
        </div>
      ) : grouped ? (
        Object.entries(grouped).map(([category, chaps]) => (
          <section key={category}>
            {category && (
              <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wide mb-3">
                {category}
              </h2>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {chaps.map((chapter) => (
                <ChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  questionsCount={chapter.questionsCount}
                  progress={chapter.progress}
                />
              ))}
            </div>
          </section>
        ))
      ) : null}
    </div>
  );
}
