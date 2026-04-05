import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { bookService } from "@/services/bookService";
import { reportService } from "@/services/reportService";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { BookOpen } from "lucide-react";
import type { TeacherSession } from "@/hooks/useTeacherSession";

export default function TeacherPractice() {
  const session = useOutletContext<TeacherSession>();

  const { data: books = [], isLoading } = useQuery({
    queryKey: ["teacher-books", session.userId],
    queryFn: async () => {
      const { data } = await bookService.listBooks();
      return (data || []).filter((book: any) => book.user_id === session.userId);
    },
  });

  const { data: progress = [] } = useQuery({
    queryKey: ["teacher-reading-progress", session.teacherId],
    queryFn: async () => {
      const { data } = await reportService.listByDateRange("reading_progress", "practice_date", "1970-01-01", "2999-12-31");
      return (data || [])
        .filter((entry: any) => entry.teacher_id === session.teacherId)
        .sort((a: any, b: any) => b.practice_date.localeCompare(a.practice_date))
        .slice(0, 20);
    },
  });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Practice & Books</h1>
        <p className="text-muted-foreground mt-1">Available books and recent reading progress</p>
      </div>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-base">Available Books</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {books.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No books configured.</p>
          ) : (
            books.map((b: any) => (
              <div key={b.id} className="p-3 rounded-xl bg-muted/30 flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-primary shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-foreground text-sm">{b.title}</p>
                  <p className="text-xs text-muted-foreground">{b.total_pages ? `${b.total_pages} pages` : ""}
                    {b.module_key ? ` • ${b.module_key}` : ""}</p>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>

      <Card className="rounded-2xl border-border/60">
        <CardHeader className="pb-3"><CardTitle className="text-base">Recent Reading Progress</CardTitle></CardHeader>
        <CardContent className="space-y-2">
          {progress.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No reading progress recorded.</p>
          ) : (
            progress.map((p: any) => (
              <div key={p.id} className="p-3 rounded-xl bg-muted/30 flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{(p.student as any)?.name || "Unknown"}</p>
                  <p className="text-xs text-muted-foreground">{(p.book as any)?.title || "—"} • Page {p.last_page_read || "—"}</p>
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
