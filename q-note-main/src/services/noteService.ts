import { apiDelete, apiGet, apiPost, apiPut } from "@/lib/apiClient";
import { hasBrowserSupabaseConfig, supabaseBrowser } from "@/lib/supabaseBrowser";
import { failureResponse, successResponse } from "@/services/serviceResponse";
import { storageService } from "@/services/storageService";

const SESSION_STORAGE_KEY = "qnote_auth_session";

type StoredSupabaseSession = {
  access_token?: string | null;
  refresh_token?: string | null;
};

type StoredSessionRecord = {
  session?: StoredSupabaseSession | null;
};

function readStoredSupabaseSession() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as StoredSessionRecord;
    return parsed.session ?? null;
  } catch {
    return null;
  }
}

async function ensureSupabaseSession() {
  if (!hasBrowserSupabaseConfig || !supabaseBrowser) {
    return {
      ok: false as const,
      error: "Missing frontend Supabase configuration.",
    };
  }

  const storedSession = readStoredSupabaseSession();
  const accessToken = storedSession?.access_token;
  const refreshToken = storedSession?.refresh_token;

  if (!accessToken || !refreshToken) {
    return {
      ok: false as const,
      error: "Missing authenticated Supabase session.",
    };
  }

  const { error } = await supabaseBrowser.auth.setSession({
    access_token: accessToken,
    refresh_token: refreshToken,
  });

  if (error) {
    return {
      ok: false as const,
      error: error.message,
    };
  }

  return { ok: true as const };
}

async function listCorrectionNotesViaApi(params?: { module?: string; level?: number; userId?: string | null }) {
  const searchParams = new URLSearchParams();

  if (params?.module) {
    searchParams.set("module", params.module);
  }

  if (typeof params?.level === "number") {
    searchParams.set("level", String(params.level));
  }

  if (params?.userId) {
    searchParams.set("userId", params.userId);
  }

  const suffix = searchParams.size > 0 ? `?${searchParams.toString()}` : "";
  return apiGet(`/notes/corrections${suffix}`);
}

function getSessionStorageUserId() {
  if (typeof window === "undefined") {
    return null;
  }

  return (
    window.sessionStorage.getItem("teacher_id") ||
    window.sessionStorage.getItem("teacher_user_id") ||
    window.sessionStorage.getItem("student_id") ||
    null
  );
}

export const noteService = {
  async listCorrectionNotes(userId?: string | null) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return listCorrectionNotesViaApi({ userId });
    }

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .select("*")
      .order("level", { ascending: true })
      .order("module", { ascending: true })
      .order("letter_text", { ascending: true })
      .order("category", { ascending: true });

    if (error) {
      return listCorrectionNotesViaApi({ userId });
    }

    return successResponse(data ?? []);
  },

  async createCorrectionNote(note: Record<string, unknown>) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return apiPost("/notes/corrections", note);
    }

    const ownerUserId = note.owner_user_id ?? note.user_id ?? null;
    const payload = {
      ...note,
      owner_user_id: ownerUserId,
    };

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return apiPost("/notes/corrections", note);
    }

    return successResponse(data);
  },

  async updateCorrectionNote(id: string, updates: Record<string, unknown>) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return apiPut(`/notes/corrections/${id}`, updates);
    }

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return apiPut(`/notes/corrections/${id}`, updates);
    }

    return successResponse(data);
  },

  async deleteCorrectionNote(id: string) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return apiDelete(`/notes/corrections/${id}`);
    }

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return apiDelete(`/notes/corrections/${id}`);
    }

    return successResponse(data);
  },

  async listCorrectionNotesByModule(module: string, userId?: string | null) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return listCorrectionNotesViaApi({ module, userId });
    }

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .select("*")
      .eq("module", module)
      .order("level", { ascending: true })
      .order("letter_text", { ascending: true })
      .order("category", { ascending: true });

    if (error) {
      return listCorrectionNotesViaApi({ module, userId });
    }

    return successResponse(data ?? []);
  },

  async listCorrectionNotesByLevel(level: number, userId?: string | null) {
    const sessionResult = await ensureSupabaseSession();
    if (!sessionResult.ok) {
      return listCorrectionNotesViaApi({ level, userId });
    }

    const { data, error } = await supabaseBrowser
      .from("correction_notes")
      .select("*")
      .eq("level", level)
      .order("module", { ascending: true })
      .order("letter_text", { ascending: true })
      .order("category", { ascending: true });

    if (error) {
      return listCorrectionNotesViaApi({ level, userId });
    }

    return successResponse(data ?? []);
  },

  async listLetterNotes() {
    const userId = getSessionStorageUserId();
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    return apiGet(`/notes/letters${query}`);
  },

  async createLetterNote(newNote: {
    letter: string;
    note_text?: string;
    audio_blob?: Blob;
    category: string;
    severity: string;
    practice_date: string;
    teacher_id?: string;
    student_id: string;
  }) {
    let audioUrl: string | null = null;

    if (newNote.audio_blob) {
      const fileName = `${newNote.student_id}/${newNote.letter}_${Date.now()}.webm`;
      const uploadResult = await storageService.uploadFile(
        "letter-audio",
        fileName,
        newNote.audio_blob,
      );

      if (!uploadResult.success) {
        return uploadResult;
      }

      const publicUrlResult = storageService.getPublicUrl(
        "letter-audio",
        fileName,
      );

      if (!publicUrlResult.success || !publicUrlResult.data) {
        return failureResponse(publicUrlResult.error || "Failed to resolve audio URL");
      }

      audioUrl = publicUrlResult.data.publicUrl;
    }

    return apiPost("/notes/letters/create", {
      ...newNote,
      user_id: getSessionStorageUserId(),
      audio_url: audioUrl,
    });
  },

  async updateLetterNote(id: string, updates: Record<string, unknown>) {
    const userId = getSessionStorageUserId();
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    return apiPut(`/notes/letters/${id}${query}`, updates);
  },

  async deleteLetterNote(id: string) {
    const userId = getSessionStorageUserId();
    const query = userId ? `?userId=${encodeURIComponent(userId)}` : "";
    return apiDelete(`/notes/letters/${id}${query}`);
  },

  async listSurahNotes(surahNumber: number, studentId: string) {
    return apiGet(`/notes/surah?surahNumber=${surahNumber}&studentId=${encodeURIComponent(studentId)}`);
  },

  async createSurahNote(
    surahNumber: number,
    selectedStudentId: string,
    newNote: Record<string, unknown> & { audio_blob?: Blob; ayah_number: number; severity: string; category: string; teacher_id?: string; student_id?: string },
  ) {
    let audioUrl: string | null = null;

    if (newNote.audio_blob) {
      const fileName = `${selectedStudentId}/${surahNumber}/${Date.now()}.webm`;
      const uploadResult = await storageService.uploadFile(
        "audio-notes",
        fileName,
        newNote.audio_blob,
        { contentType: "audio/webm", upsert: false },
      );

      if (!uploadResult.success) return uploadResult;

      const publicUrlResult = storageService.getPublicUrl(
        "audio-notes",
        fileName,
      );

      if (!publicUrlResult.success || !publicUrlResult.data) {
        return failureResponse(publicUrlResult.error || "Failed to resolve audio URL");
      }

      audioUrl = publicUrlResult.data.publicUrl;
    }

    return apiPost("/notes/surah/create", {
      surah_number: surahNumber,
      student_id: newNote.student_id || selectedStudentId,
      audio_url: audioUrl,
      ...newNote,
    });
  },

  async uploadUpdatedSurahNoteAudio(surahNumber: number, audioBlob: Blob) {
    const fileName = `updated/${surahNumber}/${Date.now()}_updated.webm`;
    const uploadResult = await storageService.uploadFile(
      "audio-notes",
      fileName,
      audioBlob,
      { contentType: "audio/webm" },
    );

    if (!uploadResult.success) {
      return uploadResult;
    }

    const publicUrlResult = storageService.getPublicUrl(
      "audio-notes",
      fileName,
    );

    if (!publicUrlResult.success || !publicUrlResult.data) {
      return failureResponse(publicUrlResult.error || "Failed to resolve audio URL");
    }

    return successResponse(publicUrlResult.data.publicUrl);
  },

  async updateSurahNote(id: string, updates: Record<string, unknown>) {
    return apiPut(`/notes/surah/${id}`, updates);
  },

  async deleteSurahNote(id: string) {
    return apiDelete(`/notes/surah/${id}`);
  },

  async getStudentClassSessions(studentId: string) {
    return apiGet(`/students/${studentId}/class-sessions`);
  },

  async getStudentSessionCorrections(studentId: string, sessionId: string) {
    return apiGet(`/students/${studentId}/sessions/${sessionId}/corrections`);
  },

  async studentCreateNote(studentId: string, letterNoteId: string, noteText: string) {
    return apiPost(`/students/${studentId}/notes`, { letterNoteId, noteText });
  },

  async studentUpdateNote(studentId: string, noteId: string, noteText: string) {
    return apiPut(`/students/${studentId}/notes/${noteId}`, { noteText });
  },

  async studentDeleteNote(studentId: string, noteId: string) {
    return apiDelete(`/students/${studentId}/notes/${noteId}`);
  },

  async getTeacherLetterNotes(teacherId: string, studentId?: string | null) {
    const query = studentId ? `?studentId=${encodeURIComponent(studentId)}` : "";
    return apiGet(`/teachers/${teacherId}/letter-notes${query}`);
  },

  async createTeacherLetterNote(payload: Record<string, unknown>) {
    return apiPost("/teachers/letter-notes/create", payload);
  },

  groupNotesByLetter<T extends { letter?: string | null }>(notes: T[]) {
    const grouped = notes.reduce((acc, note) => {
      const letter = note.letter || "Unknown";
      if (!acc[letter]) acc[letter] = [];
      acc[letter].push(note);
      return acc;
    }, {} as Record<string, T[]>);

    return successResponse(grouped);
  },

  groupNotesBySurah<T extends { surah_number?: number | null }>(notes: T[]) {
    const grouped = notes.reduce((acc, note) => {
      const surahNumber = note.surah_number;
      if (!surahNumber) return acc;
      if (!acc[surahNumber]) acc[surahNumber] = [];
      acc[surahNumber].push(note);
      return acc;
    }, {} as Record<number, T[]>);

    return successResponse(grouped);
  },

  mapSurahNotesWithTeacherName<T extends { teachers?: { name?: string | null } | null }>(notes: T[]) {
    return successResponse(
      notes.map((note) => ({
        ...note,
        teacher_name: note.teachers?.name || null,
      })),
    );
  },

  getCorrectionLevelForModule(moduleKey?: string | null) {
    if (!moduleKey) {
      return successResponse(null);
    }

    if (moduleKey === "iqro_qaida" || moduleKey === "letter_recognition") {
      return successResponse(1);
    }

    if (moduleKey === "tajwid" || moduleKey === "recitation_rules") {
      return successResponse(2);
    }

    if (moduleKey === "quran_recitation_improvement") {
      return successResponse(31);
    }

    if (moduleKey === "quran_memorization") {
      return successResponse(32);
    }

    return successResponse(2);
  },
};
