import { Router } from "express";
import { authController } from "../controllers/authController.js";

const router = Router();

router.post("/sign-up", authController.signUp);
router.post("/sign-in", authController.signIn);
router.post("/sign-out", authController.signOut);
router.get("/session", authController.getSession);
router.get("/user", authController.getCurrentUser);
router.post("/verify-student-credentials", authController.verifyStudentCredentials);
router.post("/verify-teacher-credentials", authController.verifyTeacherCredentials);
router.post("/verify-guardian-credentials", authController.verifyGuardianCredentials);
router.post("/verify-judge-credentials-any", authController.verifyJudgeCredentialsAny);

export default router;
