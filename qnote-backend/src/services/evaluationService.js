import { supabase } from "../config/supabaseClient.js";

const LEVEL_THRESHOLDS = [
  { minPercentage: 85, level: "excellent" },
  { minPercentage: 60, level: "good" },
  { minPercentage: 0, level: "needs_improvement" },
];

function calculateAnswerTotals(answers) {
  return answers.reduce(
    (accumulator, answer) => {
      const maxPoints = Number(answer.maxPoints ?? 1);
      const earnedPoints =
        answer.pointsEarned !== undefined
          ? Number(answer.pointsEarned)
          : answer.isCorrect
            ? maxPoints
            : 0;

      return {
        totalPoints: accumulator.totalPoints + earnedPoints,
        maxPoints: accumulator.maxPoints + maxPoints,
      };
    },
    { totalPoints: 0, maxPoints: 0 },
  );
}

function determineLevel(percentage) {
  return LEVEL_THRESHOLDS.find((threshold) => percentage >= threshold.minPercentage)?.level || "needs_improvement";
}

export const evaluationService = {
  async evaluateStudent(payload) {
    try {
      const {
        studentId,
        evaluatorId = null,
        evaluationType = "general",
        answers = [],
        metadata = {},
      } = payload;

      const { totalPoints, maxPoints } = calculateAnswerTotals(answers);
      const percentage = maxPoints > 0 ? Number(((totalPoints / maxPoints) * 100).toFixed(2)) : 0;
      const level = determineLevel(percentage);

      const evaluationRecord = {
        student_id: studentId,
        evaluator_id: evaluatorId,
        evaluation_type: evaluationType,
        score: totalPoints,
        max_score: maxPoints,
        percentage,
        level,
        answers,
        metadata,
      };

      const { data, error } = await supabase
        .from("student_evaluations")
        .insert(evaluationRecord)
        .select()
        .single();

      if (error) {
        console.error("ERROR DETAILS:", error);
        return {
          success: false,
          data: null,
          error: error.message,
        };
      }

      return {
        success: true,
        data: {
          evaluation: data,
          summary: {
            score: totalPoints,
            maxScore: maxPoints,
            percentage,
            level,
          },
        },
        error: null,
      };
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return {
        success: false,
        data: null,
        error: error?.message || String(error),
      };
    }
  },
};
