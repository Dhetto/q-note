import { supabaseAdmin } from "../config/supabaseClient.js";
import { supabaseAuth } from "../config/supabaseAuthClient.js";

async function getAuthenticatedUser(request) {
  const authHeader = request.headers.authorization || "";
  const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

  if (!token) {
    return { user: null, error: "Missing bearer token." };
  }

  const { data, error } = await supabaseAuth.auth.getUser(token);
  if (error || !data.user) {
    return { user: null, error: error?.message || "Unable to resolve authenticated user." };
  }

  return { user: data.user, error: null };
}

function normalizeCorrectionPayload(payload = {}, userId) {
  return {
    user_id: userId,
    owner_user_id: payload.owner_user_id ?? payload.user_id ?? userId,
    level: payload.level,
    module: payload.module,
    letter_text: payload.letter_text,
    category: payload.category,
    subcategory: payload.subcategory ?? null,
    mistake_type: payload.mistake_type,
    note_text: payload.note_text ?? null,
  };
}

function getRequestedUserId(request) {
  const queryUserId = typeof request.query.userId === "string" ? request.query.userId : null;
  const bodyUserId =
    typeof request.body?.user_id === "string"
      ? request.body.user_id
      : typeof request.body?._teacher_id === "string"
        ? request.body._teacher_id
        : typeof request.body?.teacher_id === "string"
          ? request.body.teacher_id
          : null;

  return queryUserId || bodyUserId;
}

function normalizeLetterPayload(payload = {}, userId) {
  const teacherUserId = payload.teacher_user_id ?? payload.teacher_id ?? payload._teacher_id ?? userId;
  const studentUserId = payload.student_user_id ?? payload.student_id ?? payload._student_id ?? null;

  return {
    author_user_id: payload.author_user_id ?? teacherUserId ?? studentUserId,
    teacher_user_id: teacherUserId,
    student_user_id: studentUserId,
    letter: payload.letter ?? payload._letter ?? "",
    note_text: payload.note_text ?? payload._note_text ?? null,
    audio_url: payload.audio_url ?? null,
    category: payload.category ?? payload._category ?? null,
    subcategory: payload.subcategory ?? payload._subcategory ?? null,
    severity: payload.severity ?? payload._severity ?? "medium",
    practice_date: payload.practice_date ?? payload._practice_date ?? new Date().toISOString().split("T")[0],
  };
}

function mapLetterNoteRow(row) {
  if (!row) {
    return row;
  }

  return {
    ...row,
    teacher_id: row.teacher_user_id ?? row.teacher_id ?? null,
    student_id: row.student_user_id ?? row.student_id ?? null,
  };
}

async function resolveEffectiveUser(request) {
  const requestedUserId = getRequestedUserId(request);
  const { user, error: authError } = await getAuthenticatedUser(request);
  const effectiveUserId = user?.id || requestedUserId;
  return { user, authError, effectiveUserId };
}

export const notesController = {
  async listCorrectionNotes(request, response) {
    const { authError, effectiveUserId } = await resolveEffectiveUser(request);

    if (!effectiveUserId) {
      return response.status(401).json({ success: false, data: null, error: authError || "Missing user context." });
    }

    let query = supabaseAdmin
      .from("correction_notes")
      .select("*")
      .eq("user_id", effectiveUserId)
      .order("level", { ascending: true })
      .order("module", { ascending: true })
      .order("letter_text", { ascending: true })
      .order("category", { ascending: true });

    if (request.query.module) {
      query = query.eq("module", request.query.module);
    }

    if (request.query.level) {
      query = query.eq("level", Number(request.query.level));
    }

    const { data, error } = await query;

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data: data ?? [], error: null });
  },

  async listLetterNotes(request, response) {
    const { authError, effectiveUserId } = await resolveEffectiveUser(request);

    if (!effectiveUserId) {
      return response.status(401).json({ success: false, data: null, error: authError || "Missing user context." });
    }

    let query = supabaseAdmin
      .from("letter_notes")
      .select("*")
      .eq("teacher_user_id", effectiveUserId)
      .order("practice_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (typeof request.query.studentId === "string" && request.query.studentId.trim()) {
      query = query.eq("student_user_id", request.query.studentId.trim());
    }

    if (typeof request.query.teacherId === "string" && request.query.teacherId.trim()) {
      query = query.eq("teacher_user_id", request.query.teacherId.trim());
    }

    const { data, error } = await query;

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data: (data ?? []).map(mapLetterNoteRow), error: null });
  },

  async createLetterNote(request, response) {
    const { authError, effectiveUserId } = await resolveEffectiveUser(request);

    if (!effectiveUserId) {
      return response.status(401).json({ success: false, data: null, error: authError || "Missing user context." });
    }

    const payload = normalizeLetterPayload(request.body, effectiveUserId);
    const { data, error } = await supabaseAdmin.from("letter_notes").insert(payload).select().single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.status(201).json({ success: true, data: mapLetterNoteRow(data), error: null });
  },

  async updateLetterNote(request, response) {
    const { authError, effectiveUserId } = await resolveEffectiveUser(request);

    if (!effectiveUserId) {
      return response.status(401).json({ success: false, data: null, error: authError || "Missing user context." });
    }

    const updates = { ...request.body };
    delete updates.user_id;
    if (Object.prototype.hasOwnProperty.call(updates, "student_id")) {
      updates.student_user_id = updates.student_id;
      delete updates.student_id;
    }
    if (Object.prototype.hasOwnProperty.call(updates, "teacher_id")) {
      updates.teacher_user_id = updates.teacher_id;
      delete updates.teacher_id;
    }
    delete updates._teacher_id;
    delete updates._student_id;
    delete updates._letter;
    delete updates._note_text;
    delete updates._category;
    delete updates._subcategory;
    delete updates._severity;
    delete updates._practice_date;

    const { data, error } = await supabaseAdmin
      .from("letter_notes")
      .update(updates)
      .eq("id", request.params.id)
      .eq("teacher_user_id", effectiveUserId)
      .select()
      .single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data: mapLetterNoteRow(data), error: null });
  },

  async deleteLetterNote(request, response) {
    const { authError, effectiveUserId } = await resolveEffectiveUser(request);

    if (!effectiveUserId) {
      return response.status(401).json({ success: false, data: null, error: authError || "Missing user context." });
    }

    const { data, error } = await supabaseAdmin
      .from("letter_notes")
      .delete()
      .eq("id", request.params.id)
      .eq("teacher_user_id", effectiveUserId)
      .select()
      .single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data: mapLetterNoteRow(data), error: null });
  },

  async listTeacherLetterNotes(request, response) {
    const teacherId = request.params.teacherId;
    if (!teacherId) {
      return response.status(400).json({ success: false, data: null, error: "Teacher id is required." });
    }

    let query = supabaseAdmin
      .from("letter_notes")
      .select("*")
      .eq("teacher_user_id", teacherId)
      .order("practice_date", { ascending: false })
      .order("created_at", { ascending: false });

    if (typeof request.query.studentId === "string" && request.query.studentId.trim()) {
      query = query.eq("student_user_id", request.query.studentId.trim());
    }

    const { data, error } = await query;
    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data: (data ?? []).map(mapLetterNoteRow), error: null });
  },

  async createTeacherLetterNote(request, response) {
    const teacherId =
      typeof request.body?._teacher_id === "string"
        ? request.body._teacher_id
        : typeof request.body?.teacher_id === "string"
          ? request.body.teacher_id
          : null;

    if (!teacherId) {
      return response.status(400).json({ success: false, data: null, error: "Teacher id is required." });
    }

    const payload = normalizeLetterPayload(request.body, teacherId);
    const { data, error } = await supabaseAdmin.from("letter_notes").insert(payload).select().single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.status(201).json({ success: true, data: mapLetterNoteRow(data), error: null });
  },

  async createCorrectionNote(request, response) {
    const { user, error: authError } = await getAuthenticatedUser(request);
    if (authError || !user) {
      return response.status(401).json({ success: false, data: null, error: authError });
    }

    const payload = normalizeCorrectionPayload(request.body, user.id);
    const { data, error } = await supabaseAdmin
      .from("correction_notes")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.status(201).json({ success: true, data, error: null });
  },

  async updateCorrectionNote(request, response) {
    const { user, error: authError } = await getAuthenticatedUser(request);
    if (authError || !user) {
      return response.status(401).json({ success: false, data: null, error: authError });
    }

    const updates = { ...request.body };
    delete updates.user_id;
    updates.owner_user_id = updates.owner_user_id ?? user.id;

    const { data, error } = await supabaseAdmin
      .from("correction_notes")
      .update(updates)
      .eq("id", request.params.id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data, error: null });
  },

  async deleteCorrectionNote(request, response) {
    const { user, error: authError } = await getAuthenticatedUser(request);
    if (authError || !user) {
      return response.status(401).json({ success: false, data: null, error: authError });
    }

    const { data, error } = await supabaseAdmin
      .from("correction_notes")
      .delete()
      .eq("id", request.params.id)
      .eq("user_id", user.id)
      .select()
      .single();

    if (error) {
      return response.status(400).json({ success: false, data: null, error: error.message });
    }

    return response.json({ success: true, data, error: null });
  },
};
