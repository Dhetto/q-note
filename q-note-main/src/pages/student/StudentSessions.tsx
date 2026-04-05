import { useOutletContext, Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Loader2, Calendar, User, BookOpen, ArrowRight } from "lucide-react";
import { useStudentClassSessions } from "@/hooks/useStudentClassSessions";
import type { StudentSession } from "@/hooks/useStudentSession";
import { format } from "date-fns";

export default function StudentSessions() {
  const session = useOutletContext<StudentSession>();
  const { t } = useTranslation();
  const { data: sessions = [], isLoading } = useStudentClassSessions(session.studentId);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-500/15 text-green-700 border-green-200 dark:text-green-400">{t("studentSession.statusActive")}</Badge>;
      case "completed":
        return <Badge variant="secondary">{t("studentSession.statusCompleted")}</Badge>;
      default:
        return <Badge variant="outline">{t("studentSession.statusPlanned")}</Badge>;
    }
  };

  const getModuleLabel = (moduleKey: string | null) => {
    if (!moduleKey) return null;
    const labels: Record<string, string> = {
      hurf_makhraj: "Tahsin",
      tajweed: "Tajweed",
      tahfidz: "Tahfidz",
    };
    return labels[moduleKey] || moduleKey;
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">{t("studentSession.title")}</h1>
        <p className="text-muted-foreground mt-1">{t("studentSession.subtitle")}</p>
      </div>

      {sessions.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <BookOpen className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold text-foreground">{t("studentSession.noSessions")}</h3>
            <p className="text-sm text-muted-foreground mt-1">{t("studentSession.noSessionsDesc")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {sessions.map((s) => (
            <Card key={s.id} className="border border-border/60 hover:shadow-md transition-shadow rounded-xl">
              <CardContent className="p-5">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1 min-w-0 space-y-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base font-semibold text-foreground truncate">
                        {s.session_name || t("studentSession.untitledSession")}
                      </h3>
                      {getStatusBadge(s.status)}
                      {s.module_key && (
                        <Badge variant="outline" className="text-xs">
                          {getModuleLabel(s.module_key)}
                        </Badge>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-muted-foreground">
                      {s.teacher_name && (
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5" />
                          {s.teacher_name}
                        </span>
                      )}
                      {s.book_title && (
                        <span className="flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5" />
                          {s.book_title}
                        </span>
                      )}
                      <span className="flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5" />
                        {s.started_at
                          ? format(new Date(s.started_at), "dd MMM yyyy, HH:mm")
                          : format(new Date(s.created_at), "dd MMM yyyy")}
                      </span>
                    </div>

                    {(s.start_page || s.book_number) && (
                      <p className="text-xs text-muted-foreground">
                        {s.book_number && `${t("studentSession.chapter")}: ${s.book_number}`}
                        {s.book_number && s.start_page && " • "}
                        {s.start_page && `${t("studentSession.page")}: ${s.start_page}`}
                        {s.end_page && ` - ${s.end_page}`}
                      </p>
                    )}
                  </div>

                  <div className="flex-shrink-0">
                    {s.status === "active" ? (
                      <Button asChild size="sm" className="rounded-lg gap-1.5">
                        <Link to={`/student/session/${s.id}`}>
                          {t("studentSession.joinSession")}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    ) : s.status === "completed" ? (
                      <Button asChild variant="outline" size="sm" className="rounded-lg gap-1.5">
                        <Link to={`/student/session/${s.id}`}>
                          {t("studentSession.viewSession")}
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                      </Button>
                    ) : null}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
