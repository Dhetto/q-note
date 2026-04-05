import { supabase } from "../config/supabaseClient.js";

function failResult(error) {
  console.error("ERROR DETAILS:", error);
  return {
    success: false,
    data: null,
    error: error?.message || String(error),
  };
}

async function runQuery(query) {
  try {
    const result = await query;

    if (result?.error) {
      return failResult(result.error);
    }

    return {
      success: true,
      data: result.data ?? null,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

function normalizeSessionStudent(row) {
  return {
    ...row,
    student_id: row.student_user_id,
  };
}

function buildSessionInsert(payload) {
  const teacherId = payload.teacher_id ?? payload._teacher_id ?? null;

  return {
    teacher_id: teacherId,
    teacher_user_id: teacherId,
    user_id: teacherId,
    session_name: payload.session_name ?? payload._session_name ?? null,
    title: payload.session_name ?? payload._session_name ?? null,
    status: payload.status ?? "planned",
    level_id: payload.level_id ?? payload._level_id ?? null,
    module_key: payload.module_key ?? payload._module_key ?? null,
    book_id: payload.book_id ?? payload._book_id ?? null,
    book_number: payload.book_number ?? payload._book_number ?? null,
    start_page: payload.start_page ?? payload._start_page ?? null,
    end_chapter: payload.end_chapter ?? null,
    end_page: payload.end_page ?? null,
    started_at: payload.started_at ?? null,
    ended_at: payload.ended_at ?? null,
    notes: payload.notes ?? null,
  };
}

async function resolveSessionLevelId(levelId) {
  if (!levelId) return null;

  const levelsResult = await runQuery(
    supabase.from("levels").select("id").eq("id", levelId).maybeSingle(),
  );

  if (levelsResult.success && levelsResult.data?.id) {
    return levelsResult.data.id;
  }

  return null;
}

function buildSessionUpdate(payload) {
  const update = {
    session_name: payload.session_name,
    title: payload.session_name ?? payload.title,
    status: payload.status,
    level_id: payload.level_id,
    module_key: payload.module_key,
    book_id: payload.book_id,
    book_number: payload.book_number,
    start_page: payload.start_page,
    end_chapter: payload.end_chapter,
    end_page: payload.end_page,
    started_at: payload.started_at,
    ended_at: payload.ended_at,
    notes: payload.notes,
    updated_at: new Date().toISOString(),
  };

  return Object.fromEntries(Object.entries(update).filter(([, value]) => value !== undefined));
}

async function listUsersByIds(userIds) {
  if (!userIds.length) return [];

  const result = await runQuery(
    supabase.from("users").select("id, name, email").in("id", userIds),
  );

  if (!result.success) {
    throw new Error(result.error || "Unable to load users.");
  }

  return result.data ?? [];
}

async function listStudentProfilesByIds(userIds) {
  if (!userIds.length) return [];

  const result = await runQuery(
    supabase.from("student_profiles").select("user_id, age").in("user_id", userIds),
  );

  if (!result.success) {
    throw new Error(result.error || "Unable to load student profiles.");
  }

  return result.data ?? [];
}

async function getTeacherRoster(teacherId) {
  const teacherAssignmentsResult = await runQuery(
    supabase
      .from("student_teachers")
      .select("student_user_id")
      .eq("teacher_user_id", teacherId)
      .order("assigned_at", { ascending: true }),
  );

  if (!teacherAssignmentsResult.success) return teacherAssignmentsResult;

  const studentUserIds = [...new Set((teacherAssignmentsResult.data ?? []).map((row) => row.student_user_id).filter(Boolean))];
  if (!studentUserIds.length) {
    return {
      success: true,
      data: [],
      error: null,
    };
  }

  const [userRows, profileRows, studentProgramRows, levelRows] = await Promise.all([
    listUsersByIds(studentUserIds),
    listStudentProfilesByIds(studentUserIds),
    runQuery(
      supabase
        .from("student_programs")
        .select("student_user_id, level_id, order_index")
        .in("student_user_id", studentUserIds)
        .order("order_index", { ascending: true }),
    ),
    runQuery(
      supabase
        .from("levels")
        .select("id, name, level_code"),
    ),
  ]);

  if (!studentProgramRows.success) return studentProgramRows;
  if (!levelRows.success) return levelRows;

  const usersById = new Map(userRows.map((row) => [row.id, row]));
  const profilesById = new Map(profileRows.map((row) => [row.user_id, row]));
  const levelsById = new Map((levelRows.data ?? []).map((row) => [row.id, row]));
  const primaryProgramByStudentId = new Map();

  for (const row of studentProgramRows.data ?? []) {
    if (!primaryProgramByStudentId.has(row.student_user_id)) {
      primaryProgramByStudentId.set(row.student_user_id, row);
    }
  }

  const roster = studentUserIds
    .map((userId) => {
      const user = usersById.get(userId) ?? null;
      const profile = profilesById.get(userId) ?? null;
      const primaryProgram = primaryProgramByStudentId.get(userId) ?? null;
      const level = primaryProgram?.level_id ? levelsById.get(primaryProgram.level_id) ?? null : null;

      return {
        id: userId,
        name: user?.name ?? user?.email ?? "Unknown student",
        age: profile?.age ?? null,
        level: level?.level_code ?? level?.name ?? null,
        level_id: level?.id ?? null,
        photo_url: profile?.photo_url ?? null,
      };
    });

  return {
    success: true,
    data: roster,
    error: null,
  };
}

export async function listSessions() {
  return runQuery(
    supabase.from("teaching_sessions").select("*").order("created_at", { ascending: false }),
  );
}

export async function createSession(payload) {
  const insertPayload = buildSessionInsert(payload);
  insertPayload.level_id = await resolveSessionLevelId(insertPayload.level_id);

  if (!insertPayload.teacher_user_id) {
    return {
      success: false,
      data: null,
      error: "teacher_id is required to create a session.",
    };
  }

  return runQuery(
    supabase.from("teaching_sessions").insert(insertPayload).select("*").single(),
  );
}

export async function updateSession(id, payload) {
  const updates = buildSessionUpdate(payload);

  if (Object.prototype.hasOwnProperty.call(updates, "level_id")) {
    updates.level_id = await resolveSessionLevelId(updates.level_id);
  }

  return runQuery(
    supabase
      .from("teaching_sessions")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single(),
  );
}

export async function deleteSession(id) {
  return runQuery(
    supabase.from("teaching_sessions").delete().eq("id", id).select("*").single(),
  );
}

export async function listSessionStudents(sessionId) {
  const result = await runQuery(
    supabase
      .from("session_students")
      .select("*")
      .eq("session_id", sessionId)
      .order("sort_order", { ascending: true }),
  );

  if (!result.success) return result;

  return {
    success: true,
    data: (result.data ?? []).map(normalizeSessionStudent),
    error: null,
  };
}

export async function addSessionStudent(sessionId, studentId, sortOrder = 0) {
  const existingResult = await runQuery(
    supabase
      .from("session_students")
      .select("id")
      .eq("session_id", sessionId)
      .eq("student_user_id", studentId)
      .maybeSingle(),
  );

  if (!existingResult.success) return existingResult;

  if (existingResult.data?.id) {
    return {
      success: true,
      data: { id: existingResult.data.id, session_id: sessionId, student_id: studentId, sort_order: sortOrder },
      error: null,
    };
  }

  const result = await runQuery(
    supabase
      .from("session_students")
      .insert({
        session_id: sessionId,
        student_user_id: studentId,
        sort_order: sortOrder,
      })
      .select("*")
      .single(),
  );

  if (!result.success) return result;

  return {
    success: true,
    data: normalizeSessionStudent(result.data),
    error: null,
  };
}

export async function removeSessionStudent(sessionId, studentId) {
  const result = await runQuery(
    supabase
      .from("session_students")
      .delete()
      .eq("session_id", sessionId)
      .eq("student_user_id", studentId)
      .select("*")
      .maybeSingle(),
  );

  if (!result.success) return result;

  return {
    success: true,
    data: result.data ? normalizeSessionStudent(result.data) : { session_id: sessionId, student_id: studentId },
    error: null,
  };
}

export async function listTeacherSessions(teacherId) {
  return runQuery(
    supabase
      .from("teaching_sessions")
      .select("*")
      .or(`teacher_user_id.eq.${teacherId},user_id.eq.${teacherId}`)
      .order("created_at", { ascending: false }),
  );
}

export async function createTeacherSession(payload) {
  return createSession({
    teacher_id: payload._teacher_id,
    session_name: payload._session_name,
    level_id: payload._level_id,
    module_key: payload._module_key,
    book_id: payload._book_id,
    book_number: payload._book_number,
    start_page: payload._start_page,
    notes: payload._notes,
  });
}

export async function getTeacherSessionDetail(teacherId, sessionId) {
  try {
    const sessionResult = await runQuery(
      supabase
        .from("teaching_sessions")
        .select("*")
        .eq("id", sessionId)
        .or(`teacher_user_id.eq.${teacherId},user_id.eq.${teacherId}`)
        .maybeSingle(),
    );

    if (!sessionResult.success) return sessionResult;

    const session = sessionResult.data ?? null;

    if (!session) {
      return {
        success: true,
        data: { session: null, students: [], all_students: [], teachers: [], books: [] },
        error: null,
      };
    }

    const [sessionStudentsResult, rosterResult, booksResult] = await Promise.all([
      listSessionStudents(sessionId),
      getTeacherRoster(teacherId),
      runQuery(
        supabase
          .from("books")
          .select("id, title")
          .eq("user_id", teacherId)
          .order("title", { ascending: true }),
      ),
    ]);

    if (!sessionStudentsResult.success) return sessionStudentsResult;
    if (!rosterResult.success) return rosterResult;
    if (!booksResult.success) return booksResult;

    const enrolledRows = sessionStudentsResult.data ?? [];
    const enrolledIds = enrolledRows.map((row) => row.student_id);
    const [userRows, profileRows] = await Promise.all([
      listUsersByIds(enrolledIds),
      listStudentProfilesByIds(enrolledIds),
    ]);

    const usersById = new Map(userRows.map((row) => [row.id, row]));
    const profilesById = new Map(profileRows.map((row) => [row.user_id, row]));

    const rosterById = new Map((rosterResult.data ?? []).map((row) => [row.id, row]));
    const students = enrolledRows.map((row) => ({
      ...row,
      name: usersById.get(row.student_id)?.name ?? rosterById.get(row.student_id)?.name ?? "Unknown student",
      level: rosterById.get(row.student_id)?.level ?? null,
      level_id: rosterById.get(row.student_id)?.level_id ?? session.level_id ?? null,
      age: profilesById.get(row.student_id)?.age ?? rosterById.get(row.student_id)?.age ?? null,
    }));

    return {
      success: true,
      data: {
        session,
        students,
        all_students: rosterResult.data ?? [],
        teachers: [{ id: teacherId }],
        books: booksResult.data ?? [],
      },
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function teacherToggleSessionStudent(teacherId, sessionId, studentId) {
  const sessionResult = await runQuery(
    supabase
      .from("teaching_sessions")
      .select("id")
      .eq("id", sessionId)
      .or(`teacher_user_id.eq.${teacherId},user_id.eq.${teacherId}`)
      .maybeSingle(),
  );

  if (!sessionResult.success) return sessionResult;
  if (!sessionResult.data) {
    return {
      success: false,
      data: null,
      error: "Session not found.",
    };
  }

  const existingResult = await runQuery(
    supabase
      .from("session_students")
      .select("id")
      .eq("session_id", sessionId)
      .eq("student_user_id", studentId)
      .maybeSingle(),
  );

  if (!existingResult.success) return existingResult;

  if (existingResult.data?.id) {
    return removeSessionStudent(sessionId, studentId);
  }

  const countResult = await listSessionStudents(sessionId);

  if (!countResult.success) return countResult;

  return addSessionStudent(sessionId, studentId, countResult.data?.length ?? 0);
}

export async function teacherUpdateSessionStatus(teacherId, sessionId, status) {
  const updates = {
    status,
    started_at: status === "active" ? new Date().toISOString() : undefined,
    ended_at: status === "completed" ? new Date().toISOString() : undefined,
  };

  return runQuery(
    supabase
      .from("teaching_sessions")
      .update(buildSessionUpdate(updates))
      .eq("id", sessionId)
      .or(`teacher_user_id.eq.${teacherId},user_id.eq.${teacherId}`)
      .select("*")
      .maybeSingle(),
  );
}

export const sessionsService = {
  listSessions,
  createSession,
  updateSession,
  deleteSession,
  listSessionStudents,
  addSessionStudent,
  removeSessionStudent,
  listTeacherSessions,
  createTeacherSession,
  getTeacherSessionDetail,
  teacherToggleSessionStudent,
  teacherUpdateSessionStatus,
};
