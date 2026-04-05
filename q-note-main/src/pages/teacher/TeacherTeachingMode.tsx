import { useState, useMemo, useEffect, useRef } from "react";
import { useParams, useNavigate, useOutletContext } from "react-router-dom";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Check, Pencil, Trash2, X, Wifi } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { useBooks } from "@/hooks/useBooks";
import type { TeacherSession } from "@/hooks/useTeacherSession";
import { useTranslation } from "react-i18next";
import { realtimeService } from "@/services/realtimeService";
import { sessionService } from "@/services/sessionService";
import { noteService } from "@/services/noteService";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent,
  AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { SessionNotesSpeedTool } from "@/components/teaching/SessionNotesSpeedTool";

interface OnlineStudent {
  student_id: string;
  student_name: string;
  online_at: string;
}

const ARABIC_LETTERS = [
  { arabic: "ا", transliteration: "Alif", name: "Alif" }, { arabic: "ب", transliteration: "Ba", name: "Ba" }, { arabic: "ت", transliteration: "Ta", name: "Ta" },
  { arabic: "ث", transliteration: "Tha", name: "Tha" }, { arabic: "ج", transliteration: "Jim", name: "Jim" }, { arabic: "ح", transliteration: "Ha", name: "Ha" },
  { arabic: "خ", transliteration: "Kha", name: "Kha" }, { arabic: "د", transliteration: "Dal", name: "Dal" }, { arabic: "ذ", transliteration: "Dhal", name: "Dhal" },
  { arabic: "ر", transliteration: "Ra", name: "Ra" }, { arabic: "ز", transliteration: "Zay", name: "Zay" }, { arabic: "س", transliteration: "Sin", name: "Sin" },
  { arabic: "ش", transliteration: "Shin", name: "Shin" }, { arabic: "ص", transliteration: "Sad", name: "Sad" }, { arabic: "ض", transliteration: "Dad", name: "Dad" },
  { arabic: "ط", transliteration: "Tha2", name: "Tha2" }, { arabic: "ظ", transliteration: "Dha", name: "Dha" }, { arabic: "ع", transliteration: "Ain", name: "Ain" },
  { arabic: "غ", transliteration: "Ghain", name: "Ghain" }, { arabic: "ف", transliteration: "Fa", name: "Fa" }, { arabic: "ق", transliteration: "Qaf", name: "Qaf" },
  { arabic: "ك", transliteration: "Kaf", name: "Kaf" }, { arabic: "ل", transliteration: "Lam", name: "Lam" }, { arabic: "م", transliteration: "Mim", name: "Mim" },
  { arabic: "ن", transliteration: "Nun", name: "Nun" }, { arabic: "ه", transliteration: "Ha2", name: "Ha2" }, { arabic: "و", transliteration: "Waw", name: "Waw" },
  { arabic: "ي", transliteration: "Ya", name: "Ya" },
];

const severityColors: Record<string, string> = {
  low: "bg-blue-100 text-blue-700",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-red-100 text-red-700",
};

export default function TeacherTeachingMode() {
  const { sessionId } = useParams();
  const session = useOutletContext<TeacherSession>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { t } = useTranslation();
  const { books } = useBooks();

  const [activeStudentId, setActiveStudentId] = useState<string | null>(null);
  const [editingNoteId, setEditingNoteId] = useState<string | null>(null);
  const [editText, setEditText] = useState("");
  const [editSeverity, setEditSeverity] = useState("medium");
  const [deleteNoteId, setDeleteNoteId] = useState<string | null>(null);
  const [onlineStudents, setOnlineStudents] = useState<OnlineStudent[]>([]);
  const previousOnlineIdsRef = useRef<Set<string>>(new Set());
  const broadcastChannelRef = useRef<any>(null);

  // Presence: track which students are online + show join animation toast
  useEffect(() => {
    if (!sessionId) return;

    const channelResult = realtimeService.createChannel(`session-presence-${sessionId}`);
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data;

    channel.on("presence", { event: "sync" }, () => {
      const state = channel.presenceState();
      const online: OnlineStudent[] = [];
      Object.values(state).forEach((presences: any) => {
        presences.forEach((p: any) => {
          if (p.student_id) {
            online.push({
              student_id: p.student_id,
              student_name: p.student_name,
              online_at: p.online_at,
            });
          }
        });
      });
      setOnlineStudents(online);
    });

    channel.on("presence", { event: "join" }, ({ newPresences }) => {
      newPresences.forEach((p: any) => {
        if (p.student_name && !previousOnlineIdsRef.current.has(p.student_id)) {
          toast({
            title: `🟢 ${p.student_name}`,
            description: t("session.studentJoined"),
            duration: 3000,
          });
        }
      });
      // Update tracked IDs
      const state = channel.presenceState();
      const ids = new Set<string>();
      Object.values(state).forEach((presences: any) => {
        presences.forEach((p: any) => { if (p.student_id) ids.add(p.student_id); });
      });
      previousOnlineIdsRef.current = ids;
    });

    channel.subscribe();

    return () => {
      realtimeService.removeChannel(channel);
    };
  }, [sessionId, toast, t]);

  // Broadcast channel for sending correction events to students
  useEffect(() => {
    if (!sessionId) return;

    const channelResult = realtimeService.createChannel(`session-broadcast-${sessionId}`);
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data;
    channel.subscribe();
    broadcastChannelRef.current = channel;

    return () => {
      realtimeService.removeChannel(channel);
      broadcastChannelRef.current = null;
    };
  }, [sessionId]);

  const { data } = useQuery({
    queryKey: ["teacher-session-detail", session.teacherId, sessionId],
    queryFn: async () => {
      const { data, error } = await sessionService.getTeacherSessionDetail(session.teacherId, sessionId!);
      if (error) throw error;
      return typeof data === "string" ? JSON.parse(data) : data;
    },
    enabled: !!sessionId,
  });

  const { data: notesData, refetch: refetchNotes } = useQuery({
    queryKey: ["teacher-letter-notes", session.teacherId, activeStudentId],
    queryFn: async () => {
      const { data, error } = await noteService.getTeacherLetterNotes(session.teacherId, activeStudentId);
      if (error) throw error;
      return typeof data === "string" ? JSON.parse(data) : (data || []);
    },
    enabled: !!activeStudentId,
  });

  const notes = (notesData || []) as any[];
  const enrolledStudents = data?.students || [];
  const activeModuleKey = useMemo(() => {
    const sessionBookId = data?.session?.book_id || null;
    const bookModuleKey = books.find((book) => book.id === sessionBookId)?.module_key || null;
    return bookModuleKey || data?.session?.module_key || null;
  }, [books, data?.session?.book_id, data?.session?.module_key]);
  const activeCorrectionLevel = useMemo(
    () => noteService.getCorrectionLevelForModule(activeModuleKey).data ?? null,
    [activeModuleKey],
  );

  useMemo(() => {
    if (!activeStudentId && enrolledStudents.length > 0) {
      setActiveStudentId(enrolledStudents[0].student_id);
    }
  }, [enrolledStudents, activeStudentId]);

  const activeStudent = enrolledStudents.find((s: any) => s.student_id === activeStudentId);

  const handleDeleteNote = async () => {
    if (!deleteNoteId) return;
    toast({ title: t("common.delete") });
    setDeleteNoteId(null);
    refetchNotes();
  };

  const recentNotes = notes.slice(0, 10);

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(`/teacher/session/${sessionId}`)} className="rounded-xl">
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <h1 className="text-lg font-bold flex-1">{t("session.teachingMode")}</h1>
        {onlineStudents.length > 0 && (
          <Badge className="bg-green-500/15 text-green-700 border-green-200 dark:text-green-400 text-xs gap-1 animate-fade-in">
            <Wifi className="h-3 w-3" />
            {onlineStudents.length} {t("session.online")}
          </Badge>
        )}
      </div>

      {enrolledStudents.length > 1 && (
        <Tabs value={activeStudentId || ""} onValueChange={setActiveStudentId}>
          <TabsList className="w-full flex-wrap h-auto gap-1 p-1">
            {enrolledStudents.map((s: any) => {
              const isOnline = onlineStudents.some((o) => o.student_id === s.student_id);
              return (
                <TabsTrigger key={s.student_id} value={s.student_id} className="rounded-lg text-sm gap-1.5">
                  {isOnline && <span className="h-2 w-2 rounded-full bg-green-500 animate-pulse" />}
                  {s.name}
                </TabsTrigger>
              );
            })}
          </TabsList>
        </Tabs>
      )}

      {activeStudent && (
        <p className="text-sm text-muted-foreground">
          {t("session.recordingFor")} <span className="font-semibold text-foreground">{activeStudent.name}</span>
        </p>
      )}

      {activeStudent && (
        <SessionNotesSpeedTool
          sessionTitle={data?.session?.session_name || t("session.teachingMode")}
          studentLabel={activeStudent.level ? `${activeStudent.name} (${activeStudent.level})` : activeStudent.name}
          letters={ARABIC_LETTERS.map((letter) => ({ arabic: letter.arabic, name: letter.name, transliteration: letter.transliteration }))}
          moduleKey={activeModuleKey}
          correctionLevel={activeCorrectionLevel}
          correctionOwnerId={session.teacherId}
          existingNotes={notes.map((note: any) => ({ id: note.id, letter: note.letter }))}
          onAddNote={async ({ letter_text, category, mistake_type, detail }) => {
            const { data: created, error } = await noteService.createTeacherLetterNote({
              _teacher_id: session.teacherId,
              _student_id: activeStudent.student_id,
              _letter: letter_text || "GENERAL",
              _note_text: detail ? `${mistake_type}\n${detail}` : mistake_type,
              _severity: "medium",
              _category: category || "General",
              _subcategory: null,
            });

            if (error) throw new Error(error);

            if (broadcastChannelRef.current) {
              broadcastChannelRef.current.send({
                type: "broadcast",
                event: "new-correction",
                payload: { student_id: activeStudent.student_id },
              });
            }

            await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", session.teacherId, activeStudentId] });
            return typeof created === "string" ? JSON.parse(created) : (created as { id?: string | null });
          }}
          onUndoNote={async (id) => {
            const { error } = await noteService.deleteLetterNote(id);
            if (error) throw new Error(error);
            await queryClient.invalidateQueries({ queryKey: ["teacher-letter-notes", session.teacherId, activeStudentId] });
          }}
        />
      )}

      {recentNotes.length > 0 && (
        <Card className="rounded-2xl">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">{t("session.recentCorrections")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {recentNotes.map((note: any) => (
              <div key={note.id} className="group flex items-center gap-3 p-2 rounded-lg hover:bg-accent/50 transition-colors">
                <span className="text-xl font-arabic w-8 text-center">{note.letter}</span>
                <span className="text-sm flex-1 truncate">{note.note_text || "—"}</span>
                <Badge variant="secondary" className={`text-xs ${severityColors[note.severity] || ""}`}>
                  {note.severity}
                </Badge>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <AlertDialog open={!!deleteNoteId} onOpenChange={(o) => !o && setDeleteNoteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("teachingDetail.deleteNote")}</AlertDialogTitle>
            <AlertDialogDescription>{t("teachingDetail.deleteNoteDesc")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>{t("common.cancel")}</AlertDialogCancel>
            <AlertDialogAction className="bg-destructive text-destructive-foreground" onClick={handleDeleteNote}>
              {t("common.delete")}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
