import { sessionsService } from "../services/sessionsService.js";

function ok(response, data, status = 200) {
  return response.status(status).json({ success: true, data, error: null });
}

function fail(response, error, status = 500) {
  return response.status(status).json({
    success: false,
    data: null,
    error: error?.message || String(error),
  });
}

function requireId(value, label) {
  if (typeof value !== "string" || !value.trim()) {
    throw new Error(`${label} is required.`);
  }

  return value.trim();
}

export const sessionsController = {
  async list(request, response) {
    const result = await sessionsService.listSessions();
    return result.success ? ok(response, result.data) : fail(response, new Error(result.error));
  },

  async create(request, response) {
    try {
      const result = await sessionsService.createSession(request.body || {});
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async update(request, response) {
    try {
      const sessionId = requireId(request.params?.id, "Session id");
      const result = await sessionsService.updateSession(sessionId, request.body || {});
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async remove(request, response) {
    try {
      const sessionId = requireId(request.params?.id, "Session id");
      const result = await sessionsService.deleteSession(sessionId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async listStudents(request, response) {
    try {
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const result = await sessionsService.listSessionStudents(sessionId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async addStudent(request, response) {
    try {
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const studentId = requireId(request.body?.studentId, "Student id");
      const sortOrder = Number(request.body?.sortOrder ?? 0);
      const result = await sessionsService.addSessionStudent(sessionId, studentId, Number.isNaN(sortOrder) ? 0 : sortOrder);
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async removeStudent(request, response) {
    try {
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const studentId = requireId(request.params?.studentId, "Student id");
      const result = await sessionsService.removeSessionStudent(sessionId, studentId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async listTeacherSessions(request, response) {
    try {
      const teacherId = requireId(request.params?.teacherId, "Teacher id");
      const result = await sessionsService.listTeacherSessions(teacherId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async createTeacherSession(request, response) {
    try {
      const result = await sessionsService.createTeacherSession(request.body || {});
      return result.success ? ok(response, result.data, 201) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async getTeacherSessionDetail(request, response) {
    try {
      const teacherId = requireId(request.params?.teacherId, "Teacher id");
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const result = await sessionsService.getTeacherSessionDetail(teacherId, sessionId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async teacherToggleStudent(request, response) {
    try {
      const teacherId = requireId(request.params?.teacherId, "Teacher id");
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const studentId = requireId(request.body?.studentId, "Student id");
      const result = await sessionsService.teacherToggleSessionStudent(teacherId, sessionId, studentId);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },

  async teacherUpdateStatus(request, response) {
    try {
      const teacherId = requireId(request.params?.teacherId, "Teacher id");
      const sessionId = requireId(request.params?.sessionId, "Session id");
      const status = requireId(request.body?.status, "Status");
      const result = await sessionsService.teacherUpdateSessionStatus(teacherId, sessionId, status);
      return result.success ? ok(response, result.data) : fail(response, new Error(result.error), 400);
    } catch (error) {
      return fail(response, error, 400);
    }
  },
};
