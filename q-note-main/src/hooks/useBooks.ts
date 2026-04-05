import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { authService } from "@/services/authService";
import { bookService } from "@/services/bookService";

export interface Book {
  id: string;
  user_id: string;
  title: string;
  chapters?: string;
  total_pages?: number;
  description?: string;
  is_default?: boolean;
  module_id?: string | null;
  module_key?: string;
  created_at: string;
  updated_at: string;
}

export const useBooks = () => {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: books = [], isLoading } = useQuery({
    queryKey: ["books"],
    queryFn: async () => {
      const { data, error } = await bookService.listBooks();

      if (error) throw error;

      // Ensure default book exists
      const hasDefaultBook = data?.some(book => book.is_default);
      if (!hasDefaultBook) {
        const user = await authService.getCurrentUser();
        if (user.success && user.data?.user) {
          const defaultBooks = await bookService.ensureDefaultBook(user.data.user.id);
          if (defaultBooks.success) {
            return defaultBooks.data as Book[];
          }
        }
      }

      return data as Book[];
    },
  });

  const addBookMutation = useMutation({
    mutationFn: async (book: Omit<Book, 'id' | 'user_id' | 'created_at' | 'updated_at'>) => {
      const user = await authService.getCurrentUser();
      if (!user.success || !user.data?.user) throw new Error(user.error || "Not authenticated");

      const { module_id, module_key, ...rest } = book as any;
      const insertData: any = { ...rest, user_id: user.data.user.id };
      if (module_id !== undefined) insertData.module_id = module_id || null;
      if (module_key) insertData.module_key = module_key;

      const { data, error } = await bookService.createBook(insertData);

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["student-levels"] });
      toast({
        title: "Book added",
        description: "Book has been added successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const updateBookMutation = useMutation({
    mutationFn: async ({ id, ...updates }: Partial<Book> & { id: string }) => {
      const { module_id, module_key, ...rest } = updates as any;
      const updateData: any = { ...rest };
      if (module_id !== undefined) updateData.module_id = module_id || null;
      if (module_key !== undefined) updateData.module_key = module_key || null;

      const { data, error } = await bookService.updateBook(id, updateData);

      if (error) throw error;
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["student-levels"] });
      toast({
        title: "Book updated",
        description: "Book has been updated successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const deleteBookMutation = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await bookService.deleteBook(id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["books"] });
      queryClient.invalidateQueries({ queryKey: ["student-levels"] });
      toast({
        title: "Book deleted",
        description: "Book has been deleted successfully.",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  return {
    books,
    isLoading,
    addBook: addBookMutation.mutateAsync,
    updateBook: updateBookMutation.mutateAsync,
    deleteBook: deleteBookMutation.mutateAsync,
  };
};
