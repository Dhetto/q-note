import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import { noteService } from "@/services/noteService";

export interface StudentClassSession {
  id: string;
  session_name: string | null;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  module_key: string | null;
  book_number: string | null;
  start_page: number | null;
  end_page: number | null;
  end_chapter: string | null;
  teacher_name: string | null;
  book_title: string | null;
}

export interface SessionCorrection {
  id: string;
  letter: string;
  note_text: string | null;
  category: string | null;
  subcategory: string | null;
  severity: string | null;
  created_at: string;
  audio_url: string | null;
  student_notes: StudentNote[];
}

export interface StudentNote {
  id: string;
  note_text: string;
  created_at: string;
  updated_at: string;
}

export function useStudentClassSessions(studentId: string | null) {
  return useQuery({
    queryKey: ["student-class-sessions", studentId],
    queryFn: async () => {
      if (!studentId) return [];
      const { data, error } = await noteService.getStudentClassSessions(studentId);
      if (error) throw error;
      return (data || []) as unknown as StudentClassSession[];
    },
    enabled: !!studentId,
  });
}

export function useStudentSessionCorrections(studentId: string | null, sessionId: string | null) {
  return useQuery({
    queryKey: ["student-session-corrections", studentId, sessionId],
    queryFn: async () => {
      if (!studentId || !sessionId) return [];
      const { data, error } = await noteService.getStudentSessionCorrections(studentId, sessionId);
      if (error) throw error;
      return (data || []) as unknown as SessionCorrection[];
    },
    enabled: !!studentId && !!sessionId,
  });
}

export function useStudentNoteMutations(studentId: string | null) {
  const { toast } = useToast();
  const { t } = useTranslation();
  const queryClient = useQueryClient();

  const createNote = useMutation({
    mutationFn: async ({ letterNoteId, noteText }: { letterNoteId: string; noteText: string }) => {
      const { data, error } = await noteService.studentCreateNote(studentId!, letterNoteId, noteText);
      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-session-corrections"] });
      toast({ title: t("common.save"), description: t("studentSession.noteCreated") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({ noteId, noteText }: { noteId: string; noteText: string }) => {
      const { error } = await noteService.studentUpdateNote(studentId!, noteId, noteText);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-session-corrections"] });
      toast({ title: t("common.save"), description: t("studentSession.noteUpdated") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (noteId: string) => {
      const { error } = await noteService.studentDeleteNote(studentId!, noteId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["student-session-corrections"] });
      toast({ title: t("common.delete"), description: t("studentSession.noteDeleted") });
    },
    onError: (error: any) => {
      toast({ title: t("auth.errorTitle"), description: error.message, variant: "destructive" });
    },
  });

  return { createNote, updateNote, deleteNote };
}
