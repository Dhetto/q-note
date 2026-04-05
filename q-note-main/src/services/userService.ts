import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";

export const userService = {
  async listStudents() {
    return apiGet("/students");
  },

  async createStudent(student: Record<string, unknown>) {
    return apiPost("/students/create", student);
  },

  async updateStudent(id: string, updates: Record<string, unknown>) {
    return apiPut(`/students/${id}`, updates);
  },

  async deleteStudent(id: string) {
    return apiDelete(`/students/${id}`);
  },

  async listTeachers() {
    return apiGet("/teachers");
  },

  async createTeacher(teacher: Record<string, unknown>) {
    return apiPost("/teachers/create", teacher);
  },

  async updateTeacher(id: string, updates: Record<string, unknown>) {
    return apiPut(`/teachers/${id}`, updates);
  },

  async deleteTeacher(id: string) {
    return apiDelete(`/teachers/${id}`);
  },

  async getGuardianChildren(guardianId: string) {
    return apiGet(`/guardians/${guardianId}/children`);
  },

  async getGuardianChildrenSessions(guardianId: string) {
    return apiGet(`/guardians/${guardianId}/children/sessions`);
  },

  async getTeacherStudents(teacherId: string) {
    return apiGet(`/teachers/${teacherId}/students`);
  },
};
