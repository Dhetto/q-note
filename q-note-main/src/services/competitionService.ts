import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";
import { successResponse } from "@/services/serviceResponse";

export const competitionService = {
  async listCompetitions() {
    return apiGet("/competitions");
  },

  async createCompetition(comp: Record<string, unknown>) {
    return apiPost("/competitions/create", comp);
  },

  async updateCompetition(id: string, updates: Record<string, unknown>) {
    return apiPut(`/competitions/${id}`, updates);
  },

  async deleteCompetition(id: string) {
    return apiDelete(`/competitions/${id}`);
  },

  async listCompetitionJudges(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/judges`);
  },

  async getCompetitionJudgeOptions(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/judges/options`);
  },

  async createCompetitionJudge(competitionId: string, username: string, password: string, displayName?: string) {
    return apiPost(`/competitions/${competitionId}/judges/create`, {
      username,
      password,
      displayName: displayName || null,
    });
  },

  async updateCompetitionJudge(judgeId: string, username: string, displayName?: string, password?: string) {
    return apiPut(`/competitions/judges/${judgeId}`, {
      username,
      displayName: displayName || null,
      password: password || null,
    });
  },

  async deleteCompetitionJudge(judgeId: string) {
    return apiDelete(`/competitions/judges/${judgeId}`);
  },

  async getCompetition(id: string) {
    return apiGet(`/competitions/${id}`);
  },

  async listCompetitionCategories(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/categories`);
  },

  async listCompetitionParticipants(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/participants`);
  },

  async listCompetitionRounds(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/rounds`);
  },

  async listCompetitionMembers(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/members`);
  },

  async listCompetitionAssessmentCriteria(competitionId: string) {
    return apiGet(`/competitions/${competitionId}/criteria`);
  },

  async listCategoryAssessmentCriteria(categoryIds: string[]) {
    return apiPost("/competitions/category-criteria", { categoryIds });
  },

  async insertCompetitionRecord(table: string, payload: Record<string, unknown>) {
    return apiPost(`/competitions/${encodeURIComponent(table)}/create`, payload);
  },

  async updateCompetitionRecord(table: string, id: string, updates: Record<string, unknown>) {
    return apiPut(`/competitions/${encodeURIComponent(table)}/${id}`, updates);
  },

  async deleteCompetitionRecord(table: string, id: string) {
    return apiDelete(`/competitions/${encodeURIComponent(table)}/${id}`);
  },

  async listRoundCriteria(roundId: string) {
    return apiGet(`/competitions/rounds/${roundId}/criteria`);
  },

  async listRoundCriteriaByRoundIds(roundIds: string[]) {
    return apiPost("/competitions/rounds/criteria", { roundIds });
  },

  async listCompetitionPrompts(roundId: string) {
    return apiGet(`/competitions/rounds/${roundId}/prompts`);
  },

  async listCompetitionPromptsByRoundIds(roundIds: string[]) {
    return apiPost("/competitions/prompts/by-rounds", { roundIds });
  },

  async listCompetitionPromptsWithParticipants(roundId: string) {
    return apiGet(`/competitions/rounds/${roundId}/prompts-with-participants`);
  },

  async listPromptScores(promptIds: string[]) {
    return apiPost("/competitions/prompt-scores", { promptIds });
  },

  async listPromptParticipants(promptId: string) {
    return apiGet(`/competitions/prompts/${promptId}/participants`);
  },

  async upsertPromptScore(payload: Record<string, unknown>) {
    return apiPost("/competitions/prompt-scores/upsert", payload);
  },

  async deletePromptScoresByPromptIds(promptIds: string[]) {
    return apiDelete("/competitions/prompt-scores", { promptIds });
  },

  async deletePromptParticipantsByPromptIds(promptIds: string[]) {
    return apiDelete("/competitions/prompt-participants", { promptIds });
  },

  async deleteCompetitionPromptsByIds(promptIds: string[]) {
    return apiDelete("/competitions/prompts", { promptIds });
  },

  getRoundsForCategory<T extends { category_id?: string | null }>(rounds: T[], categoryId: string) {
    return successResponse(rounds.filter((round) => round.category_id === categoryId));
  },

  getParticipantsForCategory<T extends { category_id?: string | null }>(participants: T[], categoryId: string) {
    return successResponse(participants.filter((participant) => participant.category_id === categoryId));
  },

  getCriteriaForCategory<T extends { category_id?: string | null }>(criteria: T[], categoryId: string) {
    return successResponse(criteria.filter((criterion) => criterion.category_id === categoryId));
  },

  getNextRoundNumberForCategory<T extends { category_id?: string | null }>(rounds: T[], categoryId: string) {
    const categoryRounds = rounds.filter((round) => round.category_id === categoryId);
    return successResponse(categoryRounds.length + 1);
  },

  getNextSortOrder<T>(items: T[]) {
    return successResponse(items.length);
  },

  getPromptIds<T extends { id: string }>(prompts: T[]) {
    return successResponse(prompts.map((prompt) => prompt.id));
  },
};
