const API_BASE = '/api';

export class HttpError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

export async function httpClient<T>(
  path: string,
  options?: RequestInit
): Promise<T> {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...options?.headers,
    },
    ...options,
  });

  if (!response.ok) {
    const error = await response.json().catch(() => ({}));
    throw new HttpError(response.status, error.message || response.statusText);
  }

  return response.json() as Promise<T>;
}
