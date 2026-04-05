import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import type { StudentSession } from "@/hooks/useStudentSession";
import { noteService } from "@/services/noteService";
import { reportService } from "@/services/reportService";

const severityStyles: Record<string, string> = {
  low: "bg-secondary/20 text-secondary-foreground border-secondary/30",
  medium: "bg-orange-100 text-orange-800 border-orange-200",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function StudentTahsin() {
  const session = useOutletContext<StudentSession>();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["student-letter-notes", session.studentId],
    queryFn: async () => {
      const { data, error } = await reportService.listStudentLetterNotesWithTeacher(session.studentId);
      if (error) throw error;
      return data;
    },
  });

  const grouped = noteService.groupNotesByLetter(notes).data || {};

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tahsin - Letters & Makhraj</h1>
        <p className="text-muted-foreground mt-1">Review notes from your teacher on letter pronunciation</p>
      </div>

      {isLoading ? (
        <div className="text-muted-foreground animate-pulse">Loading notes...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            No notes yet. Your teacher will add notes during practice sessions.
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([letter, letterNotes]) => (
          <Card key={letter} className="rounded-2xl border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-3">
                <span className="text-3xl font-arabic quran-text">{letter}</span>
                <Badge variant="secondary" className="rounded-lg">{letterNotes.length} notes</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {letterNotes.map((note: any) => (
                <div key={note.id} className="border border-border/60 rounded-xl p-4 space-y-2 bg-accent/20">
                  <div className="flex items-center gap-2 flex-wrap">
                    {note.severity && (
                      <Badge className={`${severityStyles[note.severity] || ""} rounded-lg border`} variant="secondary">
                        {note.severity}
                      </Badge>
                    )}
                    {note.category && <Badge variant="outline" className="rounded-lg">{note.category}</Badge>}
                    {note.subcategory && <Badge variant="outline" className="rounded-lg">{note.subcategory}</Badge>}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(note.practice_date).toLocaleDateString()}
                    </span>
                  </div>
                  {note.note_text && <p className="text-sm text-foreground">{note.note_text}</p>}
                  {note.teacher?.name && (
                    <p className="text-xs text-muted-foreground">By: {note.teacher.name}</p>
                  )}
                  {note.audio_url && (
                    <audio controls className="w-full mt-2 h-8" src={note.audio_url} />
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
