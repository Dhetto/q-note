import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { judgeService } from "@/services/judgeService";

export function useJudgeData(competitionId: string) {
  const judgeId = sessionStorage.getItem("judge_id");

  const { data, isLoading } = useQuery({
    queryKey: ["judge-competition", competitionId],
    queryFn: async () => {
      const { data, error } = await judgeService.getJudgeCompetitionData(judgeId!);
      if (error) throw error;
      return typeof data === "string" ? JSON.parse(data) : data;
    },
    enabled: !!judgeId && !!competitionId,
    refetchInterval: 5000,
  });

  return {
    competition: data?.competition || null,
    categories: data?.categories || [],
    rounds: data?.rounds || [],
    participants: data?.participants || [],
    competitionCriteria: data?.competition_criteria || [],
    categoryCriteria: data?.category_criteria || [],
    isLoading,
    getRoundsForCategory: (categoryId: string) =>
      (data?.rounds || []).filter((r: any) => r.category_id === categoryId),
    getParticipantsForCategory: (categoryId: string) =>
      (data?.participants || []).filter((p: any) => p.category_id === categoryId),
  };
}

export function useJudgeRoundData(roundId: string) {
  const judgeId = sessionStorage.getItem("judge_id");
  const { toast } = useToast();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["judge-round", roundId],
    queryFn: async () => {
      const { data, error } = await judgeService.getJudgeRoundData(judgeId!, roundId);
      if (error) throw error;
      return typeof data === "string" ? JSON.parse(data) : data;
    },
    enabled: !!judgeId && !!roundId,
    refetchInterval: 3000,
  });

  const submitScore = async (params: {
    prompt_id: string;
    participant_id: string;
    criterion_id: string;
    score: number;
  }) => {
    const { error } = await judgeService.submitJudgeScore(
      judgeId!,
      params.prompt_id,
      params.participant_id,
      params.criterion_id,
      params.score,
    );
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      qc.invalidateQueries({ queryKey: ["judge-round", roundId] });
    }
  };

  // Resolve effective criteria: round > category > competition
  const roundCriteria = data?.criteria || [];
  const categoryCriteria = data?.category_criteria || [];
  const competitionCriteria = data?.competition_criteria || [];
  const effectiveCriteria = roundCriteria.length > 0
    ? roundCriteria
    : categoryCriteria.length > 0
      ? categoryCriteria
      : competitionCriteria;

  return {
    round: data?.round || null,
    criteria: effectiveCriteria,
    prompts: data?.prompts || [],
    scores: data?.scores || [],
    isLoading,
    submitScore,
  };
}
