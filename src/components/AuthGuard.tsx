"use client";
import { useEffect, useState, createContext, useContext } from "react";
import { useRouter } from "next/navigation";
import Auth from "./Auth";

interface AuthContextType {
  token: string | null;
  user: { id: string; username: string } | null;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType>({
  token: null,
  user: null,
  logout: () => {},
});

export const useAuth = () => useContext(AuthContext);

// Separate provider component that manages auth state
export function AuthContextProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  useEffect(() => {
    const tokenLocal = localStorage.getItem("promo:token");
    if (tokenLocal) {
      setToken(tokenLocal);
      // Verify token and load user
      fetch(`${API}/api/me`, {
        headers: { Authorization: `Bearer ${tokenLocal}` },
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) {
            setUser(d);
          } else {
            localStorage.removeItem("promo:token");
            setToken(null);
          }
        })
        .catch(() => {
          localStorage.removeItem("promo:token");
          setToken(null);
        })
        .finally(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, []);

  function logout() {
    localStorage.removeItem("promo:token");
    setToken(null);
    setUser(null);
    router.push("/");
  }

  return (
    <AuthContext.Provider value={{ token, user, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const { token, user } = useAuth();
  const [loading, setLoading] = useState(true);
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  useEffect(() => {
    // Small delay to ensure auth state is loaded
    const timer = setTimeout(() => setLoading(false), 200);
    return () => clearTimeout(timer);
  }, [token, user]);

  function handleAuth(tokenStr: string, userObj: { id: string; username: string }) {
    // Store token and reload to refresh auth state
    localStorage.setItem("promo:token", tokenStr);
    window.location.reload();
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="text-zinc-600 dark:text-zinc-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!token || !user) {
    return (
      <div className="w-full space-y-8 animate-fade-in">
        <div className="flex min-h-[60vh] items-center justify-center p-4">
          <div className="w-full max-w-md space-y-6">
            <div className="text-center space-y-2">
              <h1 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 animate-fade-in">
                Welcome to Productivity Hub
              </h1>
              <p className="text-zinc-600 dark:text-zinc-400 animate-fade-in" style={{ animationDelay: "0.1s" }}>
                Please sign in to access your tasks, timer, and statistics
              </p>
            </div>
            <div className="animate-fade-in" style={{ animationDelay: "0.2s" }}>
              <Auth onAuth={handleAuth} />
            </div>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
