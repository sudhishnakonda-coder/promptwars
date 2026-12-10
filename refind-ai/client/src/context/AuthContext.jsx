import { createContext, useCallback, useContext, useEffect, useState } from "react";
import api from "../services/api";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState(0);

  const refreshUnreadCount = useCallback(async () => {
    const token = localStorage.getItem("refind_token");
    if (!token) {
      setUnreadCount(0);
      return;
    }
    try {
      const res = await api.get("/notifications");
      setUnreadCount(res.data.unreadCount || 0);
    } catch {
      // Ignore silent polling errors
    }
  }, []);

  useEffect(() => {
    const token = localStorage.getItem("refind_token");
    if (!token) {
      setLoading(false);
      return;
    }

    api
      .get("/auth/me")
      .then((res) => {
        setUser(res.data.user);
        refreshUnreadCount();
      })
      .catch(() => {
        localStorage.removeItem("refind_token");
        setUser(null);
      })
      .finally(() => setLoading(false));
  }, [refreshUnreadCount]);

  const login = async (email, password) => {
    const res = await api.post("/auth/login", { email, password });
    localStorage.setItem("refind_token", res.data.token);
    setUser(res.data.user);
    await refreshUnreadCount();
    return res.data.user;
  };

  const register = async (name, email, password) => {
    const res = await api.post("/auth/register", { name, email, password });
    localStorage.setItem("refind_token", res.data.token);
    setUser(res.data.user);
    setUnreadCount(0);
    return res.data.user;
  };

  const logout = () => {
    localStorage.removeItem("refind_token");
    setUser(null);
    setUnreadCount(0);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        unreadCount,
        refreshUnreadCount,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth must be used within AuthProvider");
  return ctx;
}

