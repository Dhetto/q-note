import { apiDelete, apiGet, apiPatch, apiPost, apiPut } from "@/lib/apiClient";

export const APP_ROLES = ["student", "teacher", "guardian", "admin"] as const;
export const ACCOUNT_STATUSES = ["active", "inactive", "suspended"] as const;
export const USER_LANGUAGES = ["id", "en", "ar"] as const;

export type AppRole = (typeof APP_ROLES)[number];
export type AccountStatus = (typeof ACCOUNT_STATUSES)[number];
export type UserLanguage = (typeof USER_LANGUAGES)[number];

export interface ManagedUser {
  id: string;
  email: string;
  user_name: string;
  display_name: string;
  account_status: AccountStatus;
  language: UserLanguage;
  roles: AppRole[];
  student_profile?: StudentConfig | null;
}

export interface StudentConfig {
  student_id: string | null;
  programs: StudentProgram[];
  module_ids: string[];
  enrollment_date: string | null;
  status: string;
  teacher_user_id: string | null;
}

export interface StudentProgram {
  id?: string;
  program_id: string;
  level_id: string | null;
  order_index: number;
}

export interface StudentPayload {
  programs: Array<{
    programId?: string;
    levelId?: string | null;
    orderIndex: number;
  }>;
  moduleIds?: string[];
  enrollmentDate?: string | null;
  status?: string;
  teacher_user_id?: string | null;
}

export interface CreateUserPayload {
  user: {
    email: string;
    password: string;
    user_name: string;
    display_name: string;
    language?: UserLanguage;
  };
  roles: AppRole[];
  student?: StudentPayload;
}

export interface UpdateUserPayload {
  user: {
    email?: string;
    password?: string;
    user_name: string;
    display_name: string;
    account_status: AccountStatus;
    language?: UserLanguage;
  };
  roles: AppRole[];
  student?: StudentPayload;
}

function normalizeUser(input: Partial<ManagedUser> & { id: string; email?: string | null }) {
  return {
    id: input.id,
    email: input.email ?? "",
    user_name: input.user_name ?? "",
    display_name: input.display_name ?? "",
    account_status: (input.account_status ?? "active") as AccountStatus,
    language: (input.language ?? "id") as UserLanguage,
    roles: Array.isArray(input.roles) ? input.roles : [],
    student_profile: input.student_profile ?? null,
  } satisfies ManagedUser;
}

export const userManagementService = {
  async listUsers() {
    const response = await apiGet<ManagedUser[]>("/users");

    if (!response.success || !response.data) {
      return response;
    }

    return {
      ...response,
      data: response.data.map(normalizeUser),
    };
  },

  async createUser(payload: CreateUserPayload) {
    const response = await apiPost<ManagedUser>("/users", payload);

    if (!response.success || !response.data) {
      return response;
    }

    return {
      ...response,
      data: normalizeUser(response.data),
    };
  },

  async updateUser(id: string, payload: UpdateUserPayload) {
    const response = await apiPut<ManagedUser>(`/users/${id}`, payload);

    if (!response.success || !response.data) {
      return response;
    }

    return {
      ...response,
      data: normalizeUser(response.data),
    };
  },

  async getUserRoles(id: string) {
    return apiGet<AppRole[]>(`/users/${id}/roles`);
  },

  async getUser(id: string) {
    const response = await apiGet<ManagedUser>(`/users/${id}`);

    if (!response.success || !response.data) {
      return response;
    }

    return {
      ...response,
      data: normalizeUser(response.data),
    };
  },

  async assignRoles(id: string, roles: AppRole[]) {
    return apiPost<AppRole[]>(`/users/${id}/roles`, { roles });
  },

  async getStudentConfig(id: string) {
    return apiGet<StudentConfig>(`/users/${id}/student-config`);
  },

  async updateStudentConfig(id: string, payload: StudentPayload) {
    return apiPatch<StudentConfig>(`/users/${id}/student-config`, payload);
  },

  async deleteUser(id: string) {
    return apiDelete<{ id: string }>(`/users/${id}`);
  },
};
