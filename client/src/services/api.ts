import { API_BASE_URL } from '@/lib/constants';

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function handleResponse<T>(response: Response): Promise<T> {
  const contentType = response.headers.get('content-type');
  const isJson = contentType?.includes('application/json');
  const data = isJson ? await response.json() : await response.text();

  if (!response.ok) {
    let message = '';
    if (isJson && typeof data === 'object' && data !== null) {
      const errObj = data as Record<string, unknown>;
      message = (errObj.message || errObj.error) as string;
    } else if (typeof data === 'string' && data.length > 0 && data.length < 200) {
      message = data;
    }

    if (!message) {
      message = response.statusText || `Server returned error (${response.status})`;
    }

    throw new ApiError(message, response.status, data);
  }

  return data as T;
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = localStorage.getItem('accessToken');

  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...options.headers,
  };

  if (token) {
    (headers as Record<string, string>)['Authorization'] = `Bearer ${token}`;
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
    credentials: 'include',
  });

  return handleResponse<T>(response);
}

export const api = {
  get: <T>(endpoint: string) => request<T>(endpoint, { method: 'GET' }),
  post: <T>(endpoint: string, body: unknown) => request<T>(endpoint, {
    method: 'POST',
    body: JSON.stringify(body),
  }),
  patch: <T>(endpoint: string, body: unknown) => request<T>(endpoint, {
    method: 'PATCH',
    body: JSON.stringify(body),
  }),
  put: <T>(endpoint: string, body: unknown) => request<T>(endpoint, {
    method: 'PUT',
    body: JSON.stringify(body),
  }),
  delete: <T>(endpoint: string) => request<T>(endpoint, { method: 'DELETE' }),
};

export { ApiError };

export async function uploadFile(
  endpoint: string,
  file: File,
  metadata?: Record<string, string>
): Promise<{ url: string; publicId: string }> {
  const token = localStorage.getItem('accessToken');

  const formData = new FormData();
  formData.append('file', file);
  if (metadata) {
    Object.entries(metadata).forEach(([key, value]) => {
      formData.append(key, value);
    });
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: formData,
    credentials: 'include',
  });

  return handleResponse(response);
}