import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { ArrowRight, Calendar, Clock, FileText, Users } from "lucide-react";
import { sessionService } from "@/services/sessionService";
import { userService } from "@/services/userService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import type { TeacherSession } from "@/hooks/useTeacherSession";

export default function TeacherDashboard() {
  const session = useOutletContext<TeacherSession>();
  const { t } = useTranslation();

  const statusConfig: Record<string, { label: string; color: string }> = {
    planned: { label: t("session.planned"), color: "bg-muted text-muted-foreground" },
    active: { label: t("session.active"), color: "bg-primary/10 text-primary" },
    completed: { label: t("session.completed"), color: "bg-secondary/10 text-secondary-foreground" },
  };

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["teacher-sessions", session.teacherId],
    queryFn: async () => {
      const { data } = await sessionService.getTeacherSessions(session.teacherId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["teacher-students", session.teacherId],
    queryFn: async () => {
      const { data } = await userService.getTeacherStudents(session.teacherId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const activeSessions = sessions.filter((entry: any) => entry.status === "active");
  const recentSessions = sessions.slice(0, 5);

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          {[1, 2, 3].map((i) => <Skeleton key={i} className="h-28" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">{t("teacherDashboard.welcome", { name: session.teacherName })}</h1>
        <p className="mt-1 text-muted-foreground">{t("teacherDashboard.overview")}</p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <Card className="rounded-2xl border-border/60">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
              <Calendar className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{sessions.length}</p>
              <p className="text-sm text-muted-foreground">{t("teacherDashboard.totalSessions")}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-green-500/10">
              <Clock className="h-6 w-6 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{activeSessions.length}</p>
              <p className="text-sm text-muted-foreground">{t("teacherDashboard.activeSessions")}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="flex items-center gap-4 p-5">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
              <Users className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{students.length}</p>
              <p className="text-sm text-muted-foreground">{t("teacherDashboard.assignedStudents")}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-lg">{t("teacherDashboard.recentSessions")}</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link to="/teacher/sessions" className="gap-1">
                {t("teacherDashboard.viewAll")} <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {recentSessions.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted-foreground">{t("teacherDashboard.noSessions")}</p>
          ) : (
            recentSessions.map((entry: any) => {
              const cfg = statusConfig[entry.status] || statusConfig.planned;
              return (
                <Link
                  key={entry.id}
                  to={`/teacher/session/${entry.id}`}
                  className="flex items-center justify-between rounded-xl p-3 transition-colors hover:bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <FileText className="h-4 w-4 text-muted-foreground" />
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        {entry.session_name || t("teacherDashboard.unnamedSession")}
                      </p>
                      <p className="text-xs text-muted-foreground">{new Date(entry.created_at).toLocaleDateString()}</p>
                    </div>
                  </div>
                  <Badge className={`${cfg.color} rounded-lg border-0`}>{cfg.label}</Badge>
                </Link>
              );
            })
          )}
        </CardContent>
      </Card>
    </div>
  );
}
