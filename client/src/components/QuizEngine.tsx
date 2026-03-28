import { useState, useEffect, useCallback, useRef } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { useAuth } from "@/contexts/AuthContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { CheckCircle2, XCircle, Clock, ChevronLeft, ChevronRight, Trophy, RotateCcw, Home, Send, Volume2, VolumeX, Languages } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import type { Question } from "@shared/schema";
import { Link } from "wouter";

interface QuizEngineProps {
  questions: Question[];
  mode: string;
  chapterId?: number;
  onRetake?: () => void;
}

type QuizPhase = "quiz" | "results";

interface AnswerRecord {
  questionId: number;
  userAnswer: boolean | null;
  isCorrect: boolean;
}

function QuestionCard({ questionText, secondaryText, lang, onSpeak, onStop, isSpeaking, questionId, imageUrl }: {
  questionText: string;
  secondaryText: string;
  lang: string;
  onSpeak: (text: string, locale: string) => void;
  onStop: () => void;
  isSpeaking: boolean;
  questionId: number;
  imageUrl?: string | null;
}) {
  const [showTranslation, setShowTranslation] = useState(false);
  const hasTranslation = secondaryText && secondaryText !== questionText;

  useEffect(() => {
    setShowTranslation(false);
  }, [questionId]);

  const primaryLocale = lang === "ar" ? "ar-SA" : "it-IT";
  const secondaryLocale = lang === "ar" ? "it-IT" : "ar-SA";

  return (
    <Card className="p-6">
      {imageUrl && (
        <div className="flex justify-center mb-4">
          <img
            src={imageUrl}
            alt="Immagine domanda"
            className="max-h-48 object-contain rounded-lg border"
            data-testid="img-question"
          />
        </div>
      )}
      <p className="text-base font-medium leading-relaxed" data-testid="text-question">
        {questionText}
      </p>
      <div className="flex items-center gap-2 mt-3">
        <Button
          size="sm"
          variant={isSpeaking ? "secondary" : "ghost"}
          onClick={isSpeaking ? onStop : () => onSpeak(questionText, primaryLocale)}
          className="gap-1.5 text-muted-foreground"
          data-testid="button-speak-question"
        >
          {isSpeaking ? (
            <VolumeX className="w-4 h-4 text-red-500" />
          ) : (
            <Volume2 className="w-4 h-4" />
          )}
          {isSpeaking
            ? (lang === "ar" ? "إيقاف" : "Stop")
            : (lang === "ar" ? "استمع" : "Ascolta")}
        </Button>
        {hasTranslation && (
          <Button
            size="sm"
            variant={showTranslation ? "secondary" : "ghost"}
            onClick={() => setShowTranslation(!showTranslation)}
            className="gap-1.5 text-muted-foreground"
            data-testid="button-translate-question"
          >
            <Languages className="w-4 h-4" />
            {lang === "ar" ? "Italiano" : "عربي"}
          </Button>
        )}
      </div>
      {showTranslation && hasTranslation && (
        <div className="border-t pt-3 mt-2">
          <p
            className="text-sm text-muted-foreground leading-relaxed"
            dir={lang === "ar" ? "ltr" : "rtl"}
            data-testid="text-question-translation"
          >
            {secondaryText}
          </p>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => onSpeak(secondaryText, secondaryLocale)}
            className="gap-1.5 text-muted-foreground mt-2"
            data-testid="button-speak-translation"
          >
            <Volume2 className="w-4 h-4" />
            {lang === "ar" ? "Ascolta" : "استمع"}
          </Button>
        </div>
      )}
    </Card>
  );
}

export function QuizEngine({ questions, mode, chapterId, onRetake }: QuizEngineProps) {
  const { lang, isRtl } = useLanguage();
  const { user } = useAuth();
  const [phase, setPhase] = useState<QuizPhase>("quiz");
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Map<number, boolean>>(new Map());
  const [timeLeft, setTimeLeft] = useState(20 * 60);
  const [startTime] = useState(Date.now());
  const [results, setResults] = useState<AnswerRecord[]>([]);
  const [saving, setSaving] = useState(false);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const autoAdvanceTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const totalQuestions = questions.length;
  const currentQuestion = questions[currentIndex];

  useEffect(() => {
    if (phase !== "quiz") return;
    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [phase]);

  useEffect(() => {
    return () => {
      if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    };
  }, []);

  useEffect(() => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  }, [currentIndex]);

  const handleAnswer = (answer: boolean) => {
    const newAnswers = new Map(answers);
    newAnswers.set(currentQuestion.id, answer);
    setAnswers(newAnswers);

    if (autoAdvanceTimer.current) clearTimeout(autoAdvanceTimer.current);
    autoAdvanceTimer.current = setTimeout(() => {
      if (currentIndex < totalQuestions - 1) {
        setCurrentIndex((i) => i + 1);
      }
    }, 400);
  };

  const handleSubmit = useCallback(async () => {
    const timeSpent = Math.floor((Date.now() - startTime) / 1000);
    const answerRecords: AnswerRecord[] = questions.map((q) => {
      const userAnswer = answers.get(q.id) ?? null;
      return {
        questionId: q.id,
        userAnswer,
        isCorrect: userAnswer === q.isTrue,
      };
    });

    setResults(answerRecords);
    setPhase("results");
    setShowConfirmDialog(false);

    if (user) {
      setSaving(true);
      try {
        const score = answerRecords.filter((a) => a.isCorrect).length;
        await apiRequest("POST", "/api/quiz/submit", {
          mode,
          score,
          total: totalQuestions,
          timeSpent,
          answers: answerRecords.map((a) => ({
            questionId: a.questionId,
            userAnswer: a.userAnswer ?? false,
            isCorrect: a.isCorrect,
          })),
        });
        queryClient.invalidateQueries({ queryKey: ["/api/dashboard"] });
        queryClient.invalidateQueries({ queryKey: ["/api/chapters"] });
      } catch (e) {
        console.error("Failed to save quiz results:", e);
      } finally {
        setSaving(false);
      }
    }
  }, [answers, questions, user, mode, startTime, totalQuestions]);

  const formatTime = (s: number) => {
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const score = results.filter((r) => r.isCorrect).length;
  const percentage = totalQuestions > 0 ? Math.round((score / totalQuestions) * 100) : 0;
  const passed = percentage >= 87;

  if (phase === "results") {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Card className="p-6 text-center">
          <div className={`w-20 h-20 rounded-full mx-auto flex items-center justify-center mb-4 ${passed ? "bg-green-100 dark:bg-green-900/30" : "bg-red-100 dark:bg-red-900/30"}`}>
            <Trophy className={`w-10 h-10 ${passed ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`} />
          </div>
          <h2 className="text-2xl font-bold mb-2">{t(lang, "results")}</h2>
          <p className="text-4xl font-bold mb-1">
            {score}/{totalQuestions}
          </p>
          <p className="text-lg text-muted-foreground mb-4">{percentage}%</p>
          <div className="flex items-center justify-center gap-4 flex-wrap">
            <Badge variant={passed ? "default" : "destructive"} className="text-sm px-3 py-1">
              {passed ? (lang === "ar" ? "ناجح" : "Promosso") : (lang === "ar" ? "راسب" : "Bocciato")}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground mt-3">
            {t(lang, "timeSpent")}: {formatTime(Math.floor((Date.now() - startTime) / 1000))}
          </p>
          <div className="flex items-center justify-center gap-3 mt-6 flex-wrap">
            {onRetake && (
              <Button onClick={onRetake} className="gap-2" data-testid="button-retake-quiz">
                <RotateCcw className="w-4 h-4" />
                {t(lang, "retakeQuiz")}
              </Button>
            )}
            <Link href="/">
              <Button variant="outline" className="gap-2" data-testid="button-back-home">
                <Home className="w-4 h-4" />
                {t(lang, "backToHome")}
              </Button>
            </Link>
          </div>
        </Card>

        <div className="space-y-3">
          {results.map((result, idx) => {
            const q = questions.find((q) => q.id === result.questionId)!;
            const questionText = lang === "ar" ? q.textAr : q.textIt;
            const explanation = lang === "ar" ? q.explanationAr : q.explanationIt;

            return (
              <Card
                key={result.questionId}
                className={`p-4 border-l-4 ${isRtl ? "border-l-0 border-r-4" : ""} ${result.isCorrect
                  ? "border-l-green-500 dark:border-l-green-400"
                  : "border-l-red-500 dark:border-l-red-400"
                } ${isRtl ? (result.isCorrect
                  ? "border-r-green-500 dark:border-r-green-400"
                  : "border-r-red-500 dark:border-r-red-400") : ""
                }`}
                data-testid={`card-result-${idx}`}
              >
                <div className="flex items-start gap-3">
                  {result.isCorrect ? (
                    <CheckCircle2 className="w-5 h-5 text-green-500 dark:text-green-400 shrink-0 mt-0.5" />
                  ) : (
                    <XCircle className="w-5 h-5 text-red-500 dark:text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div className="flex-1">
                    {q.imageUrl && (
                      <img
                        src={q.imageUrl}
                        alt="Immagine domanda"
                        className="max-h-24 object-contain rounded border mb-2"
                        data-testid={`img-result-${idx}`}
                      />
                    )}
                    <p className="text-sm font-medium mb-2">{questionText}</p>
                    <div className="flex items-center gap-4 flex-wrap text-xs">
                      <span className="text-muted-foreground">
                        {t(lang, "yourAnswer")}: <span className={result.isCorrect ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                          {result.userAnswer === null ? "—" : result.userAnswer ? t(lang, "trueAnswer") : t(lang, "falseAnswer")}
                        </span>
                      </span>
                      {!result.isCorrect && (
                        <span className="text-muted-foreground">
                          {t(lang, "correctAnswer")}: <span className="text-green-600 dark:text-green-400 font-medium">
                            {q.isTrue ? t(lang, "trueAnswer") : t(lang, "falseAnswer")}
                          </span>
                        </span>
                      )}
                    </div>
                    {explanation && !result.isCorrect && (
                      <p className="text-xs text-muted-foreground mt-2 italic">{explanation}</p>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      </div>
    );
  }

  if (!currentQuestion) return null;

  const questionText = lang === "ar" ? currentQuestion.textAr : currentQuestion.textIt;
  const secondaryText = lang === "ar" ? currentQuestion.textIt : currentQuestion.textAr;
  const currentAnswer = answers.get(currentQuestion.id);
  const answeredCount = answers.size;
  const progressPercent = (answeredCount / totalQuestions) * 100;

  const speakText = (text: string, locale: string) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = locale;
    utterance.rate = 0.9;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  const stopSpeaking = () => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    setIsSpeaking(false);
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-sm">
            {t(lang, "questionNum")} {currentIndex + 1} {t(lang, "of")} {totalQuestions}
          </Badge>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-2 ${timeLeft < 120 ? "text-red-500" : "text-muted-foreground"}`}>
            <Clock className="w-4 h-4" />
            <span className="text-sm font-mono font-medium">{formatTime(timeLeft)}</span>
          </div>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => setShowConfirmDialog(true)}
            className="gap-1.5"
            data-testid="button-submit-quiz-top"
          >
            <Send className="w-3.5 h-3.5" />
            {t(lang, "submitQuiz")}
          </Button>
        </div>
      </div>

      <Progress value={progressPercent} className="h-2" />
      <p className="text-xs text-muted-foreground text-center">
        {answeredCount}/{totalQuestions} {t(lang, "questionsCount")}
      </p>

      {showConfirmDialog && (
        <Card className="p-4 border-destructive">
          <p className="text-sm mb-3">
            {t(lang, "confirmSubmitQuiz")} {answeredCount} {t(lang, "answeredOf")} {totalQuestions}.
          </p>
          <div className="flex items-center gap-2 flex-wrap">
            <Button size="sm" variant="destructive" onClick={handleSubmit} data-testid="button-confirm-submit-quiz">
              {t(lang, "submit")}
            </Button>
            <Button size="sm" variant="outline" onClick={() => setShowConfirmDialog(false)} data-testid="button-cancel-submit">
              {lang === "ar" ? "إلغاء" : "Annulla"}
            </Button>
          </div>
        </Card>
      )}

      <QuestionCard
        questionText={questionText}
        secondaryText={secondaryText}
        lang={lang}
        onSpeak={speakText}
        onStop={stopSpeaking}
        isSpeaking={isSpeaking}
        questionId={currentQuestion.id}
        imageUrl={currentQuestion.imageUrl}
      />

      <div className="grid grid-cols-2 gap-3">
        <Button
          variant={currentAnswer === true ? "default" : "outline"}
          className="h-14 text-lg font-semibold"
          onClick={() => handleAnswer(true)}
          data-testid="button-answer-true"
        >
          <CheckCircle2 className={`w-5 h-5 ${isRtl ? "ml-2" : "mr-2"}`} />
          {t(lang, "trueAnswer")}
        </Button>
        <Button
          variant={currentAnswer === false ? "destructive" : "outline"}
          className="h-14 text-lg font-semibold"
          onClick={() => handleAnswer(false)}
          data-testid="button-answer-false"
        >
          <XCircle className={`w-5 h-5 ${isRtl ? "ml-2" : "mr-2"}`} />
          {t(lang, "falseAnswer")}
        </Button>
      </div>

      <div className="flex items-center justify-between gap-3">
        <Button
          variant="ghost"
          size="sm"
          disabled={currentIndex === 0}
          onClick={() => setCurrentIndex((i) => i - 1)}
          data-testid="button-prev-question"
          className="gap-1"
        >
          {isRtl ? <ChevronRight className="w-4 h-4" /> : <ChevronLeft className="w-4 h-4" />}
          {t(lang, "prevQuestion")}
        </Button>

        {currentIndex < totalQuestions - 1 ? (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setCurrentIndex((i) => i + 1)}
            data-testid="button-next-question"
            className="gap-1"
          >
            {t(lang, "nextQuestion")}
            {isRtl ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            data-testid="button-submit-quiz"
            className="gap-2"
          >
            {t(lang, "submit")}
          </Button>
        )}
      </div>

      <div className="flex flex-wrap gap-1.5 justify-center mt-4">
        {questions.map((_, idx) => {
          const isAnswered = answers.has(questions[idx].id);
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`w-8 h-8 rounded-md text-xs font-medium transition-colors ${
                isCurrent
                  ? "bg-primary text-primary-foreground"
                  : isAnswered
                    ? "bg-secondary text-secondary-foreground"
                    : "bg-muted text-muted-foreground"
              }`}
              data-testid={`button-question-nav-${idx}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}
