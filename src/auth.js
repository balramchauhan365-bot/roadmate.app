import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import * as SecureStore from "expo-secure-store";
import { api, loadToken, saveToken, setUnauthorizedHandler } from "./api";
import { enableExpoGoLocal, showLocalNotification, unregisterPush } from "./push";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  const loggingOut = useRef(false);
  const logout = useCallback(async () => {
    if (loggingOut.current) return;
    loggingOut.current = true;
    // stop phone notifications for this account (never wait more than 3 seconds)
    await Promise.race([unregisterPush(), new Promise((r) => setTimeout(r, 3000))]);
    await saveToken(null);
    try { await SecureStore.deleteItemAsync("rm_user"); } catch {}
    setUser(null);
    loggingOut.current = false;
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
    // Expo Go (iPhone): show a phone notification right after login. The real app gets this from the server.
    enableExpoGoLocal().then((ok) => ok && showLocalNotification({ title: "Login ho gaya", message: `${r.user?.first_name || "Hello"}, Roadmate me aapka swagat hai.` })).catch(() => {});
  };
  const register = async (data) => {
    const r = await api("/auth/register", { method: "POST", body: data });
    await save(r.user, r.token);
  };
  return <Ctx.Provider value={{ user, ready, login, register, logout }}>{children}</Ctx.Provider>;
}
