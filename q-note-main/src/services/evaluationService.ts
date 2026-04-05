import { surahs } from "@/data/surahs";
import { successResponse } from "@/services/serviceResponse";

type CompetitionParticipantLike = {
  id: string;
  name: string;
  age?: number | null;
  category_id?: string | null;
};

type CompetitionPromptLike = {
  id: string;
  status?: string | null;
  surah_number?: number | null;
  prompt_participants?: Array<{ participant_id: string; participant?: CompetitionParticipantLike | null }>;
};

type CriterionLike = {
  id: string;
  weight_percentage: number | string;
};

type ScoreLike = {
  prompt_id: string;
  participant_id: string;
  criterion_id: string;
  score: number | string;
};

export const evaluationService = {
  getRoundControlState(params: {
    categoryParticipants: CompetitionParticipantLike[];
    prompts: CompetitionPromptLike[];
    round: { prompts_per_participant?: number | null; verses_per_prompt?: number | null } | null | undefined;
    category: { config?: Record<string, unknown> | null } | null | undefined;
    scores: ScoreLike[];
    criteria: CriterionLike[];
    categoryLevelCriteria: CriterionLike[];
    competitionCriteria: CriterionLike[];
  }) {
    const {
      categoryParticipants,
      prompts,
      round,
      category,
      scores,
      criteria,
      categoryLevelCriteria,
      competitionCriteria,
    } = params;

    const completedPrompts = prompts.filter((prompt) => prompt.status === "completed");
    const totalCycles = round?.prompts_per_participant || 1;
    const maxPrompts = categoryParticipants.length * totalCycles;
    const totalPrompts = maxPrompts;
    const isRoundComplete = prompts.length >= maxPrompts;
    const currentCycle = categoryParticipants.length > 0
      ? Math.min(Math.floor(prompts.length / categoryParticipants.length) + 1, totalCycles)
      : 1;

    const nextSequentialParticipant = categoryParticipants.length > 0
      ? categoryParticipants[prompts.length % categoryParticipants.length] || null
      : null;

    const config = category?.config || {};
    const categoryConfig = {
      surahStart: Number(config.surah_start || 1),
      surahEnd: Number(config.surah_end || 114),
      versesPerPrompt: Number(round?.verses_per_prompt || config.verses_per_prompt || 3),
      promptsPerParticipant: totalCycles,
    };

    const eligibleSurahs = surahs.filter(
      (surah) => surah.number >= categoryConfig.surahStart && surah.number <= categoryConfig.surahEnd,
    );

    const effectiveCriteria = criteria.length > 0
      ? criteria
      : categoryLevelCriteria.length > 0
        ? categoryLevelCriteria
        : competitionCriteria;

    const groupedScores = new Map<string, number[]>();

    for (const score of scores) {
      const key = `${score.prompt_id}:${score.participant_id}:${score.criterion_id}`;
      const values = groupedScores.get(key) || [];
      values.push(Number(score.score));
      groupedScores.set(key, values);
    }

    const promptParticipantScores = new Map<string, number>();

    for (const prompt of completedPrompts) {
      const promptParticipants = prompt.prompt_participants || [];

      for (const promptParticipant of promptParticipants) {
        let weightedTotal = 0;

        for (const criterion of effectiveCriteria) {
          const key = `${prompt.id}:${promptParticipant.participant_id}:${criterion.id}`;
          const criterionScores = groupedScores.get(key) || [];
          if (criterionScores.length === 0) continue;

          const averageScore = criterionScores.reduce((sum, value) => sum + value, 0) / criterionScores.length;
          weightedTotal += (averageScore * Number(criterion.weight_percentage)) / 100;
        }

        promptParticipantScores.set(`${prompt.id}:${promptParticipant.participant_id}`, weightedTotal);
      }
    }

    const totals = new Map<string, number>();

    for (const prompt of completedPrompts) {
      const promptParticipants = prompt.prompt_participants || [];

      for (const promptParticipant of promptParticipants) {
        const key = `${prompt.id}:${promptParticipant.participant_id}`;
        const weightedScore = promptParticipantScores.get(key) || 0;
        totals.set(
          promptParticipant.participant_id,
          (totals.get(promptParticipant.participant_id) || 0) + weightedScore,
        );
      }
    }

    const leaderboard = categoryParticipants
      .map((participant) => ({
        participant,
        points: totals.get(participant.id) || 0,
      }))
      .sort((a, b) => b.points - a.points || a.participant.name.localeCompare(b.participant.name));

    const promptProgress = totalPrompts > 0 ? (completedPrompts.length / totalPrompts) * 100 : 0;

    return successResponse({
      completedPrompts,
      totalCycles,
      maxPrompts,
      totalPrompts,
      isRoundComplete,
      currentCycle,
      nextSequentialParticipant,
      categoryConfig,
      eligibleSurahs,
      effectiveCriteria,
      promptParticipantScores,
      leaderboard,
      promptProgress,
    });
  },
};
