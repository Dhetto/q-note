import { Router } from "express";
import { sessionsController } from "../controllers/sessionsController.js";

const router = Router();

router.get("/sessions", sessionsController.list);
router.post("/sessions/create", sessionsController.create);
router.put("/sessions/:id", sessionsController.update);
router.delete("/sessions/:id", sessionsController.remove);
router.get("/sessions/:sessionId/students", sessionsController.listStudents);
router.post("/sessions/:sessionId/students", sessionsController.addStudent);
router.delete("/sessions/:sessionId/students/:studentId", sessionsController.removeStudent);

router.get("/teachers/:teacherId/sessions", sessionsController.listTeacherSessions);
router.post("/teacher-sessions/create", sessionsController.createTeacherSession);
router.get("/teachers/:teacherId/sessions/:sessionId", sessionsController.getTeacherSessionDetail);
router.post("/teachers/:teacherId/sessions/:sessionId/toggle-student", sessionsController.teacherToggleStudent);
router.put("/teachers/:teacherId/sessions/:sessionId/status", sessionsController.teacherUpdateStatus);

export default router;
