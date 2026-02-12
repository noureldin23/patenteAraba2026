import { useQuery } from "@tanstack/react-query";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { Link, useLocation } from "wouter";
import {
  BarChart3, Clock, Target, AlertTriangle,
  CheckCircle2, XCircle, Play, TrendingUp
} from "lucide-react";

interface DashboardData {
  totalQuizzes: number;
  averageScore: number;
  totalStudyTime: number;
  overallProgress: number;
  recentQuizzes: Array<{
    id: number;
    mode: string;
    score: number;
    total: number;
    timeSpent: number;
    createdAt: string;
  }>;
  topErrors: Array<{
    questionId: number;
    textIt: string;
    textAr: string;
    errorCount: number;
  }>;
  readiness: {
    status: "ready" | "almost" | "not_ready";
    message: string;
    messageAr: string;
    suggestions: string[];
    suggestionsAr: string[];
  };
}

export default function DashboardPage() {
  const { lang } = useLanguage();
  const { user } = useAuth();
  const [, setLocation] = useLocation();

  if (!user) {
    setLocation("/login");
    return null;
  }

  const { data, isLoading } = useQuery<DashboardData>({
    queryKey: ["/api/dashboard"],
  });

  if (isLoading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-6 space-y-4">
        <Skeleton className="h-8 w-1/3" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="p-4">
              <Skeleton className="h-3 w-1/2 mb-2" />
              <Skeleton className="h-8 w-3/4" />
            </Card>
          ))}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const readinessIcon = {
    ready: <CheckCircle2 className="w-6 h-6 text-green-500" />,
    almost: <AlertTriangle className="w-6 h-6 text-yellow-500" />,
    not_ready: <XCircle className="w-6 h-6 text-red-500" />,
  };

  const readinessLabel = {
    ready: t(lang, "recommended"),
    almost: t(lang, "almostReady"),
    not_ready: t(lang, "notReady"),
  };

  const readinessColor = {
    ready: "bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300",
    almost: "bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300",
    not_ready: "bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300",
  };

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${mins}m`;
    return `${mins}m`;
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
      <h1 className="text-2xl font-bold flex items-center gap-2">
        <BarChart3 className="w-6 h-6" />
        {t(lang, "dashboard")}
      </h1>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
              <BarChart3 className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-1">{t(lang, "quizzesTaken")}</p>
          <p className="text-2xl font-bold">{data.totalQuizzes}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
              <Target className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-1">{t(lang, "averageScore")}</p>
          <p className="text-2xl font-bold">{data.averageScore}%</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
              <Clock className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-1">{t(lang, "studyHours")}</p>
          <p className="text-2xl font-bold">{formatTime(data.totalStudyTime)}</p>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-7 h-7 rounded-md bg-primary/10 flex items-center justify-center">
              <TrendingUp className="w-3.5 h-3.5 text-primary" />
            </div>
          </div>
          <p className="text-xs text-muted-foreground mb-1">{t(lang, "overallProgress")}</p>
          <p className="text-2xl font-bold">{data.overallProgress}%</p>
        </Card>
      </div>

      <Card className={`p-4 ${readinessColor[data.readiness.status]}`}>
        <div className="flex items-center gap-3">
          {readinessIcon[data.readiness.status]}
          <div>
            <h3 className="font-semibold">{t(lang, "examReadiness")}: {readinessLabel[data.readiness.status]}</h3>
            <p className="text-sm mt-1">
              {lang === "ar" ? data.readiness.messageAr : data.readiness.message}
            </p>
          </div>
        </div>
        {(lang === "ar" ? data.readiness.suggestionsAr : data.readiness.suggestions).length > 0 && (
          <ul className="mt-3 space-y-1">
            {(lang === "ar" ? data.readiness.suggestionsAr : data.readiness.suggestions).map((s, i) => (
              <li key={i} className="text-sm flex items-center gap-2">
                <TrendingUp className="w-3 h-3 shrink-0" /> {s}
              </li>
            ))}
          </ul>
        )}
        <p className="text-xs mt-3 opacity-70">{t(lang, "readinessDisclaimer")}</p>
      </Card>

      <div className="flex gap-3 flex-wrap">
        <Link href="/quiz/general">
          <Button className="gap-2" data-testid="button-general-quiz-dash">
            <Play className="w-4 h-4" />
            {t(lang, "generalQuiz")}
          </Button>
        </Link>
        <Link href="/quiz/errors">
          <Button variant="outline" className="gap-2" data-testid="button-error-quiz-dash">
            <AlertTriangle className="w-4 h-4" />
            {t(lang, "errorQuiz")}
          </Button>
        </Link>
      </div>

      {data.recentQuizzes.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Clock className="w-5 h-5" />
            {t(lang, "recentQuizzes")}
          </h2>
          <div className="space-y-2">
            {data.recentQuizzes.map((quiz) => {
              const pct = Math.round((quiz.score / quiz.total) * 100);
              const passed = pct >= 87;
              return (
                <Card key={quiz.id} className="p-3" data-testid={`card-quiz-result-${quiz.id}`}>
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2">
                      {passed ? (
                        <CheckCircle2 className="w-4 h-4 text-green-500 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500 shrink-0" />
                      )}
                      <span className="text-sm font-medium">{quiz.score}/{quiz.total}</span>
                      <Badge variant="secondary" className="text-xs">{quiz.mode}</Badge>
                    </div>
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <span>{pct}%</span>
                      <span>{formatTime(quiz.timeSpent)}</span>
                      <span>{new Date(quiz.createdAt).toLocaleDateString()}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>
      )}

      {data.topErrors.length > 0 && (
        <section>
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Target className="w-5 h-5" />
            {t(lang, "improvementAreas")}
          </h2>
          <div className="space-y-2">
            {data.topErrors.map((err) => (
              <Card key={err.questionId} className="p-3" data-testid={`card-error-${err.questionId}`}>
                <div className="flex items-start justify-between gap-2">
                  <p className="text-sm flex-1">{lang === "ar" ? err.textAr : err.textIt}</p>
                  <Badge variant="destructive" className="shrink-0">{err.errorCount}x</Badge>
                </div>
              </Card>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
