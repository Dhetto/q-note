import { Router } from "express";
import { booksController } from "../controllers/booksController.js";

const router = Router();

router.get("/books", booksController.list);
router.get("/books/:id", booksController.get);
router.post("/books/create", booksController.create);
router.post("/books/ensure-default", booksController.ensureDefault);
router.put("/books/:id", booksController.update);
router.delete("/books/:id", booksController.remove);

export default router;
