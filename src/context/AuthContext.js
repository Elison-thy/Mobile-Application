import { createContext, useContext, useEffect, useState } from "react";
import * as authApi from "../api/auth";
import { STORAGE_KEYS } from "../utils/constants";
import { getData, removeData, storeData } from "../utils/storage";

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const t = await getData(STORAGE_KEYS.TOKEN);
      const u = await getData(STORAGE_KEYS.USER);
      if (t && u) {
        setToken(t);
        setUser(u);
      }
      setLoading(false);
    })();
  }, []);

  const login = async (email, password, role) => {
    const res = await authApi.login(email, password, role);
    if (!res.ok) throw new Error(res.error || "Login failed");
    await storeData(STORAGE_KEYS.TOKEN, res.data.token);
    await storeData(STORAGE_KEYS.USER, res.data.user);
    setToken(res.data.token);
    setUser(res.data.user);
    return res.data.user;
  };

  const register = async (role, data) => {
    const res = await authApi.register(role, data);
    if (!res.ok) throw new Error(res.error || "Registration failed");
    const user = res.data.user;
    const token = res.data.token;
    await storeData(STORAGE_KEYS.TOKEN, token);
    await storeData(STORAGE_KEYS.USER, user);
    setToken(token);
    setUser(user);
    return user;
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {}
    await removeData(STORAGE_KEYS.TOKEN);
    await removeData(STORAGE_KEYS.USER);
    setToken(null);
    setUser(null);
  };

  const refreshUser = async () => {
    try {
      const res = await authApi.me();
      if (res.ok && res.data?.user) {
        setUser(res.data.user);
        await storeData(STORAGE_KEYS.USER, res.data.user);
      }
    } catch {}
  };

  return (
    <AuthContext.Provider
      value={{ user, token, loading, login, register, logout, refreshUser }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
