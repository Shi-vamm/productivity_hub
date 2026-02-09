"use client";
import { useEffect } from "react";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import AuthGuard, { AuthContextProvider } from "@/components/AuthGuard";
import { logActivity } from "@/components/ActivityFeed";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Log initial app load activity
    const hasLogged = sessionStorage.getItem("promo:initial-log");
    if (!hasLogged) {
      logActivity({
        type: "system",
        action: "App Started",
        description: "Welcome to Productivity Hub! Start tracking your tasks and time.",
        icon: "🚀",
        details: {
          what: "Application launch",
          why: "User opened the productivity app",
          when: new Date().toLocaleString(),
          who: "System",
        },
      });
      sessionStorage.setItem("promo:initial-log", "true");
    }
  }, []);

  return (
    <AuthContextProvider>
      <div className="flex min-h-screen flex-col bg-gradient-to-br from-zinc-50 via-white to-zinc-50 font-sans dark:from-zinc-950 dark:via-zinc-900 dark:to-zinc-950">
        <Header />
        <main className="flex-1 mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-5xl">
            <AuthGuard>{children}</AuthGuard>
          </div>
        </main>
        <Footer />
      </div>
    </AuthContextProvider>
  );
}

