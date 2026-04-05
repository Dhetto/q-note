import { useState, useEffect } from "react";
import { useOutletContext, useParams, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Loader2, ArrowLeft, MessageSquarePlus, Pencil, Trash2, Save, X, Volume2 } from "lucide-react";
import {
  useStudentClassSessions,
  useStudentSessionCorrections,
  useStudentNoteMutations,
  type SessionCorrection,
  type StudentNote,
} from "@/hooks/useStudentClassSessions";
import type { StudentSession } from "@/hooks/useStudentSession";
import { format } from "date-fns";
import { realtimeService } from "@/services/realtimeService";

export default function StudentSessionDetail() {
  const session = useOutletContext<StudentSession>();
  const { sessionId } = useParams<{ sessionId: string }>();
  const navigate = useNavigate();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const { data: sessions = [] } = useStudentClassSessions(session.studentId);
  const currentSession = sessions.find((s) => s.id === sessionId);

  const { data: corrections = [], isLoading } = useStudentSessionCorrections(
    session.studentId,
    sessionId || null
  );
  const { createNote, updateNote, deleteNote } = useStudentNoteMutations(session.studentId);

  // Realtime: listen for broadcast events from teacher when corrections are added
  useEffect(() => {
    if (!sessionId || !session.studentId) return;

    const channelResult = realtimeService.createChannel(`session-broadcast-${sessionId}`);
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data
      .on("broadcast", { event: "new-correction" }, (payload) => {
        // Only refresh if the correction is for this student
        if (!payload.payload?.student_id || payload.payload.student_id === session.studentId) {
          queryClient.invalidateQueries({
            queryKey: ["student-session-corrections", session.studentId, sessionId],
          });
        }
      })
      .subscribe();

    return () => {
      realtimeService.removeChannel(channel);
    };
  }, [sessionId, session.studentId, queryClient]);

  // Presence: broadcast that this student is online in this session
  useEffect(() => {
    if (!sessionId || !session.studentId) return;

    const channelResult = realtimeService.createChannel(`session-presence-${sessionId}`, {
      config: { presence: { key: session.studentId } },
    });
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data;

    channel.subscribe(async (status) => {
      if (status === "SUBSCRIBED") {
        await channel.track({
          student_id: session.studentId,
          student_name: session.studentName,
          online_at: new Date().toISOString(),
        });
      }
    });

    return () => {
      realtimeService.removeChannel(channel);
    };
  }, [sessionId, session.studentId, session.studentName]);

  // State for adding/editing notes
  const [addingNoteForId, setAddingNoteForId] = useState<string | null>(null);
  const [newNoteText, setNewNoteText] = useState("");
  const [editingNote, setEditingNote] = useState<{ id: string; text: string } | null>(null);
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  const handleAddNote = async (letterNoteId: string) => {
    if (!newNoteText.trim()) return;
    await createNote.mutateAsync({ letterNoteId, noteText: newNoteText.trim() });
    setNewNoteText("");
    setAddingNoteForId(null);
  };

  const handleUpdateNote = async () => {
    if (!editingNote || !editingNote.text.trim()) return;
    await updateNote.mutateAsync({ noteId: editingNote.id, noteText: editingNote.text.trim() });
    setEditingNote(null);
  };

  const handleDeleteNote = async () => {
    if (!deleteConfirm) return;
    await deleteNote.mutateAsync(deleteConfirm);
    setDeleteConfirm(null);
  };

  const getSeverityColor = (severity: string | null) => {
    switch (severity) {
      case "high":
        return "bg-destructive/15 text-destructive border-destructive/20";
      case "medium":
        return "bg-orange-500/15 text-orange-700 border-orange-200 dark:text-orange-400";
      case "low":
        return "bg-green-500/15 text-green-700 border-green-200 dark:text-green-400";
      default:
        return "bg-muted text-muted-foreground";
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" className="rounded-lg" onClick={() => navigate("/student/sessions")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold tracking-tight">
            {currentSession?.session_name || t("studentSession.sessionDetail")}
          </h1>
          {currentSession && (
            <div className="flex items-center gap-2 mt-1 text-sm text-muted-foreground">
              {currentSession.teacher_name && <span>{currentSession.teacher_name}</span>}
              {currentSession.started_at && (
                <>
                  <span>•</span>
                  <span>{format(new Date(currentSession.started_at), "dd MMM yyyy, HH:mm")}</span>
                </>
              )}
              {currentSession.status === "active" && (
                <Badge className="bg-green-500/15 text-green-700 border-green-200 dark:text-green-400 ml-1">
                  {t("studentSession.statusActive")}
                </Badge>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Corrections list */}
      {corrections.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center justify-center py-16 text-center">
            <MessageSquarePlus className="h-12 w-12 text-muted-foreground/40 mb-4" />
            <h3 className="text-lg font-semibold">{t("studentSession.noCorrections")}</h3>
            <p className="text-sm text-muted-foreground mt-1">{t("studentSession.noCorrectionsDesc")}</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">
            {t("studentSession.corrections")} ({corrections.length})
          </h2>

          {corrections.map((correction) => (
            <CorrectionCard
              key={correction.id}
              correction={correction}
              addingNoteForId={addingNoteForId}
              newNoteText={newNoteText}
              editingNote={editingNote}
              isCreating={createNote.isPending}
              isUpdating={updateNote.isPending}
              onStartAdd={(id) => { setAddingNoteForId(id); setNewNoteText(""); }}
              onCancelAdd={() => setAddingNoteForId(null)}
              onNewNoteTextChange={setNewNoteText}
              onSaveNew={handleAddNote}
              onStartEdit={(note) => setEditingNote({ id: note.id, text: note.note_text })}
              onCancelEdit={() => setEditingNote(null)}
              onEditTextChange={(text) => setEditingNote((prev) => prev ? { ...prev, text } : null)}
              onSaveEdit={handleUpdateNote}
              onDelete={(id) => setDeleteConfirm(id)}
              getSeverityColor={getSeverityColor}
              t={t}
            />
          ))}
        </div>
      )}

      {/* Delete confirmation */}
      <AlertDialog open={!!deleteConfirm} onOpenChange={(open) => !open && setDeleteConfirm(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("studentSession.deleteNoteTitle")}</AlertDialogTitle>
            <AlertDialogDescription>{t("studentSession.deleteNoteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction onClick={handleDeleteNote} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

// Sub-component for each correction card
function CorrectionCard({
  correction, addingNoteForId, newNoteText, editingNote, isCreating, isUpdating,
  onStartAdd, onCancelAdd, onNewNoteTextChange, onSaveNew,
  onStartEdit, onCancelEdit, onEditTextChange, onSaveEdit,
  onDelete, getSeverityColor, t,
}: {
  correction: SessionCorrection;
  addingNoteForId: string | null;
  newNoteText: string;
  editingNote: { id: string; text: string } | null;
  isCreating: boolean;
  isUpdating: boolean;
  onStartAdd: (id: string) => void;
  onCancelAdd: () => void;
  onNewNoteTextChange: (text: string) => void;
  onSaveNew: (letterNoteId: string) => void;
  onStartEdit: (note: StudentNote) => void;
  onCancelEdit: () => void;
  onEditTextChange: (text: string) => void;
  onSaveEdit: () => void;
  onDelete: (id: string) => void;
  getSeverityColor: (severity: string | null) => string;
  t: (key: string) => string;
}) {
  const isAdding = addingNoteForId === correction.id;

  return (
    <Card className="border border-border/60 rounded-xl overflow-hidden">
      <CardContent className="p-0">
        {/* Teacher correction */}
        <div className="p-5 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="text-3xl font-arabic leading-none">{correction.letter}</span>
              <div>
                {correction.category && (
                  <Badge variant="outline" className="text-xs mb-1">{correction.category}</Badge>
                )}
                {correction.subcategory && (
                  <span className="text-xs text-muted-foreground ml-1">/ {correction.subcategory}</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {correction.severity && (
                <Badge className={`text-xs ${getSeverityColor(correction.severity)}`}>
                  {correction.severity}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground">
                {format(new Date(correction.created_at), "HH:mm")}
              </span>
            </div>
          </div>

          {correction.note_text && (
            <p className="text-sm text-foreground">{correction.note_text}</p>
          )}

          {correction.audio_url && (
            <div className="flex items-center gap-2">
              <Volume2 className="h-4 w-4 text-muted-foreground" />
              <audio controls src={correction.audio_url} className="h-8 w-full max-w-xs" />
            </div>
          )}
        </div>

        {/* Student notes section */}
        <div className="bg-muted/30 border-t px-5 py-4 space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
              {t("studentSession.myNotes")}
            </span>
            {!isAdding && (
              <Button variant="ghost" size="sm" className="h-7 text-xs gap-1" onClick={() => onStartAdd(correction.id)}>
                <MessageSquarePlus className="h-3.5 w-3.5" />
                {t("studentSession.addNote")}
              </Button>
            )}
          </div>

          {/* Existing student notes */}
          {correction.student_notes.map((note) => (
            <div key={note.id} className="bg-background rounded-lg p-3 border">
              {editingNote?.id === note.id ? (
                <div className="space-y-2">
                  <Textarea
                    value={editingNote.text}
                    onChange={(e) => onEditTextChange(e.target.value)}
                    rows={2}
                    className="text-sm"
                  />
                  <div className="flex gap-2 justify-end">
                    <Button variant="ghost" size="sm" onClick={onCancelEdit} className="h-7 text-xs gap-1">
                      <X className="h-3 w-3" />{t("common.cancel")}
                    </Button>
                    <Button size="sm" onClick={onSaveEdit} disabled={isUpdating} className="h-7 text-xs gap-1">
                      <Save className="h-3 w-3" />{t("common.save")}
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm">{note.note_text}</p>
                    <span className="text-xs text-muted-foreground">
                      {format(new Date(note.created_at), "dd MMM yyyy, HH:mm")}
                    </span>
                  </div>
                  <div className="flex gap-1">
                    <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => onStartEdit(note)}>
                      <Pencil className="h-3 w-3" />
                    </Button>
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive" onClick={() => onDelete(note.id)}>
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))}

          {/* Add note form */}
          {isAdding && (
            <div className="bg-background rounded-lg p-3 border border-primary/20 space-y-2">
              <Textarea
                placeholder={t("studentSession.noteTextPlaceholder")}
                value={newNoteText}
                onChange={(e) => onNewNoteTextChange(e.target.value)}
                rows={2}
                className="text-sm"
                autoFocus
              />
              <div className="flex gap-2 justify-end">
                <Button variant="ghost" size="sm" onClick={onCancelAdd} className="h-7 text-xs gap-1">
                  <X className="h-3 w-3" />{t("common.cancel")}
                </Button>
                <Button
                  size="sm"
                  onClick={() => onSaveNew(correction.id)}
                  disabled={!newNoteText.trim() || isCreating}
                  className="h-7 text-xs gap-1"
                >
                  {isCreating ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
                  {t("common.save")}
                </Button>
              </div>
            </div>
          )}

          {correction.student_notes.length === 0 && !isAdding && (
            <p className="text-xs text-muted-foreground italic">{t("studentSession.noStudentNotes")}</p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
