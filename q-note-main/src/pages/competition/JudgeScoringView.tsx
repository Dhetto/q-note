import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, BookOpen, Check, ChevronLeft, ChevronRight, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useJudgeRoundData, useJudgeData } from "@/hooks/useJudgeData";
import { useToast } from "@/hooks/use-toast";
import { surahs } from "@/data/surahs";
import { useState, useCallback, useMemo, useEffect } from "react";
import * as SliderPrimitive from "@radix-ui/react-slider";
import { cn } from "@/lib/utils";

function ScoreSlider({ value, max, onChange }: { value: number; max: number; onChange: (v: number) => void }) {
  const [localValue, setLocalValue] = useState(value);
  const [isDragging, setIsDragging] = useState(false);
  const [hasPendingCommit, setHasPendingCommit] = useState(false);

  // Sync from server when idle, but don't snap back right after commit.
  useEffect(() => {
    if (isDragging) return;

    if (hasPendingCommit) {
      if (value === localValue) {
        setHasPendingCommit(false);
      }
      return;
    }

    setLocalValue(value);
  }, [value, isDragging, hasPendingCommit, localValue]);

  return (
    <SliderPrimitive.Root
      min={0}
      max={max}
      step={0.5}
      value={[localValue]}
      onValueChange={([v]) => setLocalValue(v)}
      onPointerDown={() => setIsDragging(true)}
      onValueCommit={([v]) => {
        setIsDragging(false);
        setLocalValue(v);
        setHasPendingCommit(true);
        onChange(v);
      }}
      className="relative flex w-full select-none items-center py-2 cursor-pointer"
    >
      <SliderPrimitive.Track className="relative h-3 w-full grow overflow-hidden rounded-full bg-muted cursor-pointer">
        <SliderPrimitive.Range className="absolute h-full bg-primary/50" />
      </SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="block h-8 w-8 rounded-full border-2 border-primary bg-background shadow-md ring-offset-background transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 active:scale-110 cursor-grab active:cursor-grabbing" />
    </SliderPrimitive.Root>
  );
}

export default function JudgeScoringView() {
  const { id, roundId } = useParams<{ id: string; roundId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { competition } = useJudgeData(id!);
  const { round, criteria, prompts, scores, isLoading, submitScore } = useJudgeRoundData(roundId!);
  const [activePromptIndex, setActivePromptIndex] = useState(0);
  const [submittedParticipants, setSubmittedParticipants] = useState<Set<string>>(new Set());
  const judgeId = sessionStorage.getItem("judge_id");

  const currentPrompt = prompts[activePromptIndex] || null;
  const promptParticipants = currentPrompt?.participants || [];

  const currentSurah = useMemo(() => {
    if (!currentPrompt?.surah_number) return null;
    return surahs.find((s) => s.number === currentPrompt.surah_number) || null;
  }, [currentPrompt]);

  // Resolve effective criteria: round-level overrides, or fall back to competition/category
  const effectiveCriteria = criteria.length > 0 ? criteria : [];

  const getScore = useCallback(
    (participantId: string, criterionId: string): number => {
      if (!currentPrompt || !judgeId) return 0;
      const s = scores.find(
        (sc: any) =>
          sc.participant_id === participantId &&
          sc.criterion_id === criterionId &&
          sc.prompt_id === currentPrompt.id &&
          sc.judge_user_id === judgeId
      );
      return s?.score ?? 0;
    },
    [scores, currentPrompt, judgeId]
  );

  const getWeightedTotal = useCallback(
    (participantId: string): number => {
      return effectiveCriteria.reduce((sum: number, c: any) => {
        return sum + getScore(participantId, c.id);
      }, 0);
    },
    [effectiveCriteria, getScore]
  );

  const handleScoreChange = useCallback(
    async (participantId: string, criterionId: string, value: number) => {
      if (!currentPrompt) return;
      // Reset submitted state when score changes
      setSubmittedParticipants((prev) => {
        const next = new Set(prev);
        next.delete(participantId);
        return next;
      });
      await submitScore({
        prompt_id: currentPrompt.id,
        participant_id: participantId,
        criterion_id: criterionId,
        score: value,
      });
    },
    [currentPrompt, submitScore]
  );

  const handleSubmitScores = useCallback(
    (participantId: string, participantName: string) => {
      setSubmittedParticipants((prev) => new Set(prev).add(participantId));
      toast({
        title: "Scores submitted",
        description: `Scores for ${participantName} have been saved.`,
      });
    },
    [toast]
  );

  if (isLoading) {
    return <div className="flex items-center justify-center h-64 text-muted-foreground">Loading...</div>;
  }

  const maxTotal = effectiveCriteria.reduce((sum: number, c: any) => sum + Number(c.weight_percentage), 0);

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/competition/${id}/judge`)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <h1 className="text-xl font-bold">{round?.title || "Round"}</h1>
          <div className="flex items-center gap-2 mt-1">
            <Badge variant="default">🔴 LIVE</Badge>
            <span className="text-xs text-muted-foreground">
              {competition?.title}
            </span>
          </div>
        </div>
      </div>

      {/* Prompt Navigation */}
      {prompts.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <Button
                variant="outline"
                size="sm"
                disabled={activePromptIndex === 0}
                onClick={() => setActivePromptIndex((i) => i - 1)}
              >
                <ChevronLeft className="h-4 w-4" />
              </Button>
              <div className="text-center">
                <div className="text-sm font-medium">
                  Prompt {activePromptIndex + 1} of {prompts.length}
                </div>
                {currentSurah && (
                  <div className="flex items-center gap-1.5 justify-center mt-1">
                    <BookOpen className="h-3.5 w-3.5 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      {currentSurah.name} ({currentSurah.arabicName})
                      {currentPrompt?.start_verse && ` · Ayah ${currentPrompt.start_verse}–${currentPrompt.end_verse}`}
                    </span>
                  </div>
                )}
              </div>
              <Button
                variant="outline"
                size="sm"
                disabled={activePromptIndex >= prompts.length - 1}
                onClick={() => setActivePromptIndex((i) => i + 1)}
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Scoring */}
      {!currentPrompt || promptParticipants.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            Waiting for participants to be assigned to the current prompt...
          </CardContent>
        </Card>
      ) : effectiveCriteria.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No assessment criteria configured for this round.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {promptParticipants.map((pp: any) => {
            const participant = pp.participant;
            if (!participant) return null;
            const total = getWeightedTotal(participant.id);

            return (
              <Card key={pp.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-muted-foreground" />
                      <CardTitle className="text-base">{participant.name}</CardTitle>
                    </div>
                    <Badge variant="outline" className="text-sm font-bold px-3 py-1">
                      {total.toFixed(1)} / {maxTotal}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-5">
                  {effectiveCriteria.map((c: any) => {
                    const score = getScore(participant.id, c.id);
                    const max = Number(c.weight_percentage);

                    return (
                      <div key={c.id} className="space-y-2">
                        <div className="flex items-center justify-between">
                          <Label className="text-sm font-medium">{c.name}</Label>
                          <span className="text-sm font-bold tabular-nums">
                            {score} / {max}
                          </span>
                        </div>
                        <ScoreSlider
                          value={score}
                          max={max}
                          onChange={(v) => handleScoreChange(participant.id, c.id, v)}
                        />
                      </div>
                    );
                  })}
                  <div className="pt-2">
                    <Button
                      className="w-full"
                      variant={submittedParticipants.has(participant.id) ? "secondary" : "default"}
                      onClick={() => handleSubmitScores(participant.id, participant.name)}
                    >
                      {submittedParticipants.has(participant.id) ? (
                        <>
                          <Check className="h-4 w-4 mr-1" /> Submitted
                        </>
                      ) : (
                        "Submit Scores"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
