import { Router } from "express";
import { evaluationController } from "../controllers/evaluationController.js";

const router = Router();

router.post("/evaluate-student", evaluationController.evaluateStudent);

export default router;
