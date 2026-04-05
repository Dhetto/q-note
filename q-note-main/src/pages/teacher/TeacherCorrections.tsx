import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { noteService } from "@/services/noteService";
import { userService } from "@/services/userService";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, AlertCircle } from "lucide-react";
import type { TeacherSession } from "@/hooks/useTeacherSession";

const severityStyles: Record<string, string> = {
  low: "bg-secondary/20 text-secondary-foreground",
  medium: "bg-orange-100 text-orange-800",
  high: "bg-destructive/10 text-destructive",
};

export default function TeacherCorrections() {
  const session = useOutletContext<TeacherSession>();
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["teacher-all-notes", session.teacherId],
    queryFn: async () => {
      const { data } = await noteService.getTeacherLetterNotes(session.teacherId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const { data: students = [] } = useQuery({
    queryKey: ["teacher-students-lookup", session.teacherId],
    queryFn: async () => {
      const { data } = await userService.getTeacherStudents(session.teacherId);
      const parsed = typeof data === "string" ? JSON.parse(data) : data;
      return (parsed as any[]) || [];
    },
  });

  const studentMap = new Map(students.map((s: any) => [s.id, s.name]));

  const filtered = notes.filter((n: any) => {
    const matchSearch = !search || n.letter?.toLowerCase().includes(search.toLowerCase()) || n.note_text?.toLowerCase().includes(search.toLowerCase());
    const matchTab = tab === "all" || n.severity === tab;
    return matchSearch && matchTab;
  });

  if (isLoading) {
    return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-64" /></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Corrections</h1>
        <p className="text-muted-foreground mt-1">{notes.length} correction notes recorded</p>
      </div>

      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Search by letter or note..." className="pl-9 rounded-xl" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="rounded-xl">
          <TabsTrigger value="all" className="rounded-lg">All ({notes.length})</TabsTrigger>
          <TabsTrigger value="high" className="rounded-lg">High</TabsTrigger>
          <TabsTrigger value="medium" className="rounded-lg">Medium</TabsTrigger>
          <TabsTrigger value="low" className="rounded-lg">Low</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <Card className="rounded-2xl border-border/60">
              <CardContent className="py-16 text-center text-muted-foreground">
                <AlertCircle className="h-8 w-8 mx-auto mb-2 opacity-50" />
                <p>No corrections found.</p>
              </CardContent>
            </Card>
          ) : (
            filtered.map((note: any) => (
              <Card key={note.id} className="rounded-2xl border-border/60 shadow-sm">
                <CardContent className="p-4">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xl font-arabic">{note.letter}</span>
                    <Badge className={`${severityStyles[note.severity] || ""} rounded-lg border-0`}>{note.severity}</Badge>
                    {note.category && <Badge variant="outline" className="rounded-lg">{note.category}</Badge>}
                    {note.subcategory && <Badge variant="outline" className="rounded-lg text-xs">{note.subcategory}</Badge>}
                    <span className="text-xs text-muted-foreground ml-auto">{new Date(note.created_at).toLocaleDateString()}</span>
                  </div>
                  {note.note_text && <p className="text-sm text-foreground mt-2">{note.note_text}</p>}
                  {note.student_id && (
                    <p className="text-xs text-muted-foreground mt-1">Student: {studentMap.get(note.student_id) || "Unknown"}</p>
                  )}
                </CardContent>
              </Card>
            ))
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
