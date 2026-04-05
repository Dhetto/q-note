import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { sessionService } from "@/services/sessionService";

export interface TeachingSession {
  id: string;
  user_id: string;
  teacher_id: string | null;
  book_id: string | null;
  book_number: string | null;
  start_page: number | null;
  session_name: string | null;
  status: string;
  started_at: string | null;
  ended_at: string | null;
  created_at: string;
  updated_at: string;
  level_id: string | null;
  module_key: string | null;
}

export interface SessionStudent {
  id: string;
  session_id: string;
  student_id: string;
  sort_order: number;
  created_at: string;
}

export const useTeachingSessions = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sessions = [], isLoading } = useQuery({
    queryKey: ["teaching-sessions"],
    queryFn: async () => {
      const { data, error } = await sessionService.listTeachingSessions();
      if (error) throw error;
      return data as TeachingSession[];
    },
  });

  const createSession = useMutation({
    mutationFn: async (session: {
      teacher_id?: string | null;
      book_id?: string | null;
      book_number?: string;
      start_page?: number;
      session_name?: string;
    }) => {
      const { data, error } = await sessionService.createTeachingSession(session);
      if (error) throw error;
      return data as TeachingSession;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teaching-sessions"] });
      toast({ title: "Session created" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const updateSession = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<TeachingSession> & { id: string }) => {
      const { error } = await sessionService.updateTeachingSession(id, updates);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teaching-sessions"] });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const deleteSession = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sessionService.deleteTeachingSession(id);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teaching-sessions"] });
      toast({ title: "Session deleted" });
    },
    onError: (e: Error) => {
      toast({ title: "Error", description: e.message, variant: "destructive" });
    },
  });

  const startSession = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await sessionService.updateTeachingSession(id, { status: "active", started_at: new Date().toISOString() });
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teaching-sessions"] });
      toast({ title: "Session started" });
    },
  });

  const endSession = useMutation({
    mutationFn: async ({ id, end_chapter, end_page }: { id: string; end_chapter?: string; end_page?: number }) => {
      const { error } = await sessionService.updateTeachingSession(id, {
          status: "completed",
          ended_at: new Date().toISOString(),
          end_chapter: end_chapter || null,
          end_page: end_page || null,
        } as any);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teaching-sessions"] });
      toast({ title: "Session completed" });
    },
  });

  return {
    sessions,
    isLoading,
    createSession: createSession.mutateAsync,
    updateSession: updateSession.mutateAsync,
    deleteSession: deleteSession.mutateAsync,
    startSession: startSession.mutateAsync,
    endSession: endSession.mutateAsync,
  };
};

export const useSessionStudents = (sessionId: string | null) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: sessionStudents = [], isLoading } = useQuery({
    queryKey: ["session-students", sessionId],
    queryFn: async () => {
      if (!sessionId) return [];
      const { data, error } = await sessionService.listSessionStudents(sessionId);
      if (error) throw error;
      return data as SessionStudent[];
    },
    enabled: !!sessionId,
  });

  const addStudent = useMutation({
    mutationFn: async ({ studentId, sortOrder }: { studentId: string; sortOrder: number }) => {
      if (!sessionId) throw new Error("No session");
      const { error } = await sessionService.addSessionStudent(sessionId, studentId, sortOrder);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["session-students", sessionId] });
    },
  });

  const removeStudent = useMutation({
    mutationFn: async (studentId: string) => {
      if (!sessionId) throw new Error("No session");
      const { error } = await sessionService.removeSessionStudent(sessionId, studentId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["session-students", sessionId] });
    },
  });

  const toggleStudent = async (studentId: string) => {
    const existing = sessionStudents.find(ss => ss.student_id === studentId);
    if (existing) {
      await removeStudent.mutateAsync(studentId);
    } else {
      await addStudent.mutateAsync({ studentId, sortOrder: sessionStudents.length });
    }
  };

  return {
    sessionStudents,
    isLoading,
    addStudent: addStudent.mutateAsync,
    removeStudent: removeStudent.mutateAsync,
    toggleStudent,
  };
};
