"use client";
import { useState } from "react";

export default function Auth({ onAuth }: { onAuth: (token: string, user: { id: string; username: string }) => void }) {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [isRegister, setIsRegister] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const url = `${API}/api/auth/${isRegister ? 'register' : 'login'}`;
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Request failed');
      localStorage.setItem('promo:token', data.token);
      onAuth(data.token, data.user);
    } catch (err: any) {
      setError(err.message || 'Error');
    }
  }

  return (
    <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg transition-all duration-300 hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
      <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
        {isRegister ? 'Register' : 'Login'} to Productivity Hub
      </h3>
      <form onSubmit={submit} className="space-y-4">
        <div className="space-y-2">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Username"
            className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 dark:focus:ring-indigo-800"
          />
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50 dark:focus:ring-indigo-800"
          />
        </div>
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-600 dark:bg-red-900/20 dark:text-red-400 animate-fade-in">
            {error}
          </div>
        )}
        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="flex-1 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-3 font-medium text-white shadow-lg transition-all duration-200 hover:scale-105 hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl"
          >
            {isRegister ? 'Register' : 'Login'}
          </button>
          <button
            type="button"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-3 text-sm font-medium text-zinc-700 transition-all hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            onClick={() => setIsRegister((r) => !r)}
          >
            {isRegister ? 'Switch to Login' : 'Switch to Register'}
          </button>
        </div>
      </form>
    </div>
  );
}
