import { useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ArrowLeft, Play, Square, Users, BookOpen, Check, Plus, Minus, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useTeachingSessions, useSessionStudents } from "@/hooks/useTeachingSessions";
import { useStudents } from "@/hooks/useStudents";
import { useTeachers } from "@/hooks/useTeachers";
import { useBooks } from "@/hooks/useBooks";
import { EndSessionDialog } from "@/components/teaching/EndSessionDialog";

export default function TeachingSessionDetail() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { sessions, isLoading, startSession, endSession } = useTeachingSessions();
  const { sessionStudents, toggleStudent } = useSessionStudents(sessionId ?? null);
  const { students } = useStudents();
  const { teachers } = useTeachers();
  const { books } = useBooks();
  const [toggling, setToggling] = useState<string | null>(null);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const session = sessions.find(s => s.id === sessionId);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    );
  }

  if (!session) {
    return (
      <div className="flex flex-col items-center justify-center py-16">
        <h2 className="text-lg font-semibold">{t("session.sessionNotFound")}</h2>
        <Button variant="outline" className="mt-4" onClick={() => navigate("/teaching")}>
          <ArrowLeft className="h-4 w-4 mr-2" /> {t("session.backToSessions")}
        </Button>
      </div>
    );
  }

  const teacher = teachers.find(t => t.id === session.teacher_id);
  const book = books.find(b => b.id === session.book_id);
  const filteredStudents = session?.level_id
    ? students.filter((s: any) => s.level_id === session.level_id)
    : students;
  const enrolledIds = new Set(sessionStudents.map(ss => ss.student_id));
  const isPlanned = session.status === "planned";
  const isActive = session.status === "active";
  const isCompleted = session.status === "completed";

  const handleToggle = async (studentId: string) => {
    setToggling(studentId);
    try { await toggleStudent(studentId); } finally { setToggling(null); }
  };

  const handleStart = async () => {
    await startSession(session.id);
    navigate(`/teaching/${session.id}/teach`);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="rounded-xl" onClick={() => navigate("/teaching")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold truncate">
            {session.session_name || "Teaching Session"}
          </h1>
          <p className="text-sm text-muted-foreground">
            {new Date(session.created_at).toLocaleDateString(i18n.language === "id" ? "id-ID" : "en-GB", { day: "2-digit", month: "long", year: "numeric" })}
          </p>
        </div>
        <Badge variant="secondary" className={
          isActive ? "bg-primary/10 text-primary" :
          isCompleted ? "bg-green-100 text-green-700" :
          "bg-muted text-muted-foreground"
        }>
          {t(`session.${session.status}`)}
        </Badge>
      </div>

      {/* Session Info */}
      <Card className="rounded-2xl">
        <CardContent className="p-5 space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-muted-foreground">{t("session.teacher")}</p>
              <p className="font-medium">{teacher?.name ?? "—"}</p>
            </div>
            <div>
              <p className="text-muted-foreground">{t("session.book")}</p>
              <p className="font-medium">{book?.title ?? "—"}</p>
            </div>
            {session.book_number && (
              <div>
                <p className="text-muted-foreground">{t("session.bookNumber")}</p>
                <p className="font-medium">#{session.book_number}</p>
              </div>
            )}
            {session.start_page && (
              <div>
                <p className="text-muted-foreground">{t("session.startingPage")}</p>
                <p className="font-medium">{t("teachingDetail.page")} {session.start_page}</p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex gap-3 pt-2">
            {isPlanned && (
              <Button
                className="flex-1 rounded-xl gap-2"
                onClick={handleStart}
                disabled={enrolledIds.size === 0}
              >
                <Play className="h-4 w-4" /> {t("session.startSession")}
              </Button>
            )}
            {isActive && (
              <>
                <Button
                  className="flex-1 rounded-xl gap-2"
                  onClick={() => navigate(`/teaching/${session.id}/teach`)}
                >
                  <Play className="h-4 w-4" /> {t("session.continueTeaching")}
                </Button>
                <Button
                  variant="outline"
                  className="rounded-xl gap-2"
                  onClick={() => setShowEndDialog(true)}
                >
                  <Square className="h-4 w-4" /> {t("session.endSession")}
                </Button>
              </>
            )}
            {isCompleted && (
              <div className="flex items-center gap-2 text-green-600 text-sm">
                <Check className="h-4 w-4" />
                {t("session.sessionCompleted")}
                {session.ended_at && ` · ${new Date(session.ended_at).toLocaleTimeString(i18n.language === "id" ? "id-ID" : "en-GB", { hour: "2-digit", minute: "2-digit" })}`}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Students */}
      <Card className="rounded-2xl">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <Users className="h-4 w-4" />
            {t("teachingDetail.studentsSelected", { count: enrolledIds.size })}
          </CardTitle>
        </CardHeader>
        <CardContent className="p-5 pt-0">
          {filteredStudents.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">{t("teachingDetail.noStudentsFound")}</p>
          ) : (
            <div className="space-y-1">
              {filteredStudents.map(student => {
                const enrolled = enrolledIds.has(student.id);
                const isToggling = toggling === student.id;
                return (
                  <button
                    key={student.id}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl text-left transition-colors ${
                      enrolled ? "bg-primary/5 border border-primary/20" : "hover:bg-muted/50"
                    } ${isToggling ? "opacity-50" : ""} ${isCompleted ? "pointer-events-none opacity-60" : ""}`}
                    onClick={() => !isCompleted && handleToggle(student.id)}
                    disabled={isToggling || isCompleted}
                  >
                    <Checkbox checked={enrolled} className="pointer-events-none" />
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{student.name}</p>
                      {student.level && <p className="text-xs text-muted-foreground">{student.level}</p>}
                    </div>
                    {enrolled && !isCompleted && (
                      <Minus className="h-4 w-4 text-muted-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* End Session Dialog */}
      <EndSessionDialog
        open={showEndDialog}
        onOpenChange={setShowEndDialog}
        bookId={session?.book_id ?? null}
        startPage={session?.start_page ?? null}
        startChapter={session?.book_number ?? null}
        onConfirm={async (data) => {
          setIsEnding(true);
          try {
            await endSession({ id: session.id, ...data });
          } finally {
            setIsEnding(false);
            setShowEndDialog(false);
          }
        }}
        isSubmitting={isEnding}
      />
    </div>
  );
}
