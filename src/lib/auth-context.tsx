import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { auth as authApi, tokenStore, type AuthUser, type Role } from "./api";

interface AuthCtx {
  user: AuthUser | null;
  ready: boolean;
  login: (email: string, password: string) => Promise<AuthUser>;
  logout: () => void;
  setUser: (u: AuthUser | null) => void;
}

const Ctx = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    setUserState(tokenStore.getUser());
    setReady(true);
  }, []);

  const login = async (email: string, password: string) => {
    const { user } = await authApi.login(email, password);
    setUserState(user);
    return user;
  };
  const logout = () => {
    authApi.logout();
    setUserState(null);
  };
  const setUser = (u: AuthUser | null) => {
    if (u) tokenStore.set(tokenStore.getAccess() ?? "", tokenStore.getRefresh(), u);
    setUserState(u);
  };

  return <Ctx.Provider value={{ user, ready, login, logout, setUser }}>{children}</Ctx.Provider>;
}

export function useAuth() {
  const ctx = useContext(Ctx);
  if (!ctx) throw new Error("useAuth must be used inside AuthProvider");
  return ctx;
}

export function normalizeRole(r: Role | string | undefined): Role {
  if (!r) return "APPLICANT";
  const v = String(r).toUpperCase();
  if (v === "REVIEWER") return "REVIEW_OFFICER";
  return v as Role;
}

export function roleLabel(r: Role | string | undefined) {
  switch (normalizeRole(r)) {
    case "APPLICANT": return "Applicant";
    case "REVIEW_OFFICER": return "Review Officer";
    case "SENIOR_OFFICER": return "Senior Officer";
    case "INSPECTOR": return "Inspector";
    case "ADMIN": return "Administrator";
    default: return String(r ?? "");
  }
}
