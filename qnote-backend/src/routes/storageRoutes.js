import { Router } from "express";
import { storageController } from "../controllers/storageController.js";

const router = Router();

router.get("/public-url", storageController.publicUrl);
router.post("/upload", storageController.upload);
router.post("/remove", storageController.remove);

export default router;
