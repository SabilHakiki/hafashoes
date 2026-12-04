import { useEffect, useState } from "react";
import api, { setOnUnauthorized } from "../api";
import { AuthContext } from "./auth";

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);

  async function checkAuth() {
    const token = localStorage.getItem("token");

    if (!token) {
      setCurrentUser(null);
      setLoading(false);
      return null;
    }

    try {
      const response = await api.get("/me");
      setCurrentUser(response.data);
      return response.data;
    } catch {
      setCurrentUser(null);
      localStorage.removeItem("token");
      return null;
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    setOnUnauthorized(() => setCurrentUser(null));
    checkAuth();
  }, []);

  async function login(email, password) {
    const response = await api.post("/login", { email, password });

    localStorage.setItem("token", response.data.token);
    setCurrentUser(response.data.user);

    return response.data.user;
  }

  async function logout() {
    try {
      await api.post("/logout");
    } catch {
      // Logout server best-effort; token lokal tetap dihapus.
    }

    localStorage.removeItem("token");
    setCurrentUser(null);
  }

  return (
    <AuthContext.Provider
      value={{
        currentUser,
        loading,
        login,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}
