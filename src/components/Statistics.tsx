"use client";
import { useEffect, useState } from "react";
import {
  CheckSquare2,
  CheckCircle2,
  Clock,
  TrendingUp,
  Flame,
  Timer,
  Info,
  BarChart3,
} from "lucide-react";

interface PomodoroSession {
  id: string;
  mode: "work" | "break";
  duration: number;
  completed: boolean;
  timestamp: number;
}

interface Task {
  id: string;
  text: string;
  done: boolean;
  priority?: "low" | "medium" | "high";
  category?: string;
  createdAt: number;
  completedAt?: number;
}

export default function Statistics() {
  const [stats, setStats] = useState({
    totalTasks: 0,
    completedTasks: 0,
    activeTasks: 0,
    totalWorkSessions: 0,
    totalBreakSessions: 0,
    totalWorkTime: 0,
    todayWorkTime: 0,
    todayCompletedTasks: 0,
  });
  const [loading, setLoading] = useState(true);
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  useEffect(() => {
    function fetchStats() {
      const token = localStorage.getItem("promo:token");
      if (token) {
        fetch(`${API}/api/statistics`, {
          headers: { Authorization: `Bearer ${token}` },
        })
          .then((r) => (r.ok ? r.json() : null))
          .then((data) => {
            if (data) {
              setStats(data);
              setLoading(false);
            } else {
              // Fallback to localStorage calculation
              calculateStatsFromLocalStorage();
            }
          })
          .catch(() => {
            // Fallback to localStorage calculation
            calculateStatsFromLocalStorage();
          });
      } else {
        // Fallback to localStorage calculation
        calculateStatsFromLocalStorage();
      }
    }

    function calculateStatsFromLocalStorage() {
      try {
        // Get tasks with proper error handling
        let tasks: Task[] = [];
        try {
          const tasksRaw = localStorage.getItem("promo:tasks");
          if (tasksRaw) {
            const parsed = JSON.parse(tasksRaw);
            tasks = Array.isArray(parsed) ? parsed : [];
          }
        } catch (error) {
          console.error("Error parsing tasks from localStorage:", error);
          tasks = [];
        }

        // Get Pomodoro sessions with proper error handling
        let sessions: PomodoroSession[] = [];
        try {
          const sessionsRaw = localStorage.getItem("promo:sessions");
          if (sessionsRaw) {
            const parsed = JSON.parse(sessionsRaw);
            sessions = Array.isArray(parsed) ? parsed : [];
          }
        } catch (error) {
          console.error("Error parsing sessions from localStorage:", error);
          sessions = [];
        }

        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const todayTimestamp = today.getTime();

        const completedTasks = tasks.filter((t) => t.done);
        const todayCompleted = completedTasks.filter(
          (t) => t.completedAt && t.completedAt >= todayTimestamp
        );

        const workSessions = sessions.filter((s) => s.mode === "work" && s.completed);
        const breakSessions = sessions.filter((s) => s.mode === "break" && s.completed);

        const totalWorkTime = workSessions.reduce((sum, s) => sum + s.duration, 0);
        const todayWorkSessions = workSessions.filter(
          (s) => s.timestamp >= todayTimestamp
        );
        const todayWorkTime = todayWorkSessions.reduce((sum, s) => sum + s.duration, 0);

        setStats({
          totalTasks: tasks.length,
          completedTasks: completedTasks.length,
          activeTasks: tasks.filter((t) => !t.done).length,
          totalWorkSessions: workSessions.length,
          totalBreakSessions: breakSessions.length,
          totalWorkTime,
          todayWorkTime,
          todayCompletedTasks: todayCompleted.length,
        });
        setLoading(false);
      } catch (error) {
        console.error("Error calculating stats:", error);
        setLoading(false);
      }
    }

    fetchStats();
    const interval = setInterval(fetchStats, 5000);
    return () => clearInterval(interval);
  }, []);

  const completionRate =
    stats.totalTasks > 0
      ? Math.round((stats.completedTasks / stats.totalTasks) * 100)
      : 0;

  const formatTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  };

  const statCards = [
    {
      title: "Active Tasks",
      value: stats.activeTasks,
      icon: CheckSquare2,
      color: "from-blue-500 to-cyan-500",
      description: "Tasks currently in progress",
    },
    {
      title: "Completed Today",
      value: stats.todayCompletedTasks,
      icon: CheckCircle2,
      color: "from-green-500 to-emerald-500",
      description: "Tasks finished today",
    },
    {
      title: "Work Time Today",
      value: formatTime(stats.todayWorkTime),
      icon: Clock,
      color: "from-purple-500 to-pink-500",
      description: "Focused work time today",
    },
    {
      title: "Completion Rate",
      value: `${completionRate}%`,
      icon: TrendingUp,
      color: "from-orange-500 to-red-500",
      description: "Overall task completion",
    },
    {
      title: "Total Work Sessions",
      value: stats.totalWorkSessions,
      icon: Flame,
      color: "from-indigo-500 to-purple-500",
      description: "Pomodoro sessions completed",
    },
    {
      title: "Total Work Time",
      value: formatTime(stats.totalWorkTime),
      icon: Timer,
      color: "from-teal-500 to-blue-500",
      description: "All-time focused work",
    },
  ];

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="text-zinc-600 dark:text-zinc-400">Loading statistics...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-fade-in">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
            <BarChart3 className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
              Dashboard
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Track your productivity metrics and progress in real-time
            </p>
          </div>
        </div>
      </div>

      {/* Concept Explanation Card */}
      <div className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-gradient-to-br from-indigo-50 via-white to-purple-50 p-6 shadow-lg shadow-indigo-500/10 transition-all hover:shadow-xl hover:shadow-indigo-500/20 dark:border-zinc-800 dark:from-indigo-950/30 dark:via-zinc-900 dark:to-purple-950/30">
        <div className="flex items-start gap-4">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-100 dark:bg-indigo-900/50">
            <Info className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div className="flex-1">
            <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              What is Productivity Tracking?
            </h3>
            <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
              Productivity tracking helps you measure and improve your work efficiency by monitoring
              key metrics like task completion rates, focused work time, and session frequency. By
              tracking these metrics, you can identify patterns, set goals, and optimize your daily
              workflow for better results.
            </p>
          </div>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {statCards.map((card, idx) => {
          const Icon = card.icon;
          return (
            <div
              key={idx}
              className="group relative overflow-hidden rounded-2xl border border-zinc-200 bg-white p-6 shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/20 dark:border-zinc-800 dark:bg-zinc-900"
              style={{ animationDelay: `${idx * 50}ms` }}
            >
              <div
                className={`absolute inset-0 bg-gradient-to-br ${card.color} opacity-0 transition-opacity duration-300 group-hover:opacity-10`}
              />
              <div className="relative">
                <div className="mb-4 flex items-center justify-between">
                  <div
                    className={`flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${card.color} shadow-lg shadow-indigo-500/30 transition-transform group-hover:scale-110`}
                  >
                    <Icon className="h-6 w-6 text-white" />
                  </div>
                </div>
                <div className="mb-1 text-4xl font-bold text-zinc-900 dark:text-zinc-50">
                  {card.value}
                </div>
                <div className="mb-1 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                  {card.title}
                </div>
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  {card.description}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Insights Card */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-6 flex items-center gap-3">
          <TrendingUp className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-xl font-semibold text-zinc-900 dark:text-zinc-50">
            Quick Insights
          </h3>
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-zinc-600 dark:text-zinc-400">Tasks Completed</span>
            <span className="font-semibold text-zinc-900 dark:text-zinc-50">
              {stats.completedTasks} / {stats.totalTasks}
            </span>
          </div>
          <div className="h-3 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
            <div
              className="h-full bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500 transition-all duration-700 ease-out shadow-lg shadow-green-500/50"
              style={{ width: `${completionRate}%` }}
            />
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-zinc-600 dark:text-zinc-400">
              Break sessions: {stats.totalBreakSessions}
            </span>
            <span className="text-zinc-600 dark:text-zinc-400">
              Avg session:{" "}
              {stats.totalWorkSessions > 0
                ? formatTime(Math.round(stats.totalWorkTime / stats.totalWorkSessions))
                : "0m"}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

