import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { api, loadToken, saveToken, setUnauthorizedHandler } from "./api";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const logout = useCallback(async () => {
    await saveToken(null);
    try { await SecureStore.deleteItemAsync("rm_user"); } catch {}
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(logout);
    (async () => {
      const t = await loadToken();
      if (t) {
        try { const u = await SecureStore.getItemAsync("rm_user"); if (u) setUser(JSON.parse(u)); } catch {}
      }
      setReady(true);
    })();
  }, [logout]);

  const save = async (u, token) => {
    if (token) await saveToken(token);
    try { await SecureStore.setItemAsync("rm_user", JSON.stringify(u)); } catch {}
    setUser(u);
  };
  const login = async (mobile, password) => {
    const r = await api("/auth/login", { method: "POST", body: { mobile, password } });
    await save(r.user, r.token);
  };
  const register = async (data) => {
    const r = await api("/auth/register", { method: "POST", body: data });
    await save(r.user, r.token);
  };
  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
