"use client";
import { useEffect, useState } from "react";

interface Task {
  id: string;
  text: string;
  done: boolean;
  priority?: "low" | "medium" | "high";
  category?: string;
  createdAt: number;
  completedAt?: number;
}

interface PomodoroSession {
  id: string;
  mode: "work" | "break";
  duration: number;
  completed: boolean;
  timestamp: number;
}

interface DailyStats {
  date: string;
  tasksCreated: number;
  tasksCompleted: number;
  workSessions: number;
  breakSessions: number;
  totalWorkTime: number;
  totalBreakTime: number;
}

export default function History() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [dailyStats, setDailyStats] = useState<DailyStats[]>([]);
  const [viewMode, setViewMode] = useState<"daily" | "weekly" | "monthly">("daily");
  const [selectedPeriod, setSelectedPeriod] = useState<string>("all");

  useEffect(() => {
    // Load tasks
    const tasksRaw = localStorage.getItem("promo:tasks");
    if (tasksRaw) {
      setTasks(JSON.parse(tasksRaw));
    }

    // Load sessions
    const sessionsRaw = localStorage.getItem("promo:sessions");
    if (sessionsRaw) {
      setSessions(JSON.parse(sessionsRaw));
    }
  }, []);

  useEffect(() => {
    calculateDailyStats();
  }, [tasks, sessions, viewMode, selectedPeriod]);

  function calculateDailyStats() {
    const statsMap = new Map<string, DailyStats>();
    const now = new Date();
    let startDate = new Date();

    // Determine date range based on view mode and selected period
    if (selectedPeriod === "all") {
      // Get earliest date from tasks and sessions
      const allDates: number[] = [];
      tasks.forEach((t) => {
        allDates.push(t.createdAt);
        if (t.completedAt) allDates.push(t.completedAt);
      });
      sessions.forEach((s) => allDates.push(s.timestamp));
      if (allDates.length > 0) {
        startDate = new Date(Math.min(...allDates));
      } else {
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago
      }
    } else if (selectedPeriod === "week") {
      startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
    } else if (selectedPeriod === "month") {
      startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    } else if (selectedPeriod === "year") {
      startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
    }

    // Initialize stats for each day
    const currentDate = new Date(startDate);
    while (currentDate <= now) {
      const dateKey = currentDate.toISOString().split("T")[0];
      statsMap.set(dateKey, {
        date: dateKey,
        tasksCreated: 0,
        tasksCompleted: 0,
        workSessions: 0,
        breakSessions: 0,
        totalWorkTime: 0,
        totalBreakTime: 0,
      });
      currentDate.setDate(currentDate.getDate() + 1);
    }

    // Process tasks
    tasks.forEach((task) => {
      const createdDate = new Date(task.createdAt).toISOString().split("T")[0];
      if (statsMap.has(createdDate)) {
        const stats = statsMap.get(createdDate)!;
        stats.tasksCreated++;
        statsMap.set(createdDate, stats);
      }

      if (task.completedAt) {
        const completedDate = new Date(task.completedAt).toISOString().split("T")[0];
        if (statsMap.has(completedDate)) {
          const stats = statsMap.get(completedDate)!;
          stats.tasksCompleted++;
          statsMap.set(completedDate, stats);
        }
      }
    });

    // Process sessions
    sessions
      .filter((s) => s.completed)
      .forEach((session) => {
        const sessionDate = new Date(session.timestamp).toISOString().split("T")[0];
        if (statsMap.has(sessionDate)) {
          const stats = statsMap.get(sessionDate)!;
          if (session.mode === "work") {
            stats.workSessions++;
            stats.totalWorkTime += session.duration;
          } else {
            stats.breakSessions++;
            stats.totalBreakTime += session.duration;
          }
          statsMap.set(sessionDate, stats);
        }
      });

    // Convert to array and sort
    const statsArray = Array.from(statsMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );

    // Group by week or month if needed
    if (viewMode === "weekly") {
      const weeklyStats = groupByWeek(statsArray);
      setDailyStats(weeklyStats);
    } else if (viewMode === "monthly") {
      const monthlyStats = groupByMonth(statsArray);
      setDailyStats(monthlyStats);
    } else {
      setDailyStats(statsArray);
    }
  }

  function groupByWeek(stats: DailyStats[]): DailyStats[] {
    const weeklyMap = new Map<string, DailyStats>();

    stats.forEach((stat) => {
      const date = new Date(stat.date);
      const weekStart = new Date(date);
      weekStart.setDate(date.getDate() - date.getDay()); // Start of week (Sunday)
      const weekKey = weekStart.toISOString().split("T")[0];

      if (!weeklyMap.has(weekKey)) {
        weeklyMap.set(weekKey, {
          date: weekKey,
          tasksCreated: 0,
          tasksCompleted: 0,
          workSessions: 0,
          breakSessions: 0,
          totalWorkTime: 0,
          totalBreakTime: 0,
        });
      }

      const weekStat = weeklyMap.get(weekKey)!;
      weekStat.tasksCreated += stat.tasksCreated;
      weekStat.tasksCompleted += stat.tasksCompleted;
      weekStat.workSessions += stat.workSessions;
      weekStat.breakSessions += stat.breakSessions;
      weekStat.totalWorkTime += stat.totalWorkTime;
      weekStat.totalBreakTime += stat.totalBreakTime;
      weeklyMap.set(weekKey, weekStat);
    });

    return Array.from(weeklyMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  function groupByMonth(stats: DailyStats[]): DailyStats[] {
    const monthlyMap = new Map<string, DailyStats>();

    stats.forEach((stat) => {
      const date = new Date(stat.date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;

      if (!monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, {
          date: monthKey,
          tasksCreated: 0,
          tasksCompleted: 0,
          workSessions: 0,
          breakSessions: 0,
          totalWorkTime: 0,
          totalBreakTime: 0,
        });
      }

      const monthStat = monthlyMap.get(monthKey)!;
      monthStat.tasksCreated += stat.tasksCreated;
      monthStat.tasksCompleted += stat.tasksCompleted;
      monthStat.workSessions += stat.workSessions;
      monthStat.breakSessions += stat.breakSessions;
      monthStat.totalWorkTime += stat.totalWorkTime;
      monthStat.totalBreakTime += stat.totalBreakTime;
      monthlyMap.set(monthKey, monthStat);
    });

    return Array.from(monthlyMap.values()).sort(
      (a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()
    );
  }

  function formatTime(seconds: number) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    if (hours > 0) return `${hours}h ${minutes}m`;
    return `${minutes}m`;
  }

  function formatDate(dateString: string) {
    const date = new Date(dateString);
    if (viewMode === "monthly") {
      return date.toLocaleDateString("en-US", { month: "short", year: "numeric" });
    }
    if (viewMode === "weekly") {
      const weekEnd = new Date(date);
      weekEnd.setDate(date.getDate() + 6);
      return `${date.toLocaleDateString("en-US", { month: "short", day: "numeric" })} - ${weekEnd.toLocaleDateString("en-US", { month: "short", day: "numeric" })}`;
    }
    return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  }

  const maxTasks = Math.max(...dailyStats.map((s) => Math.max(s.tasksCreated, s.tasksCompleted)), 1);
  const maxSessions = Math.max(...dailyStats.map((s) => s.workSessions), 1);
  const maxWorkTime = Math.max(...dailyStats.map((s) => s.totalWorkTime), 1);

  const totalStats = dailyStats.reduce(
    (acc, stat) => ({
      tasksCreated: acc.tasksCreated + stat.tasksCreated,
      tasksCompleted: acc.tasksCompleted + stat.tasksCompleted,
      workSessions: acc.workSessions + stat.workSessions,
      breakSessions: acc.breakSessions + stat.breakSessions,
      totalWorkTime: acc.totalWorkTime + stat.totalWorkTime,
      totalBreakTime: acc.totalBreakTime + stat.totalBreakTime,
    }),
    {
      tasksCreated: 0,
      tasksCompleted: 0,
      workSessions: 0,
      breakSessions: 0,
      totalWorkTime: 0,
      totalBreakTime: 0,
    }
  );

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          Productivity History
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Track your productivity trends over time
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Total Tasks Created</div>
          <div className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
            {totalStats.tasksCreated}
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Total Tasks Completed</div>
          <div className="text-3xl font-bold text-green-600 dark:text-green-400">
            {totalStats.tasksCompleted}
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Completion Rate</div>
          <div className="text-3xl font-bold text-indigo-600 dark:text-indigo-400">
            {totalStats.tasksCreated > 0
              ? Math.round((totalStats.tasksCompleted / totalStats.tasksCreated) * 100)
              : 0}
            %
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Work Sessions</div>
          <div className="text-3xl font-bold text-purple-600 dark:text-purple-400">
            {totalStats.workSessions}
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Total Work Time</div>
          <div className="text-3xl font-bold text-orange-600 dark:text-orange-400">
            {formatTime(totalStats.totalWorkTime)}
          </div>
        </div>
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <div className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">Break Sessions</div>
          <div className="text-3xl font-bold text-green-600 dark:text-green-400">
            {totalStats.breakSessions}
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex gap-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">View:</span>
          {(["daily", "weekly", "monthly"] as const).map((mode) => (
            <button
              key={mode}
              onClick={() => setViewMode(mode)}
              className={`rounded-lg px-4 py-2 text-sm font-medium capitalize transition-all ${
                viewMode === mode
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              {mode}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <span className="text-sm font-medium text-zinc-700 dark:text-zinc-300">Period:</span>
          {[
            { id: "week", label: "Week" },
            { id: "month", label: "Month" },
            { id: "year", label: "Year" },
            { id: "all", label: "All Time" },
          ].map((period) => (
            <button
              key={period.id}
              onClick={() => setSelectedPeriod(period.id)}
              className={`rounded-lg px-4 py-2 text-sm font-medium transition-all ${
                selectedPeriod === period.id
                  ? "bg-indigo-600 text-white"
                  : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
              }`}
            >
              {period.label}
            </button>
          ))}
        </div>
      </div>

      {/* History Timeline */}
      <div className="space-y-4">
        {dailyStats.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 bg-zinc-50 p-12 text-center dark:border-zinc-700 dark:bg-zinc-900">
            <p className="text-zinc-500 dark:text-zinc-400">
              No history data available. Start using the app to see your productivity history!
            </p>
          </div>
        ) : (
          dailyStats.map((stat, idx) => (
            <div
              key={stat.date}
              className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="mb-4 flex items-center justify-between">
                <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                  {formatDate(stat.date)}
                </h3>
                <div className="flex gap-4 text-sm text-zinc-600 dark:text-zinc-400">
                  <span>{stat.workSessions} work sessions</span>
                  <span>{formatTime(stat.totalWorkTime)} work time</span>
                </div>
              </div>

              {/* Tasks Chart */}
              <div className="mb-4">
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">Tasks</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-50">
                    {stat.tasksCompleted} / {stat.tasksCreated} completed
                  </span>
                </div>
                <div className="flex gap-2">
                  <div className="flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>Created</span>
                      <span>{stat.tasksCreated}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full bg-blue-500 transition-all"
                        style={{
                          width: `${(stat.tasksCreated / maxTasks) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                  <div className="flex-1">
                    <div className="mb-1 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                      <span>Completed</span>
                      <span>{stat.tasksCompleted}</span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                      <div
                        className="h-full bg-green-500 transition-all"
                        style={{
                          width: `${(stat.tasksCompleted / maxTasks) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Work Sessions Chart */}
              <div>
                <div className="mb-2 flex items-center justify-between text-sm">
                  <span className="text-zinc-600 dark:text-zinc-400">Work Sessions</span>
                  <span className="font-medium text-zinc-900 dark:text-zinc-50">
                    {stat.workSessions} sessions
                  </span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800">
                  <div
                    className="h-full bg-gradient-to-r from-purple-500 to-pink-500 transition-all"
                    style={{
                      width: `${(stat.workSessions / maxSessions) * 100}%`,
                    }}
                  />
                </div>
              </div>

              {/* Details Grid */}
              <div className="mt-4 grid grid-cols-2 gap-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Work Time</div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {formatTime(stat.totalWorkTime)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Break Time</div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {formatTime(stat.totalBreakTime)}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Break Sessions</div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {stat.breakSessions}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-zinc-500 dark:text-zinc-400">Completion Rate</div>
                  <div className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {stat.tasksCreated > 0
                      ? Math.round((stat.tasksCompleted / stat.tasksCreated) * 100)
                      : 0}
                    %
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

