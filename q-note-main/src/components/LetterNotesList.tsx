import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Edit2, Trash2 } from "lucide-react";

interface LetterNote {
  id: string;
  letter: string;
  note_text: string | null;
  audio_url: string | null;
  category: string;
  severity: string;
  practice_date: string;
  created_at: string;
}

interface LetterNotesListProps {
  notes: LetterNote[];
  onDeleteNote: (noteId: string) => void;
  onEditNote: (note: LetterNote) => void;
}

export const LetterNotesList = ({ notes, onDeleteNote, onEditNote }: LetterNotesListProps) => {
  // Group notes by letter
  const notesByLetter = notes.reduce((acc, note) => {
    if (!acc[note.letter]) acc[note.letter] = [];
    acc[note.letter].push(note);
    return acc;
  }, {} as Record<string, LetterNote[]>);

  if (notes.length === 0) {
    return (
      <Card>
        <CardContent className="py-8 text-center text-muted-foreground">
          No notes yet. Click on any letter to add your first note.
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold">Saved Notes</h3>
      {Object.entries(notesByLetter).map(([letter, letterNotes]) => (
        <Card key={letter}>
          <CardHeader>
            <CardTitle className="text-3xl font-arabic">{letter}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {letterNotes.map(note => (
              <div key={note.id} className="border rounded-lg p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="outline">{note.category}</Badge>
                    <Badge variant={note.severity === "high" ? "destructive" : "secondary"}>
                      {note.severity}
                    </Badge>
                    {note.audio_url && (
                      <Badge variant="outline">🎵 Audio</Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => onEditNote(note)}
                      className="h-8 w-8"
                    >
                      <Edit2 className="h-4 w-4" />
                    </Button>
                    <Button 
                      size="icon" 
                      variant="ghost" 
                      onClick={() => onDeleteNote(note.id)}
                      className="h-8 w-8"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                {note.note_text && (
                  <p className="text-sm">{note.note_text}</p>
                )}
                {note.audio_url && (
                  <audio controls className="w-full h-10" src={note.audio_url} />
                )}
                <p className="text-xs text-muted-foreground">
                  {new Date(note.practice_date).toLocaleDateString()}
                </p>
              </div>
            ))}
          </CardContent>
        </Card>
      ))}
    </div>
  );
};
