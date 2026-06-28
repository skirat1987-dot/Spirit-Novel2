import React, { createContext, useContext, useEffect, useState, useMemo, useCallback } from "react";
import api from "../lib/api";

const AuthCtx = createContext(null);
export const useAuth = () => useContext(AuthCtx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(async () => {
    const t = localStorage.getItem("sn_token");
    if (!t) { setUser(null); setLoading(false); return; }
    try {
      const { data } = await api.get("/auth/me");
      setUser(data);
    } catch { localStorage.removeItem("sn_token"); setUser(null); }
    setLoading(false);
  }, []);

  useEffect(() => { refresh(); }, [refresh]);

  const login = useCallback(async (email, password) => {
    const { data } = await api.post("/auth/login", { email, password });
    localStorage.setItem("sn_token", data.token);
    setUser(data.user);
    return data.user;
  }, []);
  const register = useCallback(async (email, password, display_name) => {
    const { data } = await api.post("/auth/register", { email, password, display_name });
    localStorage.setItem("sn_token", data.token);
    setUser(data.user);
    return data.user;
  }, []);
  const logout = useCallback(() => { localStorage.removeItem("sn_token"); setUser(null); }, []);

  const value = useMemo(() => ({ user, loading, login, register, logout, refresh, setUser }),
    [user, loading, login, register, logout, refresh]);

  return <AuthCtx.Provider value={value}>{children}</AuthCtx.Provider>;
}
