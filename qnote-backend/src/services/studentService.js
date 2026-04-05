import { supabase } from "../config/supabaseClient.js";

const DEFAULT_STUDENT_STATUS = "active";
const OPTIONAL_STUDENT_PROFILE_COLUMNS = ["module_ids", "enrollment_date", "status", "level_id", "level"];

function normalizeNullableString(value) {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized.length ? normalized : null;
}

function normalizeStatus(value) {
  const normalized = String(value || DEFAULT_STUDENT_STATUS).trim().toLowerCase();
  return normalized || DEFAULT_STUDENT_STATUS;
}

function normalizeDate(value) {
  if (!value) return null;
  const normalized = String(value).trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(normalized) ? normalized : null;
}

function isMissingColumnError(error, columnName) {
  return typeof error?.message === "string" && error.message.toLowerCase().includes(columnName.toLowerCase());
}

function pickStudentProfilePayload(payload, columns) {
  return columns.reduce(
    (acc, column) => {
      if (Object.prototype.hasOwnProperty.call(payload, column)) {
        acc[column] = payload[column];
      }
      return acc;
    },
    { user_id: payload.user_id },
  );
}

async function fetchStudentProfileRow(userId) {
  let columns = [...OPTIONAL_STUDENT_PROFILE_COLUMNS];

  while (true) {
    const { data, error } = await supabase
      .from("student_profiles")
      .select(["user_id", ...columns].join(", "))
      .eq("user_id", userId)
      .maybeSingle();

    if (!error || error.code === "PGRST116") {
      return data ?? null;
    }

    const missingColumn = columns.find((column) => isMissingColumnError(error, column));

    if (!missingColumn) {
      throw error;
    }

    columns = columns.filter((column) => column !== missingColumn);
  }
}

async function upsertStudentProfileRow(profilePayload) {
  let columns = [...OPTIONAL_STUDENT_PROFILE_COLUMNS];

  while (true) {
    const payload = pickStudentProfilePayload(profilePayload, columns);
    const { error } = await supabase
      .from("student_profiles")
      .upsert(payload, { onConflict: "user_id" });

    if (!error) {
      return fetchStudentProfileRow(profilePayload.user_id);
    }

    const missingColumn = columns.find((column) => isMissingColumnError(error, column));

    if (!missingColumn) {
      throw error;
    }

    columns = columns.filter((column) => column !== missingColumn);
  }
}

async function resetStudentProfileRow(userId) {
  let columns = [...OPTIONAL_STUDENT_PROFILE_COLUMNS];

  while (true) {
    const payload = pickStudentProfilePayload(
      {
        user_id: userId,
        module_ids: [],
        enrollment_date: null,
        status: DEFAULT_STUDENT_STATUS,
        level_id: null,
        level: null,
      },
      columns,
    );

    delete payload.user_id;

    const { error } = await supabase
      .from("student_profiles")
      .update(payload)
      .eq("user_id", userId);

    if (!error) {
      return;
    }

    const missingColumn = columns.find((column) => isMissingColumnError(error, column));

    if (!missingColumn) {
      throw error;
    }

    columns = columns.filter((column) => column !== missingColumn);
  }
}

function normalizeModuleIds(value) {
  if (!Array.isArray(value)) {
    return [];
  }

  return [...new Set(value.map((item) => normalizeNullableString(item)).filter(Boolean))];
}

function normalizePrograms(programs) {
  if (!Array.isArray(programs)) {
    throw new Error("Student programs must be provided as an array.");
  }

  const normalizedPrograms = programs
    .map((program, index) => ({
      program_id: normalizeNullableString(program?.programId ?? program?.program_id),
      level_id: normalizeNullableString(program?.levelId ?? program?.level_id),
      order_index: Number.isInteger(program?.orderIndex)
        ? program.orderIndex
        : Number.isInteger(program?.order_index)
          ? program.order_index
          : index,
    }))
    .sort((left, right) => left.order_index - right.order_index);

  if (!normalizedPrograms.length) {
    throw new Error("At least one student program is required.");
  }

  const seenProgramIds = new Set();

  normalizedPrograms.forEach((program, index) => {
    if (!program.program_id) {
      throw new Error(`Program is required for row ${index + 1}.`);
    }

    if (program.order_index !== index) {
      throw new Error("Student programs must use sequential order_index values starting at 0.");
    }

    if (seenProgramIds.has(program.program_id)) {
      throw new Error("Each student program can only be selected once.");
    }

    seenProgramIds.add(program.program_id);

    if (!program.level_id) {
      throw new Error(`Level is required for row ${index + 1}.`);
    }
  });

  return normalizedPrograms;
}

async function fetchLevelDetails(levelId) {
  const normalizedLevelId = normalizeNullableString(levelId);

  if (!normalizedLevelId) {
    return null;
  }

  const { data, error } = await supabase
    .from("levels")
    .select("id, name, level_code, program_id")
    .eq("id", normalizedLevelId)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data ?? null;
}

async function fetchLevelDetailsByName(levelName) {
  const normalizedLevelName = normalizeNullableString(levelName);

  if (!normalizedLevelName) {
    return null;
  }

  const { data, error } = await supabase
    .from("levels")
    .select("id, name, level_code, program_id")
    .or(`name.eq.${normalizedLevelName},level_code.eq.${normalizedLevelName}`)
    .maybeSingle();

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data ?? null;
}

async function fetchStudentProfileByUserId(userId) {
  return fetchStudentProfileRow(userId);
}

async function fetchTeacherAssignment(userId) {
  let query = supabase
    .from("student_teachers")
    .select("teacher_user_id")
    .eq("student_user_id", userId)
    .order("assigned_at", { ascending: true })
    .limit(1)
    .maybeSingle();

  let { data, error } = await query;

  if (isMissingColumnError(error, "assigned_at")) {
    query = supabase
      .from("student_teachers")
      .select("teacher_user_id")
      .eq("student_user_id", userId)
      .limit(1)
      .maybeSingle();

    ({ data, error } = await query);
  }

  if (error && error.code !== "PGRST116") {
    throw error;
  }

  return data?.teacher_user_id ?? null;
}

async function validatePrograms(programs) {
  const normalizedPrograms = normalizePrograms(programs);
  const programIds = normalizedPrograms.map((program) => program.program_id);
  const levelIds = normalizedPrograms.map((program) => program.level_id).filter(Boolean);

  const [{ data: programRows, error: programError }, { data: levelRows, error: levelError }] = await Promise.all([
    supabase.from("programs").select("id").in("id", programIds),
    levelIds.length
      ? supabase.from("levels").select("id, program_id").in("id", levelIds)
      : Promise.resolve({ data: [], error: null }),
  ]);

  if (programError) {
    throw programError;
  }

  if (levelError) {
    throw levelError;
  }

  const validProgramIds = new Set((programRows ?? []).map((row) => row.id));
  const levelsById = new Map((levelRows ?? []).map((row) => [row.id, row]));

  normalizedPrograms.forEach((program, index) => {
    if (!validProgramIds.has(program.program_id)) {
      throw new Error(`Program ${program.program_id} was not found.`);
    }

    const levelRow = levelsById.get(program.level_id);

    if (!levelRow) {
      throw new Error(`Level ${program.level_id} was not found.`);
    }

    if (levelRow.program_id !== program.program_id) {
      throw new Error(`Level ${program.level_id} must belong to program ${program.program_id}.`);
    }
  });

  return normalizedPrograms;
}

export async function createStudentProfile(userId, payload = {}) {
  const profilePayload = {
    user_id: userId,
    module_ids: normalizeModuleIds(payload.moduleIds ?? payload.module_ids),
    enrollment_date: normalizeDate(payload.enrollmentDate ?? payload.enrollment_date),
    status: normalizeStatus(payload.status),
  };

  return upsertStudentProfileRow(profilePayload);
}

export async function upsertStudentPrograms(studentId, programs) {
  const normalizedPrograms = await validatePrograms(programs);

  const { error: deleteError } = await supabase
    .from("student_programs")
    .delete()
    .eq("student_user_id", studentId);

  if (deleteError) {
    throw deleteError;
  }

  const { data, error } = await supabase
    .from("student_programs")
    .insert(
      normalizedPrograms.map((program) => ({
        student_user_id: studentId,
        program_id: program.program_id,
        level_id: program.level_id,
        order_index: program.order_index,
      })),
    )
    .select("id, student_user_id, program_id, level_id, order_index, created_at")
    .order("order_index", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

export async function getStudentPrograms(studentId) {
  const { data, error } = await supabase
    .from("student_programs")
    .select("id, student_user_id, program_id, level_id, order_index, created_at")
    .eq("student_user_id", studentId)
    .order("order_index", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

async function updateTeacherAssignment(userId, teacherUserId) {
  const normalizedTeacherUserId = normalizeNullableString(teacherUserId);

  const { error: deleteError } = await supabase
    .from("student_teachers")
    .delete()
    .eq("student_user_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (normalizedTeacherUserId) {
    const { error: insertError } = await supabase
      .from("student_teachers")
      .insert({
        student_user_id: userId,
        teacher_user_id: normalizedTeacherUserId,
      });

    if (insertError) {
      throw insertError;
    }
  }
}

export async function getStudentConfigByUserId(userId) {
  const profile = await fetchStudentProfileByUserId(userId);

  if (!profile?.user_id) {
    return {
      student_id: null,
      programs: [],
      module_ids: [],
      enrollment_date: null,
      status: DEFAULT_STUDENT_STATUS,
      teacher_user_id: null,
    };
  }

  const [programs, teacherUserId] = await Promise.all([
    getStudentPrograms(profile.user_id),
    fetchTeacherAssignment(userId),
  ]);

  return {
    student_id: profile.user_id,
    programs: programs.map((program) => ({
      id: program.id,
      program_id: program.program_id,
      level_id: program.level_id,
      order_index: program.order_index,
      created_at: program.created_at,
    })),
    module_ids: Array.isArray(profile.module_ids) ? profile.module_ids : [],
    enrollment_date: profile.enrollment_date ?? null,
    status: profile.status ?? DEFAULT_STUDENT_STATUS,
    teacher_user_id: teacherUserId,
  };
}

export async function saveStudentConfigForUser(userId, payload = {}) {
  const profile = await createStudentProfile(userId, payload);
  await upsertStudentPrograms(profile.user_id, payload.programs ?? []);

  if (Object.prototype.hasOwnProperty.call(payload, "teacher_user_id")) {
    await updateTeacherAssignment(userId, payload.teacher_user_id);
  }

  return getStudentConfigByUserId(userId);
}

export async function clearStudentConfigForUser(userId) {
  const profile = await fetchStudentProfileByUserId(userId);

  if (profile?.user_id) {
    const { error: programDeleteError } = await supabase
      .from("student_programs")
      .delete()
      .eq("student_user_id", profile.user_id);

    if (programDeleteError) {
      throw programDeleteError;
    }
  }

  const { error: teacherDeleteError } = await supabase
    .from("student_teachers")
    .delete()
    .eq("student_user_id", userId);

  if (teacherDeleteError) {
    throw teacherDeleteError;
  }

  if (profile?.user_id) {
    await resetStudentProfileRow(profile.user_id);
  }

  return {
    student_id: profile?.user_id ?? null,
    programs: [],
    module_ids: [],
    enrollment_date: null,
    status: DEFAULT_STUDENT_STATUS,
    teacher_user_id: null,
  };
}
