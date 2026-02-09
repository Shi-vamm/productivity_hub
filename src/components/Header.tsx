"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { logActivity } from "@/components/ActivityFeed";
import { useAuth } from "@/components/AuthGuard";
import {
  LayoutDashboard,
  CheckSquare,
  Timer,
  Activity,
  History,
  MessageCircle,
  Settings,
  Zap,
  LogOut,
} from "lucide-react";

const routes = [
  { path: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { path: "/tasks", label: "Tasks", icon: CheckSquare },
  { path: "/timer", label: "Timer", icon: Timer },
  { path: "/activity", label: "Activity", icon: Activity },
  { path: "/history", label: "History", icon: History },
  { path: "/chat", label: "Chat", icon: MessageCircle },
  { path: "/settings", label: "Settings", icon: Settings },
];

export default function Header() {
  const pathname = usePathname();
  const prevPathnameRef = { current: pathname };
  const { user, logout } = useAuth();

  useEffect(() => {
    // Log navigation activity
    if (prevPathnameRef.current && prevPathnameRef.current !== pathname) {
      const prevRoute = routes.find((r) => r.path === prevPathnameRef.current);
      const currentRoute = routes.find((r) => r.path === pathname);

      if (prevRoute && currentRoute) {
        logActivity({
          type: "system",
          action: "Navigation",
          description: `Switched from ${prevRoute.label} to ${currentRoute.label}`,
          icon: "🧭",
          details: {
            what: `Navigated to ${currentRoute.label}`,
            why: "User changed page/view",
            when: new Date().toLocaleString(),
            who: "You",
          },
        });
      }
    }
    prevPathnameRef.current = pathname;
  }, [pathname]);

  const isActive = (path: string) => {
    if (path === "/dashboard") {
      return pathname === "/" || pathname === "/dashboard";
    }
    return pathname === path;
  };

  const IconComponent = ({ icon: Icon }: { icon: any }) => <Icon className="h-4 w-4" />;

  return (
    <header className="sticky top-0 z-50 w-full border-b border-zinc-200 bg-white/80 backdrop-blur-lg shadow-sm transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900/80 animate-slide-in">
      <div className="mx-auto max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          <Link
            href="/dashboard"
            className="group flex items-center gap-3 transition-transform hover:scale-105"
          >
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 via-purple-500 to-pink-500 shadow-lg shadow-indigo-500/50 transition-all group-hover:shadow-xl group-hover:shadow-indigo-500/60">
              <Zap className="h-5 w-5 text-white" />
              <div className="absolute inset-0 rounded-xl bg-gradient-to-br from-white/20 to-transparent"></div>
            </div>
            <h1 className="bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-2xl font-bold text-transparent dark:from-indigo-400 dark:to-purple-400">
              Productivity Hub
            </h1>
          </Link>

          <div className="flex items-center gap-3">
            <nav className="flex gap-1 rounded-xl bg-zinc-100/80 p-1.5 backdrop-blur-sm dark:bg-zinc-800/80">
              {routes.map((route) => {
                const Icon = route.icon;
                const active = isActive(route.path);
                return (
                  <Link
                    key={route.path}
                    href={route.path}
                    className={`group relative flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                      active
                        ? "bg-white text-indigo-600 shadow-md shadow-indigo-500/20 dark:bg-zinc-700 dark:text-indigo-400"
                        : "text-zinc-600 hover:bg-white/60 hover:text-indigo-600 dark:text-zinc-400 dark:hover:bg-zinc-700/60 dark:hover:text-indigo-400"
                    }`}
                  >
                    <Icon
                      className={`h-4 w-4 transition-transform ${
                        active ? "scale-110" : "group-hover:scale-110"
                      }`}
                    />
                    <span className="hidden sm:inline">{route.label}</span>
                    {active && (
                      <div className="absolute inset-0 rounded-lg bg-gradient-to-r from-indigo-500/10 to-purple-500/10"></div>
                    )}
                  </Link>
                );
              })}
            </nav>
            {user && logout && (
              <div className="flex items-center gap-2 animate-fade-in">
                <span className="text-sm text-zinc-600 dark:text-zinc-400 hidden sm:inline">
                  {user.username}
                </span>
                <button
                  onClick={logout}
                  className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 transition-all duration-200 hover:scale-105 hover:bg-red-100 hover:text-red-600 dark:text-zinc-400 dark:hover:bg-red-900/30 dark:hover:text-red-400"
                  title="Logout"
                >
                  <LogOut className="h-4 w-4" />
                  <span className="hidden sm:inline">Logout</span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}

