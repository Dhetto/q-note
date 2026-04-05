import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export const levelService = {
  async listLevelsWithModules() {
    return apiGet("/curriculum");
  },

  async createLevel(level_code: string, order_index: number, program_id: string) {
    return apiPost("/levels", { level_code, order_index, program_id });
  },

  async updateLevel(id: string, level_code: string, order_index: number, program_id: string) {
    return apiPut(`/levels/${id}`, { level_code, order_index, program_id });
  },

  async deleteLevel(id: string) {
    return apiDelete(`/levels/${id}`);
  },
};
