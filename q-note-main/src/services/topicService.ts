import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";
import { successResponse } from "@/services/serviceResponse";
import type { ModuleRecord } from "@/services/curriculumService";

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
  category: string | null;
  content: string | null;
  example: string | null;
  common_mistakes: string | null;
  correction_tips: string | null;
  audio_url: string | null;
  image_url: string | null;
  metadata: Record<string, unknown>;
  order_index: number;
  sort_order?: number;
  is_published: boolean;
  topic_name?: string;
  created_at?: string;
  updated_at?: string;
}

export interface TopicInput {
  module_id: string;
  name_id: string;
  name_en: string;
  alias?: string | null;
}

export const topicService = {
  async listTopics() {
    return apiGet<TopicRecord[]>("/topics");
  },

  async createTopic(topic: TopicInput) {
    return apiPost<TopicRecord>("/topics", topic);
  },

  async updateTopic(id: string, topic: TopicInput) {
    return apiPut<TopicRecord>(`/topics/${id}`, topic);
  },

  async deleteTopic(id: string) {
    return apiDelete<TopicRecord>(`/topics/${id}`);
  },

  async getStudentTopics(studentId: string) {
    return apiGet<TopicRecord[]>(`/students/${studentId}/topics`);
  },

  async getTopicRelatedCorrections(studentId: string, moduleId: string, category: string | null) {
    const query = new URLSearchParams({ moduleId, category: category ?? "" });
    return apiGet<{ letter_text: string; category: string; mistake_type: string }[]>(
      `/students/${studentId}/topics/corrections?${query.toString()}`,
    );
  },

  buildStudentTopicView<T extends { module_id: string; category: string | null; topic_name?: string; name_en?: string; name_id?: string; name_ar?: string; content?: string | null }>(
    topics: T[],
    selectedModuleId: string,
    search: string,
    uncategorizedLabel: string,
    modules: ModuleRecord[],
  ) {
    const normalizedSearch = search.toLowerCase();

    const topicsByModule = topics.reduce((acc, topic) => {
      if (!acc[topic.module_id]) acc[topic.module_id] = [];
      acc[topic.module_id].push(topic);
      return acc;
    }, {} as Record<string, T[]>);

    const availableModules = modules.filter((module) => topicsByModule[module.id]?.length > 0);

    const filteredTopics = topics.filter((topic) => {
      const matchesModule = selectedModuleId === "all" || topic.module_id === selectedModuleId;
      const title = topic.topic_name || topic.name_en || topic.name_id || topic.name_ar || "";
      const matchesSearch =
        title.toLowerCase().includes(normalizedSearch) ||
        topic.category?.toLowerCase().includes(normalizedSearch) ||
        topic.content?.toLowerCase().includes(normalizedSearch);

      return matchesModule && matchesSearch;
    });

    const groupedByCategory = filteredTopics.reduce((acc, topic) => {
      const category = topic.category || uncategorizedLabel;
      if (!acc[category]) acc[category] = [];
      acc[category].push(topic);
      return acc;
    }, {} as Record<string, T[]>);

    return successResponse({
      topicsByModule,
      availableModules,
      filteredTopics,
      groupedByCategory,
    });
  },
};
