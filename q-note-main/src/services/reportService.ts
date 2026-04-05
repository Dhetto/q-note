import { apiGet, apiPost } from "@/lib/apiClient";

export const reportService = {
  async listReportSessions() {
    return apiGet("/reports/sessions");
  },

  async listSessionStudentsBySessionIds(sessionIds: string[]) {
    return apiPost("/reports/session-students", { sessionIds });
  },

  async listTeacherReportSessionStudents(sessionIds: string[]) {
    return apiPost("/reports/teacher-session-students", { sessionIds });
  },

  async listAllSessionStudents() {
    return apiGet("/reports/session-students");
  },

  async listReportReadingProgress() {
    return apiGet("/reports/reading-progress");
  },

  async listReportLetterNotes() {
    return apiGet("/reports/letter-notes");
  },

  async listReportSurahNotes() {
    return apiGet("/reports/surah-notes");
  },

  async listStudentDirectory() {
    return apiGet("/reports/students");
  },

  async listTeacherDirectory() {
    return apiGet("/reports/teachers");
  },

  async listByDateRange(table: string, dateColumn: string, startDate: string, endDate: string) {
    return apiPost("/reports/by-date-range", { table, dateColumn, startDate, endDate });
  },

  async listStudentLetterNotes(studentId: string) {
    return apiGet(`/reports/students/${studentId}/letter-notes`);
  },

  async listStudentSurahNotes(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-notes`);
  },

  async listStudentReadingProgress(studentId: string) {
    return apiGet(`/reports/students/${studentId}/reading-progress`);
  },

  async countStudentLetterNotes(studentId: string) {
    return apiGet(`/reports/students/${studentId}/letter-notes/count`);
  },

  async countStudentSurahNotes(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-notes/count`);
  },

  async listStudentReadingProgressWithBooks(studentId: string, limit?: number) {
    const query = limit ? `?limit=${limit}` : "";
    return apiGet(`/reports/students/${studentId}/reading-progress-with-books${query}`);
  },

  async listStudentLetterNotesWithTeacher(studentId: string) {
    return apiGet(`/reports/students/${studentId}/letter-notes-with-teacher`);
  },

  async listStudentLetterNotePracticeSummary(studentId: string) {
    return apiGet(`/reports/students/${studentId}/letter-note-summary`);
  },

  async listStudentSurahNotesWithTeacher(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-notes-with-teacher`);
  },

  async listStudentSurahNotesByOrder(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-notes-by-order`);
  },

  async listStudentTajweedNotes(studentId: string) {
    return apiGet(`/reports/students/${studentId}/tajweed-notes`);
  },

  async listRecentStudentSurahUpdates(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-updates`);
  },

  async listStudentSurahStatuses(studentId: string) {
    return apiGet(`/reports/students/${studentId}/surah-statuses`);
  },

  async listAllLetterNotes() {
    return apiGet("/reports/all-letter-notes");
  },

  async listAllSurahNotes() {
    return apiGet("/reports/all-surah-notes");
  },

  async listTeacherPublishedTheory(userId: string) {
    return apiGet(`/reports/teachers/${userId}/published-theory`);
  },

  async listTable(table: string) {
    return apiGet(`/reports/table/${encodeURIComponent(table)}`);
  },
};
