import { Link } from "wouter";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { getChapterImage } from "@/lib/chapterImages";
import type { Chapter } from "@shared/schema";
import {
  BookOpen, Car, AlertTriangle, Ban, ArrowRight, Info,
  Clock, Layers, TrafficCone, Gauge, Shield, Heart,
  Wrench, CircleDot, FileText, Scale, Siren
} from "lucide-react";

const iconMap: Record<string, any> = {
  Car, AlertTriangle, Ban, ArrowRight, Info, Clock, Layers,
  TrafficCone, Gauge, Shield, Heart, Wrench, CircleDot,
  FileText, Scale, Siren, BookOpen,
};

interface ChapterCardProps {
  chapter: Chapter;
  questionsCount?: number;
  progress?: number;
}

export function ChapterCard({ chapter, questionsCount = 0, progress = 0 }: ChapterCardProps) {
  const { lang } = useLanguage();
  const title = lang === "ar" ? chapter.titleAr : chapter.titleIt;
  const category = lang === "ar" ? chapter.categoryAr : chapter.categoryIt;
  const IconComponent = iconMap[chapter.iconName] || BookOpen;
  const chapterImage = getChapterImage(chapter.orderNum);

  const getStatus = () => {
    if (progress === 0) return { label: t(lang, "notStarted"), variant: "secondary" as const };
    if (progress >= 100) return { label: t(lang, "completed"), variant: "default" as const };
    return { label: t(lang, "inProgress"), variant: "outline" as const };
  };

  const status = getStatus();

  return (
    <Link href={`/chapter/${chapter.id}`}>
      <div
        className="hover-elevate active-elevate-2 cursor-pointer h-full"
        data-testid={`card-chapter-${chapter.id}`}
      >
        <Card className="overflow-hidden h-full">
          {chapterImage && (
            <div className="relative w-full h-28">
              <img
                src={chapterImage}
                alt={title}
                className="w-full h-full object-cover"
                loading="lazy"
                data-testid={`img-chapter-${chapter.id}`}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/15 to-transparent" />
            </div>
          )}
          <div className="p-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-md bg-primary/10 flex items-center justify-center shrink-0">
                <IconComponent className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-medium text-sm leading-snug line-clamp-2">{title}</h3>
                {category && (
                  <p className="text-xs text-muted-foreground mt-0.5">{category}</p>
                )}
              </div>
            </div>

            <div className="mt-3 flex items-center justify-between gap-2 flex-wrap">
              <Badge variant={status.variant} className="text-xs">
                {status.label}
              </Badge>
              {questionsCount > 0 && (
                <span className="text-xs text-muted-foreground">
                  {questionsCount} {t(lang, "questionsCount")}
                </span>
              )}
            </div>

            {progress > 0 && (
              <div className="mt-2">
                <Progress value={progress} className="h-1.5" />
                <p className="text-xs text-muted-foreground mt-1">{Math.round(progress)}%</p>
              </div>
            )}
          </div>
        </Card>
      </div>
    </Link>
  );
}
