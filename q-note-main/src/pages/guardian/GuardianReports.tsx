import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services/userService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, Calendar, FileText, BarChart3, TrendingUp } from "lucide-react";
import {
  startOfDay, startOfWeek, startOfMonth,
  endOfDay, endOfWeek, endOfMonth,
  subDays, subWeeks, subMonths,
  format, isWithinInterval
} from "date-fns";
import type { GuardianSession } from "@/hooks/useGuardianSession";

type IntervalKey = "daily" | "weekly" | "monthly";

function generateBuckets(key: IntervalKey) {
  const now = new Date();
  const count = key === "daily" ? 7 : key === "weekly" ? 4 : 6;
  const buckets: { start: Date; end: Date; label: string }[] = [];
  for (let i = count - 1; i >= 0; i--) {
    let s: Date, e: Date, label: string;
    switch (key) {
      case "daily":
        s = startOfDay(subDays(now, i)); e = endOfDay(subDays(now, i));
        label = format(s, "EEE, dd MMM"); break;
      case "weekly":
        s = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        e = endOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        label = `${format(s, "dd MMM")} – ${format(e, "dd MMM")}`; break;
      case "monthly":
        s = startOfMonth(subMonths(now, i)); e = endOfMonth(subMonths(now, i));
        label = format(s, "MMM yyyy"); break;
    }
    buckets.push({ start: s, end: e, label });
  }
  return buckets;
}

export default function GuardianReports() {
  const session = useOutletContext<GuardianSession>();
  const [interval, setInterval] = useState<IntervalKey>("daily");

  const { data: children = [], isLoading } = useQuery({
    queryKey: ["guardian-children", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildren(session.guardianId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  const { data: childSessions = [] } = useQuery({
    queryKey: ["guardian-sessions", session.guardianId],
    queryFn: async () => {
      const { data } = await userService.getGuardianChildrenSessions(session.guardianId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  const childMap = useMemo(() => new Map(children.map((c: any) => [c.id, c])), [children]);

  const buckets = useMemo(() => generateBuckets(interval), [interval]);

  const periodData = useMemo(() => {
    return buckets.map(bucket => {
      const inRange = (dateStr: string | null) => {
        if (!dateStr) return false;
        try { return isWithinInterval(new Date(dateStr), { start: bucket.start, end: bucket.end }); }
        catch { return false; }
      };

      const pSessions = childSessions.filter((s: any) => inRange(s.started_at || s.created_at));
      const completed = pSessions.filter((s: any) => s.status === "completed").length;

      // Per-child breakdown
      const perChild = new Map<string, { sessions: number; completed: number }>();
      for (const c of children) {
        perChild.set(c.id, { sessions: 0, completed: 0 });
      }
      for (const s of pSessions) {
        const stat = perChild.get(s.student_id);
        if (stat) {
          stat.sessions++;
          if (s.status === "completed") stat.completed++;
        }
      }

      const activeChildren = Array.from(perChild.entries())
        .filter(([, v]) => v.sessions > 0)
        .map(([id, v]) => {
          const child = childMap.get(id);
          return { id, name: child?.name || "Unknown", ...v, notesCount: child?.notes_count || 0 };
        });

      return { label: bucket.label, totalSessions: pSessions.length, completed, children: activeChildren };
    });
  }, [buckets, childSessions, children, childMap]);

  const totals = useMemo(() => ({
    children: children.length,
    sessions: periodData.reduce((s, p) => s + p.totalSessions, 0),
    completed: periodData.reduce((s, p) => s + p.completed, 0),
    totalNotes: children.reduce((s: number, c: any) => s + (c.notes_count || 0), 0),
  }), [periodData, children]);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-muted-foreground mt-1">Learning progress overview for your children</p>
      </div>

      <Tabs value={interval} onValueChange={v => setInterval(v as IntervalKey)}>
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <Users className="h-5 w-5 mx-auto mb-1 text-primary" />
            <p className="text-xl font-bold text-foreground">{totals.children}</p>
            <p className="text-xs text-muted-foreground">Children</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <Calendar className="h-5 w-5 mx-auto mb-1 text-blue-600" />
            <p className="text-xl font-bold text-foreground">{totals.sessions}</p>
            <p className="text-xs text-muted-foreground">Sessions</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <BarChart3 className="h-5 w-5 mx-auto mb-1 text-green-600" />
            <p className="text-xl font-bold text-foreground">{totals.completed}</p>
            <p className="text-xs text-muted-foreground">Completed</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <FileText className="h-5 w-5 mx-auto mb-1 text-orange-600" />
            <p className="text-xl font-bold text-foreground">{totals.totalNotes}</p>
            <p className="text-xs text-muted-foreground">Total Notes</p>
          </CardContent>
        </Card>
      </div>

      {/* Period breakdown per child */}
      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Progress Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {periodData.map((p, idx) => {
            const hasActivity = p.totalSessions > 0;
            return (
              <div key={idx} className={`rounded-xl p-3 ${hasActivity ? "bg-muted/30" : "bg-muted/10 opacity-50"}`}>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-sm font-medium text-foreground">{p.label}</p>
                  <div className="flex gap-3 text-xs">
                    <span><span className="font-bold">{p.totalSessions}</span> sessions</span>
                    <span><span className="font-bold">{p.completed}</span> completed</span>
                  </div>
                </div>
                {p.children.length > 0 && (
                  <div className="space-y-1 ml-2">
                    {p.children.map(c => (
                      <div key={c.id} className="flex items-center justify-between text-xs">
                        <span className="text-foreground">{c.name}</span>
                        <div className="flex gap-3 text-muted-foreground">
                          <span>{c.sessions} sess</span>
                          <span>{c.completed} done</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Per child summary */}
      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-base">Per Child Summary</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          {children.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No children linked.</p>
          ) : (
            children.map((c: any) => (
              <div key={c.id} className="flex items-center justify-between p-3 rounded-xl bg-muted/30">
                <div>
                  <p className="font-medium text-foreground text-sm">{c.name}</p>
                  <p className="text-xs text-muted-foreground">{c.level || "—"} • Teacher: {c.teacher_name || "—"}</p>
                </div>
                <div className="flex gap-4 text-sm">
                  <div className="text-center">
                    <p className="font-bold text-foreground">{c.sessions_count || 0}</p>
                    <p className="text-xs text-muted-foreground">Sessions</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-foreground">{c.notes_count || 0}</p>
                    <p className="text-xs text-muted-foreground">Notes</p>
                  </div>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
