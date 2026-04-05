import { useState } from "react";
import { useOutletContext } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { surahs } from "@/data/surahs";
import type { StudentSession } from "@/hooks/useStudentSession";
import { reportService } from "@/services/reportService";

const severityStyles: Record<string, string> = {
  low: "bg-secondary/20 text-secondary-foreground border-secondary/30",
  medium: "bg-orange-100 text-orange-800 border-orange-200",
  high: "bg-destructive/10 text-destructive border-destructive/20",
};

export default function StudentNotes() {
  const session = useOutletContext<StudentSession>();
  const [tab, setTab] = useState("all");

  const { data: letterNotes = [] } = useQuery({
    queryKey: ["student-all-letter-notes", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentLetterNotesWithTeacher(session.studentId);
      return data || [];
    },
  });

  const { data: surahNotes = [] } = useQuery({
    queryKey: ["student-all-surah-notes", session.studentId],
    queryFn: async () => {
      const { data } = await reportService.listStudentSurahNotesWithTeacher(session.studentId);
      return data || [];
    },
  });

  const getSurahName = (num: number) => {
    const s = surahs.find((s) => s.number === num);
    return s ? s.name : `Surah ${num}`;
  };

  const allNotes = [
    ...letterNotes.map((n: any) => ({
      ...n,
      type: "letter" as const,
      date: n.practice_date,
      title: `Letter: ${n.letter}`,
    })),
    ...surahNotes.map((n: any) => ({
      ...n,
      type: "surah" as const,
      date: n.created_at,
      title: `${getSurahName(n.surah_number)}${n.ayah_number ? ` - Ayah ${n.ayah_number}` : ""}`,
    })),
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const filtered =
    tab === "all"
      ? allNotes
      : tab === "letter"
      ? allNotes.filter((n) => n.type === "letter")
      : allNotes.filter((n) => n.type === "surah");

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">All Notes</h1>
        <p className="text-muted-foreground mt-1">
          View all feedback from your teachers ({allNotes.length} total)
        </p>
      </div>

      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="rounded-xl">
          <TabsTrigger value="all" className="rounded-lg">All ({allNotes.length})</TabsTrigger>
          <TabsTrigger value="letter" className="rounded-lg">Letters ({letterNotes.length})</TabsTrigger>
          <TabsTrigger value="surah" className="rounded-lg">Surahs ({surahNotes.length})</TabsTrigger>
        </TabsList>

        <TabsContent value={tab} className="mt-4 space-y-3">
          {filtered.length === 0 ? (
            <Card className="rounded-2xl border-border/60">
              <CardContent className="py-16 text-center text-muted-foreground">
                No notes found.
              </CardContent>
            </Card>
          ) : (
            filtered.map((note: any) => (
              <Card key={`${note.type}-${note.id}`} className="rounded-2xl border-border/60 shadow-sm">
                <CardContent className="p-4 space-y-2">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant={note.type === "letter" ? "default" : "secondary"} className="rounded-lg">
                      {note.type === "letter" ? "Tahsin" : "Surah"}
                    </Badge>
                    <span className="font-medium text-foreground">{note.title}</span>
                    {note.severity && (
                      <Badge className={`${severityStyles[note.severity] || ""} rounded-lg border`} variant="secondary">
                        {note.severity}
                      </Badge>
                    )}
                    <span className="text-xs text-muted-foreground ml-auto">
                      {new Date(note.date).toLocaleDateString()}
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
                    <audio controls className="w-full h-8" src={note.audio_url} />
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
