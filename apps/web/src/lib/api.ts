export const API_BASE =
  typeof window !== "undefined" && process.env.NODE_ENV === "production"
    ? ""
    : process.env.NEXT_PUBLIC_API_URL || "";

function getCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie.match(new RegExp(`(^| )${name}=([^;]+)`));
  return match ? decodeURIComponent(match[2] ?? "") : null;
}

function emitColdStart(active: boolean) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("cs-cold-start", { detail: { active } }));
  }
}

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {},
  retryOnUnauthorized = true,
  retryColdStart = true
): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has("Content-Type") && options.body && !(options.body instanceof FormData)) {
    headers.set("Content-Type", "application/json");
  }

  const method = (options.method || "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = getCookie("cs_csrf");
    if (csrf) {
      headers.set("X-CSRF-Token", csrf);
    }
  }

  const slowTimer =
    typeof window !== "undefined"
      ? setTimeout(() => emitColdStart(true), 4000)
      : null;

  let res: Response;
  try {
    res = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
      credentials: "include",
    });
  } catch (err) {
    if (slowTimer) clearTimeout(slowTimer);
    if (retryColdStart) {
      emitColdStart(true);
      await new Promise((r) => setTimeout(r, 2500));
      return apiFetch<T>(path, options, retryOnUnauthorized, false);
    }
    emitColdStart(false);
    throw err;
  }

  if (slowTimer) clearTimeout(slowTimer);

  if ([502, 503, 504].includes(res.status) && retryColdStart) {
    emitColdStart(true);
    await new Promise((r) => setTimeout(r, 2500));
    return apiFetch<T>(path, options, retryOnUnauthorized, false);
  }

  emitColdStart(false);

  if (res.status === 401 && retryOnUnauthorized && !path.startsWith("/api/auth/")) {
    const refreshRes = await fetch(`${API_BASE}/api/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: getCookie("cs_csrf") ? { "X-CSRF-Token": getCookie("cs_csrf")! } : {},
    });
    if (refreshRes.ok) {
      return apiFetch<T>(path, options, false, retryColdStart);
    }
  }

  if (!res.ok) {
    let errCode = "REQUEST_FAILED";
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data?.error) {
        errCode = data.error.code || errCode;
        errMsg = data.error.message || errMsg;
      }
    } catch {
      // ignore non-JSON error body
    }
    throw new ApiError(res.status, errCode, errMsg);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return (await res.json()) as T;
  }
  return (await res.text()) as unknown as T;
}
