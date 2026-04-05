import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import "./i18n";
import { TeacherProvider } from "./contexts/TeacherContext";
import { PracticeProvider } from "./contexts/PracticeContext";

createRoot(document.getElementById("root")!).render(
  <TeacherProvider>
    <PracticeProvider>
      <App />
    </PracticeProvider>
  </TeacherProvider>
);
