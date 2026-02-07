import { useQuery } from "@tanstack/react-query";
import { useRoute, useLocation } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { QuizEngine } from "@/components/QuizEngine";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Link } from "wouter";
import type { Question } from "@shared/schema";
import { useState } from "react";

export default function QuizPage() {
  const [matchGeneral] = useRoute("/quiz/general");
  const [matchChapter, chapterParams] = useRoute("/quiz/chapter/:id");
  const [matchErrors] = useRoute("/quiz/errors");
  const { lang, isRtl } = useLanguage();
  const [, setLocation] = useLocation();
  const [quizKey, setQuizKey] = useState(0);

  const mode = matchGeneral ? "general" : matchChapter ? "chapter" : "errors";
  const chapterId = chapterParams?.id;

  const endpoint = mode === "general"
    ? "/api/quiz/questions?mode=general"
    : mode === "chapter"
      ? `/api/quiz/questions?mode=chapter&chapterId=${chapterId}`
      : "/api/quiz/questions?mode=errors";

  const { data: questions, isLoading, error } = useQuery<Question[]>({
    queryKey: [endpoint, quizKey],
    queryFn: async () => {
      const res = await fetch(endpoint, { credentials: "include" });
      if (!res.ok) {
        const text = await res.text();
        throw new Error(text);
      }
      return res.json();
    },
  });

  const modeLabel = mode === "general"
    ? t(lang, "generalQuiz")
    : mode === "chapter"
      ? t(lang, "chapterQuiz")
      : t(lang, "errorQuiz");

  const handleRetake = () => {
    setQuizKey((k) => k + 1);
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-8 w-1/2" />
        <Card className="p-6">
          <Skeleton className="h-4 w-full mb-4" />
          <Skeleton className="h-4 w-3/4" />
        </Card>
      </div>
    );
  }

  if (error || !questions || questions.length === 0) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-6">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1 mb-4" data-testid="button-back">
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {t(lang, "home")}
          </Button>
        </Link>
        <Card className="p-8 text-center">
          <p className="text-muted-foreground">
            {mode === "errors" ? t(lang, "noErrors") : (lang === "ar" ? "لا توجد أسئلة متاحة" : "Nessuna domanda disponibile")}
          </p>
          <Link href="/">
            <Button variant="outline" className="mt-4" data-testid="button-back-home">
              {t(lang, "backToHome")}
            </Button>
          </Link>
        </Card>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-4 py-6">
      <div className="flex items-center gap-2 mb-4">
        <Link href="/">
          <Button variant="ghost" size="sm" className="gap-1" data-testid="button-back">
            {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
            {t(lang, "home")}
          </Button>
        </Link>
        <h1 className="text-lg font-semibold">{modeLabel}</h1>
      </div>

      <QuizEngine
        key={quizKey}
        questions={questions}
        mode={mode}
        chapterId={chapterId ? parseInt(chapterId) : undefined}
        onRetake={handleRetake}
      />
    </div>
  );
}
