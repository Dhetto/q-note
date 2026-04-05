import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useStudent } from "@/contexts/StudentContext";
import { noteService } from "@/services/noteService";
import { realtimeService } from "@/services/realtimeService";

interface SurahNote {
  id: string;
  surah_number: number;
  ayah_number: number | null;
  note_text: string | null;
  audio_url: string | null;
  note_type: string;
  category: string;
  subcategory?: string | null;
  severity: "low" | "medium" | "high";
  status: "open" | "closed";
  highlighted_text: string | null;
  start_offset: number | null;
  end_offset: number | null;
  created_at: string;
  updated_at: string;
  teacher_id: string | null;
  teacher_name?: string | null;
}


export const useSurahNotes = (surahNumber: number) => {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const { selectedStudent } = useStudent();

  const { data: notes = [], isLoading } = useQuery({
    queryKey: ["surah-notes", surahNumber, selectedStudent?.id],
    queryFn: async () => {
      if (!selectedStudent?.id) return [];

      const { data, error } = await noteService.listSurahNotes(surahNumber, selectedStudent.id);

      if (error) throw error;

      return (noteService.mapSurahNotesWithTeacherName(data || []).data || []) as SurahNote[];
    },
    enabled: !!selectedStudent?.id,
  });

  // Real-time subscription for notes
  useEffect(() => {
    if (!selectedStudent?.id) return;

    const channelResult = realtimeService.createChannel(`surah-notes-${surahNumber}-${selectedStudent.id}`);
    if (!channelResult.success || !channelResult.data) return;

    const channel = channelResult.data
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'surah_notes',
          filter: `surah_number=eq.${surahNumber}` // Only one filter - Supabase limitation
        },
        (payload) => {
          // Filter by student_id client-side since Supabase only supports one filter
          const record = (payload.new || payload.old) as { student_id?: string } | null;
          if (record && record.student_id === selectedStudent.id) {
            console.log('Realtime note change:', payload);
            // Invalidate and refetch the query to update the UI
            queryClient.invalidateQueries({ 
              queryKey: ["surah-notes", surahNumber, selectedStudent.id] 
            });
          }
        }
      )
      .subscribe((status) => {
        console.log('Realtime subscription status:', status);
      });

    return () => {
      realtimeService.removeChannel(channel);
    };
  }, [surahNumber, selectedStudent?.id, queryClient]);

  const createNote = useMutation({
    mutationFn: async (newNote: {
      note_text?: string;
      audio_blob?: Blob;
      note_type: string;
      category: string;
      subcategory?: string;
      severity: "low" | "medium" | "high";
      status?: "open" | "closed";
      ayah_number: number;
      highlighted_text?: string;
      start_offset?: number;
      end_offset?: number;
      teacher_id?: string;
      student_id?: string;
    }) => {
      const targetStudentId = newNote.student_id?.trim() || selectedStudent?.id;
      if (!targetStudentId) throw new Error("Please select a student first");

      const result = await noteService.createSurahNote(surahNumber, targetStudentId, {
        ...newNote,
        student_id: targetStudentId,
      });
      if (!result.success) throw new Error(result.error || "Failed to create note");
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surah-notes", surahNumber] });
      toast({
        title: "Note saved",
        description: "Your note has been saved successfully.",
      });
    },
    onError: (error) => {
      console.error("Error details:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to save note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const updateNote = useMutation({
    mutationFn: async ({
      id,
      note_text,
      category,
      subcategory,
      severity,
      status,
      audio_blob,
      student_id,
    }: {
      id: string;
      note_text?: string;
      category?: string;
      subcategory?: string;
      severity?: "low" | "medium" | "high";
      status?: "open" | "closed";
      audio_blob?: Blob;
      student_id?: string;
    }) => {
      const updateData: any = {};
      
      // Only include fields that are provided
      if (note_text !== undefined) updateData.note_text = note_text;
      if (category !== undefined) updateData.category = category;
      if (subcategory !== undefined) updateData.subcategory = subcategory;
      if (severity !== undefined) updateData.severity = severity;
      if (status !== undefined) updateData.status = status;
      if (student_id !== undefined) updateData.student_id = student_id;

      if (audio_blob) {
        const audioUrlResult = await noteService.uploadUpdatedSurahNoteAudio(surahNumber, audio_blob);
        if (!audioUrlResult.success) {
          throw new Error(audioUrlResult.error || "Failed to upload audio");
        }
        if (audioUrlResult.data) {
          updateData.audio_url = audioUrlResult.data;
        }
      }

      const { error } = await noteService.updateSurahNote(id, updateData);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surah-notes", surahNumber] });
      toast({
        title: "Note updated",
        description: "Your note has been updated successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to update note. Please try again.",
        variant: "destructive",
      });
    },
  });

  const deleteNote = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await noteService.deleteSurahNote(id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["surah-notes", surahNumber] });
      toast({
        title: "Note deleted",
        description: "Your note has been deleted successfully.",
      });
    },
    onError: () => {
      toast({
        title: "Error",
        description: "Failed to delete note. Please try again.",
        variant: "destructive",
      });
    },
  });

  return {
    notes,
    isLoading,
    createNote: createNote.mutate,
    updateNote: updateNote.mutate,
    deleteNote: deleteNote.mutate,
  };
};
