import { apiPost } from "@/lib/apiClient";
import { hasBrowserSupabaseConfig, supabaseBrowser } from "@/lib/supabaseBrowser";
import { successResponse } from "@/services/serviceResponse";
import type { EmailOtpType, Session } from "@supabase/supabase-js";

type CredentialPayload = {
  _username: string;
  _password: string;
};

type SessionRecord = {
  session: unknown;
  user: {
    id: string;
    email?: string | null;
  } | null;
};

const SESSION_STORAGE_KEY = "qnote_auth_session";
const AUTH_EVENT = "qnote-auth-change";

type AuthChangeEvent =
  | "INITIAL_SESSION"
  | "SIGNED_IN"
  | "SIGNED_OUT"
  | "TOKEN_REFRESHED"
  | "USER_UPDATED"
  | "storage";

type AuthListener = (event: AuthChangeEvent, session: SessionRecord | null) => void;

const listeners = new Set<AuthListener>();

function toSessionRecord(session: Session | null): SessionRecord | null {
  if (!session) return null;

  return {
    session,
    user: session.user
      ? {
          id: session.user.id,
          email: session.user.email ?? null,
        }
      : null,
  };
}

function readSession(): SessionRecord | null {
  const raw = sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as SessionRecord;
  } catch {
    return null;
  }
}

function notifyListeners(event: AuthChangeEvent, session: SessionRecord | null) {
  window.dispatchEvent(new CustomEvent(AUTH_EVENT, { detail: { event, session } }));
  for (const listener of listeners) {
    listener(event, session);
  }
}

function writeSession(session: SessionRecord | null, event: AuthChangeEvent) {
  if (session) {
    sessionStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
  } else {
    sessionStorage.removeItem(SESSION_STORAGE_KEY);
  }

  notifyListeners(event, session);
}

async function loadSession() {
  return readSession();
}

export const authService = {
  async signUp(email: string, password: string, emailRedirectTo: string) {
    return apiPost("/auth/sign-up", { email, password, emailRedirectTo });
  },

  async signInWithPassword(email: string, password: string) {
    const result = await apiPost<SessionRecord>("/auth/sign-in", { email, password });
    if (result.success && result.data) {
      writeSession(result.data, "SIGNED_IN");
    }
    return result;
  },

  async signOut() {
    if (supabaseBrowser) {
      await supabaseBrowser.auth.signOut();
    }

    const result = await apiPost("/auth/sign-out");
    writeSession(null, "SIGNED_OUT");
    return result;
  },

  async getSession() {
    const session = await loadSession();
    return successResponse({ session, user: session?.user ?? null });
  },

  async getCurrentUser() {
    const session = await loadSession();
    return successResponse({ user: session?.user ?? null, session });
  },

  async handleAuthCallback(currentUrl = window.location.href) {
    if (!supabaseBrowser || !hasBrowserSupabaseConfig) {
      return {
        success: false,
        data: null,
        error: "Missing frontend Supabase configuration for email verification.",
      };
    }

    const url = new URL(currentUrl);
    const params = url.searchParams;
    const hashParams = new URLSearchParams(url.hash.startsWith("#") ? url.hash.slice(1) : url.hash);
    const errorDescription = params.get("error_description") ?? hashParams.get("error_description");

    if (errorDescription) {
      return {
        success: false,
        data: null,
        error: decodeURIComponent(errorDescription.replace(/\+/g, " ")),
      };
    }

    const tokenHash = params.get("token_hash");
    const type = params.get("type") as EmailOtpType | null;
    const accessToken = hashParams.get("access_token");
    const refreshToken = hashParams.get("refresh_token");
    const code = params.get("code");

    try {
      if (tokenHash && type) {
        const { data, error } = await supabaseBrowser.auth.verifyOtp({
          token_hash: tokenHash,
          type,
        });

        if (error) throw error;

        const session = toSessionRecord(data.session);
        writeSession(session, session ? "SIGNED_IN" : "USER_UPDATED");
        return successResponse(session);
      }

      if (accessToken && refreshToken) {
        const { data, error } = await supabaseBrowser.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (error) throw error;

        const session = toSessionRecord(data.session);
        writeSession(session, session ? "SIGNED_IN" : "USER_UPDATED");
        return successResponse(session);
      }

      if (code) {
        const { data, error } = await supabaseBrowser.auth.exchangeCodeForSession(code);

        if (error) throw error;

        const session = toSessionRecord(data.session);
        writeSession(session, session ? "SIGNED_IN" : "USER_UPDATED");
        return successResponse(session);
      }

      const existingSession = readSession();
      return successResponse(existingSession);
    } catch (error) {
      return {
        success: false,
        data: null,
        error: error instanceof Error ? error.message : "Unable to complete email verification.",
      };
    }
  },

  onAuthStateChange(callback: AuthListener) {
    listeners.add(callback);
    callback("INITIAL_SESSION", readSession());

    const handleStorage = (event: StorageEvent) => {
      if (event.key === SESSION_STORAGE_KEY) {
        callback("storage", readSession());
      }
    };

    window.addEventListener("storage", handleStorage);

    return {
      data: {
        subscription: {
          unsubscribe: () => {
            listeners.delete(callback);
            window.removeEventListener("storage", handleStorage);
          },
        },
      },
      error: null,
    };
  },

  async verifyStudentCredentials(payload: CredentialPayload) {
    return apiPost("/auth/verify-student-credentials", payload);
  },

  async verifyTeacherCredentials(payload: CredentialPayload) {
    return apiPost("/auth/verify-teacher-credentials", payload);
  },

  async verifyGuardianCredentials(payload: CredentialPayload) {
    return apiPost("/auth/verify-guardian-credentials", payload);
  },

  async verifyJudgeCredentialsAny(payload: CredentialPayload) {
    return apiPost("/auth/verify-judge-credentials-any", payload);
  },
};
