import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export const progressService = {
  async listReadingProgress() {
    return apiGet("/progress");
  },

  async createReadingProgress(progress: Record<string, unknown>) {
    return apiPost("/progress/create", progress);
  },

  async updateReadingProgress(id: string, updates: Record<string, unknown>) {
    return apiPut(`/progress/${id}`, updates);
  },

  async deleteReadingProgress(id: string) {
    return apiDelete(`/progress/${id}`);
  },
};
