import { Router } from "express";
import { notesController } from "../controllers/notesController.js";

const router = Router();

router.get("/notes/letters", notesController.listLetterNotes);
router.post("/notes/letters/create", notesController.createLetterNote);
router.put("/notes/letters/:id", notesController.updateLetterNote);
router.delete("/notes/letters/:id", notesController.deleteLetterNote);
router.get("/teachers/:teacherId/letter-notes", notesController.listTeacherLetterNotes);
router.post("/teachers/letter-notes/create", notesController.createTeacherLetterNote);

router.get("/notes/corrections", notesController.listCorrectionNotes);
router.post("/notes/corrections", notesController.createCorrectionNote);
router.put("/notes/corrections/:id", notesController.updateCorrectionNote);
router.delete("/notes/corrections/:id", notesController.deleteCorrectionNote);

export default router;
