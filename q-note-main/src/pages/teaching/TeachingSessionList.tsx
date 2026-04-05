import { useState } from "react";
import { Link } from "react-router-dom";
import { Plus, Play, CheckCircle2, Clock, Trash2, BookOpen, Users } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useTeachingSessions } from "@/hooks/useTeachingSessions";
import { useTeachers } from "@/hooks/useTeachers";
import { useBooks } from "@/hooks/useBooks";
import { CreateSessionDialog } from "@/components/teaching/CreateSessionDialog";
import { useTranslation } from "react-i18next";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Skeleton } from "@/components/ui/skeleton";

export default function TeachingSessionList() {
  const { sessions, isLoading, deleteSession } = useTeachingSessions();
  const { teachers } = useTeachers();
  const { books } = useBooks();
  const [createOpen, setCreateOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const { t } = useTranslation();

  const statusConfig: Record<string, { label: string; color: string; icon: React.ElementType }> = {
    planned: { label: t("session.planned"), color: "bg-muted text-muted-foreground", icon: Clock },
    active: { label: t("session.active"), color: "bg-primary/10 text-primary", icon: Play },
    completed: { label: t("session.completed"), color: "bg-green-100 text-green-700", icon: CheckCircle2 },
  };

  const getTeacherName = (id: string | null) => teachers.find(t => t.id === id)?.name ?? "—";
  const getBookTitle = (id: string | null) => books.find(b => b.id === id)?.title ?? "—";

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-48" />
          <Skeleton className="h-10 w-36" />
        </div>
        {[1, 2, 3].map(i => <Skeleton key={i} className="h-28 w-full rounded-2xl" />)}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{t("session.teachingSessions")}</h1>
          <p className="text-sm text-muted-foreground">{t("session.manageSessionsDesc")}</p>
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
            <p className="text-sm text-muted-foreground mt-1">{t("session.createFirst")}</p>
            <Button onClick={() => setCreateOpen(true)} className="mt-4 rounded-xl gap-2">
              <Plus className="h-4 w-4" />
              {t("session.newSession")}
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {sessions.map(session => {
            const sc = statusConfig[session.status] || statusConfig.planned;
            const StatusIcon = sc.icon;
            return (
              <Link key={session.id} to={`/teaching/${session.id}`}>
                <Card className="rounded-2xl hover:shadow-md transition-shadow cursor-pointer">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div className="space-y-1 flex-1 min-w-0">
                        <div className="flex items-center gap-3">
                          <h3 className="font-semibold text-base truncate">
                            {session.session_name || `Session ${new Date(session.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short" })}`}
                          </h3>
                          <Badge variant="secondary" className={`${sc.color} gap-1 text-xs`}>
                            <StatusIcon className="h-3 w-3" />
                            {sc.label}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                          <span className="flex items-center gap-1">
                            <Users className="h-3.5 w-3.5" />
                            {getTeacherName(session.teacher_id)}
                          </span>
                          {session.book_id && (
                            <span className="flex items-center gap-1">
                              <BookOpen className="h-3.5 w-3.5" />
                              {getBookTitle(session.book_id)}
                              {session.book_number && ` #${session.book_number}`}
                            </span>
                          )}
                          <span>
                            {new Date(session.created_at).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
                          </span>
                        </div>
                      </div>
                      <Button
                        variant="ghost" size="icon"
                        className="shrink-0 text-muted-foreground hover:text-destructive"
                        onClick={(e) => { e.preventDefault(); setDeleteId(session.id); }}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      <CreateSessionDialog open={createOpen} onOpenChange={setCreateOpen} />

      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("session.deleteSession")}</AlertDialogTitle>
            <AlertDialogDescription>{t("session.deleteSessionDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (deleteId) { deleteSession(deleteId); setDeleteId(null); } }}
            >
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
