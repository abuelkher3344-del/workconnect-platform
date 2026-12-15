export class ApiError extends Error {
  status: number;
  fieldErrors?: Record<string, string>;
  isNetworkError: boolean;

  constructor(
    message: string,
    options?: {
      status?: number;
      fieldErrors?: Record<string, string>;
      isNetworkError?: boolean;
    }
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = options?.status ?? 500;
    this.fieldErrors = options?.fieldErrors;
    this.isNetworkError = Boolean(options?.isNetworkError);
  }
}

const TOKEN_STORAGE_KEY = 'workconnect_auth_token_v1';

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    } else {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function getApiBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL?.trim();
  if (configured) return configured.replace(/\/+$/, '');
  return '/api';
}

export async function apiRequest<T>(
  path: string,
  options?: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    body?: unknown;
    auth?: boolean;
    timeoutMs?: number;
  }
): Promise<T> {
  const method = options?.method ?? 'GET';
  const url = `${getApiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;
  const headers: Record<string, string> = {};

  if (options?.body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (options?.auth !== false) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options?.timeoutMs ?? 9000);

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: options?.body !== undefined ? JSON.stringify(options.body) : undefined,
      signal: controller.signal,
    });
    clearTimeout(timer);

    const contentType = response.headers.get('content-type') ?? '';
    const data = contentType.includes('application/json')
      ? ((await response.json()) as Record<string, unknown>)
      : {};

    if (!response.ok) {
      const msg =
        typeof data.error === 'string' && data.error
          ? data.error
          : `تعذر إتمام الطلب (رمز الحالة ${response.status}).`;
      const fieldErrors =
        data.errors && typeof data.errors === 'object'
          ? (data.errors as Record<string, string>)
          : undefined;
      throw new ApiError(msg, { status: response.status, fieldErrors });
    }

    return data as T;
  } catch (err) {
    clearTimeout(timer);
    if (err instanceof ApiError) throw err;
    throw new ApiError(
      'تعذر الاتصال بخادم المنصة. تحقق من اتصال الإنترنت أو تشغيل الخادم الخلفي.',
      { status: 0, isNetworkError: true }
    );
  }
}
