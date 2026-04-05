import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { ArrowLeft, User, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import { useQuranVerses } from "@/hooks/useQuranVerses";
import { useRoundDetail } from "@/hooks/useCompetitionDetail";
import { cn } from "@/lib/utils";

const TOTAL_SECONDS = 300; // 5 min default

export default function RecitationFullscreen() {
  const { id: competitionId, categoryId, roundId } = useParams<{
    id: string;
    categoryId: string;
    roundId: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const roundDetail = useRoundDetail(roundId!);

  const state = location.state as {
    participant?: { id: string; name: string; age: number };
    surah?: { number: number; name: string; arabicName: string; startVerse: number; endVerse: number };
    promptId?: string;
  } | null;

  const participant = state?.participant;
  const surah = state?.surah;
  const promptId = state?.promptId;

  // Timer
  const [elapsed, setElapsed] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => {
      setElapsed((prev) => prev + 1);
    }, 1000);
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  const remaining = Math.max(0, TOTAL_SECONDS - elapsed);
  const progress = (remaining / TOTAL_SECONDS) * 100;

  const timerColor = remaining <= 5
    ? "bg-destructive"
    : remaining <= 15
    ? "bg-yellow-500"
    : "bg-primary";

  // Fetch verses
  const { data: allVerses } = useQuranVerses(surah?.number || 1);
  const verses = allVerses?.filter(
    (v) =>
      surah && v.numberInSurah >= surah.startVerse && v.numberInSurah <= surah.endVerse
  ) || [];

  const handleEnd = useCallback(async () => {
    if (timerRef.current) clearInterval(timerRef.current);

    // Mark prompt as completed
    if (promptId) {
      try {
        await roundDetail.updatePrompt({ id: promptId, status: "completed" });
      } catch (e) {
        // ignore
      }
    }

    navigate(
      `/competition/${competitionId}/category/${categoryId}/round/${roundId}/host`
    );
  }, [promptId, roundDetail, navigate, competitionId, categoryId, roundId]);

  const formatTime = (s: number) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec.toString().padStart(2, "0")}`;
  };

  if (!participant || !surah) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">No recitation data found.</p>
          <Button variant="outline" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4 mr-1" /> Go Back
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header Bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b bg-card">
        <div className="flex items-center gap-3">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {participant.name.charAt(0).toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <div>
            <p className="font-semibold text-lg">{participant.name}</p>
            <p className="text-xs text-muted-foreground">
              Category Round
            </p>
          </div>
        </div>
        <Button variant="destructive" size="lg" onClick={handleEnd}>
          <Square className="h-4 w-4 mr-2" />
          END
        </Button>
      </div>

      {/* Timer Bar */}
      <div className="px-6 py-3 bg-card border-b">
        <div className="flex items-center justify-between mb-1.5">
          <p className="text-sm font-semibold uppercase tracking-wide">
            Timer ({formatTime(elapsed)} / {formatTime(TOTAL_SECONDS)})
          </p>
          <p className={cn(
            "text-sm font-bold",
            remaining <= 5 ? "text-destructive" : remaining <= 15 ? "text-secondary" : "text-primary"
          )}>
            {formatTime(remaining)}
          </p>
        </div>
        <div className="w-full h-3 bg-muted rounded-full overflow-hidden">
          <div
            className={cn("h-full rounded-full transition-all duration-1000", remaining <= 5 ? "bg-destructive" : remaining <= 15 ? "bg-secondary" : "bg-primary")}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Quran Display */}
      <div className="flex-1 flex items-center justify-center p-6">
        <Card className="w-full max-w-3xl shadow-lg">
          <CardContent className="p-8">
            <div className="space-y-6" dir="rtl">
              {verses.map((verse) => (
                <div key={verse.numberInSurah} className="flex gap-4 items-start">
                  <div className="flex-shrink-0 w-10 h-10 rounded-full border-2 border-primary/30 flex items-center justify-center">
                    <span className="text-sm font-semibold text-primary">
                      {verse.numberInSurah}
                    </span>
                  </div>
                  <p className="quran-text text-3xl leading-relaxed flex-1" style={{ lineHeight: 2.5 }}>
                    {verse.text}
                  </p>
                </div>
              ))}
            </div>

            {/* Caption */}
            <div className="mt-8 pt-4 border-t text-center" dir="ltr">
              <p className="text-sm text-muted-foreground">
                QS {surah.name} ({surah.arabicName}) — Verses {surah.startVerse}–{surah.endVerse}
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
