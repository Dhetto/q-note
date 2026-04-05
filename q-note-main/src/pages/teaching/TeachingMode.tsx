import { useState, useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, Square, ChevronLeft, ChevronRight, Pencil, Trash2, Check, X, ChevronDown, ChevronUp, History } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { useTeachingSessions, useSessionStudents } from "@/hooks/useTeachingSessions";
import { useStudents } from "@/hooks/useStudents";
import { useBooks } from "@/hooks/useBooks";
import { EndSessionDialog } from "@/components/teaching/EndSessionDialog";
import { useQueryClient } from "@tanstack/react-query";
import { noteService } from "@/services/noteService";
import { SessionNotesSpeedTool } from "@/components/teaching/SessionNotesSpeedTool";

const arabicLetters = [
  { arabic: "ا", transliteration: "a", name: "Alif" },
  { arabic: "ب", transliteration: "b", name: "Ba" },
  { arabic: "ت", transliteration: "t", name: "Ta" },
  { arabic: "ث", transliteration: "th", name: "Tha" },
  { arabic: "ج", transliteration: "j", name: "Jim" },
  { arabic: "ح", transliteration: "h", name: "Ha" },
  { arabic: "خ", transliteration: "kh", name: "Kha" },
  { arabic: "د", transliteration: "d", name: "Dal" },
  { arabic: "ذ", transliteration: "dh", name: "Dhal" },
  { arabic: "ر", transliteration: "r", name: "Ra" },
  { arabic: "ز", transliteration: "z", name: "Zay" },
  { arabic: "س", transliteration: "s", name: "Sin" },
  { arabic: "ش", transliteration: "sh", name: "Shin" },
  { arabic: "ص", transliteration: "s", name: "Sad" },
  { arabic: "ض", transliteration: "d", name: "Dad" },
  { arabic: "ط", transliteration: "t", name: "Ta" },
  { arabic: "ظ", transliteration: "z", name: "Zha" },
  { arabic: "ع", transliteration: "'", name: "Ain" },
  { arabic: "غ", transliteration: "gh", name: "Ghain" },
  { arabic: "ف", transliteration: "f", name: "Fa" },
  { arabic: "ق", transliteration: "q", name: "Qaf" },
  { arabic: "ك", transliteration: "k", name: "Kaf" },
  { arabic: "ل", transliteration: "l", name: "Lam" },
  { arabic: "م", transliteration: "m", name: "Mim" },
  { arabic: "ن", transliteration: "n", name: "Nun" },
  { arabic: "ه", transliteration: "h", name: "Ha" },
  { arabic: "و", transliteration: "w", name: "Waw" },
  { arabic: "ي", transliteration: "y", name: "Ya" },
];

export default function TeachingMode() {
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { sessions, endSession } = useTeachingSessions();
  const { sessionStudents } = useSessionStudents(sessionId ?? null);
  const { students } = useStudents();
  const { books } = useBooks();
  const queryClient = useQueryClient();

  const session = sessions.find(s => s.id === sessionId);
  const teacherUserId = session?.user_id || session?.teacher_id || null;
  const activeModuleKey = useMemo(() => {
    if (!session) return null;
    const bookModuleKey = books.find((book) => book.id === session.book_id)?.module_key || null;
    return bookModuleKey || session.module_key || null;
  }, [books, session]);
  const activeCorrectionLevel = useMemo(
    () => noteService.getCorrectionLevelForModule(activeModuleKey).data ?? null,
    [activeModuleKey],
  );

  // Map session students to full student objects in order
  const orderedStudents = useMemo(() => {
    return sessionStudents
      .sort((a, b) => a.sort_order - b.sort_order)
      .map(ss => students.find(s => s.id === ss.student_id))
      .filter(Boolean) as typeof students;
  }, [sessionStudents, students]);

  const [activeStudentIdx, setActiveStudentIdx] = useState(0);
  // Inline edit state
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editSeverity, setEditSeverity] = useState("medium");

  // Delete confirmation state
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [showEndDialog, setShowEndDialog] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const activeStudent = orderedStudents[activeStudentIdx] ?? null;

  const { data: notes = [] } = useQuery({
    queryKey: ["teacher-letter-notes", teacherUserId, activeStudent?.id],
    queryFn: async () => {
      if (!teacherUserId || !activeStudent?.id) return [];
      const { data, error } = await noteService.getTeacherLetterNotes(teacherUserId, activeStudent.id);
      if (error) throw new Error(error);
      return (typeof data === "string" ? JSON.parse(data) : data || []) as Array<{
        id: string;
        letter: string;
        note_text: string | null;
        category: string;
        severity: string;
        created_at: string;
        student_id?: string | null;
      }>;
    },
    enabled: !!teacherUserId && !!activeStudent?.id,
  });

  // Notes for active student
  const studentNotes = activeStudent
    ? notes.filter(n => n.student_id === activeStudent.id)
    : [];

  // Split notes into current session vs history
  const sessionStartedAt = session?.started_at ? new Date(session.started_at).getTime() : null;
  const sessionNotes = useMemo(() => {
    if (!sessionStartedAt) return studentNotes;
    return studentNotes.filter(n => new Date(n.created_at).getTime() >= sessionStartedAt);
  }, [studentNotes, sessionStartedAt]);

  const historyNotes = useMemo(() => {
    if (!sessionStartedAt) return [];
    return studentNotes.filter(n => new Date(n.created_at).getTime() < sessionStartedAt);
  }, [studentNotes, sessionStartedAt]);

  // Group history notes by letter for expand/collapse on session tab
  const sessionLettersWithHistory = useMemo(() => {
    const sessionLetterSet = new Set(sessionNotes.map(n => n.letter));
    const grouped: Record<string, typeof historyNotes> = {};
    historyNotes.forEach(n => {
      if (sessionLetterSet.has(n.letter)) {
        if (!grouped[n.letter]) grouped[n.letter] = [];
        grouped[n.letter].push(n);
      }
    });
    return grouped;
  }, [sessionNotes, historyNotes]);

  const [expandedLetters, setExpandedLetters] = useState<Set<string>>(new Set());
  const toggleLetterExpand = (letter: string) => {
    setExpandedLetters(prev => {
      const next = new Set(prev);
      next.has(letter) ? next.delete(letter) : next.add(letter);
      return next;
    });
  };

  const handleUpdateNote = (id: string, data: { note_text: string; category: string; subcategory?: string; severity: string; student_id?: string }) => {
    void (async () => {
      const { error } = await noteService.updateLetterNote(id, data);
      if (error) throw new Error(error);
      await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", teacherUserId, activeStudent?.id] });
    })();
  };

  const handleEnd = async (data: { end_chapter?: string; end_page?: number }) => {
    if (sessionId) {
      setIsEnding(true);
      try {
        await endSession({ id: sessionId, ...data });
        navigate(`/teaching/${sessionId}`);
      } finally {
        setIsEnding(false);
        setShowEndDialog(false);
      }
    }
  };

  const renderNoteRow = (note: typeof studentNotes[0]) => {
    if (editingNoteId === note.id) {
      return (
        <div className="flex items-center gap-2 p-2 rounded-lg bg-muted/50">
          <span className="text-2xl font-arabic w-8 text-center shrink-0">{note.letter}</span>
          <Input
            value={editText}
            onChange={e => setEditText(e.target.value)}
            className="h-8 text-sm flex-1"
            autoFocus
          />
          <Select value={editSeverity} onValueChange={setEditSeverity}>
            <SelectTrigger className="h-8 w-24 text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="low">Low</SelectItem>
              <SelectItem value="medium">Medium</SelectItem>
              <SelectItem value="high">High</SelectItem>
            </SelectContent>
          </Select>
          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => {
            void handleUpdateNote(note.id, { note_text: editText, category: note.category, severity: editSeverity });
            setEditingNoteId(null);
          }}>
            <Check className="h-3.5 w-3.5 text-green-600" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 shrink-0" onClick={() => setEditingNoteId(null)}>
            <X className="h-3.5 w-3.5 text-muted-foreground" />
          </Button>
        </div>
      );
    }
    return (
      <div className="flex items-center gap-3 text-sm group">
        <span className="text-2xl font-arabic w-8 text-center">{note.letter}</span>
        <div className="flex-1 min-w-0">
          <p className="truncate">{note.note_text || note.category}</p>
          <p className="text-xs text-muted-foreground">
            {new Date(note.created_at).toLocaleString(undefined, { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}
          </p>
        </div>
        <Badge variant="outline" className={
          note.severity === "high" ? "border-destructive/30 text-destructive" :
          note.severity === "medium" ? "border-amber-300 text-amber-600" :
          "border-green-300 text-green-600"
        }>
          {note.severity}
        </Badge>
        <div className="flex gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
            setEditingNoteId(note.id);
            setEditText(note.note_text || "");
            setEditSeverity(note.severity);
          }}>
            <Pencil className="h-3.5 w-3.5" />
          </Button>
          <Button size="icon" variant="ghost" className="h-7 w-7 text-destructive" onClick={() => setDeleteConfirmId(note.id)}>
            <Trash2 className="h-3.5 w-3.5" />
          </Button>
        </div>
      </div>
    );
  };

  if (!session) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-4rem)] -m-6">
      {/* Top Bar */}
      <div className="flex items-center justify-between px-4 py-3 border-b bg-background">
        <Button variant="ghost" size="sm" className="gap-1" onClick={() => navigate(`/teaching/${sessionId}`)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </Button>
        <h2 className="font-semibold text-sm truncate max-w-[40%]">
          {session.session_name || "Teaching Mode"}
        </h2>
        <Button variant="destructive" size="sm" className="gap-1 rounded-xl" onClick={() => setShowEndDialog(true)}>
          <Square className="h-3.5 w-3.5" /> End
        </Button>
      </div>

      {/* Student Tabs */}
      <div className="flex items-center gap-2 px-4 py-2 border-b overflow-x-auto bg-muted/30">
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-8 w-8"
          disabled={activeStudentIdx === 0}
          onClick={() => setActiveStudentIdx(i => Math.max(0, i - 1))}
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        {orderedStudents.map((student, idx) => (
          <Button
            key={student.id}
            variant={idx === activeStudentIdx ? "default" : "ghost"}
            size="sm"
            className={`rounded-xl whitespace-nowrap text-xs ${idx === activeStudentIdx ? "" : "text-muted-foreground"}`}
            onClick={() => setActiveStudentIdx(idx)}
          >
            {student.name}
          </Button>
        ))}
        <Button
          variant="ghost"
          size="icon"
          className="shrink-0 h-8 w-8"
          disabled={activeStudentIdx >= orderedStudents.length - 1}
          onClick={() => setActiveStudentIdx(i => Math.min(orderedStudents.length - 1, i + 1))}
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Active Student Info */}
        {activeStudent && (
          <div className="text-center">
            <h3 className="text-lg font-bold">{activeStudent.name}</h3>
            {activeStudent.level && (
              <p className="text-sm text-muted-foreground">{activeStudent.level}</p>
            )}
          </div>
        )}

        {activeStudent && (
          <SessionNotesSpeedTool
            sessionTitle={session.session_name || "Teaching Session"}
            studentLabel={activeStudent.level ? `${activeStudent.name} (${activeStudent.level})` : activeStudent.name}
            letters={arabicLetters.map((letter) => ({ arabic: letter.arabic, name: letter.name, transliteration: letter.transliteration }))}
            moduleKey={activeModuleKey}
            correctionLevel={activeCorrectionLevel}
            correctionOwnerId={teacherUserId}
            existingNotes={studentNotes}
            onAddNote={async ({ letter_text, category, mistake_type, detail, audioBlob }) => {
              const response = await noteService.createTeacherLetterNote({
                _teacher_id: teacherUserId,
                _student_id: activeStudent.id,
                _letter: letter_text || "GENERAL",
                _note_text: detail ? `${mistake_type}\n${detail}` : mistake_type,
                _severity: "medium",
                _category: category || "General",
                _subcategory: null,
              });

              if (response.error) {
                throw new Error(response.error);
              }

              await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", teacherUserId, activeStudent.id] });
              return response.data as { id?: string | null };
            }}
            onUndoNote={async (id) => {
              const response = await noteService.deleteLetterNote(id);
              if (response.error) {
                throw new Error(response.error);
              }
              await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", teacherUserId, activeStudent.id] });
            }}
          />
        )}

        {/* Corrections Tabs */}
        {studentNotes.length > 0 && (
          <Card className="rounded-2xl">
            <CardContent className="p-4">
              <Tabs defaultValue="session">
                <TabsList className="w-full mb-3">
                  <TabsTrigger value="session" className="flex-1 text-xs">
                    This Session ({sessionNotes.length})
                  </TabsTrigger>
                  <TabsTrigger value="history" className="flex-1 text-xs">
                    <History className="h-3.5 w-3.5 mr-1" />
                    All History ({historyNotes.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="session" className="mt-0">
                  {sessionNotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No corrections this session yet</p>
                  ) : (
                    <div className="space-y-2">
                      {sessionNotes.map(note => (
                        <div key={note.id}>
                          {renderNoteRow(note)}
                          {/* Expand/collapse for previous corrections on same letter */}
                          {sessionLettersWithHistory[note.letter] && sessionNotes.indexOf(note) === sessionNotes.findIndex(n => n.letter === note.letter) && (
                            <Collapsible
                              open={expandedLetters.has(note.letter)}
                              onOpenChange={() => toggleLetterExpand(note.letter)}
                            >
                              <CollapsibleTrigger asChild>
                                <button className="flex items-center gap-1 ml-11 mt-1 text-xs text-muted-foreground hover:text-foreground transition-colors">
                                  {expandedLetters.has(note.letter) ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
                                  {sessionLettersWithHistory[note.letter].length} previous correction{sessionLettersWithHistory[note.letter].length > 1 ? "s" : ""}
                                </button>
                              </CollapsibleTrigger>
                              <CollapsibleContent className="ml-11 mt-1 space-y-1 pl-2 border-l-2 border-muted">
                                {sessionLettersWithHistory[note.letter].map(histNote => (
                                  <div key={histNote.id} className="flex items-center gap-2 text-xs py-1 text-muted-foreground">
                                    <span className="font-arabic text-base">{histNote.letter}</span>
                                    <span className="flex-1 truncate">{histNote.note_text || histNote.category}</span>
                                    <Badge variant="outline" className="text-[10px] h-5">
                                      {histNote.severity}
                                    </Badge>
                                    <span className="text-[10px] shrink-0">
                                      {new Date(histNote.created_at).toLocaleDateString(undefined, { day: "2-digit", month: "short" })}
                                    </span>
                                  </div>
                                ))}
                              </CollapsibleContent>
                            </Collapsible>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="history" className="mt-0">
                  {historyNotes.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center py-4">No previous corrections</p>
                  ) : (
                    <div className="space-y-2">
                      {historyNotes.map(note => (
                        <div key={note.id}>
                          {renderNoteRow(note)}
                        </div>
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        )}

        {/* Delete Confirmation */}
        <AlertDialog open={!!deleteConfirmId} onOpenChange={open => { if (!open) setDeleteConfirmId(null); }}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Delete this note?</AlertDialogTitle>
              <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => {
                  if (deleteConfirmId) {
                    void (async () => {
                      const response = await noteService.deleteLetterNote(deleteConfirmId);
                      if (response.error) {
                        throw new Error(response.error);
                      }
                      await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", teacherUserId, activeStudent?.id] });
                    })();
                    setDeleteConfirmId(null);
                  }
                }}
              >
                Delete
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>

      {/* End Session Dialog */}
      <EndSessionDialog
        open={showEndDialog}
        onOpenChange={setShowEndDialog}
        bookId={session?.book_id ?? null}
        startPage={session?.start_page ?? null}
        startChapter={session?.book_number ?? null}
        onConfirm={handleEnd}
        isSubmitting={isEnding}
      />
    </div>
  );
}
