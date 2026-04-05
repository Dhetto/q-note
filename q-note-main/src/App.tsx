import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { RootLayout } from "./layouts/RootLayout";
import { TeacherLayout } from "./layouts/TeacherLayout";
import { StudentLayout } from "./layouts/StudentLayout";
import { GuardianLayout } from "./layouts/GuardianLayout";
import { StudentProvider } from "./contexts/StudentContext";
import PlaceholderPage from "./pages/placeholder/PlaceholderPage";

// Landing / Auth
import Index from "./pages/Index";
import AuthCallback from "./pages/AuthCallback";

// Admin pages
import AdminDashboard from "./pages/admin/AdminDashboard";
import UsersPage from "./pages/admin/UsersPage";
import SettingsPage from "./pages/admin/SettingsPage";

// Admin - existing pages reused
import Practice from "./pages/practice/Practice";
import HurfMakhraj from "./pages/practice/HurfMakhraj";
import Tajweed from "./pages/practice/Tajweed";
import TajweedRules from "./pages/practice/TajweedRules";
import TajweedRulePage from "./pages/practice/TajweedRulePage";
import Tahfidz from "./pages/practice/Tahfidz";
import TahfidzSurah from "./pages/practice/TahfidzSurah";
import Report from "./pages/report/Report";
import ByPracticeMode from "./pages/report/ByPracticeMode";
import ByDateInterval from "./pages/report/ByDateInterval";
import NotesSummary from "./pages/report/NotesSummary";
import People from "./pages/people/People";
import TeachingSessionList from "./pages/teaching/TeachingSessionList";
import TeachingSessionDetail from "./pages/teaching/TeachingSessionDetail";
import TeachingMode from "./pages/teaching/TeachingMode";

// Competition
import CompetitionList from "./pages/competition/CompetitionList";
import CompetitionDetail from "./pages/competition/CompetitionDetail";
import HostLivePanel from "./pages/competition/HostLivePanel";
import ProjectorView from "./pages/competition/ProjectorView";
import JudgeView from "./pages/competition/JudgeView";
import JudgeScoringView from "./pages/competition/JudgeScoringView";
import RoundControlPanel from "./pages/competition/RoundControlPanel";
import RecitationFullscreen from "./pages/competition/RecitationFullscreen";

// Teacher pages
import TeacherDashboard from "./pages/teacher/TeacherDashboard";
import TeacherSessions from "./pages/teacher/TeacherSessions";
import TeacherSessionDetail from "./pages/teacher/TeacherSessionDetail";
import TeacherTeachingMode from "./pages/teacher/TeacherTeachingMode";
import TeacherStudents from "./pages/teacher/TeacherStudents";
import TeacherCorrections from "./pages/teacher/TeacherCorrections";
import TeacherModules from "./pages/teacher/TeacherModules";
import TeacherPractice from "./pages/teacher/TeacherPractice";
import TeacherReports from "./pages/teacher/TeacherReports";
import TeacherProfile from "./pages/teacher/TeacherProfile";

// Student pages
import StudentDashboard from "./pages/student/StudentDashboard";
import StudentSessions from "./pages/student/StudentSessions";
import StudentSessionDetail from "./pages/student/StudentSessionDetail";
import StudentTahsin from "./pages/student/StudentTahsin";
import StudentTajweed from "./pages/student/StudentTajweed";
import StudentTahfidz from "./pages/student/StudentTahfidz";
import StudentTheory from "./pages/student/StudentTheory";
import StudentTheoryDetail from "./pages/student/StudentTheoryDetail";
import StudentNotes from "./pages/student/StudentNotes";
import StudentProfile from "./pages/student/StudentProfile";
import StudentPractice from "./pages/student/StudentPractice";
import StudentReports from "./pages/student/StudentReports";

// Guardian pages
import GuardianDashboard from "./pages/guardian/GuardianDashboard";
import GuardianChildren from "./pages/guardian/GuardianChildren";
import GuardianSessions from "./pages/guardian/GuardianSessions";
import GuardianReports from "./pages/guardian/GuardianReports";
import GuardianCommunication from "./pages/guardian/GuardianCommunication";
import GuardianProfile from "./pages/guardian/GuardianProfile";

import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <StudentProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth/callback" element={<AuthCallback />} />

            {/* ========== ADMIN routes (Supabase Auth) ========== */}
            <Route element={<RootLayout />}>
              <Route path="/dashboard" element={<AdminDashboard />} />
              <Route path="/sessions" element={<TeachingSessionList />} />
              <Route path="/sessions/:sessionId" element={<TeachingSessionDetail />} />
              <Route path="/sessions/:sessionId/teach" element={<TeachingMode />} />

              <Route path="/practice" element={<Practice />} />
              <Route path="/practice/hurf-makhraj" element={<HurfMakhraj />} />
              <Route path="/practice/tajweed" element={<Tajweed />} />
              <Route path="/practice/tajweed/rules" element={<TajweedRules />} />
              <Route path="/practice/tajweed/rules/:ruleSlug" element={<TajweedRulePage />} />
              <Route path="/practice/tahfidz" element={<Tahfidz />} />
              <Route path="/practice/tahfidz/:surahNumber" element={<TahfidzSurah />} />

              <Route path="/reports" element={<Report />} />
              <Route path="/reports/by-practice-mode" element={<ByPracticeMode />} />
              <Route path="/reports/by-date" element={<ByDateInterval />} />
              <Route path="/reports/notes-summary" element={<NotesSummary />} />

              <Route path="/settings" element={<SettingsPage />} />
              <Route path="/users" element={<UsersPage />} />

              {/* Competition (admin context) */}
              <Route path="/competition" element={<CompetitionList />} />
              <Route path="/competition/:id" element={<CompetitionDetail />} />
              <Route path="/competition/:id/live" element={<HostLivePanel />} />

              {/* Legacy routes redirects */}
              <Route path="/people" element={<People />} />
              <Route path="/report" element={<Report />} />
              <Route path="/report/by-practice-mode" element={<ByPracticeMode />} />
              <Route path="/report/by-date" element={<ByDateInterval />} />
              <Route path="/report/notes-summary" element={<NotesSummary />} />
              <Route path="/teaching" element={<TeachingSessionList />} />
              <Route path="/teaching/:sessionId" element={<TeachingSessionDetail />} />
              <Route path="/teaching/:sessionId/teach" element={<TeachingMode />} />
            </Route>

            {/* ========== TEACHER routes (sessionStorage auth) ========== */}
            <Route element={<TeacherLayout />}>
              <Route path="/teacher" element={<TeacherDashboard />} />
              <Route path="/teacher/sessions" element={<TeacherSessions />} />
              <Route path="/teacher/session/:sessionId" element={<TeacherSessionDetail />} />
              <Route path="/teacher/session/:sessionId/teach" element={<TeacherTeachingMode />} />
              <Route path="/teacher/students" element={<TeacherStudents />} />
              <Route path="/teacher/corrections" element={<TeacherCorrections />} />
              <Route path="/teacher/modules" element={<TeacherModules />} />
              <Route path="/teacher/practice" element={<TeacherPractice />} />
              <Route path="/teacher/reports" element={<TeacherReports />} />
              <Route path="/teacher/profile" element={<TeacherProfile />} />
            </Route>

            {/* ========== STUDENT routes (sessionStorage auth) ========== */}
            <Route element={<StudentLayout />}>
              <Route path="/student" element={<StudentDashboard />} />
              <Route path="/student/sessions" element={<StudentSessions />} />
              <Route path="/student/session/:sessionId" element={<StudentSessionDetail />} />
              <Route path="/student/notes" element={<StudentNotes />} />
              <Route path="/student/topics" element={<StudentTheory />} />
              <Route path="/student/topics/:entryId" element={<StudentTheoryDetail />} />
              <Route path="/student/practice" element={<StudentPractice />} />
              <Route path="/student/reports" element={<StudentReports />} />
              <Route path="/student/profile" element={<StudentProfile />} />
              {/* Legacy routes kept for compatibility */}
              <Route path="/student/modules" element={<StudentTheory />} />
              <Route path="/student/modules/:entryId" element={<StudentTheoryDetail />} />
              <Route path="/student/tahsin" element={<StudentTahsin />} />
              <Route path="/student/tajweed" element={<StudentTajweed />} />
              <Route path="/student/tahfidz" element={<StudentTahfidz />} />
              <Route path="/student/theory" element={<StudentTheory />} />
              <Route path="/student/theory/:entryId" element={<StudentTheoryDetail />} />
            </Route>

            {/* ========== GUARDIAN routes (sessionStorage auth) ========== */}
            <Route element={<GuardianLayout />}>
              <Route path="/guardian" element={<GuardianDashboard />} />
              <Route path="/guardian/children" element={<GuardianChildren />} />
              <Route path="/guardian/sessions" element={<GuardianSessions />} />
              <Route path="/guardian/reports" element={<GuardianReports />} />
              <Route path="/guardian/communication" element={<GuardianCommunication />} />
              <Route path="/guardian/profile" element={<GuardianProfile />} />
            </Route>

            {/* ========== Judge views (no sidebar) ========== */}
            <Route path="/competition/:id/judge" element={<JudgeView />} />
            <Route path="/competition/:id/judge/round/:roundId" element={<JudgeScoringView />} />
            <Route path="/competition/:id/projector" element={<ProjectorView />} />
            <Route path="/competition/:id/category/:categoryId/round/:roundId/host" element={<RoundControlPanel />} />
            <Route path="/competition/:id/category/:categoryId/round/:roundId/recite" element={<RecitationFullscreen />} />

            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </StudentProvider>
  </QueryClientProvider>
);

export default App;
