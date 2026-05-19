const BASE = process.env.EXPO_PUBLIC_BACKEND_URL || "";
const API = `${BASE}/api`;

async function req(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API}${path}`, {
    headers: { "Content-Type": "application/json", ...(opts.headers || {}) },
    ...opts,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`API ${res.status}: ${text}`);
  }
  return res.json();
}

export const api = {
  get: (p: string) => req(p),
  post: (p: string, body: any) => req(p, { method: "POST", body: JSON.stringify(body) }),
  patch: (p: string, body: any) => req(p, { method: "PATCH", body: JSON.stringify(body) }),
  del: (p: string) => req(p, { method: "DELETE" }),
  exportUrl: () => `${API}/export/excel`,
};

export const API_BASE = API;
