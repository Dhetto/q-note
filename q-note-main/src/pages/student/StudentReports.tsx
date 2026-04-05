import { useState, useMemo } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { noteService } from "@/services/noteService";
import { reportService } from "@/services/reportService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar, BookOpen, FileText, BarChart3, TrendingUp } from "lucide-react";
import {
  startOfDay, startOfWeek, startOfMonth,
  endOfDay, endOfWeek, endOfMonth,
  subDays, subWeeks, subMonths,
  format, isWithinInterval
} from "date-fns";
import type { StudentSession } from "@/hooks/useStudentSession";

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

export default function StudentReports() {
  const session = useOutletContext<StudentSession>();
  const [interval, setInterval] = useState<IntervalKey>("daily");

  const { data: sessions = [], isLoading: l1 } = useQuery({
    queryKey: ["student-report-sessions", session.studentId],
    queryFn: async () => {
      const { data } = await noteService.getStudentClassSessions(session.studentId);
      return ((typeof data === "string" ? JSON.parse(data) : data) as any[]) || [];
    },
  });

  const { data: letterNotes = [], isLoading: l2 } = useQuery({
    queryKey: ["student-report-letter", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentLetterNotes(session.studentId);
      return data || [];
    },
  });

  const { data: surahNotes = [] } = useQuery({
    queryKey: ["student-report-surah", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentSurahNotes(session.studentId);
      return data || [];
    },
  });

  const { data: readingProgress = [] } = useQuery({
    queryKey: ["student-report-reading", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentReadingProgress(session.studentId);
      return data || [];
    },
  });

  const buckets = useMemo(() => generateBuckets(interval), [interval]);

  const periodData = useMemo(() => {
    return buckets.map(bucket => {
      const inRange = (dateStr: string | null) => {
        if (!dateStr) return false;
        try { return isWithinInterval(new Date(dateStr), { start: bucket.start, end: bucket.end }); }
        catch { return false; }
      };
      const pSessions = sessions.filter((s: any) => inRange(s.started_at || s.created_at));
      const pLetterNotes = letterNotes.filter(n => inRange(n.created_at));
      const pSurahNotes = surahNotes.filter(n => inRange(n.created_at));
      const pReading = readingProgress.filter(r => inRange(r.created_at));
      const pages = pReading.reduce((sum, r) => sum + (r.last_page_read || 0), 0);
      const completed = pSessions.filter((s: any) => s.status === "completed").length;
      return { label: bucket.label, sessions: pSessions.length, completed, pages, letterNotes: pLetterNotes.length, surahNotes: pSurahNotes.length };
    });
  }, [buckets, sessions, letterNotes, surahNotes, readingProgress]);

  const totals = useMemo(() => periodData.reduce(
    (acc, p) => ({ sessions: acc.sessions + p.sessions, completed: acc.completed + p.completed, pages: acc.pages + p.pages, letterNotes: acc.letterNotes + p.letterNotes, surahNotes: acc.surahNotes + p.surahNotes }),
    { sessions: 0, completed: 0, pages: 0, letterNotes: 0, surahNotes: 0 }
  ), [periodData]);

  if (l1 || l2) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><div className="grid grid-cols-2 gap-4">{[1,2,3,4].map(i => <Skeleton key={i} className="h-28" />)}</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Reports</h1>
        <p className="text-muted-foreground mt-1">Your learning progress over time</p>
      </div>

      <Tabs value={interval} onValueChange={v => setInterval(v as IntervalKey)}>
        <TabsList>
          <TabsTrigger value="daily">Daily</TabsTrigger>
          <TabsTrigger value="weekly">Weekly</TabsTrigger>
          <TabsTrigger value="monthly">Monthly</TabsTrigger>
        </TabsList>
      </Tabs>

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <Calendar className="h-5 w-5 mx-auto mb-1 text-primary" />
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
            <BookOpen className="h-5 w-5 mx-auto mb-1 text-emerald-600" />
            <p className="text-xl font-bold text-foreground">{totals.pages}</p>
            <p className="text-xs text-muted-foreground">Pages</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <FileText className="h-5 w-5 mx-auto mb-1 text-orange-600" />
            <p className="text-xl font-bold text-foreground">{totals.letterNotes}</p>
            <p className="text-xs text-muted-foreground">Letter Notes</p>
          </CardContent>
        </Card>
        <Card className="rounded-2xl border-border/60">
          <CardContent className="p-4 text-center">
            <FileText className="h-5 w-5 mx-auto mb-1 text-blue-600" />
            <p className="text-xl font-bold text-foreground">{totals.surahNotes}</p>
            <p className="text-xs text-muted-foreground">Surah Notes</p>
          </CardContent>
        </Card>
      </div>

      {/* Period breakdown */}
      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Progress Breakdown
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {periodData.map((p, idx) => {
            const hasActivity = p.sessions > 0 || p.pages > 0 || p.letterNotes > 0 || p.surahNotes > 0;
            return (
              <div key={idx} className={`flex items-center justify-between p-3 rounded-xl ${hasActivity ? "bg-muted/30" : "bg-muted/10 opacity-50"}`}>
                <p className="text-sm font-medium text-foreground min-w-[120px]">{p.label}</p>
                <div className="flex gap-4 text-xs">
                  <div className="text-center">
                    <p className="font-bold text-foreground">{p.sessions}</p>
                    <p className="text-muted-foreground">Sessions</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-foreground">{p.pages}</p>
                    <p className="text-muted-foreground">Pages</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-foreground">{p.letterNotes}</p>
                    <p className="text-muted-foreground">Letters</p>
                  </div>
                  <div className="text-center">
                    <p className="font-bold text-foreground">{p.surahNotes}</p>
                    <p className="text-muted-foreground">Surah</p>
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
