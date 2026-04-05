import { evaluationService } from "../services/evaluationService.js";

function isValidAnswer(answer) {
  if (!answer || typeof answer !== "object") {
    return false;
  }

  if (answer.pointsEarned !== undefined && Number.isNaN(Number(answer.pointsEarned))) {
    return false;
  }

  if (answer.maxPoints !== undefined && Number.isNaN(Number(answer.maxPoints))) {
    return false;
  }

  return true;
}

export const evaluationController = {
  async evaluateStudent(request, response) {
    const { studentId, answers } = request.body;

    if (!studentId || typeof studentId !== "string") {
      return response.status(400).json({
        success: false,
        data: null,
        error: "studentId is required and must be a string.",
      });
    }

    if (!Array.isArray(answers) || answers.length === 0) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "answers is required and must be a non-empty array.",
      });
    }

    if (!answers.every(isValidAnswer)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "Each answer must be a valid object with numeric points values when provided.",
      });
    }

    const result = await evaluationService.evaluateStudent(request.body);
    const statusCode = result.success ? 200 : 500;

    return response.status(statusCode).json(result);
  },
};
