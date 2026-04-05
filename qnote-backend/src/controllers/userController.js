import { userService } from "../services/userService.js";

function validateUserId(userId) {
  return typeof userId === "string" && userId.length > 0;
}

function validateRoles(roles) {
  return Array.isArray(roles) && roles.every((role) => typeof role === "string" && role.trim().length > 0);
}

function getRequestUserPayload(body = {}) {
  const user = body.user && typeof body.user === "object" ? body.user : body;

  return {
    email: user.email,
    password: user.password,
    user_name: user.user_name ?? user.username,
    display_name: user.display_name,
    account_status: user.account_status,
    language: user.language,
  };
}

export const userController = {
  async listStudents(_request, response) {
    const result = await userService.listStudents();
    return response.status(result.success ? 200 : 500).json(result);
  },

  async listTeachers(_request, response) {
    const result = await userService.listTeachers();
    return response.status(result.success ? 200 : 500).json(result);
  },

  async listTeacherStudents(request, response) {
    const { teacherId } = request.params;

    if (!validateUserId(teacherId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "teacherId is required and must be a string.",
      });
    }

    const result = await userService.listTeacherStudents(teacherId);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async getStudentConfig(request, response) {
    const { userId } = request.params;

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    const result = await userService.getStudentConfig(userId);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async updateStudentConfig(request, response) {
    const { userId } = request.params;

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    const result = await userService.updateStudentConfig(userId, request.body || {});
    return response.status(result.success ? 200 : 500).json(result);
  },

  async getUsers(request, response) {
    const limit = Number.parseInt(request.query.limit ?? "100", 10);
    const offset = Number.parseInt(request.query.offset ?? "0", 10);

    const result = await userService.listUsers({
      limit: Number.isNaN(limit) ? 100 : limit,
      offset: Number.isNaN(offset) ? 0 : offset,
    });

    return response.status(result.success ? 200 : 500).json(result);
  },

  async getUser(request, response) {
    const { userId } = request.params;

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    const result = await userService.getUserById(userId);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async createUser(request, response) {
    const { email, password, user_name, display_name, language } = getRequestUserPayload(request.body || {});
    const { roles, student } = request.body || {};

    if (typeof email !== "string" || !email.trim()) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "email is required.",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "password must be at least 8 characters.",
      });
    }

    if (typeof user_name !== "string" || !user_name.trim()) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "user_name is required.",
      });
    }

    if (!validateRoles(roles)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "roles must be a non-empty array of strings.",
      });
    }

    if (roles.includes("student") && (!student || !Array.isArray(student.programs))) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "student.programs is required when the student role is assigned.",
      });
    }

    const result = await userService.createUser({
      email: email.trim(),
      password,
      user_name: user_name.trim(),
      display_name: typeof display_name === "string" ? display_name.trim() : "",
      roles,
      language,
      student,
    });

    return response.status(result.success ? 201 : 500).json(result);
  },

  async updateUser(request, response) {
    const { userId } = request.params;
    const { email, password, user_name, display_name, account_status, language } = getRequestUserPayload(request.body || {});
    const { roles, student } = request.body || {};

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    if (typeof user_name !== "string" || !user_name.trim()) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "user_name is required.",
      });
    }

    if (typeof account_status !== "string" || !account_status.trim()) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "account_status is required.",
      });
    }

    if (roles !== undefined && !validateRoles(roles)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "roles must be a non-empty array of strings when provided.",
      });
    }

    if (email !== undefined && (typeof email !== "string" || !email.trim())) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "email must be a non-empty string when provided.",
      });
    }

    if (password !== undefined && typeof password === "string" && password.length > 0 && password.length < 8) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "password must be at least 8 characters when provided.",
      });
    }

    if (Array.isArray(roles) && roles.includes("student") && (!student || !Array.isArray(student.programs))) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "student.programs is required when the student role is assigned.",
      });
    }

    const result = await userService.updateUser(userId, {
      user_name: user_name.trim(),
      display_name: typeof display_name === "string" ? display_name.trim() : "",
      account_status: account_status.trim(),
      language,
      email,
      password,
      roles,
      student,
    });

    return response.status(result.success ? 200 : 500).json(result);
  },

  async getUserRoles(request, response) {
    const userId = request.query.user_id || request.params.userId;

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "user_id is required and must be a string.",
      });
    }

    const result = await userService.getUserRoles(userId);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async assignRoles(request, response) {
    const { userId } = request.params;
    const { roles } = request.body || {};

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    if (!validateRoles(roles)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "roles must be an array of strings.",
      });
    }

    const result = await userService.assignRoles(userId, roles);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async deleteUser(request, response) {
    const { userId } = request.params;

    if (!validateUserId(userId)) {
      return response.status(400).json({
        success: false,
        data: null,
        error: "userId is required and must be a string.",
      });
    }

    const result = await userService.deleteUser(userId);
    return response.status(result.success ? 200 : 500).json(result);
  },

  async getStudentProfile(request, response) {
    if (request.params.userId) {
      const { userId } = request.params;

      if (!validateUserId(userId)) {
        return response.status(400).json({
          success: false,
          data: null,
          error: "userId is required and must be a string.",
        });
      }

      const result = await userService.getStudentProfile(userId);
      return response.status(result.success ? 200 : 500).json(result);
    }

    const limit = Number.parseInt(request.query.limit ?? "100", 10);
    const offset = Number.parseInt(request.query.offset ?? "0", 10);

    const result = await userService.listStudentProfiles({
      limit: Number.isNaN(limit) ? 100 : limit,
      offset: Number.isNaN(offset) ? 0 : offset,
    });

    return response.status(result.success ? 200 : 500).json(result);
  },

  async getTeacherProfile(request, response) {
    if (request.params.userId) {
      const { userId } = request.params;

      if (!validateUserId(userId)) {
        return response.status(400).json({
          success: false,
          data: null,
          error: "userId is required and must be a string.",
        });
      }

      const result = await userService.getTeacherProfile(userId);
      return response.status(result.success ? 200 : 500).json(result);
    }

    const limit = Number.parseInt(request.query.limit ?? "100", 10);
    const offset = Number.parseInt(request.query.offset ?? "0", 10);

    const result = await userService.listTeacherProfiles({
      limit: Number.isNaN(limit) ? 100 : limit,
      offset: Number.isNaN(offset) ? 0 : offset,
    });

    return response.status(result.success ? 200 : 500).json(result);
  },
};
