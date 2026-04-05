import { useState, useCallback, useMemo } from "react";
import { useCompetitionDetail, useRoundDetail } from "@/hooks/useCompetitionDetail";
import { useCompetitions } from "@/hooks/useCompetitions";
import { surahs } from "@/data/surahs";

export function useLiveCompetition(competitionId: string) {
  const detail = useCompetitionDetail(competitionId);
  const { updateCompetition } = useCompetitions();
  const { competition, rounds, participants, categories } = detail;

  // Category-first selection
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [activeRoundId, setActiveRoundId] = useState<string | null>(null);

  // Auto-select first live category or first category
  const currentCategory = useMemo(() => {
    if (activeCategoryId) return categories.find((c) => c.id === activeCategoryId) || null;
    const liveCategory = categories.find((c) => (c as any).status === "live");
    return liveCategory || categories[0] || null;
  }, [categories, activeCategoryId]);

  // Scoped rounds and participants for the selected category
  const categoryRounds = useMemo(() => {
    if (!currentCategory) return [];
    return rounds.filter((r) => r.category_id === currentCategory.id);
  }, [rounds, currentCategory]);

  const categoryParticipants = useMemo(() => {
    if (!currentCategory) return [];
    return participants.filter((p) => p.category_id === currentCategory.id);
  }, [participants, currentCategory]);

  // Auto-select first live round within category, or first round
  const currentRound = useMemo(() => {
    if (activeRoundId) return categoryRounds.find((r) => r.id === activeRoundId) || null;
    return categoryRounds.find((r) => r.status === "live") || categoryRounds[0] || null;
  }, [categoryRounds, activeRoundId]);

  const roundDetail = useRoundDetail(currentRound?.id || "");
  const { prompts, criteria, scores } = roundDetail;

  const [activePromptIndex, setActivePromptIndex] = useState(0);
  const currentPrompt = prompts[activePromptIndex] || null;
  const promptParticipants = (currentPrompt as any)?.prompt_participants || [];

  const [activeParticipantIndex, setActiveParticipantIndex] = useState(0);
  const currentParticipant = useMemo(() => {
    const pp = promptParticipants[activeParticipantIndex];
    return pp?.participant || null;
  }, [promptParticipants, activeParticipantIndex]);

  const currentSurah = useMemo(() => {
    if (!currentPrompt?.surah_number) return null;
    return surahs.find((s) => s.number === currentPrompt.surah_number) || null;
  }, [currentPrompt]);

  // --- Actions ---
  const startCompetition = useCallback(async () => {
    if (competition) await updateCompetition({ id: competition.id, status: "live" });
  }, [competition, updateCompetition]);

  const endCompetition = useCallback(async () => {
    if (competition) await updateCompetition({ id: competition.id, status: "completed" });
  }, [competition, updateCompetition]);

  const startRound = useCallback(async () => {
    if (currentRound) await detail.updateRound({ id: currentRound.id, status: "live" });
  }, [currentRound, detail]);

  const endRound = useCallback(async () => {
    if (currentRound) await detail.updateRound({ id: currentRound.id, status: "completed" });
  }, [currentRound, detail]);

  const selectCategory = useCallback((categoryId: string) => {
    setActiveCategoryId(categoryId);
    setActiveRoundId(null);
    setActivePromptIndex(0);
    setActiveParticipantIndex(0);
  }, []);

  const nextPrompt = useCallback(() => {
    if (activePromptIndex < prompts.length - 1) {
      setActivePromptIndex((i) => i + 1);
      setActiveParticipantIndex(0);
    }
  }, [activePromptIndex, prompts.length]);

  const prevPrompt = useCallback(() => {
    if (activePromptIndex > 0) {
      setActivePromptIndex((i) => i - 1);
      setActiveParticipantIndex(0);
    }
  }, [activePromptIndex]);

  const nextParticipant = useCallback(() => {
    if (activeParticipantIndex < promptParticipants.length - 1) {
      setActiveParticipantIndex((i) => i + 1);
    }
  }, [activeParticipantIndex, promptParticipants.length]);

  const prevParticipant = useCallback(() => {
    if (activeParticipantIndex > 0) {
      setActiveParticipantIndex((i) => i - 1);
    }
  }, [activeParticipantIndex]);

  const randomizeSurah = useCallback(async () => {
    if (!currentPrompt) return;
    const config = (currentCategory as any)?.config || {};
    const start = config.surah_start || 1;
    const end = config.surah_end || 114;
    const verseCount = config.verses_per_prompt || 3;
    const eligible = surahs.filter(s => s.number >= start && s.number <= end);
    if (eligible.length === 0) return;
    const surah = eligible[Math.floor(Math.random() * eligible.length)];
    const maxStart = Math.max(1, surah.numberOfAyahs - verseCount + 1);
    const startVerse = Math.floor(Math.random() * maxStart) + 1;
    const endVerse = Math.min(surah.numberOfAyahs, startVerse + verseCount - 1);
    await roundDetail.updatePrompt({
      id: currentPrompt.id,
      surah_number: surah.number,
      start_verse: startVerse,
      end_verse: endVerse,
    });
  }, [currentPrompt, currentCategory, roundDetail]);

  const randomizeParticipant = useCallback(async () => {
    if (!currentPrompt || categoryParticipants.length === 0) return;
    const unassigned = categoryParticipants.filter(
      (p) => !promptParticipants.some((pp: any) => pp.participant_id === p.id)
    );
    const pool = unassigned.length > 0 ? unassigned : categoryParticipants;
    const random = pool[Math.floor(Math.random() * pool.length)];
    await roundDetail.assignParticipant({ promptId: currentPrompt.id, participantId: random.id });
  }, [currentPrompt, categoryParticipants, promptParticipants, roundDetail]);

  return {
    competition,
    rounds: categoryRounds,
    allRounds: rounds,
    participants: categoryParticipants,
    allParticipants: participants,
    categories,
    currentCategory,
    currentRound,
    currentPrompt,
    currentSurah,
    currentParticipant,
    promptParticipants,
    prompts,
    criteria,
    scores,
    activePromptIndex,
    activeParticipantIndex,
    activeCategoryId,
    activeRoundId,
    selectCategory,
    setActiveRoundId,
    setActivePromptIndex,
    setActiveParticipantIndex,
    // Actions
    startCompetition,
    endCompetition,
    startRound,
    endRound,
    nextPrompt,
    prevPrompt,
    nextParticipant,
    prevParticipant,
    randomizeSurah,
    randomizeParticipant,
    // Pass-through
    detail,
    roundDetail,
  };
}
