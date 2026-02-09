"use client";
import { useEffect, useRef, useState } from "react";
import { logActivity } from "./ActivityFeed";
import Auth from "./Auth";
import {
  Play,
  Pause,
  RotateCcw,
  Timer as TimerIcon,
  Coffee,
  Info,
  Target,
  Brain,
} from "lucide-react";

interface PomodoroSession {
  id: string;
  mode: "work" | "break";
  duration: number;
  completed: boolean;
  timestamp: number;
}

export default function Pomodoro() {
  const WORK_DEFAULT = 25 * 60;
  const BREAK_DEFAULT = 5 * 60;

  const [workDuration, setWorkDuration] = useState(WORK_DEFAULT);
  const [breakDuration, setBreakDuration] = useState(BREAK_DEFAULT);
  const [secondsLeft, setSecondsLeft] = useState(workDuration);
  const [isRunning, setIsRunning] = useState(false);
  const [mode, setMode] = useState<"work" | "break">("work");
  const [sessions, setSessions] = useState<PomodoroSession[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<{ id: string; username: string } | null>(null);
  const [showAuth, setShowAuth] = useState(false);
  const intervalRef = useRef<number | null>(null);
  const sessionStartTime = useRef<number | null>(null);
  const initialDuration = useRef<number>(WORK_DEFAULT);
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  function logout() {
    localStorage.removeItem('promo:token');
    setToken(null);
    setUser(null);
    // fallback to local sessions (if any)
    const saved = localStorage.getItem("promo:sessions");
    if (saved) setSessions(JSON.parse(saved));
  }

  async function handleAuth(tokenStr: string, userObj: { id: string; username: string }) {
    localStorage.setItem('promo:token', tokenStr);
    setToken(tokenStr);
    setUser(userObj);
    // fetch server sessions
    try {
      const res = await fetch(`${API}/api/pomodoro/sessions`, { headers: { Authorization: `Bearer ${tokenStr}` } });
      if (res.ok) {
        const sessionsFromServer = await res.json();
        setSessions(sessionsFromServer);
      }
    } catch (e) {
      // ignore, keep local sessions
    }
  }

  useEffect(() => {
    const tokenLocal = localStorage.getItem('promo:token');
    if (tokenLocal) {
      setToken(tokenLocal);
      // load user
      fetch(`${API}/api/me`, { headers: { Authorization: `Bearer ${tokenLocal}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d) setUser(d);
        })
        .catch(() => {
          localStorage.removeItem('promo:token');
          setToken(null);
          setUser(null);
        });

      // fetch sessions from backend
      fetch(`${API}/api/pomodoro/sessions`, { headers: { Authorization: `Bearer ${tokenLocal}` } })
        .then((r) => (r.ok ? r.json() : []))
        .then((s) => setSessions(s))
        .catch(() => {
          const saved = localStorage.getItem("promo:sessions");
          if (saved) setSessions(JSON.parse(saved));
        });
    } else {
      const saved = localStorage.getItem("promo:sessions");
      if (saved) {
        setSessions(JSON.parse(saved));
      }
    }

    const settings = localStorage.getItem("promo:settings");
    if (settings) {
      const parsed = JSON.parse(settings);
      if (parsed.defaultWorkDuration) {
        setWorkDuration(parsed.defaultWorkDuration * 60);
        setSecondsLeft(parsed.defaultWorkDuration * 60);
      }
      if (parsed.defaultBreakDuration) {
        setBreakDuration(parsed.defaultBreakDuration * 60);
      }
    }
  }, []);

  useEffect(() => {
    setSecondsLeft(mode === "work" ? workDuration : breakDuration);
    initialDuration.current = mode === "work" ? workDuration : breakDuration;
  }, [workDuration, breakDuration, mode]);

  useEffect(() => {
    if (isRunning) {
      if (intervalRef.current) clearInterval(intervalRef.current);
      sessionStartTime.current = Date.now();
      intervalRef.current = window.setInterval(() => {
        setSecondsLeft((s) => {
          if (s <= 1) {
            return 0;
          }
          return s - 1;
        });
      }, 1000);
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isRunning]);

  useEffect(() => {
    if (secondsLeft <= 0 && isRunning) {
      // Save completed session
      if (sessionStartTime.current) {
        const session: PomodoroSession = {
          id: Date.now().toString(),
          mode,
          duration: initialDuration.current,
          completed: true,
          timestamp: sessionStartTime.current,
        };
        if (token) {
          // post to server
          fetch(`${API}/api/pomodoro/sessions`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
            body: JSON.stringify(session),
          }).then((r) => r.json()).then((d) => {
            if (d && d.sessions) setSessions(d.sessions);
          }).catch(() => {
            const newSessions = [session, ...sessions].slice(0, 50);
            setSessions(newSessions);
            localStorage.setItem("promo:sessions", JSON.stringify(newSessions));
          });
        } else {
          const newSessions = [session, ...sessions].slice(0, 50); // Keep last 50
          setSessions(newSessions);
          localStorage.setItem("promo:sessions", JSON.stringify(newSessions));
        }
        
        // Log activity
        logActivity({
          type: "pomodoro",
          action: `${mode === "work" ? "Work" : "Break"} Session Completed`,
          description: `Completed ${format(initialDuration.current)} ${mode} session`,
          icon: mode === "work" ? "✅" : "☕",
          details: {
            what: `${mode === "work" ? "Work" : "Break"} session`,
            why: `Focused for ${format(initialDuration.current)}`,
            when: new Date().toLocaleString(),
            who: "You",
          },
        });
        
        sessionStartTime.current = null;
      }

      // Get settings once
      const settingsRaw = localStorage.getItem("promo:settings");
      const settingsParsed = settingsRaw ? JSON.parse(settingsRaw) : {};

      // Play notification sound if enabled
      if (settingsParsed.soundEnabled) {
        // Create a simple beep sound
        const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        oscillator.frequency.value = 800;
        oscillator.type = "sine";
        gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
        gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
        oscillator.start(audioContext.currentTime);
        oscillator.stop(audioContext.currentTime + 0.5);
      }

      // Show browser notification if enabled
      if ("Notification" in window && Notification.permission === "granted") {
        if (settingsParsed.notifications) {
          new Notification(
            mode === "work" ? "Work session complete!" : "Break time!",
            {
              body: mode === "work" ? "Time for a break!" : "Ready to work?",
              icon: "/favicon.ico",
            }
          );
        }
      }

      // Switch mode
      const autoStart = settingsParsed.autoStartBreaks !== false;
      const nextMode = mode === "work" ? "break" : "work";
      setMode(nextMode);
      if (autoStart || nextMode === "work") {
        setIsRunning(true);
      } else {
        setIsRunning(false);
      }
    }
  }, [secondsLeft, mode, isRunning, sessions]);

  // Request notification permission on mount
  useEffect(() => {
    if ("Notification" in window && Notification.permission === "default") {
      Notification.requestPermission();
    }
  }, []);

  function format(s: number) {
    const mm = Math.floor(s / 60)
      .toString()
      .padStart(2, "0");
    const ss = Math.floor(s % 60)
      .toString()
      .padStart(2, "0");
    return `${mm}:${ss}`;
  }

  function startPause() {
    setIsRunning((r) => {
      const newRunning = !r;
      
      // Log activity
      if (newRunning) {
        logActivity({
          type: "pomodoro",
          action: "Timer Started",
          description: `Started ${mode} timer for ${format(secondsLeft)}`,
          icon: "▶️",
          details: {
            what: `${mode === "work" ? "Work" : "Break"} timer`,
            why: `Starting ${format(initialDuration.current)} ${mode} session`,
            when: new Date().toLocaleString(),
            who: "You",
          },
        });
      } else {
        logActivity({
          type: "pomodoro",
          action: "Timer Paused",
          description: `Paused ${mode} timer with ${format(secondsLeft)} remaining`,
          icon: "⏸️",
          details: {
            what: `${mode === "work" ? "Work" : "Break"} timer`,
            why: "Timer paused",
            when: new Date().toLocaleString(),
            who: "You",
          },
        });
      }
      
      return newRunning;
    });
  }

  function reset() {
    setIsRunning(false);
    setMode("work");
    setWorkDuration(WORK_DEFAULT);
    setBreakDuration(BREAK_DEFAULT);
    setSecondsLeft(WORK_DEFAULT);
    sessionStartTime.current = null;
    
    // Log activity
    logActivity({
      type: "pomodoro",
      action: "Timer Reset",
      description: "Reset timer to default work session",
      icon: "🔄",
      details: {
        what: "Pomodoro timer",
        why: "Timer reset to initial state",
        when: new Date().toLocaleString(),
        who: "You",
      },
    });
  }

  const progress = ((initialDuration.current - secondsLeft) / initialDuration.current) * 100;
  const workSessions = sessions.filter((s) => s.mode === "work" && s.completed).length;
  const breakSessions = sessions.filter((s) => s.mode === "break" && s.completed).length;

  const recentSessions = sessions.slice(0, 10);

  if (!token) {
    return (
      <div className="w-full space-y-4 animate-fade-in">
        <div className="flex items-center justify-between">
          <h2 className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">Sign in to access Pomodoro</h2>
          {token && <button onClick={logout} className="text-sm text-zinc-600">Logout</button>}
        </div>
        <Auth onAuth={handleAuth} />
      </div>
    );
  }

  return (
    <div className="w-full space-y-8 animate-fade-in">
      {/* Header Section */}
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-purple-600 shadow-lg shadow-indigo-500/30">
            <TimerIcon className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
              Pomodoro Timer
            </h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Focus and take breaks with the proven Pomodoro technique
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
          <div className="flex-1 space-y-3">
            <div>
              <h3 className="mb-2 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
                What is the Pomodoro Technique?
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                The Pomodoro Technique is a time management method developed by Francesco Cirillo
                in the late 1980s. It uses a timer to break work into intervals, traditionally 25
                minutes in length, separated by short breaks. Each interval is known as a "pomodoro"
                (Italian for tomato), named after the tomato-shaped kitchen timer Cirillo used.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <Target className="h-4 w-4 mt-0.5 text-indigo-600 dark:text-indigo-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Focus
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Work in focused 25-minute blocks
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Coffee className="h-4 w-4 mt-0.5 text-green-600 dark:text-green-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Rest
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Take 5-minute breaks between sessions
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <Brain className="h-4 w-4 mt-0.5 text-purple-600 dark:text-purple-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Benefits
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Improve focus and reduce mental fatigue
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Timer Display */}
      <div
        className={`relative overflow-hidden rounded-2xl border p-8 shadow-lg transition-all ${
          mode === "work"
            ? "border-indigo-200 bg-gradient-to-br from-indigo-50 to-purple-50 dark:border-indigo-900 dark:from-indigo-950/30 dark:to-purple-950/30"
            : "border-green-200 bg-gradient-to-br from-green-50 to-emerald-50 dark:border-green-900 dark:from-green-950/30 dark:to-emerald-950/30"
        }`}
      >
        {/* Progress Ring */}
        <div className="relative mx-auto mb-6 h-48 w-48">
          <svg className="h-full w-full -rotate-90 transform">
            <circle
              cx="96"
              cy="96"
              r="88"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              className="text-zinc-200 dark:text-zinc-800"
            />
            <circle
              cx="96"
              cy="96"
              r="88"
              stroke="currentColor"
              strokeWidth="8"
              fill="none"
              strokeDasharray={`${2 * Math.PI * 88}`}
              strokeDashoffset={`${2 * Math.PI * 88 * (1 - progress / 100)}`}
              className={`transition-all duration-1000 ${
                mode === "work" ? "text-indigo-600" : "text-green-600"
              }`}
              strokeLinecap="round"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <div className="text-5xl font-mono font-bold text-zinc-900 dark:text-zinc-50">
              {format(secondsLeft)}
            </div>
            <div
              className={`mt-2 rounded-full px-3 py-1 text-xs font-semibold ${
                mode === "work"
                  ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                  : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
              }`}
            >
              {mode === "work" ? "Work" : "Break"}
            </div>
          </div>
        </div>

        {/* Controls */}
        <div className="flex items-center justify-center gap-3">
          <button
            onClick={startPause}
            className={`group flex items-center gap-2 rounded-xl px-8 py-3 font-semibold text-white shadow-lg transition-all duration-200 hover:scale-105 hover:shadow-xl ${
              isRunning
                ? "bg-gradient-to-r from-orange-500 to-red-500 hover:from-orange-600 hover:to-red-600"
                : "bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700"
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="h-5 w-5" />
                <span>Pause</span>
              </>
            ) : (
              <>
                <Play className="h-5 w-5" />
                <span>Start</span>
              </>
            )}
          </button>
          <button
            onClick={reset}
            className="group flex items-center gap-2 rounded-xl border border-zinc-300 bg-white px-6 py-3 font-semibold text-zinc-700 shadow-md transition-all duration-200 hover:scale-105 hover:bg-zinc-50 hover:shadow-lg dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Duration Settings */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center gap-2">
          <TimerIcon className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Timer Settings
          </h3>
        </div>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Work Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={60}
              value={Math.round(workDuration / 60)}
              onChange={(e) => {
                const val = Math.max(1, Math.min(60, Number(e.target.value) || 25)) * 60;
                setWorkDuration(val);
                if (mode === "work" && !isRunning) {
                  setSecondsLeft(val);
                }
              }}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
            />
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
              Break Duration (minutes)
            </label>
            <input
              type="number"
              min={1}
              max={30}
              value={Math.round(breakDuration / 60)}
              onChange={(e) => {
                const val = Math.max(1, Math.min(30, Number(e.target.value) || 5)) * 60;
                setBreakDuration(val);
                if (mode === "break" && !isRunning) {
                  setSecondsLeft(val);
                }
              }}
              className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
            />
          </div>
        </div>
      </div>

      {/* Session Stats */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Session History
          </h3>
          <button
            onClick={() => setShowHistory(!showHistory)}
            className="text-sm text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
          >
            {showHistory ? "Hide" : "Show"}
          </button>
        </div>
        <div className="grid grid-cols-2 gap-4 mb-4">
          <div className="rounded-lg bg-indigo-50 p-4 dark:bg-indigo-950/20">
            <div className="text-2xl font-bold text-indigo-700 dark:text-indigo-300">
              {workSessions}
            </div>
            <div className="text-sm text-indigo-600 dark:text-indigo-400">Work Sessions</div>
          </div>
          <div className="rounded-lg bg-green-50 p-4 dark:bg-green-950/20">
            <div className="text-2xl font-bold text-green-700 dark:text-green-300">
              {breakSessions}
            </div>
            <div className="text-sm text-green-600 dark:text-green-400">Break Sessions</div>
          </div>
        </div>
        {showHistory && (
          <div className="space-y-2 max-h-64 overflow-auto">
            {recentSessions.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400 text-center py-4">
                No sessions yet. Start your first Pomodoro!
              </p>
            ) : (
              recentSessions.map((session) => (
                <div
                  key={session.id}
                  className="flex items-center justify-between rounded-lg border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        session.mode === "work"
                          ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                          : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                      }`}
                    >
                      {session.mode === "work" ? "Work" : "Break"}
                    </span>
                    <span className="text-sm text-zinc-600 dark:text-zinc-400">
                      {format(session.duration)}
                    </span>
                  </div>
                  <span className="text-xs text-zinc-500 dark:text-zinc-400">
                    {new Date(session.timestamp).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        )}
      </div>
    </div>
  );
}
