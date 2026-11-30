import type { ApiResponse } from './types';
import { cache } from 'react';

export const API_URL = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000').replace(
  /\/$/,
  '',
);

const TOKEN_KEY = 'primecare_admin_token';
const OPTIONAL_PUBLIC_REQUEST_TIMEOUT_MS = 8_000;

// apiRequest uses an AbortController for finite timeouts. Next.js does not
// memoize fetches that carry a signal, so memoize identical server public GETs
// at the React render-pass level to avoid duplicate layout/page/metadata hits.
const memoizedServerPublicGet = cache(async (path: string, timeoutMs?: number) =>
  apiRequest<unknown>(path, {
    token: null,
    credentials: 'omit',
    next: { revalidate: 60, tags: ['primecare-public-content'] },
    timeoutMs,
  }),
);

export class ApiError extends Error {
  status: number;
  details?: string[];

  constructor(message: string, status = 500, details?: string[]) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.details = details;
  }
}

export function getStoredToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function setStoredToken(token: string | null) {
  if (typeof window === 'undefined') return;
  if (token) window.localStorage.setItem(TOKEN_KEY, token);
  else window.localStorage.removeItem(TOKEN_KEY);
}

export function queryString(
  params: Record<string, string | number | boolean | undefined | null>,
): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue;
    search.set(key, String(value));
  }
  const result = search.toString();
  return result ? `?${result}` : '';
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  token?: string | null;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  cache?: RequestCache;
  next?: { revalidate?: number | false; tags?: string[] };
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_REQUEST_TIMEOUT_MS = 12_000;

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiResponse<T>> {
  const {
    method = 'GET',
    body,
    headers = {},
    credentials = 'include',
    cache,
    next,
    timeoutMs = DEFAULT_REQUEST_TIMEOUT_MS,
    signal,
  } = options;
  const token = options.token !== undefined ? options.token : getStoredToken();

  const finalHeaders: Record<string, string> = { ...headers };
  if (token) finalHeaders.Authorization = `Bearer ${token}`;

  let requestBody: BodyInit | undefined;
  if (body instanceof FormData) {
    requestBody = body;
  } else if (body !== undefined) {
    finalHeaders['Content-Type'] = 'application/json';
    requestBody = JSON.stringify(body);
  }

  const controller = new AbortController();
  let timedOut = false;
  const timeout = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const abortFromCaller = () => controller.abort(signal?.reason);
  if (signal?.aborted) abortFromCaller();
  else signal?.addEventListener('abort', abortFromCaller, { once: true });

  let response: Response;
  let text: string;
  try {
    const requestInit: RequestInit & {
      next?: { revalidate?: number | false; tags?: string[] };
    } = {
      method,
      headers: finalHeaders,
      body: requestBody,
      credentials,
      signal: controller.signal,
    };
    if (cache) requestInit.cache = cache;
    else if (!next) requestInit.cache = 'no-store';
    if (next) requestInit.next = next;

    response = await fetch(`${API_URL}${path}`, {
      ...requestInit,
    });
    text = await response.text();
  } catch (error) {
    if (timedOut) {
      throw new ApiError('The request timed out. Please try again.', 0);
    }
    if (signal?.aborted) throw error;
    throw new ApiError('Unable to reach the server. Check your connection and try again.', 0);
  } finally {
    clearTimeout(timeout);
    signal?.removeEventListener('abort', abortFromCaller);
  }

  let payload: unknown = null;
  let invalidJson = false;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      invalidJson = true;
    }
  }

  if (!response.ok) {
    const data = payload as { message?: string; details?: string[] } | null;
    if (response.status === 401 && typeof window !== 'undefined') {
      window.dispatchEvent(new Event('primecare:unauthorized'));
    }
    throw new ApiError(
      data?.message || 'The request could not be completed.',
      response.status,
      data?.details,
    );
  }

  if (
    invalidJson ||
    !payload ||
    typeof payload !== 'object' ||
    Array.isArray(payload) ||
    !('data' in payload)
  ) {
    throw new ApiError('The server returned an invalid response.', response.status);
  }
  const apiResponse = payload as { success?: boolean; message?: string };
  if (apiResponse.success === false) {
    throw new ApiError(
      apiResponse.message || 'The request could not be completed.',
      response.status,
    );
  }
  return payload as ApiResponse<T>;
}

export async function publicGet<T>(
  path: string,
  options: { timeoutMs?: number } = {},
): Promise<ApiResponse<T>> {
  if (typeof window !== 'undefined') {
    return apiRequest<T>(path, {
      token: null,
      cache: 'no-store',
      credentials: 'omit',
      timeoutMs: options.timeoutMs,
    });
  }
  return memoizedServerPublicGet(path, options.timeoutMs) as Promise<ApiResponse<T>>;
}

export async function publicData<T>(
  path: string,
  options: { timeoutMs?: number } = {},
): Promise<T> {
  const response = await publicGet<T>(path, options);
  if (response.data === undefined || response.data === null) {
    throw new ApiError('The server did not return the requested content.', 502);
  }
  return response.data;
}

export async function publicResponseOrNull<T>(path: string): Promise<ApiResponse<T> | null> {
  const endpoint = path.split('?', 1)[0];
  try {
    return await publicGet<T>(path, {
      timeoutMs: OPTIONAL_PUBLIC_REQUEST_TIMEOUT_MS,
    });
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    console.error(`Optional public API request failed (status ${error.status}): ${endpoint}`);
    return null;
  }
}

export async function publicDataOrNull<T>(path: string): Promise<T | null> {
  const response = await publicResponseOrNull<T>(path);
  if (!response) return null;
  if (response.data === undefined || response.data === null) {
    console.error(`Optional public API response contained no data: ${path.split('?', 1)[0]}`);
    return null;
  }
  return response.data;
}

export async function adminGet<T>(path: string): Promise<ApiResponse<T>> {
  return apiRequest<T>(path);
}

export async function adminSend<T>(
  path: string,
  method: string,
  body?: unknown,
): Promise<ApiResponse<T>> {
  const response = await apiRequest<T>(path, { method, body });
  const publicContentMutation =
    method !== 'GET' &&
    /^\/api\/v1\/admin\/(doctors|departments|tests|test-categories|services|pages|gallery|faqs|testimonials|homepage|settings|translations)(\/|$)/.test(
      path,
    );

  if (publicContentMutation && typeof window !== 'undefined') {
    const token = getStoredToken();
    void fetch('/api/revalidate', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((revalidation) => {
        if (!revalidation.ok) {
          window.dispatchEvent(new Event('primecare:cache-invalidation-failed'));
        }
      })
      .catch(() => {
        window.dispatchEvent(new Event('primecare:cache-invalidation-failed'));
      });
  }

  return response;
}

export async function uploadImage(
  file: File,
  folder: string,
): Promise<{
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
  bytes?: number;
  originalFilename?: string;
  resourceType?: 'image';
}> {
  const form = new FormData();
  form.append('image', file);
  form.append('folder', folder);
  const response = await apiRequest<{
    url: string;
    publicId: string;
    width?: number;
    height?: number;
    format?: string;
    bytes?: number;
    originalFilename?: string;
    resourceType?: 'image';
  }>('/api/v1/admin/uploads/image', { method: 'POST', body: form, timeoutMs: 60_000 });
  return response.data;
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Something went wrong.';
}

export function errorDetails(error: unknown): string[] {
  if (error instanceof ApiError && error.details?.length) return error.details;
  return [];
}
