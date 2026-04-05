import { supabase, supabaseAdmin } from "../config/supabaseClient.js";
import { supabaseAuth } from "../config/supabaseAuthClient.js";

function normalizeUsername(value) {
  return String(value || "").trim().toLowerCase();
}

function buildRoleProfileTable(role) {
  switch (role) {
    case "teacher":
      return "teacher_profiles";
    case "student":
      return "student_profiles";
    case "guardian":
      return "guardian_profiles";
    default:
      return null;
  }
}

function buildRoleValue(role) {
  return String(role || "").trim().toUpperCase();
}

function normalizeIdentifier(value) {
  return String(value || "").trim().toLowerCase();
}

function buildResponsePayload({ userId, userRow, authUser, profileRow }) {
  return {
    id: userId,
    user_id: userId,
    name:
      profileRow?.name
      ?? userRow?.name
      ?? authUser?.user_metadata?.display_name
      ?? authUser?.user_metadata?.user_name
      ?? authUser?.email
      ?? "",
    photo_url: profileRow?.photo_url ?? null,
  };
}

function collectCandidateUsernames({ authUser, userRow, profileRow }) {
  const values = [
    profileRow?.username,
    authUser?.user_metadata?.user_name,
    authUser?.email ? String(authUser.email).split("@")[0] : null,
    userRow?.name,
    profileRow?.name,
  ];

  return [...new Set(values.map(normalizeUsername).filter(Boolean))];
}

function collectCandidateIdentifiers({ authUser, userRow, profileRow }) {
  const values = [
    authUser?.email,
    userRow?.email,
    profileRow?.username,
    authUser?.user_metadata?.user_name,
    authUser?.user_metadata?.display_name,
    userRow?.name,
    profileRow?.name,
  ];

  return [...new Set(values.map(normalizeIdentifier).filter(Boolean))];
}

export async function verifyRoleCredentials(role, username, password) {
  const normalizedUsername = normalizeUsername(username);
  const profileTable = buildRoleProfileTable(role);
  const roleValue = buildRoleValue(role);

  if (!normalizedUsername || !password || !profileTable) {
    return { data: null, error: null };
  }

  const { data: roleRows, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id")
    .eq("role", roleValue);

  if (rolesError) {
    return { data: null, error: rolesError };
  }

  const userIds = [...new Set((roleRows ?? []).map((row) => row.user_id).filter(Boolean))];
  if (!userIds.length) {
    return { data: null, error: null };
  }

  const [usersResult, profilesResult] = await Promise.all([
    supabase
      .from("users")
      .select("id, name, email, status")
      .in("id", userIds),
    supabase
      .from(profileTable)
      .select("*")
      .in("user_id", userIds),
  ]);

  if (usersResult.error) return { data: null, error: usersResult.error };
  if (profilesResult.error) return { data: null, error: profilesResult.error };

  const usersById = new Map((usersResult.data ?? []).map((row) => [row.id, row]));
  const profilesById = new Map((profilesResult.data ?? []).map((row) => [row.user_id, row]));

  for (const userId of userIds) {
    const userRow = usersById.get(userId) ?? null;
    const profileRow = profilesById.get(userId) ?? null;
    const { data: authUserResult, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(userId);

    if (authUserError) {
      return { data: null, error: authUserError };
    }

    const authUser = authUserResult?.user ?? null;
    const candidateUsernames = collectCandidateUsernames({ authUser, userRow, profileRow });

    if (!candidateUsernames.includes(normalizedUsername)) {
      continue;
    }

    if (!authUser?.email) {
      continue;
    }

    const { data: signInData, error: signInError } = await supabaseAuth.auth.signInWithPassword({
      email: authUser.email,
      password,
    });

    if (signInError || !signInData?.user) {
      continue;
    }

    return {
      data: buildResponsePayload({ userId, userRow, authUser, profileRow }),
      error: null,
    };
  }

  return { data: null, error: null };
}

export async function verifyAdminCredentials(identifier, password) {
  const normalizedIdentifier = normalizeIdentifier(identifier);

  if (!normalizedIdentifier || !password) {
    return { data: null, error: null };
  }

  const { data: roleRows, error: rolesError } = await supabase
    .from("user_roles")
    .select("user_id, role")
    .in("role", ["ADMIN", "SUPERADMIN"]);

  if (rolesError) {
    return { data: null, error: rolesError };
  }

  const userIds = [...new Set((roleRows ?? []).map((row) => row.user_id).filter(Boolean))];
  if (!userIds.length) {
    return { data: null, error: null };
  }

  const [usersResult, profilesResult] = await Promise.all([
    supabase
      .from("users")
      .select("id, name, email, status")
      .in("id", userIds),
    supabase
      .from("user_profiles")
      .select("user_id, display_name, status")
      .in("user_id", userIds),
  ]);

  if (usersResult.error) return { data: null, error: usersResult.error };
  if (profilesResult.error) return { data: null, error: profilesResult.error };

  const usersById = new Map((usersResult.data ?? []).map((row) => [row.id, row]));
  const profilesById = new Map((profilesResult.data ?? []).map((row) => [row.user_id, row]));

  for (const userId of userIds) {
    const userRow = usersById.get(userId) ?? null;
    const profileRow = profilesById.get(userId) ?? null;
    const { data: authUserResult, error: authUserError } = await supabaseAdmin.auth.admin.getUserById(userId);

    if (authUserError) {
      return { data: null, error: authUserError };
    }

    const authUser = authUserResult?.user ?? null;
    const candidateIdentifiers = collectCandidateIdentifiers({ authUser, userRow, profileRow });

    if (!candidateIdentifiers.includes(normalizedIdentifier)) {
      continue;
    }

    if (!authUser?.email) {
      continue;
    }

    const { data: signInData, error: signInError } = await supabaseAuth.auth.signInWithPassword({
      email: authUser.email,
      password,
    });

    if (signInError || !signInData?.session) {
      continue;
    }

    return {
      data: {
        session: signInData.session,
        user: signInData.user ?? signInData.session.user ?? null,
      },
      error: null,
    };
  }

  return { data: null, error: null };
}
