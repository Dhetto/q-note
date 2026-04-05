import { Link, useOutletContext } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQuery } from "@tanstack/react-query";
import { Bell, BookMarked, BookOpen, ChevronRight, FileText, Flame } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import type { StudentSession } from "@/hooks/useStudentSession";
import { reportService } from "@/services/reportService";

export default function StudentDashboard() {
  const session = useOutletContext<StudentSession>();
  const { t } = useTranslation();

  const { data: letterNotesCount = 0 } = useQuery({
    queryKey: ["student-letter-notes-count", session.studentId],
    queryFn: async () => {
      const result = await reportService.countStudentLetterNotes(session.studentId);
      if (!result.success) throw new Error(result.error || "Failed to load letter note count");
      return result.data || 0;
    },
  });

  const { data: surahNotesCount = 0 } = useQuery({
    queryKey: ["student-surah-notes-count", session.studentId],
    queryFn: async () => {
      const result = await reportService.countStudentSurahNotes(session.studentId);
      if (!result.success) throw new Error(result.error || "Failed to load surah note count");
      return result.data || 0;
    },
  });

  const { data: readingProgress = [] } = useQuery({
    queryKey: ["student-reading-progress", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentReadingProgressWithBooks(session.studentId, 5);
      return data || [];
    },
  });

  const modules = [
    {
      title: t("studentDashboard.tahsinTitle"),
      subtitle: t("studentDashboard.tahsinSubtitle"),
      icon: BookOpen,
      href: "/student/tahsin",
      notesCount: letterNotesCount,
      total: 10,
      label: t("studentDashboard.lessons"),
      iconColor: "text-primary",
    },
    {
      title: t("studentDashboard.tajweedTitle"),
      subtitle: t("studentDashboard.tajweedSubtitle"),
      icon: FileText,
      href: "/student/tajweed",
      notesCount: surahNotesCount,
      total: 20,
      label: t("studentDashboard.lessons"),
      iconColor: "text-primary",
    },
    {
      title: t("studentDashboard.tahfidzTitle"),
      subtitle: t("studentDashboard.tahfidzSubtitle"),
      icon: BookMarked,
      href: "/student/tahfidz",
      notesCount: 0,
      total: 100,
      label: t("studentDashboard.level"),
      iconColor: "text-primary",
    },
  ];

  const lastActivity = readingProgress[0];
  const dailyTarget = 5;
  const dailyProgress = 3;
  const progressPercent = (dailyProgress / dailyTarget) * 100;

  return (
    <div className="min-h-screen">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            {t("studentDashboard.greeting", { name: session.studentName })}
          </h1>
          <div className="mt-2 flex items-center gap-2">
            <Flame className="h-4 w-4 text-primary" />
            <span className="text-sm font-medium text-muted-foreground">
              {t("studentDashboard.currentStreak", { days: 5 })}
            </span>
          </div>
        </div>
        <Button variant="ghost" size="icon" className="h-10 w-10 rounded-xl">
          <Bell className="h-5 w-5 text-muted-foreground" />
        </Button>
      </div>

      <div className="mb-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {modules.map((mod) => {
          const progress = mod.total > 0 ? Math.min((mod.notesCount / mod.total) * 100, 100) : 0;
          return (
            <Card
              key={mod.title}
              className="relative overflow-hidden rounded-2xl border border-border/60 bg-card shadow-sm transition-all duration-300 hover:shadow-md"
            >
              <CardContent className="flex flex-col gap-4 p-6">
                <div className="flex justify-center py-4">
                  <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-accent/60">
                    <mod.icon className={`h-10 w-10 ${mod.iconColor}`} />
                  </div>
                </div>

                <div>
                  <h3 className="text-lg font-bold text-foreground">{mod.title}</h3>
                  <p className="text-sm text-muted-foreground">{mod.subtitle}</p>
                </div>

                <div className="space-y-2">
                  <Progress value={progress} className="h-2 bg-muted" />
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{mod.notesCount}{mod.label === t("studentDashboard.level") ? "%" : ` / ${mod.total}`}</span>
                    <span>{mod.label}</span>
                  </div>
                </div>

                <Button asChild className="h-11 w-full rounded-xl text-[15px] font-semibold">
                  <Link to={mod.href}>{t("studentDashboard.continue")}</Link>
                </Button>

                <p className="flex items-center justify-center gap-1 text-center text-xs text-muted-foreground">
                  {t("studentDashboard.lastPracticed")}:{" "}
                  {lastActivity ? new Date(lastActivity.practice_date).toLocaleDateString() : t("studentDashboard.never")}
                  <ChevronRight className="h-3 w-3" />
                </p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-3 text-lg font-bold text-foreground">{t("studentDashboard.continueSection")}</h2>
          <Card className="rounded-2xl border border-border/60 shadow-sm">
            <CardContent className="p-5">
              {lastActivity ? (
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-lg font-semibold text-foreground">
                      {lastActivity.book?.title || t("studentDashboard.reading")}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">
                      {lastActivity.last_chapter_read && `${t("studentDashboard.chapter")}: ${lastActivity.last_chapter_read}`}
                      {lastActivity.last_page_read && ` • ${t("studentDashboard.page")} ${lastActivity.last_page_read}`}
                    </p>
                  </div>
                  <Button className="h-11 rounded-xl px-6 font-semibold">
                    {t("studentDashboard.resumePractice")}
                  </Button>
                </div>
              ) : (
                <p className="py-4 text-center text-muted-foreground">{t("studentDashboard.noRecentActivity")}</p>
              )}
              {lastActivity && (
                <div className="mt-3 border-t pt-3">
                  <p className="flex items-center gap-1 text-xs text-muted-foreground">
                    {t("studentDashboard.lastPracticed")}: {new Date(lastActivity.practice_date).toLocaleDateString()}
                    <ChevronRight className="h-3 w-3" />
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="mb-3 text-lg font-bold text-foreground">{t("studentDashboard.dailyTargetTitle")}</h2>
          <Card className="rounded-2xl border border-border/60 shadow-sm">
            <CardContent className="flex flex-col items-center justify-center p-5">
              <div className="relative mb-3 h-28 w-28">
                <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
                  <circle cx="50" cy="50" r="42" fill="none" stroke="hsl(var(--muted))" strokeWidth="8" />
                  <circle
                    cx="50"
                    cy="50"
                    r="42"
                    fill="none"
                    stroke="hsl(var(--secondary))"
                    strokeWidth="8"
                    strokeLinecap="round"
                    strokeDasharray={`${progressPercent * 2.64} ${264 - progressPercent * 2.64}`}
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-foreground">
                    {dailyProgress}
                    <span className="text-lg font-normal text-muted-foreground">/{dailyTarget}</span>
                  </span>
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {t("studentDashboard.minutes")}
                  </span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                {t("studentDashboard.todayTarget", { minutes: dailyTarget })}
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
