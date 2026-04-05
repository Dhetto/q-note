import { supabase, supabaseAdmin } from "../config/supabaseClient.js";
import {
  clearStudentConfigForUser,
  createStudentProfile,
  getStudentConfigByUserId,
  saveStudentConfigForUser,
} from "./studentService.js";

const DEFAULT_STATUS = "active";
const ROLE_NAME_MAP = {
  student: "STUDENT",
  teacher: "TEACHER",
  guardian: "GUARDIAN",
  admin: "ADMIN",
  superadmin: "SUPERADMIN",
};

function failResult(error) {
  console.error("ERROR DETAILS:", error);
  return {
    success: false,
    data: null,
    error: error?.message || String(error),
  };
}

function isMissingColumnError(error, columnName) {
  return typeof error?.message === "string" && error.message.toLowerCase().includes(columnName.toLowerCase());
}

function toDbRole(role) {
  const normalizedRole = String(role || "").trim().toLowerCase();
  return ROLE_NAME_MAP[normalizedRole] ?? String(role || "").trim().toUpperCase();
}

function toAppRole(role) {
  return String(role || "").trim().toLowerCase();
}

function normalizeStatus(status) {
  const normalizedStatus = String(status || DEFAULT_STATUS).trim().toLowerCase();
  return normalizedStatus || DEFAULT_STATUS;
}

function normalizeLanguage(language) {
  const normalizedLanguage = String(language || "id").trim().toLowerCase();
  return ["id", "en", "ar"].includes(normalizedLanguage) ? normalizedLanguage : "id";
}

function buildManagedUser({ authUser, usersRow, profileRow, roleRows }) {
  const displayName = profileRow?.display_name ?? usersRow?.name ?? authUser?.user_metadata?.display_name ?? "";
  const userName = usersRow?.name ?? authUser?.user_metadata?.user_name ?? profileRow?.display_name ?? "";
  const accountStatus = normalizeStatus(profileRow?.status ?? usersRow?.status ?? DEFAULT_STATUS);

  return {
    id: authUser?.id ?? usersRow?.id ?? profileRow?.user_id ?? "",
    email: authUser?.email ?? usersRow?.email ?? "",
    user_name: userName,
    display_name: displayName,
    account_status: accountStatus,
    language: normalizeLanguage(usersRow?.language ?? authUser?.user_metadata?.language),
    roles: (roleRows ?? []).map((row) => toAppRole(row.role)),
  };
}

function normalizeNullableString(value) {
  if (value === null || value === undefined) return null;
  const normalized = String(value).trim();
  return normalized.length ? normalized : null;
}

async function fetchUsersTableRows(userIds) {
  if (!userIds.length) return [];

  const { data, error } = await supabase
    .from("users")
    .select("id, name, email, status, language, created_at, updated_at")
    .in("id", userIds);

  if (error) {
    if (isMissingColumnError(error, "language")) {
      const fallbackResult = await supabase
        .from("users")
        .select("id, name, email, status, created_at, updated_at")
        .in("id", userIds);

      if (fallbackResult.error) {
        throw fallbackResult.error;
      }

      return fallbackResult.data ?? [];
    }

    throw error;
  }
  return data ?? [];
}

async function fetchProfiles(userIds) {
  if (!userIds.length) return [];

  const { data, error } = await supabase
    .from("user_profiles")
    .select("user_id, display_name, status, created_at, updated_at")
    .in("user_id", userIds);

  if (error) throw error;
  return data ?? [];
}

async function fetchRoleRows(userIds) {
  if (!userIds.length) return [];

  const { data, error } = await supabase
    .from("user_roles")
    .select("id, user_id, role, created_at")
    .in("user_id", userIds);

  if (error) throw error;
  return data ?? [];
}

async function fetchRoleUserIds(role) {
  const { data, error } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", toDbRole(role));

  if (error) throw error;

  return [...new Set((data ?? []).map((row) => row.user_id).filter(Boolean))];
}

async function fetchTeacherProfileRows(userIds) {
  if (!userIds.length) return [];

  const { data, error } = await supabase
    .from("teacher_profiles")
    .select("*")
    .in("user_id", userIds);

  if (error) {
    if (error.code === "PGRST116") {
      return [];
    }

    throw error;
  }

  return data ?? [];
}

async function fetchStudentProfileRows(userIds) {
  if (!userIds.length) return [];

  const primaryResult = await supabase
    .from("student_profiles")
    .select("*")
    .in("user_id", userIds);

  if (!primaryResult.error) {
    return primaryResult.data ?? [];
  }

  if (isMissingColumnError(primaryResult.error, "level_id")) {
    const fallbackResult = await supabase
      .from("student_profiles")
      .select("user_id, age, level, photo_url, username, password_hash")
      .in("user_id", userIds);

    if (fallbackResult.error) {
      throw fallbackResult.error;
    }

    return (fallbackResult.data ?? []).map((row) => ({ ...row, level_id: null }));
  }

  if (primaryResult.error) {
    if (primaryResult.error.code === "PGRST116") {
      return [];
    }

    throw primaryResult.error;
  }

  return primaryResult.data ?? [];
}

async function fetchStudentTeacherRows(studentUserIds) {
  if (!studentUserIds.length) return [];

  const { data, error } = await supabase
    .from("student_teachers")
    .select("student_user_id, teacher_user_id")
    .in("student_user_id", studentUserIds);

  if (error) {
    if (error.code === "PGRST116") {
      return [];
    }

    throw error;
  }

  return data ?? [];
}

async function fetchStudentProgramRows(studentUserIds) {
  if (!studentUserIds.length) return [];

  const { data, error } = await supabase
    .from("student_programs")
    .select("student_user_id, program_id, level_id, order_index")
    .in("student_user_id", studentUserIds)
    .order("order_index", { ascending: true });

  if (error) {
    throw error;
  }

  return data ?? [];
}

async function fetchLevelsByIds(levelIds) {
  if (!levelIds.length) return [];

  const { data, error } = await supabase
    .from("levels")
    .select("id, program_id, name, level_code, order_index")
    .in("id", levelIds);

  if (error) {
    throw error;
  }

  return data ?? [];
}

function buildStudentListEntries({
  studentUserIds,
  usersRows,
  studentProfileRows,
  teacherRows = [],
  studentProgramRows = [],
  levelRows = [],
}) {
  const usersById = new Map(usersRows.map((row) => [row.id, row]));
  const studentProfilesById = new Map(studentProfileRows.map((row) => [row.user_id, row]));
  const teacherByStudentId = new Map(teacherRows.map((row) => [row.student_user_id, row.teacher_user_id]));
  const levelsById = new Map(levelRows.map((row) => [row.id, row]));
  const primaryProgramByStudentId = new Map();

  for (const row of studentProgramRows) {
    if (!primaryProgramByStudentId.has(row.student_user_id)) {
      primaryProgramByStudentId.set(row.student_user_id, row);
    }
  }

  return studentUserIds
    .map((userId) => {
      const userRow = usersById.get(userId) ?? null;
      const studentProfileRow = studentProfilesById.get(userId) ?? null;
      const primaryProgram = primaryProgramByStudentId.get(userId) ?? null;
      const levelRow = primaryProgram?.level_id ? levelsById.get(primaryProgram.level_id) ?? null : null;
      const levelName = levelRow?.level_code ?? levelRow?.name ?? studentProfileRow?.level ?? null;
      const name = userRow?.name ?? userRow?.email ?? "";

      return {
        id: userId,
        user_id: userId,
        name,
        age: studentProfileRow?.age ?? null,
        level: levelName,
        level_id: levelRow?.id ?? null,
        teacher_id: teacherByStudentId.get(userId) ?? null,
        photo_url: studentProfileRow?.photo_url ?? null,
        username: studentProfileRow?.username ?? null,
        created_at: studentProfileRow?.created_at ?? userRow?.created_at ?? null,
        updated_at: studentProfileRow?.updated_at ?? userRow?.updated_at ?? null,
      };
    })
    .filter((student) => student.name)
    .sort((a, b) => a.name.localeCompare(b.name));
}

async function ensureRoleProfiles(userId, roles, { userName, displayName }) {
  const normalizedRoles = [...new Set((roles ?? []).map((role) => toDbRole(role)).filter(Boolean))];

  if (normalizedRoles.includes("STUDENT")) {
    await createStudentProfile(userId);
  }

  if (normalizedRoles.includes("TEACHER")) {
    const { error } = await supabase
      .from("teacher_profiles")
      .upsert({ user_id: userId }, { onConflict: "user_id" });

    if (error) {
      throw error;
    }
  }

  if (normalizedRoles.includes("GUARDIAN")) {
    const { error } = await supabase
      .from("guardian_profiles")
      .upsert({ user_id: userId }, { onConflict: "user_id" });

    if (error) {
      throw error;
    }
  }
}

async function listAuthUsers({ page = 1, perPage = 100 } = {}) {
  const aggregatedUsers = [];
  let currentPage = page;
  let lastPage = page;

  do {
    const { data, error } = await supabaseAdmin.auth.admin.listUsers({
      page: currentPage,
      perPage,
    });

    if (error) {
      throw error;
    }

    aggregatedUsers.push(...(data?.users ?? []));
    lastPage = data?.lastPage ?? currentPage;
    currentPage += 1;
  } while (currentPage <= lastPage);

  return aggregatedUsers;
}

async function hydrateManagedUsers(authUsers) {
  const userIds = authUsers.map((user) => user.id);
  const [usersRows, profileRows, roleRows] = await Promise.all([
    fetchUsersTableRows(userIds),
    fetchProfiles(userIds),
    fetchRoleRows(userIds),
  ]);

  const usersById = new Map(usersRows.map((row) => [row.id, row]));
  const profilesById = new Map(profileRows.map((row) => [row.user_id, row]));
  const rolesByUserId = new Map();

  for (const row of roleRows) {
    const existingRows = rolesByUserId.get(row.user_id) ?? [];
    existingRows.push(row);
    rolesByUserId.set(row.user_id, existingRows);
  }

  return authUsers.map((authUser) =>
    buildManagedUser({
      authUser,
      usersRow: usersById.get(authUser.id),
      profileRow: profilesById.get(authUser.id),
      roleRows: rolesByUserId.get(authUser.id) ?? [],
    }),
  );
}

async function ensureUserRecords({ id, email, userName, displayName, status, language }) {
  const normalizedStatus = normalizeStatus(status);
  const normalizedLanguage = normalizeLanguage(language);
  const baseUserRecord = {
    id,
    email,
    name: userName || displayName || null,
    status: normalizedStatus,
    language: normalizedLanguage,
    updated_at: new Date().toISOString(),
  };

  const { error: usersError } = await supabase
    .from("users")
    .upsert(baseUserRecord, { onConflict: "id" });

  if (usersError) {
    if (isMissingColumnError(usersError, "language")) {
      const fallbackUserRecord = { ...baseUserRecord };
      delete fallbackUserRecord.language;

      const { error: fallbackUsersError } = await supabase
        .from("users")
        .upsert(fallbackUserRecord, { onConflict: "id" });

      if (fallbackUsersError) {
        throw fallbackUsersError;
      }
    } else {
      throw usersError;
    }
  }

  const { error: profileError } = await supabase
    .from("user_profiles")
    .upsert(
      {
        user_id: id,
        display_name: displayName || null,
        status: normalizedStatus,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id" },
    );

  if (profileError) {
    throw profileError;
  }
}

async function replaceUserRoles(userId, roles) {
  const normalizedRoles = [...new Set((roles ?? []).map((role) => toDbRole(role)).filter(Boolean))];

  const { error: deleteError } = await supabase
    .from("user_roles")
    .delete()
    .eq("user_id", userId);

  if (deleteError) {
    throw deleteError;
  }

  if (!normalizedRoles.length) {
    return [];
  }

  const { data, error } = await supabase
    .from("user_roles")
    .insert(normalizedRoles.map((role) => ({ user_id: userId, role })))
    .select("id, user_id, role, created_at");

  if (error) {
    throw error;
  }

  return data ?? [];
}

async function fetchManagedUserById(userId) {
  const { data, error } = await supabaseAdmin.auth.admin.getUserById(userId);

  if (error) {
    throw error;
  }

  const authUser = data?.user;

  if (!authUser) {
    throw new Error("User not found.");
  }

  const [usersRows, profileRows, roleRows, studentConfig] = await Promise.all([
    fetchUsersTableRows([userId]),
    fetchProfiles([userId]),
    fetchRoleRows([userId]),
    getStudentConfigByUserId(userId),
  ]);

  const managedUser = buildManagedUser({
    authUser,
    usersRow: usersRows[0] ?? null,
    profileRow: profileRows[0] ?? null,
    roleRows,
  });

  return {
    ...managedUser,
    student_profile: managedUser.roles.includes("student") ? studentConfig : null,
  };
}

export async function getUserRoles(userId) {
  try {
    const roleRows = await fetchRoleRows([userId]);

    return {
      success: true,
      data: roleRows.map((row) => toAppRole(row.role)),
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function getUserById(userId) {
  try {
    const data = await fetchManagedUserById(userId);
    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listUsers() {
  try {
    const authUsers = await listAuthUsers();
    const data = await hydrateManagedUsers(authUsers);

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listTeachers() {
  try {
    const teacherUserIds = await fetchRoleUserIds("teacher");

    if (!teacherUserIds.length) {
      return {
        success: true,
        data: [],
        error: null,
      };
    }

    const [usersRows, profileRows, teacherProfileRows] = await Promise.all([
      fetchUsersTableRows(teacherUserIds),
      fetchProfiles(teacherUserIds),
      fetchTeacherProfileRows(teacherUserIds),
    ]);

    const usersById = new Map(usersRows.map((row) => [row.id, row]));
    const profilesById = new Map(profileRows.map((row) => [row.user_id, row]));
    const teacherProfilesById = new Map(teacherProfileRows.map((row) => [row.user_id, row]));

    const data = teacherUserIds
      .map((userId) => {
        const userRow = usersById.get(userId) ?? null;
        const profileRow = profilesById.get(userId) ?? null;
        const teacherProfileRow = teacherProfilesById.get(userId) ?? null;
        const name = teacherProfileRow?.name
          ?? profileRow?.display_name
          ?? userRow?.name
          ?? "";

        return {
          id: userId,
          user_id: userId,
          name,
          gender: teacherProfileRow?.gender ?? null,
          contact: teacherProfileRow?.contact ?? null,
          notes: teacherProfileRow?.notes ?? null,
          username: teacherProfileRow?.username ?? null,
          photo_url: teacherProfileRow?.photo_url ?? null,
          created_at: teacherProfileRow?.created_at ?? profileRow?.created_at ?? userRow?.created_at ?? null,
          updated_at: teacherProfileRow?.updated_at ?? profileRow?.updated_at ?? userRow?.updated_at ?? null,
        };
      })
      .filter((teacher) => teacher.name)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listStudents() {
  try {
    const studentUserIds = await fetchRoleUserIds("student");

    if (!studentUserIds.length) {
      return {
        success: true,
        data: [],
        error: null,
      };
    }

    const [usersRows, studentProfileRows, studentTeacherRows, studentProgramRows] = await Promise.all([
      fetchUsersTableRows(studentUserIds),
      fetchStudentProfileRows(studentUserIds),
      fetchStudentTeacherRows(studentUserIds),
      fetchStudentProgramRows(studentUserIds),
    ]);

    const levelIds = [...new Set(studentProgramRows.map((row) => row.level_id).filter(Boolean))];
    const levelRows = await fetchLevelsByIds(levelIds);
    const data = buildStudentListEntries({
      studentUserIds,
      usersRows,
      studentProfileRows,
      teacherRows: studentTeacherRows,
      studentProgramRows,
      levelRows,
    });

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function createUser({ email, password, user_name, display_name, roles, language, student }) {
  try {
    const { data, error } = await supabaseAdmin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        user_name: user_name,
        display_name: display_name,
        language: normalizeLanguage(language),
      },
    });

    if (error) {
      throw error;
    }

    const userId = data?.user?.id;

    if (!userId) {
      throw new Error("User creation did not return a user id.");
    }

    await ensureUserRecords({
      id: userId,
      email,
      userName: user_name,
      displayName: display_name || user_name,
      status: DEFAULT_STATUS,
      language,
    });
    await replaceUserRoles(userId, roles);
    await ensureRoleProfiles(userId, roles, { userName: user_name, displayName: display_name || user_name });

    if (roles.map((role) => toAppRole(role)).includes("student")) {
      if (!student) {
        throw new Error("Student configuration is required when the student role is assigned.");
      }

      await saveStudentConfigForUser(userId, student);
    }

    const managedUser = await fetchManagedUserById(userId);
    return {
      success: true,
      data: managedUser,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function updateUser(userId, { user_name, display_name, account_status, language, email, password, roles, student }) {
  try {
    const managedUser = await fetchManagedUserById(userId);
    const nextUserName = user_name ?? managedUser.user_name;
    const nextDisplayName = display_name ?? managedUser.display_name;
    const nextStatus = normalizeStatus(account_status ?? managedUser.account_status);
    const nextLanguage = normalizeLanguage(language ?? managedUser.language);
    const nextEmail = normalizeNullableString(email) ?? managedUser.email;
    const normalizedRoles = Array.isArray(roles) ? roles : managedUser.roles;

    const authPayload = {
      email: nextEmail,
      user_metadata: {
        user_name: nextUserName,
        display_name: nextDisplayName,
        language: nextLanguage,
      },
    };

    const normalizedPassword = normalizeNullableString(password);
    if (normalizedPassword) {
      authPayload.password = normalizedPassword;
    }

    const { error: authError } = await supabaseAdmin.auth.admin.updateUserById(userId, authPayload);

    if (authError) {
      throw authError;
    }

    await ensureUserRecords({
      id: userId,
      email: nextEmail,
      userName: nextUserName,
      displayName: nextDisplayName,
      status: nextStatus,
      language: nextLanguage,
    });

    await replaceUserRoles(userId, normalizedRoles);
    await ensureRoleProfiles(userId, normalizedRoles, {
      userName: nextUserName,
      displayName: nextDisplayName,
    });

    if (normalizedRoles.map((role) => toAppRole(role)).includes("student")) {
      if (!student) {
        throw new Error("Student configuration is required when the student role is assigned.");
      }

      await saveStudentConfigForUser(userId, student);
    } else {
      await clearStudentConfigForUser(userId);
    }

    const updatedUser = await fetchManagedUserById(userId);
    return {
      success: true,
      data: updatedUser,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function assignRoles(userId, roles) {
  try {
    const roleRows = await replaceUserRoles(userId, roles);
    const managedUser = await fetchManagedUserById(userId);
    await ensureRoleProfiles(userId, roles, {
      userName: managedUser.user_name,
      displayName: managedUser.display_name,
    });

    if (!roles.map((role) => toAppRole(role)).includes("student")) {
      await clearStudentConfigForUser(userId);
    }

    return {
      success: true,
      data: roleRows.map((row) => toAppRole(row.role)),
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function deleteUser(userId) {
  try {
    const { error } = await supabaseAdmin.auth.admin.deleteUser(userId);

    if (error) {
      throw error;
    }

    return {
      success: true,
      data: { id: userId },
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function getStudentProfile(userId) {
  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      return failResult(error);
    }

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function getTeacherProfile(userId) {
  try {
    const { data, error } = await supabase
      .from("teacher_profiles")
      .select("*")
      .eq("user_id", userId)
      .single();

    if (error) {
      return failResult(error);
    }

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listStudentProfiles({ limit = 100, offset = 0 } = {}) {
  try {
    const { data, error } = await supabase
      .from("student_profiles")
      .select("*")
      .range(offset, offset + limit - 1);

    if (error) {
      return failResult(error);
    }

    return {
      success: true,
      data: data ?? [],
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listTeacherProfiles({ limit = 100, offset = 0 } = {}) {
  try {
    const { data, error } = await supabase
      .from("teacher_profiles")
      .select("*")
      .range(offset, offset + limit - 1);

    if (error) {
      return failResult(error);
    }

    return {
      success: true,
      data: data ?? [],
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function listTeacherStudents(teacherId) {
  try {
    const { data: teacherRows, error } = await supabase
      .from("student_teachers")
      .select("student_user_id, teacher_user_id")
      .eq("teacher_user_id", teacherId)
      .order("assigned_at", { ascending: true });

    if (error) {
      return failResult(error);
    }

    const studentUserIds = [...new Set((teacherRows ?? []).map((row) => row.student_user_id).filter(Boolean))];

    if (!studentUserIds.length) {
      return {
        success: true,
        data: [],
        error: null,
      };
    }

    const [usersRows, studentProfileRows, studentProgramRows] = await Promise.all([
      fetchUsersTableRows(studentUserIds),
      fetchStudentProfileRows(studentUserIds),
      fetchStudentProgramRows(studentUserIds),
    ]);
    const levelIds = [...new Set(studentProgramRows.map((row) => row.level_id).filter(Boolean))];
    const levelRows = await fetchLevelsByIds(levelIds);
    const data = buildStudentListEntries({
      studentUserIds,
      usersRows,
      studentProfileRows,
      teacherRows: teacherRows ?? [],
      studentProgramRows,
      levelRows,
    });

    return {
      success: true,
      data,
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function getStudentConfig(userId) {
  try {
    return {
      success: true,
      data: await getStudentConfigByUserId(userId),
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export async function updateStudentConfig(userId, payload = {}) {
  try {
    return {
      success: true,
      data: await saveStudentConfigForUser(userId, payload),
      error: null,
    };
  } catch (error) {
    return failResult(error);
  }
}

export const userService = {
  getUserRoles,
  getUserById,
  listUsers,
  listStudents,
  listTeachers,
  listTeacherStudents,
  getStudentConfig,
  updateStudentConfig,
  createUser,
  updateUser,
  assignRoles,
  deleteUser,
  getStudentProfile,
  getTeacherProfile,
  listStudentProfiles,
  listTeacherProfiles,
};
