// API client for ACPS backend (https://acps.onrender.com/api/v1)
// All calls are client-side; JWT is stored in localStorage.

export const API_BASE = "https://acps.onrender.com/api/v1";

const ACCESS_KEY = "acps.access";
const REFRESH_KEY = "acps.refresh";
const USER_KEY = "acps.user";

export type Role =
  | "APPLICANT"
  | "REVIEW_OFFICER"
  | "REVIEWER"
  | "SENIOR_OFFICER"
  | "INSPECTOR"
  | "ADMIN";

export interface AuthUser {
  user_id?: string | number;
  id?: string | number;
  email?: string;
  full_name?: string;
  role: Role;
  [k: string]: unknown;
}

const isBrowser = () => typeof window !== "undefined";

export const tokenStore = {
  getAccess: () => (isBrowser() ? localStorage.getItem(ACCESS_KEY) : null),
  getRefresh: () => (isBrowser() ? localStorage.getItem(REFRESH_KEY) : null),
  getUser: (): AuthUser | null => {
    if (!isBrowser()) return null;
    const raw = localStorage.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as AuthUser) : null;
  },
  set(access: string, refresh: string | null, user: AuthUser | null) {
    if (!isBrowser()) return;
    localStorage.setItem(ACCESS_KEY, access);
    if (refresh) localStorage.setItem(REFRESH_KEY, refresh);
    if (user) localStorage.setItem(USER_KEY, JSON.stringify(user));
  },
  setAccess(access: string) {
    if (!isBrowser()) return;
    localStorage.setItem(ACCESS_KEY, access);
  },
  clear() {
    if (!isBrowser()) return;
    localStorage.removeItem(ACCESS_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

export class ApiError extends Error {
  status: number;
  data: unknown;
  constructor(status: number, message: string, data: unknown) {
    super(message);
    this.status = status;
    this.data = data;
  }
}

function buildMessage(data: unknown, fallback: string): string {
  if (!data) return fallback;
  if (typeof data === "string") return data;
  if (typeof data === "object") {
    const d = data as Record<string, unknown>;
    if (typeof d.detail === "string") return d.detail;
    if (typeof d.message === "string") return d.message;
    const parts: string[] = [];
    for (const [k, v] of Object.entries(d)) {
      if (Array.isArray(v)) parts.push(`${k}: ${v.join(", ")}`);
      else if (typeof v === "string") parts.push(`${k}: ${v}`);
    }
    if (parts.length) return parts.join(" \u2022 ");
  }
  return fallback;
}

async function refreshAccessToken(): Promise<string | null> {
  const refresh = tokenStore.getRefresh();
  if (!refresh) return null;
  try {
    const res = await fetch(`${API_BASE}/auth/refresh/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refresh }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { access?: string; access_token?: string };
    const access = data.access ?? data.access_token;
    if (access) {
      tokenStore.setAccess(access);
      return access;
    }
  } catch {
    /* ignore */
  }
  return null;
}

export interface RequestOpts {
  method?: string;
  body?: unknown;
  formData?: FormData;
  query?: Record<string, string | number | boolean | undefined | null>;
  auth?: boolean; // default true
  raw?: boolean; // return raw Response (for blobs/PDFs)
}

export async function api<T = unknown>(path: string, opts: RequestOpts = {}): Promise<T> {
  const { method = "GET", body, formData, query, auth = true, raw } = opts;

  let url = path.startsWith("http") ? path : `${API_BASE}${path.startsWith("/") ? path : `/${path}`}`;
  if (query) {
    const qs = new URLSearchParams();
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null && v !== "") qs.append(k, String(v));
    }
    const s = qs.toString();
    if (s) url += `${url.includes("?") ? "&" : "?"}${s}`;
  }

  const headers: Record<string, string> = {};
  if (auth) {
    const t = tokenStore.getAccess();
    if (t) headers.Authorization = `Bearer ${t}`;
  }
  if (formData) {
    // browser sets multipart boundary
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const send = async (): Promise<Response> =>
    fetch(url, {
      method,
      headers,
      body: formData ?? (body !== undefined ? JSON.stringify(body) : undefined),
    });

  let res = await send();
  if (res.status === 401 && auth) {
    const newAccess = await refreshAccessToken();
    if (newAccess) {
      headers.Authorization = `Bearer ${newAccess}`;
      res = await send();
    }
  }

  if (raw) return res as unknown as T;

  if (!res.ok) {
    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      try {
        data = await res.text();
      } catch {
        /* ignore */
      }
    }
    throw new ApiError(res.status, buildMessage(data, `Request failed (${res.status})`), data);
  }

  if (res.status === 204) return undefined as T;
  const ct = res.headers.get("content-type") ?? "";
  if (ct.includes("application/json")) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

// ---------- Endpoints ----------

export interface LoginResponse {
  access?: string;
  refresh?: string;
  access_token?: string;
  refresh_token?: string;
  user?: AuthUser;
  role?: Role;
  user_id?: string | number;
}

export const auth = {
  async login(email: string, password: string) {
    const data = await api<LoginResponse>("/auth/login/", {
      method: "POST",
      body: { email, password },
      auth: false,
    });
    const access = data.access ?? data.access_token ?? "";
    const refresh = data.refresh ?? data.refresh_token ?? "";
    const user: AuthUser = data.user ?? {
      user_id: data.user_id,
      email,
      role: (data.role ?? "APPLICANT") as Role,
    };
    tokenStore.set(access, refresh, user);
    return { access, refresh, user };
  },
  async register(payload: {
    full_name: string;
    email: string;
    phone?: string;
    password: string;
    role?: Role;
  }) {
    return api("/auth/register/", { method: "POST", body: payload, auth: false });
  },
  async forgotPassword(email: string) {
    return api("/auth/forgot-password/", { method: "POST", body: { email }, auth: false });
  },
  logout() {
    tokenStore.clear();
  },
};

export const users = {
  me: () => api<AuthUser>("/users/me/"),
  updateMe: (body: Partial<AuthUser>) => api<AuthUser>("/users/me/", { method: "PUT", body }),
  myDocuments: () => api<unknown[]>("/users/me/documents/"),
  uploadMyDocument: (formData: FormData) =>
    api("/users/me/documents/", { method: "POST", formData }),
  list: (q?: Record<string, string | number | undefined>) =>
    api<unknown>("/users/", { query: q }),
  create: (body: Record<string, unknown>) => api("/users/", { method: "POST", body }),
  deactivate: (id: string | number) =>
    api(`/users/${id}/deactivate/`, { method: "PUT" }),
};

export const applications = {
  list: (q?: Record<string, string | number | undefined>) =>
    api<unknown>("/applications/", { query: q }),
  get: (id: string | number) => api<unknown>(`/applications/${id}/`),
  create: (body: Record<string, unknown>) => api("/applications/", { method: "POST", body }),
  update: (id: string | number, body: Record<string, unknown>) =>
    api(`/applications/${id}/`, { method: "PUT", body }),
  uploadDocument: (id: string | number, formData: FormData) =>
    api(`/applications/${id}/documents/`, { method: "POST", formData }),
  submit: (id: string | number) =>
    api(`/applications/${id}/submit/`, { method: "POST" }),
  fee: (id: string | number) => api<unknown>(`/applications/${id}/fee/`),
  timeline: (id: string | number) => api<unknown>(`/applications/${id}/timeline/`),
  comment: (id: string | number, body: Record<string, unknown>) =>
    api(`/applications/${id}/comments/`, { method: "POST", body }),
  resolveComment: (id: string | number, cid: string | number) =>
    api(`/applications/${id}/comments/${cid}/resolve/`, { method: "PUT" }),
  reviewDecision: (id: string | number, body: Record<string, unknown>) =>
    api(`/applications/${id}/review-decision/`, { method: "POST", body }),
  issueConsent: (id: string | number) =>
    api(`/applications/${id}/issue-consent/`, { method: "POST" }),
  issuePermit: (id: string | number) =>
    api(`/applications/${id}/issue-permit/`, { method: "POST" }),
  rejectFinal: (id: string | number, body: Record<string, unknown>) =>
    api(`/applications/${id}/reject-final/`, { method: "POST", body }),
};

export const payments = {
  pay: (invoiceId: string | number) =>
    api(`/payments/invoices/${invoiceId}/pay/`, { method: "POST" }),
  receipt: (receiptId: string | number) =>
    api<Response>(`/payments/receipts/${receiptId}/`, { raw: true }),
};

export const reviews = {
  myQueue: () => api<unknown>("/reviews/my-queue/"),
};

export const approvals = {
  queue: () => api<unknown>("/approvals/queue/"),
};

export const verify = {
  permit: (number: string) => api<unknown>(`/verify/${number}/`, { auth: false, raw: true }),
};

export const admin = {
  stats: () => api<unknown>("/admin/stats/"),
  auditLog: (q?: Record<string, string | number | undefined>) =>
    api<unknown>("/admin/audit-log/", { query: q }),
  updateFeeSchedule: (body: Record<string, unknown>) =>
    api("/admin/config/fee-schedule/", { method: "PUT", body }),
  updateSlaThresholds: (body: Record<string, unknown>) =>
    api("/admin/config/sla-thresholds/", { method: "PUT", body }),
  exportReport: () => api<Response>("/admin/reports/export/", { raw: true }),
};

// Helpers to coerce API response to array regardless of pagination shape
export function toArray<T = unknown>(v: unknown): T[] {
  if (Array.isArray(v)) return v as T[];
  if (v && typeof v === "object") {
    const o = v as Record<string, unknown>;
    if (Array.isArray(o.results)) return o.results as T[];
    if (Array.isArray(o.data)) return o.data as T[];
    if (Array.isArray(o.items)) return o.items as T[];
  }
  return [];
}
