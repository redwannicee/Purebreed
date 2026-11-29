"use client";

import { createContext, useContext, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { api } from "@/lib/api";

const AuthContext = createContext(null);

// Only the admin ever signs in (customers use the site as guests). The session is an HttpOnly
// cookie set by /api/admin/login, so we only ask the server "who am I?" — and only on /admin pages,
// so ordinary shoppers never trigger an extra request.
export function AuthProvider({ children }) {
  const pathname = usePathname();
  const inAdmin = pathname.startsWith("/admin");
  const [user, setUser] = useState(null);
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    if (!inAdmin || checked) return;
    api("/api/admin/me")
      .then((d) => setUser(d.user))
      .catch(() => setUser(null))
      .finally(() => setChecked(true));
  }, [inAdmin, checked]);

  const loading = inAdmin && !checked;

  async function login(email, password) {
    const d = await api("/api/admin/login", { method: "POST", body: { email, password } });
    setUser(d.user);
    setChecked(true);
  }

  async function logout() {
    try {
      await api("/api/admin/logout", { method: "POST", body: {} });
    } catch {
      // cookie will expire on its own
    }
    setUser(null);
  }

  return <AuthContext.Provider value={{ user, loading, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used inside <AuthProvider>");
  return ctx;
}
