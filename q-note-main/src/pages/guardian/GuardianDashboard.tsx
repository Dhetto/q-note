import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Calendar, FileText } from "lucide-react";
import type { GuardianSession } from "@/hooks/useGuardianSession";
import { userService } from "@/services/userService";

export default function GuardianDashboard() {
  const session = useOutletContext<GuardianSession>();

  const { data: children = [], isLoading } = useQuery({
    queryKey: ["guardian-children", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildren(session.guardianId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["guardian-sessions", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildrenSessions(session.guardianId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const totalNotes = children.reduce((sum: number, c: any) => sum + (c.notes_count || 0), 0);
  const recentSessions = sessions.slice(0, 5);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-3 gap-4">{[1,2,3].map(i => <Skeleton key={i} className="h-28" />)}</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Welcome, {session.guardianName}</h1>
        <p className="text-muted-foreground mt-1">Overview of your children's learning progress.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <Users className="h-6 w-6 text-primary" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{children.length}</p>
              <p className="text-sm text-muted-foreground">Children</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-blue-500/10 flex items-center justify-center">
              <Calendar className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{sessions.length}</p>
              <p className="text-sm text-muted-foreground">Total Sessions</p>
            </div>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-5 flex items-center gap-4">
            <div className="h-12 w-12 rounded-xl bg-orange-500/10 flex items-center justify-center">
              <FileText className="h-6 w-6 text-orange-600" />
            </div>
            <div>
              <p className="text-2xl font-bold text-foreground">{totalNotes}</p>
              <p className="text-sm text-muted-foreground">Total Corrections</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-lg">Your Children</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {children.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">No children linked yet.</p>
          ) : (
            children.map((c: any) => {
              const initials = c.name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2);
              return (
                <div key={c.id} className="flex items-center gap-4 p-3 rounded-xl bg-muted/30">
                  <Avatar className="h-10 w-10 border-2 border-primary/10">
                    <AvatarImage src={c.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold text-sm">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1">
                    <p className="font-medium text-foreground text-sm">{c.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {c.age ? `Age ${c.age}` : ""}{c.level ? ` • ${c.level}` : ""}{c.teacher_name ? ` • Teacher: ${c.teacher_name}` : ""}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Badge variant="secondary" className="rounded-lg gap-1"><FileText className="h-3 w-3" />{c.notes_count || 0}</Badge>
                    <Badge variant="secondary" className="rounded-lg gap-1"><Calendar className="h-3 w-3" />{c.sessions_count || 0}</Badge>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-lg">Recent Sessions</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {recentSessions.length === 0 ? (
            <p className="text-muted-foreground text-center py-8 text-sm">No sessions yet.</p>
          ) : (
            recentSessions.map((s: any) => (
              <div key={s.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
                <div>
                  <p className="text-sm font-medium text-foreground">{s.session_name || "Unnamed"}</p>
                  <p className="text-xs text-muted-foreground">{s.student_name} • {s.teacher_name || "—"}</p>
                </div>
                <div className="text-right">
                  <Badge variant={s.status === "active" ? "default" : "secondary"} className="rounded-lg">{s.status}</Badge>
                  <p className="text-xs text-muted-foreground mt-1">{new Date(s.created_at).toLocaleDateString()}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
