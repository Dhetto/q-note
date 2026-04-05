import { useState, useEffect } from "react";
import { useParams, useNavigate, useOutletContext, Link } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Play, CheckCircle2, Users, BookOpen, Wifi } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Skeleton } from "@/components/ui/skeleton";
import { useToast } from "@/hooks/use-toast";
import type { TeacherSession } from "@/hooks/useTeacherSession";
import { useTranslation } from "react-i18next";
import { realtimeService } from "@/services/realtimeService";
import { sessionService } from "@/services/sessionService";
import { userService } from "@/services/userService";
import { useStudents } from "@/hooks/useStudents";

interface OnlineStudent {
  student_id: string;
  student_name: string;
  online_at: string;
}

export default function TeacherSessionDetail() {
  const { sessionId } = useParams();
  const session = useOutletContext<TeacherSession>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [toggling, setToggling] = useState<string | null>(null);
  const [onlineStudents, setOnlineStudents] = useState<OnlineStudent[]>([]);
  const { t } = useTranslation();
  const { students: legacyStudents = [] } = useStudents();
  const { data: assignedTeacherStudents = [] } = useQuery({
    queryKey: ["teacher-students", session.teacherId],
    queryFn: async () => {
      const { data, error } = await userService.getTeacherStudents(session.teacherId);
      if (error) throw error;
      return (typeof data === "string" ? JSON.parse(data) : data) || [];
    },
  });
  const teacherStudents = [
    ...legacyStudents.map((student) => ({
        id: student.user_id || student.id,
        name: student.name,
        level: student.level,
        level_id: student.level_id,
        photo_url: student.photo_url,
      })),
    ...assignedTeacherStudents,
  ].filter(
    (student, index, array) => index === array.findIndex((candidate) => candidate.id === student.id),
  );

  // Presence: track which students are online in this session
  useEffect(() => {
    if (!sessionId) return;

    const channelResult = realtimeService.createChannel(`session-presence-${sessionId}`);
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data;

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const online: OnlineStudent[] = [];
      Object.values(state).forEach((presences: any) => {
        presences.forEach((p: any) => {
          if (p.student_id) {
            online.push({
              student_id: p.student_id,
              student_name: p.student_name,
              online_at: p.online_at,
            });
          }
        });
      });
      setOnlineStudents(online);
    });

    channel.subscribe();

    return () => {
      realtimeService.removeChannel(channel);
    };
  }, [sessionId]);

  const { data, isLoading } = useQuery({
    queryKey: ["teacher-session-detail", session.teacherId, sessionId],
    queryFn: async () => {
      const { data, error } = await sessionService.getTeacherSessionDetail(session.teacherId, sessionId!);
      if (error) throw error;
      return typeof data === "string" ? JSON.parse(data) : data;
    },
    enabled: !!sessionId,
  });

  const handleToggleStudent = async (studentId: string) => {
    setToggling(studentId);
    try {
      const { error } = await sessionService.teacherToggleSessionStudent(session.teacherId, sessionId!, studentId);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["teacher-session-detail", session.teacherId, sessionId] });
    } catch (e: any) {
      toast({ title: t("auth.errorTitle"), description: e.message, variant: "destructive" });
    } finally {
      setToggling(null);
    }
  };

  const handleUpdateStatus = async (status: string) => {
    try {
      const { error } = await sessionService.teacherUpdateSessionStatus(session.teacherId, sessionId!, status);
      if (error) throw error;
      queryClient.invalidateQueries({ queryKey: ["teacher-session-detail", session.teacherId, sessionId] });
      toast({ title: status === "active" ? t("session.sessionStarted") : t("session.sessionCompleted") });
    } catch (e: any) {
      toast({ title: t("auth.errorTitle"), description: e.message, variant: "destructive" });
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-60 w-full rounded-2xl" />
      </div>
    );
  }

  const sess = data?.session;
  if (!sess) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">{t("session.sessionNotFound")}</p>
        <Button variant="link" onClick={() => navigate("/teacher")}>{t("session.backToSessions")}</Button>
      </div>
    );
  }

  const enrolledStudents = Array.isArray(data?.students) ? data.students : [];
  const effectiveRoster = Array.isArray(teacherStudents)
    ? teacherStudents.map((student: any) => ({
        ...student,
        id: student.id ?? student.student_id,
      }))
    : [];
  const levelMatchedStudents = effectiveRoster.filter((student: any) => {
    if (!sess?.level_id) return true;
    return student.level_id === sess.level_id;
  });
  const allStudents = levelMatchedStudents.length > 0 ? levelMatchedStudents : effectiveRoster;
  const enrolledIds = new Set(enrolledStudents.map((s: any) => s.student_id));
  const onlineIds = new Set(onlineStudents.map((s) => s.student_id));
  const isPlanned = sess.status === "planned";
  const isActive = sess.status === "active";
  const isCompleted = sess.status === "completed";
  const isCreator = (sess.teacher_user_id ?? sess.teacher_id) === session.teacherId;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate("/teacher")} className="rounded-xl">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-xl font-bold">
            {sess.session_name || `Session ${new Date(sess.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`}
          </h1>
        </div>
        <Badge variant="secondary">
          {sess.status === "planned" ? t("session.planned") : sess.status === "active" ? t("session.active") : t("session.completed")}
        </Badge>
      </div>

      <Card className="rounded-2xl">
        <CardContent className="p-5">
          <div className="flex items-center gap-4">
            {isPlanned && isCreator && (
              <Button onClick={() => handleUpdateStatus("active")} disabled={enrolledStudents.length === 0} className="rounded-xl gap-2">
                <Play className="h-4 w-4" />
                {t("session.startSession")}
              </Button>
            )}
            {isActive && (
              <>
                <Link to={`/teacher/session/${sessionId}/teach`}>
                  <Button className="rounded-xl gap-2">
                    <Play className="h-4 w-4" />
                    {t("session.continueTeaching")}
                  </Button>
                </Link>
                {isCreator && (
                  <Button variant="outline" onClick={() => handleUpdateStatus("completed")} className="rounded-xl gap-2">
                    <CheckCircle2 className="h-4 w-4" />
                    {t("session.endSession")}
                  </Button>
                )}
              </>
            )}
            {isCompleted && (
              <p className="text-sm text-muted-foreground flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 text-green-600" />
                {t("session.sessionCompleted")}
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="rounded-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Users className="h-4 w-4" />
            {t("nav.students")} ({enrolledStudents.length})
            {isActive && onlineStudents.length > 0 && (
              <Badge className="bg-green-500/15 text-green-700 border-green-200 dark:text-green-400 text-xs ml-2 gap-1">
                <Wifi className="h-3 w-3" />
                {onlineStudents.length} {t("session.online")}
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {allStudents.length === 0 ? (
            <p className="text-sm text-muted-foreground">{t("session.noStudentsAvailable")}</p>
          ) : (
            allStudents.map((student: any) => (
              <label key={student.id} className="flex items-center gap-3 p-3 rounded-xl hover:bg-accent cursor-pointer transition-colors">
                <Checkbox
                  checked={enrolledIds.has(student.id)}
                  disabled={isCompleted || toggling === student.id}
                  onCheckedChange={() => handleToggleStudent(student.id)}
                />
                <span className="font-medium text-sm flex items-center gap-2">
                  {student.name}
                  {isActive && onlineIds.has(student.id) && (
                    <span className="inline-flex items-center gap-1">
                      <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />
                      <span className="text-xs text-green-600 dark:text-green-400">{t("session.online")}</span>
                    </span>
                  )}
                </span>
                {student.level && (
                  <Badge variant="outline" className="text-xs ml-auto">{student.level}</Badge>
                )}
              </label>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
