import { useState, useEffect, useRef, useCallback } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { t } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Play, Pause, RotateCcw, Volume2 } from "lucide-react";

interface TextToSpeechProps {
  text: string;
  speechLang: string;
  label?: string;
}

type TtsState = "idle" | "playing" | "paused";

export function TextToSpeech({ text, speechLang, label }: TextToSpeechProps) {
  const { lang } = useLanguage();
  const [state, setState] = useState<TtsState>("idle");
  const [supported, setSupported] = useState(true);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!("speechSynthesis" in window)) {
      setSupported(false);
    }
    return () => {
      window.speechSynthesis?.cancel();
    };
  }, []);

  useEffect(() => {
    window.speechSynthesis?.cancel();
    setState("idle");
    utteranceRef.current = null;
  }, [text, speechLang]);

  const handlePlay = useCallback(() => {
    if (!window.speechSynthesis) return;

    if (state === "paused") {
      window.speechSynthesis.resume();
      setState("playing");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = speechLang === "ar" ? "ar-SA" : "it-IT";
    utterance.rate = 0.9;

    utterance.onend = () => setState("idle");
    utterance.onerror = () => setState("idle");

    utteranceRef.current = utterance;
    window.speechSynthesis.speak(utterance);
    setState("playing");
  }, [state, text, speechLang]);

  const handlePause = useCallback(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.pause();
    setState("paused");
  }, []);

  const handleReset = useCallback(() => {
    if (!window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    setState("idle");
    utteranceRef.current = null;
  }, []);

  if (!supported) {
    return (
      <Card className="p-3">
        <div className="flex items-center gap-3 flex-wrap">
          <Volume2 className="w-4 h-4 text-muted-foreground shrink-0" />
          <span className="text-sm text-muted-foreground" data-testid="text-tts-unsupported">
            {t(lang, "ttsNotSupported")}
          </span>
        </div>
      </Card>
    );
  }

  const stateLabel =
    state === "playing"
      ? t(lang, "playing")
      : state === "paused"
        ? t(lang, "paused")
        : t(lang, "listenLesson");

  return (
    <Card className="p-3">
      <div className="flex items-center gap-3 flex-wrap">
        <Volume2 className="w-4 h-4 text-muted-foreground shrink-0" />
        {label && <span className="text-sm font-medium">{label}</span>}
        <span className="text-sm text-muted-foreground">{stateLabel}</span>
        <div className="flex items-center gap-1.5">
          {state === "playing" ? (
            <Button
              size="icon"
              variant="outline"
              onClick={handlePause}
              data-testid="button-tts-pause"
            >
              <Pause className="w-4 h-4" />
            </Button>
          ) : (
            <Button
              size="icon"
              variant={state === "idle" ? "default" : "outline"}
              onClick={handlePlay}
              data-testid="button-tts-play"
            >
              <Play className="w-4 h-4" />
            </Button>
          )}
          <Button
            size="icon"
            variant="ghost"
            onClick={handleReset}
            disabled={state === "idle"}
            data-testid="button-tts-reset"
          >
            <RotateCcw className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </Card>
  );
}
