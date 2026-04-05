type ApiResponse<T> = {
  success: boolean;
  data: T | null;
  error: string | null;
  count?: number | null;
};

const SESSION_STORAGE_KEY = "qnote_auth_session";

type StoredSession = {
  session?: {
    access_token?: string | null;
  } | null;
};

function isPrivateIpv4Host(hostname: string) {
  if (!/^\d{1,3}(?:\.\d{1,3}){3}$/.test(hostname)) {
    return false;
  }

  const [first, second] = hostname.split(".").map((segment) => Number(segment));

  return (
    first === 10 ||
    first === 127 ||
    (first === 172 && second >= 16 && second <= 31) ||
    (first === 192 && second === 168)
  );
}

function shouldUseLocalBackend(hostname: string) {
  return (
    hostname === "localhost" ||
    hostname.endsWith(".local") ||
    hostname.endsWith(".lan") ||
    isPrivateIpv4Host(hostname)
  );
}

function resolveApiBaseUrl() {
  const configuredBaseUrl = import.meta.env.VITE_API_URL;
  if (configuredBaseUrl) {
    return configuredBaseUrl;
  }

  if (typeof window !== "undefined") {
    const { hostname, port, protocol } = window.location;
    const isLocalHost = shouldUseLocalBackend(hostname);

    // When the frontend is served from Vite preview or another static server,
    // there is no dev proxy. Default to the local backend in that case.
    if (isLocalHost && port !== "3000") {
      return `${protocol}//${hostname}:3000/api`;
    }
  }

  return "/api";
}

const API_BASE_URL = resolveApiBaseUrl();

function getStoredAccessToken() {
  if (typeof window === "undefined") {
    return null;
  }

  const raw = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    const parsed = JSON.parse(raw) as StoredSession;
    return parsed.session?.access_token ?? null;
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {},
): Promise<ApiResponse<T>> {
  try {
    const requestUrl = `${API_BASE_URL}${path}`;
    const accessToken = getStoredAccessToken();
    const headers = new Headers(options.headers || {});

    if (!headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }

    if (accessToken && !headers.has("Authorization")) {
      headers.set("Authorization", `Bearer ${accessToken}`);
    }

    const response = await fetch(requestUrl, {
      headers,
      ...options,
    });

    let payload: ApiResponse<T> | null = null;

    try {
      payload = (await response.json()) as ApiResponse<T>;
    } catch {
      const contentType = response.headers.get("content-type") || "";

      return {
        success: false,
        data: null,
        error: contentType.includes("text/html")
          ? `The API request for ${path} returned HTML instead of JSON. Check that the backend is running and VITE_API_URL points to the backend API.`
          : `Invalid response from API for ${path}.`,
        count: null,
      };
    }

    if (!response.ok) {
      return {
        success: false,
        data: null,
        error: payload.error || `Request failed with status ${response.status}`,
        count: payload.count ?? null,
      };
    }

    return payload;
  } catch (error) {
    return {
      success: false,
      data: null,
      error:
        error instanceof Error
          ? `${error.message}. Check that the backend is running and reachable at ${API_BASE_URL}.`
          : `Unable to reach the API server at ${API_BASE_URL}.`,
      count: null,
    };
  }
}

export async function apiGet<T>(path: string): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { method: "GET" });
}

export async function apiPost<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "POST",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function apiPatch<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "PATCH",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function apiPut<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "PUT",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export async function apiDelete<T>(path: string, body?: unknown): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, {
    method: "DELETE",
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}
