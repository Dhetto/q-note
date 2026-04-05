import { useState } from "react";
import { Link, useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Plus, Play, CheckCircle2, Clock, BookOpen, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { sessionService } from "@/services/sessionService";
import type { TeacherSession } from "@/hooks/useTeacherSession";
import { TeacherCreateSessionDialog } from "@/components/teaching/TeacherCreateSessionDialog";
import { useTranslation } from "react-i18next";

export default function TeacherSessions() {
  const session = useOutletContext<TeacherSession>();
  const [createOpen, setCreateOpen] = useState(false);
  const { t } = useTranslation();

  const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
    planned: { label: t("session.planned"), color: "bg-muted text-muted-foreground", icon: Clock },
    active: { label: t("session.active"), color: "bg-primary/10 text-primary", icon: Play },
    completed: { label: t("session.completed"), color: "bg-green-100 text-green-700", icon: CheckCircle2 },
  };

  const { data: sessions = [], isLoading, refetch } = useQuery({
    queryKey: ["teacher-sessions", session.teacherId],
    queryFn: async () => {
      const { data, error } = await sessionService.getTeacherSessions(session.teacherId);
      if (error) throw error;
      const result = typeof data === "string" ? JSON.parse(data) : data;
      return (result || []) as any[];
    },
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("session.teachingSessions")}</h1>
          <p className="text-sm text-muted-foreground">{t("session.viewManageDesc")}</p>
        </div>
        <Button onClick={() => setCreateOpen(true)} className="rounded-xl gap-2">
          <Plus className="h-4 w-4" />
          {t("session.newSession")}
        </Button>
      </div>

      {sessions.length === 0 ? (
        <Card className="rounded-2xl border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-12 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="font-semibold text-lg">{t("session.noSessions")}</h3>
            <p className="text-sm text-muted-foreground mt-1">{t("session.createFirstShort")}</p>
            <Button onClick={() => setCreateOpen(true)} className="mt-4 rounded-xl gap-2">
              <Plus className="h-4 w-4" />
              {t("session.newSession")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {sessions.map((s: any) => {
            const sc = statusConfig[s.status] || statusConfig.planned;
            const StatusIcon = sc.icon;
            return (
              <Link key={s.id} to={`/teacher/session/${s.id}`}>
                <Card className="rounded-2xl hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-base truncate">
                            {s.session_name || `Session ${new Date(s.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`}
                          </h3>
                          <Badge variant="secondary" className={`${sc.color} gap-1 text-xs`}>
                            <StatusIcon className="h-3 w-3" />
                            {sc.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span>
                            {new Date(s.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <TeacherCreateSessionDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        teacherId={session.teacherId}
        onCreated={refetch}
      />
    </div>
  );
}
