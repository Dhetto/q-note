import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  AlertCircle,
  BookOpen,
  Bell,
  Volume2,
  Lightbulb,
  MoreHorizontal,
  Edit2,
  Trash2,
  Music,
  Brain,
  CheckCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";

interface VerseNote {
  id: string;
  note_text: string | null;
  audio_url: string | null;
  category: string;
  subcategory?: string | null;
  severity: "low" | "medium" | "high";
  status: "open" | "closed";
  highlighted_text: string | null;
  start_offset: number | null;
  end_offset: number | null;
  updated_at: string;
  teacher_name?: string | null;
}

interface VerseDisplayProps {
  verseNumber: number;
  text: string;
  fontSize?: number;
  notes: VerseNote[];
  onTextSelect: (selectedText: string, startOffset: number, endOffset: number) => void;
  onDeleteNote: (noteId: string) => void;
  onEditNote: (note: VerseNote) => void;
  onUpdateNoteStatus: (noteId: string, status: "open" | "closed") => void;
}

export const VerseDisplay = ({
  verseNumber,
  text,
  fontSize = 24,
  notes,
  onTextSelect,
  onDeleteNote,
  onEditNote,
  onUpdateNoteStatus,
}: VerseDisplayProps) => {
  const [selectedRange, setSelectedRange] = useState<{ start: number; end: number } | null>(null);

  const getCategoryIcon = (category: string) => {
    switch (category) {
      case "forgetting":
        return <Brain className="h-3 w-3" />;
      case "letter":
      case "mistake":
        return <AlertCircle className="h-3 w-3" />;
      case "makhraj":
      case "tajweed":
      case "pronunciation":
        return <Volume2 className="h-3 w-3" />;
      case "tip":
        return <Lightbulb className="h-3 w-3" />;
      case "reminder":
        return <Bell className="h-3 w-3" />;
      case "other":
      default:
        return <BookOpen className="h-3 w-3" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "bg-red-50 border-red-200 hover:bg-red-100";
      case "medium":
        return "bg-orange-50 border-orange-200 hover:bg-orange-100";
      case "low":
        return "bg-yellow-50 border-yellow-200 hover:bg-yellow-100";
      default:
        return "bg-muted border-border hover:bg-muted/80";
    }
  };

  const getSeverityIconBgColor = (severity: string) => {
    switch (severity) {
      case "high":
        return "bg-red-500 text-white";
      case "medium":
        return "bg-orange-500 text-white";
      case "low":
        return "bg-yellow-500 text-white";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  const handleTextSelection = () => {
    // Small delay for mobile devices to ensure selection is registered
    setTimeout(() => {
      const selection = window.getSelection();
      if (selection && selection.toString().trim()) {
        const selectedText = selection.toString();
        const range = selection.getRangeAt(0);
        const preCaretRange = range.cloneRange();
        const containerElement = range.commonAncestorContainer.parentElement;

        if (containerElement && containerElement.closest("[data-verse-text]")) {
          preCaretRange.selectNodeContents(containerElement.closest("[data-verse-text]")!);
          preCaretRange.setEnd(range.startContainer, range.startOffset);
          const startOffset = preCaretRange.toString().length;
          const endOffset = startOffset + selectedText.length;

          onTextSelect(selectedText, startOffset, endOffset);
          setSelectedRange({ start: startOffset, end: endOffset });
          selection.removeAllRanges();
        }
      }
    }, 100);
  };

  const isNoteUpdatedToday = (updatedAt: string) => {
    // 1. Safety check: if no date exists, it's not today.
    if (!updatedAt) return false;

    const today = new Date();
    const noteDate = new Date(updatedAt);

    // 2. Check for "Invalid Date" (e.g., if the string format is broken)
    if (isNaN(noteDate.getTime())) return false;

    // 3. Strict comparison of Day, Month, and Year
    return (
      noteDate.getDate() === today.getDate() &&
      noteDate.getMonth() === today.getMonth() &&
      noteDate.getFullYear() === today.getFullYear()
    );
  };

  const renderTextWithHighlights = () => {
    if (notes.length === 0) {
      return <span>{text}</span>;
    }

    const sortedNotes = [...notes].sort((a, b) => (a.start_offset || 0) - (b.start_offset || 0));

    const segments: JSX.Element[] = [];
    let lastIndex = 0;

    sortedNotes.forEach((note, idx) => {
      const start = note.start_offset || 0;
      const end = note.end_offset || 0;
      // ... inside sortedNotes.forEach ...
      console.log(
        "Note ID:",
        note.id,
        "Updated At:",
        note.updated_at,
        "Is Fresh?",
        isNoteUpdatedToday(note.updated_at),
      );

      const isFresh = isNoteUpdatedToday(note.updated_at);

      if (start > lastIndex) {
        segments.push(<span key={`text-${idx}`}>{text.substring(lastIndex, start)}</span>);
      }

      segments.push(
        <Popover key={`note-${note.id}`}>
          <PopoverTrigger asChild>
            <span
              className={`relative cursor-pointer transition-colors hover:opacity-80 ${
                // 1. CLOSED STATUS
                note.status === "closed"
                  ? "bg-gray-100 border-b-2 border-gray-300 text-muted-foreground"
                  : `
                    ${getSeverityColor(note.severity)} 
                    ${
                      isFresh
                        ? // 2. FRESH (Updated Today): Keep severity background, add Blue Underline
                          "underline decoration-blue-600 decoration-2 underline-offset-4 border-transparent"
                        : // 3. STANDARD: Keep severity background, use standard border
                          "border-b-2"
                    }
                  `
              }`}
            >
              {text.substring(start, end)}
              <span
                className={`absolute -top-3 -right-3 rounded-full p-1 shadow-sm ${
                  note.status === "closed"
                    ? "bg-gray-400 text-white"
                    : isFresh
                      ? "bg-blue-500 text-white"
                      : getSeverityIconBgColor(note.severity)
                }`}
              >
                {getCategoryIcon(note.category)}
              </span>
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-80" align="start">
            <div className="space-y-2">
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  {getCategoryIcon(note.category)}
                  <Badge variant="outline">{note.category}</Badge>
                  {note.subcategory && (
                    <Badge variant="secondary" className="capitalize">
                      {note.subcategory.replace(/_/g, " ")}
                    </Badge>
                  )}
                  <Badge variant={note.severity === "high" ? "destructive" : "secondary"}>{note.severity}</Badge>
                  <Badge variant={note.status === "closed" ? "secondary" : "default"}>{note.status}</Badge>
                  {note.audio_url && (
                    <Badge variant="outline" className="flex items-center gap-1">
                      <Music className="h-3 w-3" />
                      Audio
                    </Badge>
                  )}
                </div>
                
                {/* Metadata: Updated date and teacher */}
                <div className="flex flex-col gap-1 text-xs text-muted-foreground border-t pt-2">
                  <div className="flex items-center justify-between">
                    <span>Updated:</span>
                    <span className="font-medium">
                      {new Date(note.updated_at).toLocaleDateString('en-US', {
                        year: 'numeric',
                        month: 'short',
                        day: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </span>
                  </div>
                  {note.teacher_name && (
                    <div className="flex items-center justify-between">
                      <span>Teacher:</span>
                      <span className="font-medium">{note.teacher_name}</span>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-1">
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onEditNote(note)}>
                    <Edit2 className="h-3 w-3" />
                  </Button>
                  <Button size="icon" variant="ghost" className="h-6 w-6" onClick={() => onDeleteNote(note.id)}>
                    <Trash2 className="h-3 w-3" />
                  </Button>
                  {note.status === "open" && (
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      onClick={() => onUpdateNoteStatus(note.id, "closed")}
                    >
                      <CheckCircle className="h-3 w-3" />
                    </Button>
                  )}
                </div>
              </div>
              {note.note_text && <p className="text-sm text-muted-foreground">{note.note_text}</p>}
              {note.audio_url && <audio controls className="w-full" src={note.audio_url} />}
            </div>
          </PopoverContent>
        </Popover>,
      );

      lastIndex = end;
    });

    if (lastIndex < text.length) {
      segments.push(<span key="text-end">{text.substring(lastIndex)}</span>);
    }

    return segments;
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-start gap-3">
          <div className="flex flex-col gap-1 shrink-0">
            <Badge variant="outline" className="font-mono">
              {verseNumber}
            </Badge>
            {notes.length > 0 && (
              <Badge variant="secondary" className="text-xs gap-1">
                {notes.length} {notes.length === 1 ? "note" : "notes"}
              </Badge>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <div
              data-verse-text
              className="leading-loose select-text [-webkit-user-select:text] quran-text"
              style={{ fontSize: `${fontSize}px` }}
              dir="rtl"
              onMouseUp={handleTextSelection}
              onTouchEnd={handleTextSelection}
            >
              {renderTextWithHighlights()}
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};
