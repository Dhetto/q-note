import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { progressService } from "@/services/progressService";

export interface ReadingProgress {
  id: string;
  user_id: string;
  student_id: string | null;
  teacher_id: string | null;
  book_id: string | null;
  practice_date: string;
  last_chapter_read: string | null;
  last_page_read: number | null;
  remarks: string | null;
  created_at: string;
  updated_at: string;
}

export const useReadingProgress = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: progressEntries = [], isLoading } = useQuery({
    queryKey: ["reading-progress"],
    queryFn: async () => {
      const { data, error } = await progressService.listReadingProgress();

      if (error) throw error;
      return data as ReadingProgress[];
    },
  });

  const createProgressMutation = useMutation({
    mutationFn: async (progress: Omit<ReadingProgress, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const { data, error } = await progressService.createReadingProgress(progress);

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reading-progress"] });
      toast({
        title: "Reading progress saved",
        description: "Reading progress has been saved successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateProgressMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<ReadingProgress> & { id: string }) => {
      const { data, error } = await progressService.updateReadingProgress(id, updates);

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reading-progress"] });
      toast({
        title: "Reading progress updated",
        description: "Reading progress has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteProgressMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await progressService.deleteReadingProgress(id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["reading-progress"] });
      toast({
        title: "Reading progress deleted",
        description: "Reading progress has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    progressEntries,
    isLoading,
    createProgress: createProgressMutation.mutateAsync,
    updateProgress: updateProgressMutation.mutateAsync,
    deleteProgress: deleteProgressMutation.mutateAsync,
  };
};
