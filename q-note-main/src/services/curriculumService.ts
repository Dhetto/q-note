import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export interface ProgramRecord {
  id: string;
  code: string;
  name_id: string;
  name_en: string;
  name_ar: string;
  level: number | null;
  alias: string | null;
  created_at?: string;
  levels: LevelRecord[];
}

export interface LevelRecord {
  id: string;
  program_id: string;
  level_code: string;
  order_index: number;
  created_at?: string;
  updated_at?: string;
  name?: string;
  sort_order?: number;
  modules: ModuleRecord[];
}

export interface ModuleRecord {
  id: string;
  level_id: string;
  program_id?: string | null;
  level_code?: string | null;
  level: number | null;
  key: string | null;
  name_id: string;
  name_en: string;
  name_ar: string;
  alias: string | null;
  order_index: number;
  created_at?: string;
  updated_at?: string;
  name?: string;
  module_key?: string | null;
  sort_order?: number;
  topics: TopicRecord[];
}

export interface BookRecord {
  id: string;
  user_id: string;
  title: string;
  chapters: string | null;
  total_pages: number | null;
  description: string | null;
  is_default: boolean;
  module_id: string | null;
  module_key: string | null;
  created_at: string;
  updated_at: string;
}

export interface TopicRecord {
  id: string;
  module_id: string;
  level_id?: string | null;
  program_id?: string | null;
  key: string | null;
  name_id: string;
  name_en: string;
  name_ar: string;
  alias: string | null;
  order_index: number;
  category?: string | null;
  content?: string | null;
  example?: string | null;
  common_mistakes?: string | null;
  correction_tips?: string | null;
  audio_url?: string | null;
  image_url?: string | null;
  metadata?: Record<string, unknown>;
  is_published?: boolean;
  created_at?: string;
  updated_at?: string;
  topic_name?: string;
  name?: string;
  sort_order?: number;
  sub_topics?: SubTopicRecord[];
}

export interface SubTopicRecord {
  id: string;
  topic_id: string;
  module_id?: string | null;
  level_id?: string | null;
  program_id?: string | null;
  key: string | null;
  name_id: string;
  name_en: string;
  name_ar: string;
  alias: string | null;
  order_index: number;
  created_at?: string;
  updated_at?: string;
  name?: string;
  sort_order?: number;
}

export interface CurriculumPayload {
  programs: ProgramRecord[];
  hierarchy?: ProgramRecord[];
}

type CurriculumEntityWithAlias = {
  alias?: string | null;
  name?: string | null;
  topic_name?: string | null;
  name_en?: string | null;
  name_id?: string | null;
  name_ar?: string | null;
  key?: string | null;
  module_key?: string | null;
};

export function getCurriculumEntityDisplayName(entity?: CurriculumEntityWithAlias | null) {
  if (!entity) {
    return "";
  }

  return (
    entity.alias?.trim() ||
    entity.name?.trim() ||
    entity.topic_name?.trim() ||
    entity.name_en?.trim() ||
    entity.name_id?.trim() ||
    entity.name_ar?.trim() ||
    entity.key?.trim() ||
    entity.module_key?.trim() ||
    ""
  );
}

export const curriculumService = {
  async getCurriculum() {
    return apiGet<CurriculumPayload>("/curriculum");
  },

  async createProgram(payload: Pick<ProgramRecord, "name_id" | "name_en" | "level">) {
    return apiPost<ProgramRecord>("/programs", payload);
  },

  async updateProgram(id: string, payload: Pick<ProgramRecord, "name_id" | "name_en" | "level">) {
    return apiPut<ProgramRecord>(`/programs/${id}`, payload);
  },

  async deleteProgram(id: string) {
    return apiDelete<ProgramRecord>(`/programs/${id}`);
  },

  async createLevel(payload: Pick<LevelRecord, "level_code" | "order_index" | "program_id">) {
    return apiPost<LevelRecord>("/levels", payload);
  },

  async updateLevel(id: string, payload: Pick<LevelRecord, "level_code" | "order_index" | "program_id">) {
    return apiPut<LevelRecord>(`/levels/${id}`, payload);
  },

  async deleteLevel(id: string) {
    return apiDelete<LevelRecord>(`/levels/${id}`);
  },

  async createModule(
    payload: Pick<ModuleRecord, "name_id" | "name_en" | "alias" | "program_id" | "level">,
  ) {
    return apiPost<ModuleRecord>("/modules", payload);
  },

  async updateModule(
    id: string,
    payload: Pick<ModuleRecord, "name_id" | "name_en" | "alias" | "program_id" | "level">,
  ) {
    return apiPut<ModuleRecord>(`/modules/${id}`, payload);
  },

  async deleteModule(id: string) {
    return apiDelete<ModuleRecord>(`/modules/${id}`);
  },

  async createSubTopic(
    payload: Pick<SubTopicRecord, "key" | "name_id" | "name_en" | "name_ar" | "alias" | "order_index" | "topic_id">,
  ) {
    return apiPost<SubTopicRecord>("/sub-topics", payload);
  },

  async updateSubTopic(
    id: string,
    payload: Pick<SubTopicRecord, "key" | "name_id" | "name_en" | "name_ar" | "alias" | "order_index" | "topic_id">,
  ) {
    return apiPut<SubTopicRecord>(`/sub-topics/${id}`, payload);
  },

  async deleteSubTopic(id: string) {
    return apiDelete<SubTopicRecord>(`/sub-topics/${id}`);
  },
};
