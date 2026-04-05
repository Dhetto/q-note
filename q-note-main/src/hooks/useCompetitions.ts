import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import type { Tables, TablesInsert, TablesUpdate } from "@/integrations/supabase/types";
import { competitionService } from "@/services/competitionService";

export type Competition = Tables<"competitions">;
export type CompetitionInsert = TablesInsert<"competitions">;
export type CompetitionUpdate = TablesUpdate<"competitions">;

export const useCompetitions = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: competitions = [], isLoading } = useQuery({
    queryKey: ["competitions"],
    queryFn: async () => {
      const { data, error } = await competitionService.listCompetitions();
      if (error) throw error;
      return data;
    },
  });

  const createCompetition = useMutation({
    mutationFn: async (comp: Omit<CompetitionInsert, "user_id">) => {
      return competitionService.createCompetition(comp);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      toast({ title: "Competition created" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const updateCompetition = useMutation({
    mutationFn: async ({ id, ...updates }: CompetitionUpdate & { id: string }) => {
      const { data, error } = await competitionService.updateCompetition(id, updates);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      toast({ title: "Competition updated" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const deleteCompetition = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await competitionService.deleteCompetition(id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["competitions"] });
      toast({ title: "Competition deleted" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  return {
    competitions,
    isLoading,
    createCompetition: createCompetition.mutateAsync,
    updateCompetition: updateCompetition.mutateAsync,
    deleteCompetition: deleteCompetition.mutateAsync,
  };
};
