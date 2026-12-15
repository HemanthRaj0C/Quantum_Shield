/** Small helpers shared by the dashboard pages. Flask is reached through /api, the proxy directly. */

export async function getJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, options);
  const data = await res.json().catch(() => null);
  if (!res.ok || data === null) {
    throw new Error(data?.error ?? `The server did not answer properly (HTTP ${res.status}).`);
  }
  return data as T;
}

export const postJson = <T,>(url: string, body: unknown) =>
  getJson<T>(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });

export const proxyUrl = () =>
  process.env.NEXT_PUBLIC_PROXY_URL ?? `${window.location.protocol}//${window.location.hostname}:8443`;
