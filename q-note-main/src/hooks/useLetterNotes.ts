import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useStudent } from "@/contexts/StudentContext";
import { noteService } from "@/services/noteService";

interface LetterNote {
  id: string;
  user_id: string;
  student_id: string | null;
  letter: string;
  note_text: string | null;
  audio_url: string | null;
  category: string;
  subcategory?: string | null;
  severity: string;
  practice_date: string;
  created_at: string;
  updated_at: string;
}

export const useLetterNotes = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { selectedStudent } = useStudent();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["letter-notes"],
    queryFn: async () => {
      const { data, error } = await noteService.listLetterNotes();

      if (error) throw error;
      return data as LetterNote[];
    },
  });

  const createNote = useMutation({
    mutationFn: async (newNote: {
      letter: string;
      note_text?: string;
      audio_blob?: Blob;
      category: string;
      severity: "low" | "medium" | "high";
      practice_date: string;
      teacher_id?: string;
      student_id?: string;
    }) => {
      const explicitStudentId = newNote.student_id?.trim();
      const isTeachingModeNote = Boolean(newNote.teacher_id);

      if (isTeachingModeNote && !explicitStudentId) {
        throw new Error("Active student is missing. Please select a student again.");
      }

      const studentId = explicitStudentId ?? selectedStudent?.id;
      if (!studentId) throw new Error("Please select a student first");
      const { data, error } = await noteService.createLetterNote({
        ...newNote,
        student_id: studentId,
      });

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["letter-notes"] });
      toast({
        title: "✅ Note saved successfully",
        description: "Your letter note has been recorded.",
        duration: 3000,
      });
    },
    onError: (error: Error) => {
      toast({
        title: "❌ Error saving note",
        description: error.message || "Failed to save note. Please try again.",
        variant: "destructive",
        duration: 5000,
      });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({
      id,
      note_text,
      category,
      severity,
      student_id,
    }: {
      id: string;
      note_text: string;
      category: string;
      severity: string;
      student_id?: string;
    }) => {
      const updateData: any = { note_text, category, severity };
      if (student_id !== undefined) updateData.student_id = student_id;
      const { error } = await noteService.updateLetterNote(id, updateData);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["letter-notes"] });
      toast({
        title: "✅ Note updated",
        description: "Your changes have been saved.",
      });
    },
    onError: () => {
      toast({
        title: "❌ Error updating note",
        description: "Failed to update note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await noteService.deleteLetterNote(id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["letter-notes"] });
      toast({
        title: "✅ Note deleted",
        description: "Your note has been deleted.",
      });
    },
    onError: () => {
      toast({
        title: "❌ Error deleting note",
        description: "Failed to delete note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const hasNotes = (letter: string) => {
    if (!selectedStudent) return false;
    return notes.some(note => 
      note.letter === letter && note.student_id === selectedStudent.id
    );
  };

  return {
    notes,
    isLoading,
    createNote: createNote.mutate,
    updateNote: updateNote.mutate,
    deleteNote: deleteNote.mutate,
    hasNotes,
  };
};
