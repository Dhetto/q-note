import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { surahs } from "@/data/surahs";
import type { StudentSession } from "@/hooks/useStudentSession";
import { noteService } from "@/services/noteService";
import { reportService } from "@/services/reportService";

const severityStyles: Record<string, string> = {
  low: "bg-secondary/20 text-secondary-foreground border-secondary/30",
  medium: "bg-orange-100 text-orange-800 border-orange-200",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function StudentTajweed() {
  const session = useOutletContext<StudentSession>();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["student-surah-notes-tajweed", session.studentId],
    queryFn: async () => {
      const { data, error } = await reportService.listStudentTajweedNotes(session.studentId);
      if (error) throw error;
      return data;
    },
  });

  const grouped = noteService.groupNotesBySurah(notes).data || {};

  const getSurahName = (num: number) => {
    const s = surahs.find((s) => s.number === num);
    return s ? `${s.name} (${s.arabicName})` : `Surah ${num}`;
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Tajweed - Rules Practice</h1>
        <p className="text-muted-foreground mt-1">Review tajweed notes from your teacher</p>
      </div>

      {isLoading ? (
        <div className="text-muted-foreground animate-pulse">Loading notes...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <Card className="rounded-2xl border-border/60">
          <CardContent className="py-16 text-center text-muted-foreground">
            No tajweed notes yet. Your teacher will add notes during practice sessions.
          </CardContent>
        </Card>
      ) : (
        Object.entries(grouped).map(([surahNum, surahNotes]) => (
          <Card key={surahNum} className="rounded-2xl border-border/60 shadow-sm">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-3">
                <span>{getSurahName(Number(surahNum))}</span>
                <Badge variant="secondary" className="rounded-lg">{surahNotes.length} notes</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {surahNotes.map((note: any) => (
                <div key={note.id} className="border border-border/60 rounded-xl p-4 space-y-2 bg-accent/20">
                  <div className="flex items-center gap-2 flex-wrap">
                    {note.ayah_number && (
                      <Badge variant="outline" className="rounded-lg">Ayah {note.ayah_number}</Badge>
                    )}
                    {note.severity && (
                      <Badge className={`${severityStyles[note.severity] || ""} rounded-lg border`} variant="secondary">
                        {note.severity}
                      </Badge>
                    )}
                    {note.subcategory && (
                      <Badge variant="outline" className="rounded-lg">{note.subcategory}</Badge>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(note.created_at).toLocaleDateString()}
                    </span>
                  </div>
                  {note.highlighted_text && (
                    <p className="text-lg quran-text font-arabic text-right" dir="rtl">
                      {note.highlighted_text}
                    </p>
                  )}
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
