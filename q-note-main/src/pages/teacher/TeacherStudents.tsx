import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { userService } from "@/services/userService";
import { useStudents } from "@/hooks/useStudents";
import { Card, CardContent } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Users, BookOpen, FileText } from "lucide-react";
import type { TeacherSession } from "@/hooks/useTeacherSession";

export default function TeacherStudents() {
  const session = useOutletContext<TeacherSession>();
  const { students: legacyStudents = [] } = useStudents();

  const { data: assignedStudents = [], isLoading } = useQuery({
    queryKey: ["teacher-students", session.teacherId],
    queryFn: async () => {
      const { data } = await userService.getTeacherStudents(session.teacherId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const students = [
    ...legacyStudents
      .filter((student) => student.teacher_id === session.teacherId)
      .map((student) => ({
        id: student.user_id || student.id,
        name: student.name,
        level: student.level,
        level_id: student.level_id,
        photo_url: student.photo_url,
      })),
    ...assignedStudents,
  ].filter(
    (student, index, array) => index === array.findIndex((candidate) => candidate.id === student.id),
  );

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-48" />
        <div className="grid gap-4">{[1, 2, 3].map((i) => <Skeleton key={i} className="h-20" />)}</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">My Students</h1>
        <p className="text-muted-foreground mt-1">{students.length} students assigned to you</p>
      </div>

      {students.length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            <Users className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No students assigned yet.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-3">
          {students.map((s: any) => {
            const initials = s.name?.split(" ").map((n: string) => n[0]).join("").toUpperCase().slice(0, 2) || "?";
            return (
              <Card key={s.id} className="rounded-2xl border-border/60 shadow-sm">
                <CardContent className="p-4 flex items-center gap-4">
                  <Avatar className="h-12 w-12 border-2 border-primary/10">
                    <AvatarImage src={s.photo_url || undefined} />
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">{initials}</AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground">{s.name}</p>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                      {s.age && <span>Age {s.age}</span>}
                      {s.level && <span>• {s.level}</span>}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge variant="secondary" className="gap-1 rounded-lg">
                      <FileText className="h-3 w-3" />{s.notes_count || 0}
                    </Badge>
                    <Badge variant="secondary" className="gap-1 rounded-lg">
                      <BookOpen className="h-3 w-3" />{s.sessions_count || 0}
                    </Badge>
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
