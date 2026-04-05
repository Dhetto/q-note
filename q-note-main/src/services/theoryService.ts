import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";
import { successResponse } from "@/services/serviceResponse";

export const theoryService = {
  async listEntries() {
    return apiGet("/theory");
  },

  async countEntriesByModule(moduleKey: string) {
    return apiGet(`/theory/count?moduleKey=${encodeURIComponent(moduleKey)}`);
  },

  async createEntry(entry: Record<string, unknown>) {
    return apiPost("/theory/create", entry);
  },

  async updateEntry(id: string, updates: Record<string, unknown>) {
    return apiPut(`/theory/${id}`, updates);
  },

  async deleteEntry(id: string) {
    return apiDelete(`/theory/${id}`);
  },

  async bulkInsertEntries(entries: Record<string, unknown>[]) {
    return apiPost("/theory/bulk-create", { entries });
  },

  async getStudentTheoryEntries(studentId: string) {
    return apiGet(`/students/${studentId}/theory`);
  },

  async getTheoryRelatedCorrections(studentId: string, module: string, category: string | null) {
    const query = new URLSearchParams({ module, category: category ?? "" });
    return apiGet(`/students/${studentId}/theory/corrections?${query.toString()}`);
  },

  buildStudentTheoryView<T extends { module: string; category: string | null; title: string; content: string }>(
    entries: T[],
    selectedModule: string,
    search: string,
    uncategorizedLabel: string,
    modules: Array<{ key: string; labelKey: string }>,
  ) {
    const normalizedSearch = search.toLowerCase();

    const entriesByModule = entries.reduce((acc, entry) => {
      if (!acc[entry.module]) acc[entry.module] = [];
      acc[entry.module].push(entry);
      return acc;
    }, {} as Record<string, T[]>);

    const availableModules = modules.filter((module) => entriesByModule[module.key]?.length > 0);

    const filteredEntries = entries.filter((entry) => {
      const matchesModule = selectedModule === "all" || entry.module === selectedModule;
      const matchesSearch =
        entry.title.toLowerCase().includes(normalizedSearch) ||
        entry.category?.toLowerCase().includes(normalizedSearch) ||
        entry.content.toLowerCase().includes(normalizedSearch);

      return matchesModule && matchesSearch;
    });

    const groupedByCategory = filteredEntries.reduce((acc, entry) => {
      const category = entry.category || uncategorizedLabel;
      if (!acc[category]) acc[category] = [];
      acc[category].push(entry);
      return acc;
    }, {} as Record<string, T[]>);

    return successResponse({
      entriesByModule,
      availableModules,
      filteredEntries,
      groupedByCategory,
    });
  },
};
