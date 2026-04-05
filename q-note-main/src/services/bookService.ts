import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export const bookService = {
  async listBooks() {
    return apiGet("/books");
  },

  async ensureDefaultBook(userId: string) {
    return apiPost("/books/ensure-default", { user_id: userId });
  },

  async createBook(book: Record<string, unknown>) {
    return apiPost("/books/create", book);
  },

  async updateBook(id: string, updates: Record<string, unknown>) {
    return apiPut(`/books/${id}`, updates);
  },

  async deleteBook(id: string) {
    return apiDelete(`/books/${id}`);
  },
};
