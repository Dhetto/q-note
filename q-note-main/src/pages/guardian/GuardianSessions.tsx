import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, Calendar } from "lucide-react";
import type { GuardianSession } from "@/hooks/useGuardianSession";
import { userService } from "@/services/userService";

const statusConfig: Record<string, { label: string; color: string }> = {
  planned: { label: "Planned", color: "bg-muted text-muted-foreground" },
  active: { label: "Active", color: "bg-primary/10 text-primary" },
  completed: { label: "Completed", color: "bg-secondary/10 text-secondary-foreground" },
};

export default function GuardianSessions() {
  const session = useOutletContext<GuardianSession>();
  const [search, setSearch] = useState("");

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["guardian-sessions", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildrenSessions(session.guardianId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const filtered = sessions.filter((s: any) =>
    !search || s.session_name?.toLowerCase().includes(search.toLowerCase()) || s.student_name?.toLowerCase().includes(search.toLowerCase())
  );

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Sessions</h1>
        <p className="text-muted-foreground mt-1">{sessions.length} class sessions for your children</p>
      </div>

      <div className="relative max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search sessions..." className="pl-9 rounded-xl" value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>

      {filtered.length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No sessions found.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {filtered.map((s: any) => {
            const cfg = statusConfig[s.status] || statusConfig.planned;
            return (
              <Card key={s.id} className="rounded-2xl border-border/60 shadow-sm">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-medium text-foreground">{s.session_name || "Unnamed Session"}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {s.student_name} • {s.teacher_name || "—"}{s.book_title ? ` • ${s.book_title}` : ""}
                    </p>
                  </div>
                  <div className="text-right">
                    <Badge className={`${cfg.color} rounded-lg border-0`}>{cfg.label}</Badge>
                    <p className="text-xs text-muted-foreground mt-1">{new Date(s.created_at).toLocaleDateString()}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
