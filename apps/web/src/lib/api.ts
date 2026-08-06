import { telegram } from "./telegram";

const baseUrl = (import.meta.env.VITE_API_URL ?? "/v1").replace(/\/+$/, "");

export async function api<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  const initData = telegram.app?.initData;
  if (initData) headers.set("X-Telegram-Init-Data", initData);
  else if (import.meta.env.VITE_MOCK === "1") headers.set("X-Mock-User", "1");

  const normalizedPath = `/${path.replace(/^\/+/, "")}`;
  const response = await fetch(`${baseUrl}${normalizedPath}`, {
    ...options,
    headers,
    credentials: "include",
  });
  if (!response.ok) {
    const error = new Error(`Request failed: ${response.status}`) as Error & { status: number; body?: unknown };
    error.status = response.status;
    try {
      error.body = await response.json();
    } catch {
      /* ignore */
    }
    throw error;
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

export async function withDemo<T>(request: () => Promise<T>, demo: T): Promise<T> {
  try {
    return await request();
  } catch {
    return demo;
  }
}
