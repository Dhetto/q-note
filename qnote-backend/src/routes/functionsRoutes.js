import { Router } from "express";
import { functionsController } from "../controllers/functionsController.js";

const router = Router();

router.post("/invoke", functionsController.invoke);

export default router;
