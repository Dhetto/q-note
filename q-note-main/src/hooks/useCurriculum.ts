import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import {
  curriculumService,
  type CurriculumPayload,
  type LevelRecord,
  type ModuleRecord,
  type ProgramRecord,
  type SubTopicRecord,
  type TopicRecord,
} from "@/services/curriculumService";

export function useCurriculum() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const query = useQuery({
    queryKey: ["curriculum"],
    queryFn: async () => {
      const result = await curriculumService.getCurriculum();
      if (!result.success || !result.data) {
        throw new Error(result.error || "Unable to load curriculum.");
      }

      return result.data satisfies CurriculumPayload;
    },
  });

  const invalidate = async () => {
    await queryClient.invalidateQueries({ queryKey: ["curriculum"] });
    await queryClient.invalidateQueries({ queryKey: ["topics"] });
  };

  const expectSuccess = <T extends { success: boolean; error: string | null }>(result: T) => {
    if (!result.success) {
      throw new Error(result.error || "Request failed.");
    }

    return result;
  };

  const createProgram = useMutation({
    mutationFn: async (payload: Pick<ProgramRecord, "name_id" | "name_en" | "level">) =>
      expectSuccess(await curriculumService.createProgram(payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Program created" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to create program", description: error.message, variant: "destructive" });
    },
  });

  const updateProgram = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Pick<ProgramRecord, "name_id" | "name_en" | "level">) =>
      expectSuccess(await curriculumService.updateProgram(id, payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Program updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to update program", description: error.message, variant: "destructive" });
    },
  });

  const deleteProgram = useMutation({
    mutationFn: async (id: string) => expectSuccess(await curriculumService.deleteProgram(id)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Program deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to delete program", description: error.message, variant: "destructive" });
    },
  });

  const createLevel = useMutation({
    mutationFn: async (payload: Pick<LevelRecord, "level_code" | "order_index" | "program_id">) =>
      expectSuccess(await curriculumService.createLevel(payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Level created" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to create level", description: error.message, variant: "destructive" });
    },
  });

  const updateLevel = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Pick<LevelRecord, "level_code" | "order_index" | "program_id">) =>
      expectSuccess(await curriculumService.updateLevel(id, payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Level updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to update level", description: error.message, variant: "destructive" });
    },
  });

  const deleteLevel = useMutation({
    mutationFn: async (id: string) => expectSuccess(await curriculumService.deleteLevel(id)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Level deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to delete level", description: error.message, variant: "destructive" });
    },
  });

  const createModule = useMutation({
    mutationFn: async (payload: Pick<ModuleRecord, "name_id" | "name_en" | "alias" | "program_id" | "level">) =>
      expectSuccess(await curriculumService.createModule(payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Module created" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to create module", description: error.message, variant: "destructive" });
    },
  });

  const updateModule = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Pick<ModuleRecord, "name_id" | "name_en" | "alias" | "program_id" | "level">) =>
      expectSuccess(await curriculumService.updateModule(id, payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Module updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to update module", description: error.message, variant: "destructive" });
    },
  });

  const deleteModule = useMutation({
    mutationFn: async (id: string) => expectSuccess(await curriculumService.deleteModule(id)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Module deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to delete module", description: error.message, variant: "destructive" });
    },
  });

  const createSubTopic = useMutation({
    mutationFn: async (payload: Pick<SubTopicRecord, "key" | "name_id" | "name_en" | "name_ar" | "alias" | "order_index" | "topic_id">) =>
      expectSuccess(await curriculumService.createSubTopic(payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Sub-topic created" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to create sub-topic", description: error.message, variant: "destructive" });
    },
  });

  const updateSubTopic = useMutation({
    mutationFn: async ({ id, ...payload }: { id: string } & Pick<SubTopicRecord, "key" | "name_id" | "name_en" | "name_ar" | "alias" | "order_index" | "topic_id">) =>
      expectSuccess(await curriculumService.updateSubTopic(id, payload)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Sub-topic updated" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to update sub-topic", description: error.message, variant: "destructive" });
    },
  });

  const deleteSubTopic = useMutation({
    mutationFn: async (id: string) => expectSuccess(await curriculumService.deleteSubTopic(id)),
    onSuccess: async () => {
      await invalidate();
      toast({ title: "Sub-topic deleted" });
    },
    onError: (error: Error) => {
      toast({ title: "Unable to delete sub-topic", description: error.message, variant: "destructive" });
    },
  });

  const hierarchy = query.data?.hierarchy ?? query.data?.programs ?? [];

  const levels = useMemo(
    () =>
      hierarchy.flatMap((program) =>
        program.levels.map((level) => ({
          ...level,
          program_id: program.id,
          modules: level.modules ?? [],
        })),
      ),
    [hierarchy],
  );

  const modules = useMemo(
    () =>
      hierarchy.flatMap((program) =>
        program.levels.flatMap((level) =>
          level.modules.map((module) => ({
            ...module,
            program_id: program.id,
            level_id: level.id,
            level_code: level.level_code,
            topics: module.topics ?? [],
          })),
        ),
      ),
    [hierarchy],
  );

  const topics = useMemo(
    () =>
      hierarchy.flatMap((program) =>
        program.levels.flatMap((level) =>
          level.modules.flatMap((module) =>
            module.topics.map((topic) => ({
              ...topic,
              program_id: program.id,
              level_id: level.id,
              module_id: module.id,
            })),
          ),
        ),
      ),
    [hierarchy],
  );

  const subTopics = useMemo(
    () =>
      hierarchy.flatMap((program) =>
        program.levels.flatMap((level) =>
          level.modules.flatMap((module) =>
            (module.topics ?? []).flatMap((topic) =>
              (topic.sub_topics ?? []).map((subTopic) => ({
                ...subTopic,
                program_id: program.id,
                level_id: level.id,
                module_id: module.id,
                topic_id: topic.id,
              })),
            ),
          ),
        ),
      ) as SubTopicRecord[],
    [hierarchy],
  );

  return {
    hierarchy,
    programs: hierarchy,
    levels,
    modules,
    topics,
    subTopics,
    isLoading: query.isLoading,
    createProgram: createProgram.mutateAsync,
    updateProgram: updateProgram.mutateAsync,
    deleteProgram: deleteProgram.mutateAsync,
    createLevel: createLevel.mutateAsync,
    updateLevel: updateLevel.mutateAsync,
    deleteLevel: deleteLevel.mutateAsync,
    createModule: createModule.mutateAsync,
    updateModule: updateModule.mutateAsync,
    deleteModule: deleteModule.mutateAsync,
    createSubTopic: createSubTopic.mutateAsync,
    updateSubTopic: updateSubTopic.mutateAsync,
    deleteSubTopic: deleteSubTopic.mutateAsync,
  };
}
