import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { competitionService } from "@/services/competitionService";

export interface CompetitionJudge {
  id: string;
  competition_id: string;
  username: string;
  display_name: string | null;
  created_at: string;
}

export function useCompetitionJudges(competitionId: string) {
  const queryClient = useQueryClient();
  const queryKey = ["competition-judges", competitionId];

  const { data: judges = [], isLoading } = useQuery({
    queryKey,
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitionJudges(competitionId);
      if (error) throw error;
      return data as CompetitionJudge[];
    },
    enabled: !!competitionId,
  });

  const addJudge = useMutation({
    mutationFn: async (params: { username: string; password: string; display_name?: string }) => {
      const { data, error } = await competitionService.createCompetitionJudge(
        competitionId,
        params.username,
        params.password,
        params.display_name,
      );
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success("Judge account created");
    },
    onError: (err: Error) => {
      if (err.message.includes("duplicate") || err.message.includes("unique")) {
        toast.error("Username already exists for this competition");
      } else {
        toast.error("Failed to create judge: " + err.message);
      }
    },
  });

  const updateJudge = useMutation({
    mutationFn: async (params: { judgeId: string; username: string; display_name?: string; password?: string }) => {
      const { error } = await competitionService.updateCompetitionJudge(
        params.judgeId,
        params.username,
        params.display_name,
        params.password,
      );
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success("Judge updated");
    },
    onError: (err: Error) => {
      if (err.message.includes("duplicate") || err.message.includes("unique")) {
        toast.error("Username already exists for this competition");
      } else {
        toast.error("Failed to update judge: " + err.message);
      }
    },
  });

  const deleteJudge = useMutation({
    mutationFn: async (judgeId: string) => {
      const { error } = await competitionService.deleteCompetitionJudge(judgeId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
      toast.success("Judge removed");
    },
    onError: (err: Error) => {
      toast.error("Failed to remove judge: " + err.message);
    },
  });

  return {
    judges,
    isLoading,
    addJudge: addJudge.mutateAsync,
    updateJudge: updateJudge.mutateAsync,
    deleteJudge: deleteJudge.mutateAsync,
  };
}
