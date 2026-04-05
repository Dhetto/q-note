import { supabase } from "../config/supabaseClient.js";

let booksSupportsModuleId;
let booksSupportsCreatedByUserId;

async function runQuery(query) {
  try {
    const result = await query;

    if (result?.error) {
      console.error("ERROR DETAILS:", result.error);
    }

    return result;
  } catch (error) {
    console.error("ERROR DETAILS:", error);
    return {
      data: null,
      error: {
        message: error?.message || String(error),
      },
    };
  }
}

function isMissingColumnError(error, columnName) {
  return typeof error?.message === "string" && error.message.toLowerCase().includes(columnName.toLowerCase());
}

async function hasBooksModuleIdColumn() {
  if (typeof booksSupportsModuleId === "boolean") {
    return booksSupportsModuleId;
  }

  let result;
  try {
    result = await supabase
      .from("books")
      .select("module_id")
      .limit(1);
  } catch (error) {
    console.error("ERROR DETAILS:", error);
    booksSupportsModuleId = false;
    return booksSupportsModuleId;
  }

  if (isMissingColumnError(result?.error, "module_id")) {
    booksSupportsModuleId = false;
    return booksSupportsModuleId;
  }

  booksSupportsModuleId = !result?.error;
  return booksSupportsModuleId;
}

async function hasBooksCreatedByUserIdColumn() {
  if (typeof booksSupportsCreatedByUserId === "boolean") {
    return booksSupportsCreatedByUserId;
  }

  let result;
  try {
    result = await supabase
      .from("books")
      .select("created_by_user_id")
      .limit(1);
  } catch (error) {
    console.error("ERROR DETAILS:", error);
    booksSupportsCreatedByUserId = false;
    return booksSupportsCreatedByUserId;
  }

  if (isMissingColumnError(result?.error, "created_by_user_id")) {
    booksSupportsCreatedByUserId = false;
    return booksSupportsCreatedByUserId;
  }

  booksSupportsCreatedByUserId = !result?.error;
  return booksSupportsCreatedByUserId;
}

async function findModuleById(id) {
  return runQuery(
    supabase
      .from("modules")
      .select("id, name, key, module_key")
      .eq("id", id)
      .maybeSingle(),
  );
}

async function findModuleByKey(moduleKey) {
  const byKeyResult = await runQuery(
    supabase
      .from("modules")
      .select("id, name, key, module_key")
      .eq("key", moduleKey)
      .limit(1)
      .maybeSingle(),
  );

  if (byKeyResult?.error || byKeyResult?.data) {
    return byKeyResult;
  }

  return runQuery(
    supabase
      .from("modules")
      .select("id, name, key, module_key")
      .eq("module_key", moduleKey)
      .limit(1)
      .maybeSingle(),
  );
}

export async function normalizeBookPayload(data = {}) {
  const payload = { ...data };
  const supportsModuleId = await hasBooksModuleIdColumn();
  const supportsCreatedByUserId = await hasBooksCreatedByUserIdColumn();

  if (supportsCreatedByUserId && payload.created_by_user_id === undefined) {
    payload.created_by_user_id = payload.user_id ?? null;
  }

  if (payload.module_id) {
    const moduleResult = await findModuleById(payload.module_id);
    if (moduleResult.error) return { data: null, error: moduleResult.error };
    if (!moduleResult.data) {
      return { data: null, error: { message: `Module ${payload.module_id} was not found.` } };
    }

    payload.module_key = moduleResult.data.key || moduleResult.data.module_key || moduleResult.data.name || null;
    if (!supportsModuleId) {
      delete payload.module_id;
    }
    return { data: payload, error: null };
  }

  if (payload.module_key) {
    const moduleResult = await findModuleByKey(payload.module_key);
    if (moduleResult.error) return { data: null, error: moduleResult.error };
    if (moduleResult.data) {
      if (supportsModuleId) {
        payload.module_id = moduleResult.data.id;
      }
      payload.module_key = moduleResult.data.key || moduleResult.data.module_key || moduleResult.data.name || payload.module_key;
    }
  }

  if (payload.module_id === null) {
    payload.module_key = null;
    if (!supportsModuleId) {
      delete payload.module_id;
    }
  }

  if (!supportsModuleId && "module_id" in payload) {
    delete payload.module_id;
  }

  return { data: payload, error: null };
}

export async function getBooks() {
  return runQuery(
    supabase
      .from("books")
      .select("*")
      .order("is_default", { ascending: false })
      .order("title", { ascending: true }),
  );
}

export async function getBookById(id) {
  return runQuery(supabase.from("books").select("*").eq("id", id).single());
}

export async function createBook(data) {
  const normalized = await normalizeBookPayload(data);
  if (normalized.error) return normalized;
  return runQuery(supabase.from("books").insert(normalized.data).select("*").single());
}

export async function updateBook(id, data) {
  const existingBook = await getBookById(id);
  if (existingBook.error) return existingBook;

  const supportsCreatedByUserId = await hasBooksCreatedByUserIdColumn();
  const normalizedInput = { ...data };

  if (supportsCreatedByUserId && normalizedInput.created_by_user_id === undefined) {
    normalizedInput.created_by_user_id = existingBook.data?.created_by_user_id
      ?? existingBook.data?.user_id
      ?? normalizedInput.user_id
      ?? null;
  }

  const normalized = await normalizeBookPayload(normalizedInput);
  if (normalized.error) return normalized;
  return runQuery(supabase.from("books").update(normalized.data).eq("id", id).select("*").single());
}

export async function deleteBook(id) {
  return runQuery(supabase.from("books").delete().eq("id", id).select("*").single());
}

export async function ensureDefaultBook(userId = null) {
  const existing = await runQuery(
    supabase
      .from("books")
      .select("*")
      .eq("is_default", true)
      .limit(1)
      .maybeSingle(),
  );

  if (existing.error) {
    return existing;
  }

  if (existing.data) {
    return { data: existing.data, error: null };
  }

  return createBook({
    user_id: userId,
    title: "Al-Quran (Rasm Uthmani)",
    chapters: "30",
    total_pages: 604,
    description: "Standard Mushaf Madinah with Ottoman Rasm (Rasm Uthmani). Not deletable.",
    is_default: true,
    for_hurf_makhraj: true,
    for_tajweed: true,
    for_tahfidz: true,
  });
}
