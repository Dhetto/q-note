import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export const sessionService = {
  async listTeachingSessions() {
    return apiGet("/sessions");
  },

  async createTeachingSession(session: Record<string, unknown>) {
    return apiPost("/sessions/create", session);
  },

  async updateTeachingSession(id: string, updates: Record<string, unknown>) {
    return apiPut(`/sessions/${id}`, updates);
  },

  async deleteTeachingSession(id: string) {
    return apiDelete(`/sessions/${id}`);
  },

  async listSessionStudents(sessionId: string) {
    return apiGet(`/sessions/${sessionId}/students`);
  },

  async addSessionStudent(sessionId: string, studentId: string, sortOrder: number) {
    return apiPost(`/sessions/${sessionId}/students`, { studentId, sortOrder });
  },

  async removeSessionStudent(sessionId: string, studentId: string) {
    return apiDelete(`/sessions/${sessionId}/students/${studentId}`);
  },

  async getTeacherSessions(teacherId: string) {
    return apiGet(`/teachers/${teacherId}/sessions`);
  },

  async createTeacherSession(payload: Record<string, unknown>) {
    return apiPost("/teacher-sessions/create", payload);
  },

  async getTeacherSessionDetail(teacherId: string, sessionId: string) {
    return apiGet(`/teachers/${teacherId}/sessions/${sessionId}`);
  },

  async teacherToggleSessionStudent(teacherId: string, sessionId: string, studentId: string) {
    return apiPost(`/teachers/${teacherId}/sessions/${sessionId}/toggle-student`, { studentId });
  },

  async teacherUpdateSessionStatus(teacherId: string, sessionId: string, status: string) {
    return apiPut(`/teachers/${teacherId}/sessions/${sessionId}/status`, { status });
  },
};
