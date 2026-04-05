import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { userService } from "@/services/userService";

export interface Student {
  id: string;
  user_id: string;
  name: string;
  age?: number;
  level?: string;
  level_id?: string;
  teacher_id?: string;
  notes?: string;
  username?: string;
  photo_url?: string;
  created_at: string;
  updated_at: string;
}

export const useStudents = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: students = [], isLoading } = useQuery({
    queryKey: ["students"],
    queryFn: async () => {
      const result = await userService.listStudents();
      if (!result.success) throw new Error(result.error || "Failed to load students");
      return result.data || [];
    },
  });

  const addStudentMutation = useMutation({
    mutationFn: async (student: Omit<Student, 'id' | 'user_id' | 'created_at' | 'updated_at'> & { password?: string }) => {
      const { password, level_id, ...rest } = student;
      const insertData: any = { ...rest, username: student.username || null };
      if (level_id !== undefined) insertData.level_id = level_id;

      const result = await userService.createStudent({ ...insertData, password });

      if (!result.success) {
        const message = result.error || "Failed to create student";
        if (message.includes("23505") || message.toLowerCase().includes("duplicate")) {
          throw new Error("A student with this username already exists");
        }
        throw new Error(message);
      }

      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Student added", description: "Student has been added successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateStudentMutation = useMutation({
    mutationFn: async ({ id, password, level_id, ...updates }: Partial<Student> & { id: string; password?: string }) => {
      const updateData: any = { ...updates, username: updates.username || null };
      if (level_id !== undefined) updateData.level_id = level_id;

      const result = await userService.updateStudent(id, { ...updateData, password });
      if (!result.success) throw new Error(result.error || "Failed to update student");
      return result.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Student updated", description: "Student has been updated successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteStudentMutation = useMutation({
    mutationFn: async (id: string) => {
      const result = await userService.deleteStudent(id);
      if (!result.success) throw new Error(result.error || "Failed to delete student");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["students"] });
      toast({ title: "Student deleted", description: "Student has been deleted successfully." });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  return {
    students,
    isLoading,
    addStudent: addStudentMutation.mutateAsync,
    updateStudent: updateStudentMutation.mutateAsync,
    deleteStudent: deleteStudentMutation.mutateAsync,
  };
};
