import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen, TrendingUp } from "lucide-react";
import type { StudentSession } from "@/hooks/useStudentSession";
import { reportService } from "@/services/reportService";

export default function StudentPractice() {
  const session = useOutletContext<StudentSession>();

  const { data: progress = [], isLoading } = useQuery({
    queryKey: ["student-reading-progress", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentReadingProgressWithBooks(session.studentId, 30);
      return data || [];
    },
  });

  const { data: letterNotes = [] } = useQuery({
    queryKey: ["student-practice-notes", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentLetterNotePracticeSummary(session.studentId);
      return data || [];
    },
  });

  // Group corrections by letter
  const letterCounts = letterNotes.reduce((acc: Record<string, number>, n: any) => {
    if (n.letter) acc[n.letter] = (acc[n.letter] || 0) + 1;
    return acc;
  }, {});
  const topLetters = Object.entries(letterCounts).sort((a, b) => b[1] - a[1]).slice(0, 10);

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Practice</h1>
        <p className="text-muted-foreground mt-1">Your reading progress and areas to improve</p>
      </div>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" /> Letters to Focus On
          </CardTitle>
        </CardHeader>
        <CardContent>
          {topLetters.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No correction data yet. Keep practicing!</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {topLetters.map(([letter, count]) => (
                <Badge key={letter} variant="secondary" className="rounded-xl px-3 py-2 text-lg font-arabic gap-2">
                  {letter} <span className="text-xs font-sans text-muted-foreground">×{count}</span>
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" /> Reading Progress
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {progress.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No reading progress yet.</p>
          ) : (
            progress.map((p: any) => (
              <div key={p.id} className="p-3 rounded-xl bg-muted/30 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{(p.book as any)?.title || "—"}</p>
                  <p className="text-xs text-muted-foreground">
                    Page {p.last_page_read || "—"}{p.last_chapter_read ? ` • Ch. ${p.last_chapter_read}` : ""}
                  </p>
                </div>
                <span className="text-xs text-muted-foreground">{new Date(p.practice_date).toLocaleDateString()}</span>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
