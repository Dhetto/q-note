import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { userService } from "@/services/userService";

export interface Teacher {
  id: string;
  user_id: string;
  name: string;
  gender?: 'male' | 'female' | 'other';
  contact?: string;
  notes?: string;
  username?: string;
  photo_url?: string;
  created_at: string;
  updated_at: string;
}

export const useTeachers = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: teachers = [], isLoading } = useQuery({
    queryKey: ["teachers"],
    queryFn: async () => {
      const result = await userService.listTeachers();
      if (!result.success) throw new Error(result.error || "Failed to load teachers");
      return (result.data || []) as Teacher[];
    },
  });

  const addTeacherMutation = useMutation({
    mutationFn: async (teacher: Omit<Teacher, 'id' | 'user_id' | 'created_at' | 'updated_at'> & { password?: string }) => {
      const result = await userService.createTeacher(teacher);
      if (!result.success) throw new Error(result.error || "Failed to create teacher");
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      toast({ title: "Teacher added", description: "Teacher has been added successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateTeacherMutation = useMutation({
    mutationFn: async ({ id, password, ...updates }: Partial<Teacher> & { id: string; password?: string }) => {
      const result = await userService.updateTeacher(id, { ...updates, password });
      if (!result.success) throw new Error(result.error || "Failed to update teacher");
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Teacher updated", description: "Teacher has been updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteTeacherMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await userService.deleteTeacher(id);
      if (!result.success) throw new Error(result.error || "Failed to delete teacher");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["teachers"] });
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Teacher deleted", description: "Teacher has been deleted successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return {
    teachers,
    isLoading,
    addTeacher: addTeacherMutation.mutateAsync,
    updateTeacher: updateTeacherMutation.mutateAsync,
    deleteTeacher: deleteTeacherMutation.mutateAsync,
  };
};
