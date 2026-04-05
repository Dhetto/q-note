import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services/userService";
import { sessionService } from "@/services/sessionService";
import { noteService } from "@/services/noteService";
import { reportService } from "@/services/reportService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, BookOpen, FileText, Users, TrendingUp, BarChart3 } from "lucide-react";
import {
  startOfDay, startOfWeek, startOfMonth,
  endOfDay, endOfWeek, endOfMonth,
  subDays, subWeeks, subMonths,
  format, isWithinInterval
} from "date-fns";
import type { TeacherSession } from "@/hooks/useTeacherSession";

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

export default function TeacherReports() {
  const session = useOutletContext<TeacherSession>();
  const [interval, setInterval] = useState<IntervalKey>("daily");
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);

  const { data: students = [], isLoading: l1 } = useQuery({
    queryKey: ["teacher-report-students", session.teacherId],
    queryFn: async () => {
      const { data } = await userService.getTeacherStudents(session.teacherId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  const { data: sessions = [] } = useQuery({
    queryKey: ["teacher-report-sessions", session.teacherId],
    queryFn: async () => {
      const { data } = await sessionService.getTeacherSessions(session.teacherId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  const { data: notes = [] } = useQuery({
    queryKey: ["teacher-report-notes", session.teacherId],
    queryFn: async () => {
      const { data } = await noteService.getTeacherLetterNotes(session.teacherId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  // We need session_students to map sessions to students
  // Since teacher RPCs return sessions with IDs, we fetch session_students for those sessions
  const sessionIds = useMemo(() => sessions.map((s: any) => s.id), [sessions]);

  const { data: sessionStudents = [] } = useQuery({
    queryKey: ["teacher-report-session-students", sessionIds],
    enabled: sessionIds.length > 0,
    queryFn: async () => {
      // Fetch in batches if needed
      const { data } = await reportService.listTeacherReportSessionStudents(sessionIds);
      return data || [];
    },
  });

  const sessionStudentMap = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const ss of sessionStudents) {
      if (!m.has(ss.session_id)) m.set(ss.session_id, []);
      m.get(ss.session_id)!.push(ss.student_id);
    }
    return m;
  }, [sessionStudents]);

  const studentMap = useMemo(() => new Map(students.map((s: any) => [s.id, s.name])), [students]);

  const buckets = useMemo(() => generateBuckets(interval), [interval]);

  const periodData = useMemo(() => {
    return buckets.map(bucket => {
      const inRange = (dateStr: string | null) => {
        if (!dateStr) return false;
        try { return isWithinInterval(new Date(dateStr), { start: bucket.start, end: bucket.end }); }
        catch { return false; }
      };

      const pSessions = sessions.filter((s: any) => inRange(s.started_at || s.created_at));
      const pNotes = notes.filter((n: any) => inRange(n.created_at));

      // Per-student stats
      const perStudent = new Map<string, { sessions: number; notes: number }>();
      for (const s of students) {
        perStudent.set(s.id, { sessions: 0, notes: 0 });
      }

      for (const sess of pSessions) {
        const studs = sessionStudentMap.get(sess.id) || [];
        for (const sid of studs) {
          const stat = perStudent.get(sid);
          if (stat) stat.sessions++;
        }
      }

      for (const n of pNotes) {
        if (n.student_id) {
          const stat = perStudent.get(n.student_id);
          if (stat) stat.notes++;
        }
      }

      const activeStudents = Array.from(perStudent.entries())
        .filter(([, v]) => v.sessions > 0 || v.notes > 0)
        .map(([id, v]) => ({ id, name: studentMap.get(id) || "Unknown", ...v }));

      return {
        label: bucket.label,
        totalSessions: pSessions.length,
        totalNotes: pNotes.length,
        completed: pSessions.filter((s: any) => s.status === "completed").length,
        students: activeStudents,
      };
    });
  }, [buckets, sessions, notes, students, sessionStudentMap, studentMap]);

  const totals = useMemo(() => periodData.reduce(
    (acc, p) => ({ sessions: acc.sessions + p.totalSessions, completed: acc.completed + p.completed, notes: acc.notes + p.totalNotes }),
    { sessions: 0, completed: 0, notes: 0 }
  ), [periodData]);

  const activePeriod = selectedPeriod !== null ? periodData[selectedPeriod] : null;

  if (l1) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Reports</h1>
        <p className="text-muted-foreground mt-1">Teaching activity over time</p>
      </div>

      <Tabs value={interval} onValueChange={v => { setInterval(v as IntervalKey); setSelectedPeriod(null); }}>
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
            <p className="text-xl font-bold text-foreground">{students.length}</p>
            <p className="text-xs text-muted-foreground">Students</p>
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
            <p className="text-xl font-bold text-foreground">{totals.notes}</p>
            <p className="text-xs text-muted-foreground">Corrections</p>
          </CardContent>
        </Card>
      </div>

      {/* Period cards */}
      <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
        {periodData.map((p, idx) => {
          const hasActivity = p.totalSessions > 0 || p.totalNotes > 0;
          const isSelected = selectedPeriod === idx;
          return (
            <Card
              key={idx}
              className={`cursor-pointer transition-all rounded-2xl ${isSelected ? "ring-2 ring-primary shadow-md" : ""} ${!hasActivity ? "opacity-50" : ""}`}
              onClick={() => setSelectedPeriod(isSelected ? null : idx)}
            >
              <CardHeader className="pb-2 pt-3 px-3">
                <CardTitle className="text-xs font-medium text-muted-foreground truncate">{p.label}</CardTitle>
              </CardHeader>
              <CardContent className="px-3 pb-3 space-y-1">
                <div className="flex items-center gap-1 text-sm">
                  <Calendar className="h-3 w-3 text-primary" />
                  <span className="font-semibold">{p.totalSessions}</span>
                  <span className="text-muted-foreground text-xs">sess</span>
                </div>
                <div className="flex items-center gap-1 text-sm">
                  <FileText className="h-3 w-3 text-orange-500" />
                  <span className="font-semibold">{p.totalNotes}</span>
                  <span className="text-muted-foreground text-xs">notes</span>
                </div>
                <div className="flex items-center gap-1 text-sm">
                  <Users className="h-3 w-3 text-blue-500" />
                  <span className="font-semibold">{p.students.length}</span>
                  <span className="text-muted-foreground text-xs">active</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Detail table for selected period */}
      {activePeriod && (
        <Card className="rounded-2xl border-border/60">
          <CardHeader className="pb-3">
            <CardTitle className="text-base flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" />
              {activePeriod.label} — Per Student
            </CardTitle>
          </CardHeader>
          <CardContent>
            {activePeriod.students.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">No student activity in this period.</p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead className="text-center">Sessions</TableHead>
                    <TableHead className="text-center">Corrections</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {activePeriod.students.map(s => (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell className="text-center"><Badge variant="secondary">{s.sessions}</Badge></TableCell>
                      <TableCell className="text-center"><Badge variant="outline">{s.notes}</Badge></TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
