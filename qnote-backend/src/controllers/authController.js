import { supabaseAuth } from "../config/supabaseAuthClient.js";
import { verifyAdminCredentials, verifyRoleCredentials } from "../services/credentialService.js";

function toSessionPayload(session) {
  return {
    session,
    user: session?.user ?? null,
  };
}

export const authController = {
  async signUp(request, response) {
    try {
      const { email, password, emailRedirectTo } = request.body || {};
      const { data, error } = await supabaseAuth.auth.signUp({
        email,
        password,
        options: { emailRedirectTo },
      });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async signIn(request, response) {
    try {
      const { email, password } = request.body || {};
      const { data, error } = await supabaseAuth.auth.signInWithPassword({ email, password });

      if (error) {
        console.error("ERROR DETAILS:", error);

        const fallback = await verifyAdminCredentials(email, password);
        if (fallback.error) {
          console.error("ERROR DETAILS:", fallback.error);
          return response.status(400).json({ success: false, data: null, error: fallback.error.message });
        }

        if (fallback.data) {
          return response.json({ success: true, data: fallback.data, error: null });
        }

        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data: toSessionPayload(data.session), error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async signOut(_request, response) {
    try {
      const { error } = await supabaseAuth.auth.signOut();

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data: null, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async getSession(request, response) {
    try {
      const authHeader = request.headers.authorization || "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

      if (!token) {
        return response.json({ success: true, data: { session: null, user: null }, error: null });
      }

      const { data, error } = await supabaseAuth.auth.getUser(token);

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({
        success: true,
        data: { session: null, user: data.user ?? null },
        error: null,
      });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async getCurrentUser(request, response) {
    try {
      const authHeader = request.headers.authorization || "";
      const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;

      if (!token) {
        return response.json({ success: true, data: { session: null, user: null }, error: null });
      }

      const { data, error } = await supabaseAuth.auth.getUser(token);

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({
        success: true,
        data: { session: null, user: data.user ?? null },
        error: null,
      });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async verifyStudentCredentials(request, response) {
    try {
      const { _username, _password } = request.body || {};
      const { data, error } = await supabaseAuth.rpc("verify_student_credentials", {
        _username,
        _password,
      });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async verifyTeacherCredentials(request, response) {
    try {
      const { _username, _password } = request.body || {};
      const { data, error } = await supabaseAuth.rpc("verify_teacher_credentials", {
        _username,
        _password,
      });

      if (error) {
        console.error("ERROR DETAILS:", error);

        const fallback = await verifyRoleCredentials("teacher", _username, _password);
        if (fallback.error) {
          console.error("ERROR DETAILS:", fallback.error);
          return response.status(400).json({ success: false, data: null, error: fallback.error.message });
        }

        return response.json({ success: true, data: fallback.data, error: null });
      }

      if (data) {
        return response.json({ success: true, data, error: null });
      }

      const fallback = await verifyRoleCredentials("teacher", _username, _password);
      if (fallback.error) {
        console.error("ERROR DETAILS:", fallback.error);
        return response.status(400).json({ success: false, data: null, error: fallback.error.message });
      }

      return response.json({ success: true, data: fallback.data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async verifyGuardianCredentials(request, response) {
    try {
      const { _username, _password } = request.body || {};
      const { data, error } = await supabaseAuth.rpc("verify_guardian_credentials", {
        _username,
        _password,
      });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },

  async verifyJudgeCredentialsAny(request, response) {
    try {
      const { _username, _password } = request.body || {};
      const { data, error } = await supabaseAuth.rpc("verify_judge_credentials_any", {
        _username,
        _password,
      });

      if (error) {
        console.error("ERROR DETAILS:", error);
        return response.status(400).json({ success: false, data: null, error: error.message });
      }

      return response.json({ success: true, data, error: null });
    } catch (error) {
      console.error("ERROR DETAILS:", error);
      return response.status(500).json({ success: false, data: null, error: error?.message || String(error) });
    }
  },
};
