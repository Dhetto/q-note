import { useMemo } from "react";
import { useCurriculum } from "@/hooks/useCurriculum";
import { getCurriculumEntityDisplayName } from "@/services/curriculumService";

export interface ModuleWithBook {
  id: string;
  module_key: string;
  name: string;
  level_id: string;
}

export interface StudentLevel {
  id: string;
  level_code: string;
  order_index: number;
  program_id: string;
  name?: string;
  sort_order?: number;
  description?: string | null;
  created_at?: string;
  updated_at?: string;
  modules: ModuleWithBook[];
}

export function useLevels() {
  const {
    levels: rawLevels,
    modules: rawModules,
    programs,
    isLoading,
    createLevel,
    updateLevel,
    deleteLevel,
  } = useCurriculum();

  const levels = useMemo(
    () =>
      rawLevels.map((level) => ({
        ...level,
        name: level.name ?? level.level_code,
        sort_order: level.sort_order ?? level.order_index,
        description: null,
        modules: rawModules
          .filter((module) => module.level_id === level.id)
          .map((module) => ({
            id: module.id,
            module_key: module.key || module.module_key || module.name_en,
            name: getCurriculumEntityDisplayName(module),
            level_id: module.level_id,
          })),
      })) as StudentLevel[],
    [rawLevels, rawModules],
  );

  const assignedModules = useMemo(
    () =>
      rawModules.reduce<Record<string, string>>((acc, module) => {
        const moduleKey = module.key || module.module_key || module.name_en;
        if (module.level_id) {
          acc[moduleKey] = module.level_id;
        }
        return acc;
      }, {}),
    [rawModules],
  );

  return {
    levels,
    programs,
    isLoading,
    addLevel: async ({
      level_code,
      program_id,
    }: {
      level_code: string;
      program_id: string;
    }) => {
      const maxOrder = levels.length > 0 ? Math.max(...levels.map((level) => level.order_index)) + 1 : 0;
      return createLevel({ level_code, program_id, order_index: maxOrder });
    },
    updateLevel: async ({
      id,
      level_code,
      program_id,
      order_index,
    }: {
      id: string;
      level_code: string;
      program_id: string;
      order_index?: number;
    }) => {
      return updateLevel({
        id,
        level_code,
        program_id,
        order_index: order_index ?? 0,
      });
    },
    deleteLevel,
    assignedModules,
  };
}
