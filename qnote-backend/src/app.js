import cors from "cors";
import express from "express";
import authRoutes from "./routes/authRoutes.js";
import booksRoutes from "./routes/booksRoutes.js";
import functionsRoutes from "./routes/functionsRoutes.js";
import evaluationRoutes from "./routes/evaluationRoutes.js";
import userRoutes from "./routes/userRoutes.js";
import storageRoutes from "./routes/storageRoutes.js";
import curriculumRoutes from "./routes/curriculumRoutes.js";
import sessionsRoutes from "./routes/sessionsRoutes.js";
import notesRoutes from "./routes/notesRoutes.js";

const app = express();

app.use(cors());
app.use(express.json());

app.get("/health", (_request, response) => {
  response.json({
    success: true,
    data: { status: "ok" },
    error: null,
  });
});

app.use("/api", evaluationRoutes);
app.use("/api", booksRoutes);
app.use("/api", curriculumRoutes);
app.use("/api", sessionsRoutes);
app.use("/api", notesRoutes);
app.use("/api", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/storage", storageRoutes);
app.use("/api/functions", functionsRoutes);

app.use((request, response) => {
  response.status(404).json({
    success: false,
    data: null,
    error: `Route not found: ${request.method} ${request.originalUrl}`,
  });
});

export default app;
