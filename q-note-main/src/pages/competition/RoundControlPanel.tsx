import { useState, useCallback, useMemo, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Users, Shuffle, Play, ArrowLeft, Eye, EyeOff, Trophy, Award, Medal, User, RotateCcw, Square, ListOrdered, Hand } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Separator } from "@/components/ui/separator";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { useCompetitionDetail, useRoundDetail } from "@/hooks/useCompetitionDetail";
import { surahs } from "@/data/surahs";
import { cn } from "@/lib/utils";
import { evaluationService } from "@/services/evaluationService";

export default function RoundControlPanel() {
  const { id: competitionId, categoryId, roundId } = useParams<{
    id: string;
    categoryId: string;
    roundId: string;
  }>();
  const navigate = useNavigate();

  const detail = useCompetitionDetail(competitionId!);
  const roundDetail = useRoundDetail(roundId!);
  const { competition, categories, participants: allParticipants } = detail;
  const { prompts, criteria, scores } = roundDetail;

  const category = categories.find((c) => c.id === categoryId);
  const round = detail.rounds.find((r) => r.id === roundId);
  const categoryParticipants = useMemo(
    () => detail.getParticipantsForCategory(categoryId!),
    [detail, categoryId]
  );

  // State
  const [participantMode, setParticipantMode] = useState<"automatic" | "manual" | "random">("automatic");
  const [selectedParticipant, setSelectedParticipant] = useState<typeof categoryParticipants[0] | null>(null);
  const [selectedSurah, setSelectedSurah] = useState<{ number: number; name: string; arabicName: string; startVerse: number; endVerse: number } | null>(null);
  const [randomizeAttempts, setRandomizeAttempts] = useState(false);
  const [showScores, setShowScores] = useState(false);
  const [isRandomizingParticipant, setIsRandomizingParticipant] = useState(false);
  const [isRandomizingPrompt, setIsRandomizingPrompt] = useState(false);
  const [flipIndex, setFlipIndex] = useState(0);
  const [slotIndex, setSlotIndex] = useState(0);
  const [currentPromptIndex, setCurrentPromptIndex] = useState(0);

  const categoryLevelCriteria = useMemo(
    () => detail.getCriteriaForCategory(categoryId!),
    [detail, categoryId]
  );

  const roundControlState = evaluationService.getRoundControlState({
    categoryParticipants,
    prompts,
    round: round as any,
    category: category as any,
    scores,
    criteria,
    categoryLevelCriteria,
    competitionCriteria: detail.competitionCriteria as any,
  }).data;

  const completedPrompts = roundControlState?.completedPrompts || [];
  const totalCycles = roundControlState?.totalCycles || 1;
  const maxPrompts = roundControlState?.maxPrompts || 0;
  const totalPrompts = roundControlState?.totalPrompts || 0;
  const isRoundComplete = roundControlState?.isRoundComplete || false;
  const currentCycle = roundControlState?.currentCycle || 1;
  const nextSequentialParticipant = roundControlState?.nextSequentialParticipant || null;
  const categoryConfig = roundControlState?.categoryConfig;
  const eligibleSurahs = roundControlState?.eligibleSurahs || [];
  const effectiveCriteria = roundControlState?.effectiveCriteria || [];
  const promptParticipantScores = roundControlState?.promptParticipantScores || new Map<string, number>();
  const leaderboard = roundControlState?.leaderboard || [];
  const promptProgress = roundControlState?.promptProgress || 0;

  useEffect(() => {
    if (participantMode === "automatic" && !isRoundComplete) {
      setSelectedParticipant(nextSequentialParticipant);
    }
  }, [participantMode, nextSequentialParticipant, isRoundComplete]);

  const handleRandomizeParticipant = useCallback(async () => {
    if (categoryParticipants.length === 0) return;
    setIsRandomizingParticipant(true);
    setSelectedParticipant(null);

    let cycles = 0;
    const maxCycles = 8 + Math.floor(Math.random() * 5);
    const interval = setInterval(() => {
      setFlipIndex((i) => (i + 1) % categoryParticipants.length);
      cycles++;
      if (cycles >= maxCycles) {
        clearInterval(interval);
        const chosen = categoryParticipants[Math.floor(Math.random() * categoryParticipants.length)];
        setSelectedParticipant(chosen);
        setIsRandomizingParticipant(false);
      }
    }, 150);
  }, [categoryParticipants]);

  // Randomize prompt (surah + verse range) with slot animation
  const handleRandomizePrompt = useCallback(async () => {
    if (eligibleSurahs.length === 0) return;
    setIsRandomizingPrompt(true);
    setSelectedSurah(null);

    const verseCount = categoryConfig.versesPerPrompt;

    let cycles = 0;
    const maxCycles = 10 + Math.floor(Math.random() * 6);
    const interval = setInterval(() => {
      setSlotIndex((i) => (i + 1) % eligibleSurahs.length);
      cycles++;
      if (cycles >= maxCycles) {
        clearInterval(interval);
        const surah = eligibleSurahs[Math.floor(Math.random() * eligibleSurahs.length)];
        const maxStart = Math.max(1, surah.numberOfAyahs - verseCount + 1);
        const startVerse = Math.floor(Math.random() * maxStart) + 1;
        const endVerse = Math.min(surah.numberOfAyahs, startVerse + verseCount - 1);
        setSelectedSurah({
          number: surah.number,
          name: surah.name,
          arabicName: surah.arabicName,
          startVerse,
          endVerse,
        });
        setIsRandomizingPrompt(false);
      }
    }, 120);
  }, [eligibleSurahs, categoryConfig.versesPerPrompt]);

  // Start recitation
  const handleStartRecitation = useCallback(async () => {
    if (!selectedParticipant || !selectedSurah) return;

    // Create or update prompt in DB
    const prompt = await roundDetail.addPrompt({
      surah_number: selectedSurah.number,
      start_verse: selectedSurah.startVerse,
      end_verse: selectedSurah.endVerse,
    });

    if (prompt) {
      await roundDetail.assignParticipant({
        promptId: prompt.id,
        participantId: selectedParticipant.id,
      });
    }

    navigate(
      `/competition/${competitionId}/category/${categoryId}/round/${roundId}/recite`,
      {
        state: {
          participant: selectedParticipant,
          surah: selectedSurah,
          promptId: prompt?.id,
        },
      }
    );
  }, [selectedParticipant, selectedSurah, roundDetail, navigate, competitionId, categoryId, roundId]);

  const displayParticipant = isRandomizingParticipant
    ? categoryParticipants[flipIndex % categoryParticipants.length]
    : selectedParticipant;

  const displaySurah = isRandomizingPrompt
    ? eligibleSurahs[slotIndex % eligibleSurahs.length]
    : null;

  if (!competition || !category || !round) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="flex items-start justify-between mb-6">
          <div>
            <Button variant="ghost" size="sm" className="mb-2" onClick={() => navigate(`/competition/${competitionId}`)}>
              <ArrowLeft className="h-4 w-4 mr-1" /> Back
            </Button>
            <h1 className="text-2xl font-bold text-foreground">
              CATEGORY: {category.name}
            </h1>
            <p className="text-muted-foreground">
              Round {round.round_number}: {round.title}
            </p>
            <div className="flex items-center gap-2 mt-2">
              {/* Restart Round */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" size="sm" disabled={prompts.length === 0}>
                    <RotateCcw className="h-3.5 w-3.5 mr-1" /> Restart Round
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>Restart Round?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will clear all {prompts.length} prompt(s), judge scores, and participant assignments. The round will reset to its initial state. This action cannot be undone.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                      onClick={async () => {
                        await roundDetail.restartRound();
                        setSelectedParticipant(null);
                        setSelectedSurah(null);
                      }}
                    >
                      <RotateCcw className="h-3.5 w-3.5 mr-1" /> Restart
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>

              {/* End Round */}
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="destructive" size="sm" disabled={prompts.length === 0}>
                    <Square className="h-3.5 w-3.5 mr-1" /> End Round
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>End Round?</AlertDialogTitle>
                    <AlertDialogDescription>
                      This will mark the round as completed{isRoundComplete ? "" : ` (${prompts.length}/${maxPrompts} prompts completed)`}. Scores will be finalized.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        detail.updateRound({ id: roundId!, status: "completed" });
                        navigate(`/competition/${competitionId}`);
                      }}
                    >
                      End Round
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
          <div className="text-right text-sm space-y-1">
            <div className="flex items-center gap-2 justify-end">
              <Badge variant="outline" className="text-xs">
                Cycle {currentCycle} / {totalCycles}
              </Badge>
              <Badge variant="secondary" className="bg-muted text-muted-foreground">
                {completedPrompts.length > 0 ? "In Progress" : "Waiting"}
              </Badge>
            </div>
            {selectedSurah && (
              <p className="text-muted-foreground">
                Surah Scope: {selectedSurah.name}
              </p>
            )}
            <p className="text-muted-foreground">
              Total Prompts: {totalPrompts}
            </p>
          </div>
        </div>

        {/* Main 3-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left Column */}
          <div className="lg:col-span-3 space-y-4">
            {/* Participants Card */}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wide flex items-center gap-2">
                  <Users className="h-4 w-4" /> Participants
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <ScrollArea className="max-h-[280px]">
                  {categoryParticipants.map((p, idx) => {
                    const isActive = selectedParticipant?.id === p.id;
                    return (
                      <div
                        key={p.id}
                        className={cn(
                          "flex items-center gap-3 p-2 rounded-lg transition-colors",
                          isActive && "bg-primary/10 border-l-4 border-primary"
                        )}
                      >
                        <span className="text-sm font-medium text-muted-foreground w-5">
                          {idx + 1}.
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">{p.name}</p>
                        </div>
                        <div className="w-16">
                          <Progress value={0} className="h-1.5" />
                        </div>
                      </div>
                    );
                  })}
                </ScrollArea>
                <Separator />
                <label className="flex items-center gap-2 text-sm cursor-pointer pt-1">
                  <Checkbox
                    checked={randomizeAttempts}
                    onCheckedChange={(c) => setRandomizeAttempts(!!c)}
                  />
                  Randomize Attempts
                </label>
              </CardContent>
            </Card>

            {/* Prompt History Card */}
            <Card>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold uppercase tracking-wide">
                    Prompts History
                  </CardTitle>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowScores(!showScores)}
                    className="h-7 text-xs"
                  >
                    {showScores ? <EyeOff className="h-3 w-3 mr-1" /> : <Eye className="h-3 w-3 mr-1" />}
                    {showScores ? "Hide" : "Show"} Scores
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[200px]">
                  {completedPrompts.length === 0 ? (
                    <p className="text-xs text-muted-foreground text-center py-4">
                      No completed prompts yet
                    </p>
                  ) : (
                    completedPrompts.map((prompt, idx) => {
                      const surah = surahs.find((s) => s.number === prompt.surah_number);
                      const pp = (prompt as any).prompt_participants?.[0]?.participant;
                      return (
                        <div key={prompt.id} className="py-2 border-b last:border-b-0">
                  <div className="flex items-center gap-2">
                            <p className="text-sm font-medium">
                              {idx + 1}. {pp?.name || "Unknown"}
                            </p>
                            {categoryParticipants.length > 0 && (
                              <Badge variant="outline" className="text-[10px] px-1 py-0">
                                C{Math.floor(idx / categoryParticipants.length) + 1}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {surah?.name} {prompt.start_verse}–{prompt.end_verse}
                          </p>
                          {showScores && (
                            <p className="text-xs text-primary font-medium mt-0.5">
                              Score: {pp ? (promptParticipantScores.get(`${prompt.id}:${pp.id}`)?.toFixed(1) ?? "Pending") : "Pending"}
                            </p>
                          )}
                        </div>
                      );
                    })
                  )}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>

          {/* Center Column */}
          <div className="lg:col-span-6 space-y-4">
            {/* Prompt Progress */}
            <Card>
              <CardContent className="pt-5 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-semibold uppercase tracking-wide">
                    PROMPT {completedPrompts.length + 1} / {totalPrompts}
                  </p>
                  <Badge variant="outline" className="text-xs">
                    Cycle {currentCycle} / {totalCycles}
                  </Badge>
                </div>
                <Progress value={promptProgress} className="h-2" />
              </CardContent>
            </Card>

            {/* Action Buttons */}
            {isRoundComplete ? (
              <Card className="border-primary bg-primary/5">
                <CardContent className="pt-5 pb-5 text-center space-y-3">
                  <Trophy className="h-8 w-8 mx-auto text-primary" />
                  <p className="font-semibold text-lg">All Cycles Completed!</p>
                  <p className="text-sm text-muted-foreground">
                    All {totalCycles} cycle(s) for {categoryParticipants.length} participants are done.
                  </p>
                  <Button
                    variant="destructive"
                    onClick={() => {
                      detail.updateRound({ id: roundId!, status: "completed" });
                      navigate(`/competition/${competitionId}`);
                    }}
                  >
                    <Square className="h-4 w-4 mr-2" /> End Round
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-3">
                {/* Participant Selection Mode */}
                <div>
                  <div className="text-xs font-medium text-muted-foreground mb-1.5">Participant Selection</div>
                  <ToggleGroup
                    type="single"
                    value={participantMode}
                    onValueChange={(v) => {
                      if (v) {
                        setParticipantMode(v as "automatic" | "manual" | "random");
                        setSelectedParticipant(null);
                      }
                    }}
                    className="w-full"
                  >
                    <ToggleGroupItem value="automatic" className="flex-1 text-xs gap-1">
                      <ListOrdered className="h-3.5 w-3.5" /> Auto
                    </ToggleGroupItem>
                    <ToggleGroupItem value="manual" className="flex-1 text-xs gap-1">
                      <Hand className="h-3.5 w-3.5" /> Manual
                    </ToggleGroupItem>
                    <ToggleGroupItem value="random" className="flex-1 text-xs gap-1">
                      <Shuffle className="h-3.5 w-3.5" /> Random
                    </ToggleGroupItem>
                  </ToggleGroup>
                </div>

                <div className="flex gap-3">
                  {/* Participant action based on mode */}
                  {participantMode === "automatic" && (
                    <div className="flex-1 text-center py-2 rounded-md border bg-muted/30">
                      <p className="text-xs text-muted-foreground">Next in sequence</p>
                      <p className="text-sm font-semibold">{nextSequentialParticipant?.name || "—"}</p>
                    </div>
                  )}
                  {participantMode === "manual" && (
                    <Select
                      value={selectedParticipant?.id || ""}
                      onValueChange={(v) => {
                        const p = categoryParticipants.find((cp) => cp.id === v);
                        setSelectedParticipant(p || null);
                      }}
                    >
                      <SelectTrigger className="flex-1">
                        <SelectValue placeholder="Select participant..." />
                      </SelectTrigger>
                      <SelectContent>
                        {categoryParticipants.map((p) => (
                          <SelectItem key={p.id} value={p.id}>
                            {p.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  )}
                  {participantMode === "random" && (
                    <Button
                      className="flex-1"
                      onClick={handleRandomizeParticipant}
                      disabled={isRandomizingParticipant || categoryParticipants.length === 0}
                    >
                      <Shuffle className="h-4 w-4 mr-2" />
                      Randomize Participant
                    </Button>
                  )}
                  <Button
                    className="flex-1"
                    onClick={handleRandomizePrompt}
                    disabled={isRandomizingPrompt}
                  >
                    <Shuffle className="h-4 w-4 mr-2" />
                    Randomize Prompt
                  </Button>
                </div>
              </div>
            )}

            {/* Selection Cards */}
            <div className="grid grid-cols-2 gap-4">
              {/* Participant Card */}
              <Card
                className={cn(
                  "transition-all duration-300",
                  selectedParticipant && !isRandomizingParticipant && "border-primary border-2 shadow-[var(--shadow-elegant)]",
                  isRandomizingParticipant && "animate-pulse"
                )}
                style={isRandomizingParticipant ? { animation: "flip-card 0.3s ease-in-out" } : undefined}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Participant
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center text-center pb-6">
                  <Avatar className="h-20 w-20 mb-3">
                    {displayParticipant?.photo_url && (
                      <AvatarImage src={displayParticipant.photo_url} alt={displayParticipant.name} />
                    )}
                    <AvatarFallback className="text-2xl bg-primary/10 text-primary">
                      {displayParticipant ? displayParticipant.name.charAt(0).toUpperCase() : (
                        <User className="h-8 w-8 text-muted-foreground" />
                      )}
                    </AvatarFallback>
                  </Avatar>
                  <p className="font-semibold text-lg">
                    {displayParticipant?.name || "—"}
                  </p>
                  {displayParticipant && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Age: {displayParticipant.age}
                    </p>
                  )}
                </CardContent>
              </Card>

              {/* Prompt Card */}
              <Card
                className={cn(
                  "transition-all duration-300",
                  selectedSurah && !isRandomizingPrompt && "border-primary border-2 shadow-[var(--shadow-elegant)]",
                  isRandomizingPrompt && "animate-pulse"
                )}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Chapter – Surah – Verse
                  </CardTitle>
                </CardHeader>
                <CardContent className="flex flex-col items-center text-center pb-6">
                  <div className="h-20 flex items-center justify-center mb-3">
                    <p className="quran-text text-4xl text-primary" dir="rtl">
                      {isRandomizingPrompt
                        ? displaySurah?.arabicName || "—"
                        : selectedSurah?.arabicName || "—"}
                    </p>
                  </div>
                  <p className="font-semibold text-lg">
                    {isRandomizingPrompt
                      ? displaySurah?.name || "—"
                      : selectedSurah?.name || "—"}
                  </p>
                  {selectedSurah && !isRandomizingPrompt && (
                    <p className="text-sm text-muted-foreground mt-1">
                      Verses {selectedSurah.startVerse}–{selectedSurah.endVerse}
                    </p>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Start Recitation CTA */}
            <Button
              size="lg"
              className="w-full h-14 text-lg font-semibold"
              disabled={!selectedParticipant || !selectedSurah}
              onClick={handleStartRecitation}
            >
              <Play className="h-5 w-5 mr-2" />
              START RECITATION
            </Button>
          </div>

          {/* Right Column */}
          <div className="lg:col-span-3">
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-sm font-semibold uppercase tracking-wide flex items-center gap-2">
                  <Trophy className="h-4 w-4" /> Leaderboard
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="max-h-[400px]">
                  {leaderboard.map((entry, idx) => {
                    const isActive = selectedParticipant?.id === entry.participant.id;
                    const rankIcon = idx === 0 ? (
                      <Trophy className="h-4 w-4 text-secondary" />
                    ) : idx === 1 ? (
                      <Medal className="h-4 w-4 text-muted-foreground" />
                    ) : idx === 2 ? (
                      <Award className="h-4 w-4 text-secondary" />
                    ) : (
                      <span className="text-xs font-medium text-muted-foreground w-4 text-center">
                        {idx + 1}
                      </span>
                    );

                    return (
                      <div
                        key={entry.participant.id}
                        className={cn(
                          "flex items-center gap-3 p-2 rounded-lg transition-colors",
                          isActive && "bg-primary/10"
                        )}
                      >
                        <div className="w-5 flex justify-center">{rankIcon}</div>
                        <p className="text-sm font-medium flex-1 truncate">
                          {entry.participant.name}
                        </p>
                        <span className="text-xs text-muted-foreground">
                          {entry.points.toFixed(1)} Pts
                        </span>
                      </div>
                    );
                  })}
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
