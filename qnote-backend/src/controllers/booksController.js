import {
  createBook,
  deleteBook,
  ensureDefaultBook,
  getBookById,
  getBooks,
  updateBook,
} from "../services/booksService.js";

function ok(response, data) {
  return response.json({ success: true, data, error: null });
}

function fail(response, error, status = 500) {
  return response.status(status).json({
    success: false,
    data: null,
    error: error?.message || String(error),
  });
}

export const booksController = {
  async list(request, response) {
    const { data, error } = await getBooks();
    return error ? fail(response, error) : ok(response, data);
  },

  async get(request, response) {
    const { id } = request.params;
    if (!id) {
      return fail(response, new Error("Book id is required."), 400);
    }

    const { data, error } = await getBookById(id);
    return error ? fail(response, error) : ok(response, data);
  },

  async create(request, response) {
    const payload = request.body || {};
    if (!payload || typeof payload !== "object") {
      return fail(response, new Error("Invalid request body."), 400);
    }

    const { data, error } = await createBook(payload);
    return error ? fail(response, error) : ok(response, data);
  },

  async update(request, response) {
    const { id } = request.params;
    const payload = request.body || {};
    if (!id) {
      return fail(response, new Error("Book id is required."), 400);
    }

    const { data, error } = await updateBook(id, payload);
    return error ? fail(response, error) : ok(response, data);
  },

  async remove(request, response) {
    const { id } = request.params;
    if (!id) {
      return fail(response, new Error("Book id is required."), 400);
    }

    const { data, error } = await deleteBook(id);
    return error ? fail(response, error) : ok(response, data);
  },

  async ensureDefault(request, response) {
    const userId = typeof request.body?.user_id === "string" && request.body.user_id.trim()
      ? request.body.user_id.trim()
      : null;

    if (!userId) {
      return fail(response, new Error("user_id is required."), 400);
    }

    const { data, error } = await ensureDefaultBook(userId);
    return error ? fail(response, error) : ok(response, data);
  },
};
