import { Router } from "express";
import { curriculumController } from "../controllers/curriculumController.js";

const router = Router();

router.get("/curriculum", curriculumController.listCurriculum);

router.post("/programs", curriculumController.createProgram);
router.put("/programs/:id", curriculumController.updateProgram);
router.delete("/programs/:id", curriculumController.deleteProgram);

router.post("/levels", curriculumController.createLevel);
router.put("/levels/:id", curriculumController.updateLevel);
router.delete("/levels/:id", curriculumController.deleteLevel);

router.post("/modules", curriculumController.createModule);
router.put("/modules/:id", curriculumController.updateModule);
router.delete("/modules/:id", curriculumController.deleteModule);

router.get("/topics", curriculumController.listTopics);
router.post("/topics", curriculumController.createTopic);
router.put("/topics/:id", curriculumController.updateTopic);
router.delete("/topics/:id", curriculumController.deleteTopic);

router.get("/sub-topics", curriculumController.listSubTopics);
router.post("/sub-topics", curriculumController.createSubTopic);
router.put("/sub-topics/:id", curriculumController.updateSubTopic);
router.delete("/sub-topics/:id", curriculumController.deleteSubTopic);

router.get("/students/:studentId/topics", curriculumController.listStudentTopics);
router.get("/students/:studentId/topics/corrections", curriculumController.listTopicRelatedCorrections);

export default router;
