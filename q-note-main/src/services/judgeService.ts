import { apiPost } from "@/lib/apiClient";

export const judgeService = {
  async getJudgeCompetitionData(judgeId: string) {
    return apiPost("/judges/competition-data", { judgeId });
  },

  async getJudgeRoundData(judgeId: string, roundId: string) {
    return apiPost("/judges/round-data", { judgeId, roundId });
  },

  async submitJudgeScore(
    judgeId: string,
    promptId: string,
    participantId: string,
    criterionId: string,
    score: number,
  ) {
    return apiPost("/judges/submit-score", {
      judgeId,
      promptId,
      participantId,
      criterionId,
      score,
    });
  },
};
