import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { authService } from "@/services/authService";
import { competitionService } from "@/services/competitionService";

export type CompetitionCategory = Tables<"competition_categories"> & { status: string };
export type CompetitionParticipant = Tables<"competition_participants">;
export type CompetitionRound = Tables<"competition_rounds">;
export type AssessmentCriterion = Tables<"round_assessment_criteria">;
export type CompetitionPrompt = Tables<"competition_prompts">;
export type PromptScore = Tables<"prompt_scores">;
export type CompetitionMember = Tables<"competition_members">;

export const useCompetitionDetail = (competitionId: string) => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = (sub: string) => ["competition", competitionId, sub];

  // Competition
  const { data: competition } = useQuery({
    queryKey: ["competition", competitionId],
    queryFn: async () => {
      const { data, error } = await competitionService.getCompetition(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  // Categories
  const { data: categories = [] } = useQuery({
    queryKey: key("categories"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionCategories(competitionId);
      if (error) throw error;
      return data as CompetitionCategory[];
    },
    enabled: !!competitionId,
  });

  // Participants
  const { data: participants = [] } = useQuery({
    queryKey: key("participants"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionParticipants(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  // Rounds
  const { data: rounds = [] } = useQuery({
    queryKey: key("rounds"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionRounds(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  // Members
  const { data: members = [] } = useQuery({
    queryKey: key("members"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionMembers(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  // Competition-level assessment criteria
  const { data: competitionCriteria = [] } = useQuery({
    queryKey: key("competition-criteria"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionAssessmentCriteria(competitionId);
      if (error) throw error;
      return data;
    },
    enabled: !!competitionId,
  });

  // Category-level assessment criteria
  const { data: categoryCriteria = [] } = useQuery({
    queryKey: key("category-criteria"),
    queryFn: async () => {
      const categoryIds = categories.map(c => c.id);
      if (categoryIds.length === 0) return [];
      const { data, error } = await competitionService.listCategoryAssessmentCriteria(categoryIds);
      if (error) throw error;
      return data;
    },
    enabled: categories.length > 0,
  });

  // --- Mutations ---
  const invalidate = (sub: string) => qc.invalidateQueries({ queryKey: key(sub) });

  // Categories
  const addCategory = useMutation({
    mutationFn: async (cat: Omit<TablesInsert<"competition_categories">, "competition_id">) => {
      const { data, error } = await competitionService.insertCompetitionRecord("competition_categories", { ...cat, competition_id: competitionId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidate("categories"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateCategory = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"competition_categories"> & { id: string } & { status?: string }) => {
      const { error } = await competitionService.updateCompetitionRecord("competition_categories", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("categories"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteCategory = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_categories", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("categories"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Participants
  const addParticipant = useMutation({
    mutationFn: async (p: Omit<TablesInsert<"competition_participants">, "competition_id">) => {
      const { data, error } = await competitionService.insertCompetitionRecord("competition_participants", { ...p, competition_id: competitionId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidate("participants"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateParticipant = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"competition_participants"> & { id: string }) => {
      const { error } = await competitionService.updateCompetitionRecord("competition_participants", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("participants"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteParticipant = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_participants", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("participants"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Rounds - now with per-category round numbering
  const addRound = useMutation({
    mutationFn: async (r: Omit<TablesInsert<"competition_rounds">, "competition_id"> & { category_id: string }) => {
      const nextRoundNumberResult = competitionService.getNextRoundNumberForCategory(rounds, r.category_id);
      const nextNumber = nextRoundNumberResult.data || 1;
      const { data, error } = await competitionService.insertCompetitionRecord("competition_rounds", { ...r, competition_id: competitionId, round_number: nextNumber });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidate("rounds"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateRound = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"competition_rounds"> & { id: string }) => {
      const { error } = await competitionService.updateCompetitionRecord("competition_rounds", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("rounds"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteRound = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_rounds", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("rounds"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Members
  const addMember = useMutation({
    mutationFn: async (m: Omit<TablesInsert<"competition_members">, "competition_id">) => {
      const { data, error } = await competitionService.insertCompetitionRecord("competition_members", { ...m, competition_id: competitionId });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidate("members"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteMember = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_members", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("members"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Competition-level criteria mutations
  const addCompetitionCriterion = useMutation({
    mutationFn: async (c: { name: string; weight_percentage: number }) => {
      const nextOrder = competitionService.getNextSortOrder(competitionCriteria).data || 0;
      const { error } = await competitionService.insertCompetitionRecord("competition_assessment_criteria", { ...c, competition_id: competitionId, sort_order: nextOrder });
      if (error) throw error;
    },
    onSuccess: () => invalidate("competition-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateCompetitionCriterion = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; weight_percentage?: number }) => {
      const { error } = await competitionService.updateCompetitionRecord("competition_assessment_criteria", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("competition-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteCompetitionCriterion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_assessment_criteria", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("competition-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Category-level criteria mutations
  const addCategoryCriterion = useMutation({
    mutationFn: async ({ categoryId, ...c }: { categoryId: string; name: string; weight_percentage: number }) => {
      const catCriteria = competitionService.getCriteriaForCategory(categoryCriteria, categoryId).data || [];
      const nextOrder = competitionService.getNextSortOrder(catCriteria).data || 0;
      const { error } = await competitionService.insertCompetitionRecord("category_assessment_criteria", { ...c, category_id: categoryId, sort_order: nextOrder });
      if (error) throw error;
    },
    onSuccess: () => invalidate("category-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updateCategoryCriterion = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; weight_percentage?: number }) => {
      const { error } = await competitionService.updateCompetitionRecord("category_assessment_criteria", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("category-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteCategoryCriterion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("category_assessment_criteria", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("category-criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  // Helper: get rounds for a specific category
  const getRoundsForCategory = (categoryId: string) =>
    competitionService.getRoundsForCategory(rounds, categoryId).data || [];

  // Helper: get participants for a specific category
  const getParticipantsForCategory = (categoryId: string) =>
    competitionService.getParticipantsForCategory(participants, categoryId).data || [];

  // Helper: get category criteria for a specific category
  const getCriteriaForCategory = (categoryId: string) =>
    competitionService.getCriteriaForCategory(categoryCriteria, categoryId).data || [];

  return {
    competition,
    categories,
    participants,
    rounds,
    members,
    competitionCriteria,
    categoryCriteria,
    getRoundsForCategory,
    getParticipantsForCategory,
    getCriteriaForCategory,
    addCategory: addCategory.mutateAsync,
    updateCategory: updateCategory.mutateAsync,
    deleteCategory: deleteCategory.mutateAsync,
    addParticipant: addParticipant.mutateAsync,
    updateParticipant: updateParticipant.mutateAsync,
    deleteParticipant: deleteParticipant.mutateAsync,
    addRound: addRound.mutateAsync,
    updateRound: updateRound.mutateAsync,
    deleteRound: deleteRound.mutateAsync,
    addMember: addMember.mutateAsync,
    deleteMember: deleteMember.mutateAsync,
    addCompetitionCriterion: addCompetitionCriterion.mutateAsync,
    updateCompetitionCriterion: updateCompetitionCriterion.mutateAsync,
    deleteCompetitionCriterion: deleteCompetitionCriterion.mutateAsync,
    addCategoryCriterion: addCategoryCriterion.mutateAsync,
    updateCategoryCriterion: updateCategoryCriterion.mutateAsync,
    deleteCategoryCriterion: deleteCategoryCriterion.mutateAsync,
  };
};

// Separate hook for round-level data (criteria, prompts, scores)
export const useRoundDetail = (roundId: string) => {
  const { toast } = useToast();
  const qc = useQueryClient();
  const key = (sub: string) => ["round", roundId, sub];

  const { data: criteria = [] } = useQuery({
    queryKey: key("criteria"),
    queryFn: async () => {
      const { data, error } = await competitionService.listRoundCriteria(roundId);
      if (error) throw error;
      return data;
    },
    enabled: !!roundId,
  });

  const { data: prompts = [] } = useQuery({
    queryKey: key("prompts"),
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionPromptsWithParticipants(roundId);
      if (error) throw error;
      return data;
    },
    enabled: !!roundId,
  });

  const promptIds = prompts.map((p) => p.id);

  const { data: scores = [] } = useQuery({
    queryKey: [...key("scores"), promptIds],
    queryFn: async () => {
      if (promptIds.length === 0) return [];
      const { data, error } = await competitionService.listPromptScores(promptIds);
      if (error) throw error;
      return data;
    },
    enabled: promptIds.length > 0,
    refetchInterval: 5000,
  });

  const invalidate = (sub: string) => qc.invalidateQueries({ queryKey: key(sub) });

  const updateCriterion = useMutation({
    mutationFn: async ({ id, ...updates }: { id: string; name?: string; weight_percentage?: number }) => {
      const { error } = await competitionService.updateCompetitionRecord("round_assessment_criteria", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const addCriterion = useMutation({
    mutationFn: async (c: { name: string; weight_percentage: number }) => {
      const nextOrder = competitionService.getNextSortOrder(criteria).data || 0;
      const { error } = await competitionService.insertCompetitionRecord("round_assessment_criteria", { ...c, round_id: roundId, sort_order: nextOrder });
      if (error) throw error;
    },
    onSuccess: () => invalidate("criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deleteCriterion = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("round_assessment_criteria", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("criteria"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const addPrompt = useMutation({
    mutationFn: async (p: Omit<TablesInsert<"competition_prompts">, "round_id">) => {
      const nextNum = (competitionService.getNextSortOrder(prompts).data || 0) + 1;
      const { data, error } = await competitionService.insertCompetitionRecord("competition_prompts", { ...p, round_id: roundId, prompt_number: nextNum });
      if (error) throw error;
      return data;
    },
    onSuccess: () => invalidate("prompts"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const updatePrompt = useMutation({
    mutationFn: async ({ id, ...updates }: TablesUpdate<"competition_prompts"> & { id: string }) => {
      const { error } = await competitionService.updateCompetitionRecord("competition_prompts", id, updates);
      if (error) throw error;
    },
    onSuccess: () => invalidate("prompts"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const deletePrompt = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetitionRecord("competition_prompts", id);
      if (error) throw error;
    },
    onSuccess: () => invalidate("prompts"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const assignParticipant = useMutation({
    mutationFn: async ({ promptId, participantId }: { promptId: string; participantId: string }) => {
      const { error } = await competitionService.insertCompetitionRecord("prompt_participants", { prompt_id: promptId, participant_id: participantId });
      if (error) throw error;
    },
    onSuccess: () => invalidate("prompts"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const upsertScore = useMutation({
    mutationFn: async (s: {
      prompt_id: string;
      participant_id: string;
      criterion_id: string;
      score: number;
    }) => {
      const user = await authService.getCurrentUser();
      if (!user.success || !user.data?.user) throw new Error(user.error || "Not authenticated");
      const result = await competitionService.upsertPromptScore(
        { ...s, judge_user_id: user.data.user.id },
      );
      if (!result.success) throw new Error(result.error || "Failed to save score");
    },
    onSuccess: () => invalidate("scores"),
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  const restartRound = useMutation({
    mutationFn: async () => {
      // Delete all scores for prompts in this round
      const promptIds = competitionService.getPromptIds(prompts).data || [];
      if (promptIds.length > 0) {
        const { error: scoreErr } = await competitionService.deletePromptScoresByPromptIds(promptIds);
        if (scoreErr) throw scoreErr;

        // Delete all prompt_participants
        const { error: ppErr } = await competitionService.deletePromptParticipantsByPromptIds(promptIds);
        if (ppErr) throw ppErr;

        // Delete all prompts
        const { error: promptErr } = await competitionService.deleteCompetitionPromptsByIds(promptIds);
        if (promptErr) throw promptErr;
      }
    },
    onSuccess: () => {
      invalidate("prompts");
      invalidate("scores");
      toast({ title: "Round restarted", description: "All prompts and scores have been cleared." });
    },
    onError: (e: Error) => toast({ title: "Error", description: e.message, variant: "destructive" }),
  });

  return {
    criteria,
    prompts,
    scores,
    updateCriterion: updateCriterion.mutateAsync,
    addCriterion: addCriterion.mutateAsync,
    deleteCriterion: deleteCriterion.mutateAsync,
    addPrompt: addPrompt.mutateAsync,
    updatePrompt: updatePrompt.mutateAsync,
    deletePrompt: deletePrompt.mutateAsync,
    assignParticipant: assignParticipant.mutateAsync,
    upsertScore: upsertScore.mutateAsync,
    restartRound: restartRound.mutateAsync,
  };
};
