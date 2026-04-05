import { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { reportService } from "@/services/reportService";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Users, BookOpen, StickyNote, AlertTriangle, Calendar, TrendingUp } from "lucide-react";
import {
  startOfDay, startOfWeek, startOfMonth, startOfQuarter, startOfYear,
  endOfDay, endOfWeek, endOfMonth, endOfQuarter, endOfYear,
  subDays, subWeeks, subMonths, subQuarters, subYears,
  format, isWithinInterval
} from "date-fns";

type IntervalKey = "daily" | "weekly" | "monthly" | "quarterly" | "yearly";

interface StudentRow {
  id: string;
  name: string;
  pagesRead: number;
  letterNotes: number;
  surahNotes: number;
  sessions: number;
}

interface TeacherRow {
  id: string;
  name: string;
  letterNotes: number;
  surahNotes: number;
  sessions: number;
  studentsCount: number;
}

interface PeriodBucket {
  label: string;
  start: Date;
  end: Date;
  totalSessions: number;
  totalPages: number;
  totalLetterNotes: number;
  totalSurahNotes: number;
  students: StudentRow[];
  teachers: TeacherRow[];
}

function getPeriodsCount(key: IntervalKey): number {
  switch (key) {
    case "daily": return 7;
    case "weekly": return 8;
    case "monthly": return 6;
    case "quarterly": return 4;
    case "yearly": return 3;
  }
}

function generateBuckets(key: IntervalKey): { start: Date; end: Date; label: string }[] {
  const now = new Date();
  const count = getPeriodsCount(key);
  const buckets: { start: Date; end: Date; label: string }[] = [];

  for (let i = count - 1; i >= 0; i--) {
    let s: Date, e: Date, label: string;
    switch (key) {
      case "daily":
        s = startOfDay(subDays(now, i));
        e = endOfDay(subDays(now, i));
        label = format(s, "EEE, dd MMM");
        break;
      case "weekly":
        s = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        e = endOfWeek(subWeeks(now, i), { weekStartsOn: 1 });
        label = `${format(s, "dd MMM")} – ${format(e, "dd MMM")}`;
        break;
      case "monthly":
        s = startOfMonth(subMonths(now, i));
        e = endOfMonth(subMonths(now, i));
        label = format(s, "MMM yyyy");
        break;
      case "quarterly":
        s = startOfQuarter(subQuarters(now, i));
        e = endOfQuarter(subQuarters(now, i));
        label = `Q${Math.ceil((s.getMonth() + 1) / 3)} ${format(s, "yyyy")}`;
        break;
      case "yearly":
        s = startOfYear(subYears(now, i));
        e = endOfYear(subYears(now, i));
        label = format(s, "yyyy");
        break;
    }
    buckets.push({ start: s, end: e, label });
  }
  return buckets;
}

export default function ByDateInterval() {
  const [interval, setInterval] = useState<IntervalKey>("daily");
  const [selectedPeriod, setSelectedPeriod] = useState<number | null>(null);
  const { t } = useTranslation();

  const intervals = [
    { key: "daily" as IntervalKey, label: t("report.daily"), title: t("report.dailyProgress") },
    { key: "weekly" as IntervalKey, label: t("report.weekly"), title: t("report.weeklyProgress") },
    { key: "monthly" as IntervalKey, label: t("report.monthly"), title: t("report.monthlyProgress") },
    { key: "quarterly" as IntervalKey, label: t("report.quarterly"), title: t("report.quarterlyProgress") },
    { key: "yearly" as IntervalKey, label: t("report.yearly"), title: t("report.yearlyProgress") },
  ];

  // Fetch all needed data
  const { data: sessions = [] } = useQuery({
    queryKey: ["report-sessions"],
    queryFn: async () => {
      const { data, error } = await reportService.listReportSessions();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: sessionStudents = [] } = useQuery({
    queryKey: ["report-session-students"],
    queryFn: async () => {
      const { data, error } = await reportService.listAllSessionStudents();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: readingProgress = [] } = useQuery({
    queryKey: ["report-reading-progress"],
    queryFn: async () => {
      const { data, error } = await reportService.listReportReadingProgress();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: letterNotes = [] } = useQuery({
    queryKey: ["report-letter-notes"],
    queryFn: async () => {
      const { data, error } = await reportService.listReportLetterNotes();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: surahNotes = [] } = useQuery({
    queryKey: ["report-surah-notes"],
    queryFn: async () => {
      const { data, error } = await reportService.listReportSurahNotes();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["report-students"],
    queryFn: async () => {
      const { data, error } = await reportService.listStudentDirectory();
      if (error) throw error;
      return data || [];
    },
  });

  const { data: teachers = [] } = useQuery({
    queryKey: ["report-teachers"],
    queryFn: async () => {
      const { data, error } = await reportService.listTeacherDirectory();
      if (error) throw error;
      return data || [];
    },
  });

  const studentMap = useMemo(() => new Map(students.map(s => [s.id, s.name])), [students]);
  const teacherMap = useMemo(() => new Map(teachers.map(t => [t.id, t.name])), [teachers]);

  // Build session -> students mapping
  const sessionStudentMap = useMemo(() => {
    const m = new Map<string, string[]>();
    for (const ss of sessionStudents) {
      if (!m.has(ss.session_id)) m.set(ss.session_id, []);
      m.get(ss.session_id)!.push(ss.student_id);
    }
    return m;
  }, [sessionStudents]);

  const buckets = useMemo(() => generateBuckets(interval), [interval]);

  const periodData: PeriodBucket[] = useMemo(() => {
    return buckets.map(bucket => {
      const inRange = (dateStr: string | null) => {
        if (!dateStr) return false;
        const d = new Date(dateStr);
        return isWithinInterval(d, { start: bucket.start, end: bucket.end });
      };

      // Sessions in this period
      const periodSessions = sessions.filter(s => inRange(s.started_at || s.created_at));

      // Reading progress in this period
      const periodReading = readingProgress.filter(r => inRange(r.created_at));

      // Notes in this period
      const periodLetterNotes = letterNotes.filter(n => inRange(n.created_at));
      const periodSurahNotes = surahNotes.filter(n => inRange(n.created_at));

      // Student aggregation
      const studentStats = new Map<string, StudentRow>();
      for (const s of students) {
        studentStats.set(s.id, {
          id: s.id,
          name: s.name,
          pagesRead: 0,
          letterNotes: 0,
          surahNotes: 0,
          sessions: 0,
        });
      }

      // Count sessions per student
      for (const sess of periodSessions) {
        const studs = sessionStudentMap.get(sess.id) || [];
        for (const sid of studs) {
          const stat = studentStats.get(sid);
          if (stat) stat.sessions++;
        }
      }

      // Count pages per student
      for (const rp of periodReading) {
        if (rp.student_id) {
          const stat = studentStats.get(rp.student_id);
          if (stat && rp.last_page_read) stat.pagesRead += rp.last_page_read;
        }
      }

      // Count notes per student
      for (const n of periodLetterNotes) {
        if (n.student_id) {
          const stat = studentStats.get(n.student_id);
          if (stat) stat.letterNotes++;
        }
      }
      for (const n of periodSurahNotes) {
        if (n.student_id) {
          const stat = studentStats.get(n.student_id);
          if (stat) stat.surahNotes++;
        }
      }

      // Teacher aggregation
      const teacherStats = new Map<string, TeacherRow>();
      for (const t of teachers) {
        teacherStats.set(t.id, {
          id: t.id,
          name: t.name,
          letterNotes: 0,
          surahNotes: 0,
          sessions: 0,
          studentsCount: 0,
        });
      }

      for (const sess of periodSessions) {
        if (sess.teacher_id) {
          const stat = teacherStats.get(sess.teacher_id);
          if (stat) {
            stat.sessions++;
            const studs = sessionStudentMap.get(sess.id) || [];
            stat.studentsCount += studs.length;
          }
        }
      }

      for (const n of periodLetterNotes) {
        if (n.teacher_id) {
          const stat = teacherStats.get(n.teacher_id);
          if (stat) stat.letterNotes++;
        }
      }
      for (const n of periodSurahNotes) {
        if (n.teacher_id) {
          const stat = teacherStats.get(n.teacher_id);
          if (stat) stat.surahNotes++;
        }
      }

      // Filter to only students/teachers with activity
      const activeStudents = Array.from(studentStats.values()).filter(
        s => s.sessions > 0 || s.pagesRead > 0 || s.letterNotes > 0 || s.surahNotes > 0
      );
      const activeTeachers = Array.from(teacherStats.values()).filter(
        t => t.sessions > 0 || t.letterNotes > 0 || t.surahNotes > 0
      );

      return {
        label: bucket.label,
        start: bucket.start,
        end: bucket.end,
        totalSessions: periodSessions.length,
        totalPages: periodReading.reduce((sum, r) => sum + (r.last_page_read || 0), 0),
        totalLetterNotes: periodLetterNotes.length,
        totalSurahNotes: periodSurahNotes.length,
        students: activeStudents,
        teachers: activeTeachers,
      };
    });
  }, [buckets, sessions, readingProgress, letterNotes, surahNotes, students, teachers, sessionStudentMap]);

  const activePeriod = selectedPeriod !== null ? periodData[selectedPeriod] : null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">{t("report.byDateTitle")}</h1>
        <p className="text-muted-foreground mt-2">{t("report.byDateDesc")}</p>
      </div>

      <Tabs value={interval} onValueChange={(v) => { setInterval(v as IntervalKey); setSelectedPeriod(null); }}>
        <TabsList>
          {intervals.map(i => (
            <TabsTrigger key={i.key} value={i.key}>{i.label}</TabsTrigger>
          ))}
        </TabsList>

        {intervals.map(intv => (
          <TabsContent key={intv.key} value={intv.key} className="space-y-4">
            {/* Summary cards per period */}
            <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-7">
              {periodData.map((p, idx) => {
                const hasActivity = p.totalSessions > 0 || p.totalPages > 0 || p.totalLetterNotes > 0 || p.totalSurahNotes > 0;
                const isSelected = selectedPeriod === idx;
                return (
                  <Card
                    key={idx}
                    className={`cursor-pointer transition-all ${isSelected ? "ring-2 ring-primary shadow-md" : ""} ${!hasActivity ? "opacity-50" : ""}`}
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
                        <BookOpen className="h-3 w-3 text-emerald-500" />
                        <span className="font-semibold">{p.totalPages}</span>
                        <span className="text-muted-foreground text-xs">pages</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm">
                        <StickyNote className="h-3 w-3 text-amber-500" />
                        <span className="font-semibold">{p.totalLetterNotes + p.totalSurahNotes}</span>
                        <span className="text-muted-foreground text-xs">notes</span>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>

            {/* Totals row */}
            <div className="grid gap-4 grid-cols-2 md:grid-cols-4">
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <Calendar className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{periodData.reduce((s, p) => s + p.totalSessions, 0)}</p>
                    <p className="text-xs text-muted-foreground">Total Sessions</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-emerald-500/10">
                    <BookOpen className="h-5 w-5 text-emerald-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{periodData.reduce((s, p) => s + p.totalPages, 0)}</p>
                    <p className="text-xs text-muted-foreground">Pages Read</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/10">
                    <StickyNote className="h-5 w-5 text-amber-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{periodData.reduce((s, p) => s + p.totalLetterNotes, 0)}</p>
                    <p className="text-xs text-muted-foreground">Letter Notes</p>
                  </div>
                </CardContent>
              </Card>
              <Card>
                <CardContent className="pt-4 flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-purple-500/10">
                    <AlertTriangle className="h-5 w-5 text-purple-500" />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{periodData.reduce((s, p) => s + p.totalSurahNotes, 0)}</p>
                    <p className="text-xs text-muted-foreground">Surah Notes</p>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detail view when a period is selected */}
            {activePeriod && (
              <div className="space-y-4">
                <h2 className="text-lg font-semibold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Details for {activePeriod.label}
                </h2>

                {/* Students table */}
                {activePeriod.students.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Students ({activePeriod.students.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead className="text-center">Sessions</TableHead>
                            <TableHead className="text-center">Pages Read</TableHead>
                            <TableHead className="text-center">Letter Notes</TableHead>
                            <TableHead className="text-center">Surah Notes</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activePeriod.students.map(s => (
                            <TableRow key={s.id}>
                              <TableCell className="font-medium">{s.name}</TableCell>
                              <TableCell className="text-center">
                                <Badge variant="secondary">{s.sessions}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-emerald-600">{s.pagesRead}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-amber-600">{s.letterNotes}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-purple-600">{s.surahNotes}</Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}

                {/* Teachers table */}
                {activePeriod.teachers.length > 0 && (
                  <Card>
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Users className="h-4 w-4" />
                        Teachers ({activePeriod.teachers.length})
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <Table>
                        <TableHeader>
                          <TableRow>
                            <TableHead>Name</TableHead>
                            <TableHead className="text-center">Sessions</TableHead>
                            <TableHead className="text-center">Students Taught</TableHead>
                            <TableHead className="text-center">Letter Notes</TableHead>
                            <TableHead className="text-center">Surah Notes</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {activePeriod.teachers.map(t => (
                            <TableRow key={t.id}>
                              <TableCell className="font-medium">{t.name}</TableCell>
                              <TableCell className="text-center">
                                <Badge variant="secondary">{t.sessions}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline">{t.studentsCount}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-amber-600">{t.letterNotes}</Badge>
                              </TableCell>
                              <TableCell className="text-center">
                                <Badge variant="outline" className="text-purple-600">{t.surahNotes}</Badge>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </CardContent>
                  </Card>
                )}

                {activePeriod.students.length === 0 && activePeriod.teachers.length === 0 && (
                  <Card>
                    <CardContent className="pt-6 text-center text-muted-foreground">
                      No activity recorded for this period.
                    </CardContent>
                  </Card>
                )}
              </div>
            )}
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
