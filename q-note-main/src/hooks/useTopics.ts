import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { topicService, type TopicInput, type TopicRecord } from "@/services/topicService";

export type { TopicInput };

export function useTopics() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["topics"],
    queryFn: async () => {
      const result = await topicService.listTopics();
      if (!result.success || !result.data) {
        throw new Error(result.error || "Unable to load topics.");
      }

      return result.data;
    },
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["topics"] });
    await queryClient.invalidateQueries({ queryKey: ["curriculum"] });
  };

  const expectSuccess = <T extends { success: boolean; error: string | null }>(result: T) => {
    if (!result.success) {
      throw new Error(result.error || "Request failed.");
    }

    return result;
  };

  const createTopic = useMutation({
    mutationFn: async (payload: TopicInput) => expectSuccess(await topicService.createTopic(payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Topic created" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to create topic", description: error.message, variant: "destructive" });
    },
  });

  const updateTopic = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & TopicInput) =>
      expectSuccess(await topicService.updateTopic(id, payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Topic updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to update topic", description: error.message, variant: "destructive" });
    },
  });

  const deleteTopic = useMutation({
    mutationFn: async (id: string) => expectSuccess(await topicService.deleteTopic(id)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Topic deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to delete topic", description: error.message, variant: "destructive" });
    },
  });

  return {
    topics: query.data ?? [],
    isLoading: query.isLoading,
    createTopic: createTopic.mutateAsync,
    updateTopic: updateTopic.mutateAsync,
    deleteTopic: deleteTopic.mutateAsync,
  };
}

export function useStudentTopics(studentId: string | null) {
  return useQuery({
    queryKey: ["student-topics", studentId],
    queryFn: async () => {
      if (!studentId) return [];
      const result = await topicService.getStudentTopics(studentId);
      if (!result.success || !result.data) {
        throw new Error(result.error || "Unable to load topics.");
      }

      return result.data;
    },
    enabled: !!studentId,
  });
}

export function useTopicRelatedCorrections(studentId: string | null, moduleId: string | null, category: string | null) {
  return useQuery({
    queryKey: ["topic-related-corrections", studentId, moduleId, category],
    queryFn: async () => {
      if (!studentId || !moduleId) return [];
      const result = await topicService.getTopicRelatedCorrections(studentId, moduleId, category);
      if (!result.success || !result.data) {
        throw new Error(result.error || "Unable to load related corrections.");
      }

      return result.data;
    },
    enabled: !!studentId && !!moduleId,
  });
}
