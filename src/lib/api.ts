import type { ApiResponse } from "./types";

export const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/$/, "");

const TOKEN_KEY = "primecare_admin_token";

export class ApiError extends Error {
  status: number;
  details?: string[];

  constructor(message: string, status = 500, details?: string[]) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export function queryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : "";
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  cache?: RequestCache;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const { method = "GET", body, headers = {}, cache } = options;
  const token =
    options.token !== undefined ? options.token : getStoredToken();

  const finalHeaders: Record<string, string> = { ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let requestBody: BodyInit | undefined;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    finalHeaders["Content-Type"] = "application/json";
    requestBody = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      method,
      headers: finalHeaders,
      body: requestBody,
      credentials: "include",
      cache: cache ?? "no-store",
    });
  } catch {
    throw new ApiError(
      "Unable to reach the server. Check your connection and try again.",
      0,
    );
  }

  let payload: unknown = null;
  const text = await response.text();
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = null;
    }
  }

  if (!response.ok) {
    const data = payload as
      | { message?: string; details?: string[] }
      | null;
    if (response.status === 401 && typeof window !== "undefined") {
      window.dispatchEvent(new Event("primecare:unauthorized"));
    }
    throw new ApiError(
      data?.message || "The request could not be completed.",
      response.status,
      data?.details,
    );
  }

  return (payload ?? {
    success: true,
    message: "OK",
    data: null,
  }) as ApiResponse<T>;
}

export async function publicGet<T>(path: string): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { token: null, cache: "no-store" });
}

export async function adminGet<T>(path: string): Promise<ApiResponse<T>> {
  return apiRequest<T>(path);
}

export async function adminSend<T>(
  path: string,
  method: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  return apiRequest<T>(path, { method, body });
}

export async function uploadImage(
  file: File,
  folder: string,
): Promise<{ url: string; publicId: string }> {
  const form = new FormData();
  form.append("image", file);
  form.append("folder", folder);
  const response = await apiRequest<{ url: string; publicId: string }>(
    "/api/v1/admin/uploads/image",
    { method: "POST", body: form },
  );
  return response.data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return "Something went wrong.";
}

export function errorDetails(error: unknown): string[] {
  if (error instanceof ApiError && error.details?.length) return error.details;
  return [];
}
