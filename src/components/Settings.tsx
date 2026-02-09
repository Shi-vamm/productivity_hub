"use client";
import { useState, useEffect } from "react";
import { logActivity } from "./ActivityFeed";

export default function Settings() {
  const [settings, setSettings] = useState({
    theme: "system",
    notifications: true,
    soundEnabled: true,
    autoStartBreaks: true,
    defaultWorkDuration: 25,
    defaultBreakDuration: 5,
  });

  useEffect(() => {
    const saved = localStorage.getItem("promo:settings");
    if (saved) {
      setSettings({ ...settings, ...JSON.parse(saved) });
    }
  }, []);

  useEffect(() => {
    localStorage.setItem("promo:settings", JSON.stringify(settings));
    
    // Apply theme
    if (settings.theme === "dark") {
      document.documentElement.classList.add("dark");
    } else if (settings.theme === "light") {
      document.documentElement.classList.remove("dark");
    } else {
      // system - handled by CSS
      const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      if (prefersDark) {
        document.documentElement.classList.add("dark");
      } else {
        document.documentElement.classList.remove("dark");
      }
    }
  }, [settings]);

  function updateSetting(key: string, value: any) {
    setSettings((s) => {
      const oldValue = s[key as keyof typeof s];
      const newSettings = { ...s, [key]: value };
      
      // Log activity
      logActivity({
        type: "settings",
        action: "Setting Changed",
        description: `Changed ${key} from ${oldValue} to ${value}`,
        icon: "⚙️",
        details: {
          what: key,
          why: `Updated ${key} setting`,
          when: new Date().toLocaleString(),
          who: "You",
        },
      });
      
      return newSettings;
    });
  }

  function clearAllData() {
    if (confirm("Are you sure you want to clear all data? This cannot be undone.")) {
      localStorage.removeItem("promo:tasks");
      localStorage.removeItem("promo:sessions");
      localStorage.removeItem("promo:settings");
      window.location.reload();
    }
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          Settings
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Customize your productivity experience
        </p>
      </div>

      <div className="space-y-6">
        {/* Theme Settings */}
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Appearance
          </h3>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Theme
              </label>
              <select
                value={settings.theme}
                onChange={(e) => updateSetting("theme", e.target.value)}
                className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              >
                <option value="system">System</option>
                <option value="light">Light</option>
                <option value="dark">Dark</option>
              </select>
            </div>
          </div>
        </div>

        {/* Pomodoro Settings */}
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Pomodoro Timer
          </h3>
          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Default Work Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={60}
                value={settings.defaultWorkDuration}
                onChange={(e) =>
                  updateSetting("defaultWorkDuration", parseInt(e.target.value) || 25)
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              />
            </div>
            <div>
              <label className="mb-2 block text-sm font-medium text-zinc-700 dark:text-zinc-300">
                Default Break Duration (minutes)
              </label>
              <input
                type="number"
                min={1}
                max={30}
                value={settings.defaultBreakDuration}
                onChange={(e) =>
                  updateSetting("defaultBreakDuration", parseInt(e.target.value) || 5)
                }
                className="w-full rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              />
            </div>
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Auto-start breaks
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Automatically start break timer after work session
                </p>
              </div>
              <button
                onClick={() => updateSetting("autoStartBreaks", !settings.autoStartBreaks)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.autoStartBreaks ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    settings.autoStartBreaks ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Notification Settings */}
        <div className="rounded-xl border bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
          <h3 className="mb-4 text-lg font-semibold text-zinc-900 dark:text-zinc-50">
            Notifications
          </h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Enable notifications
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Get notified when sessions complete
                </p>
              </div>
              <button
                onClick={() => updateSetting("notifications", !settings.notifications)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.notifications ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    settings.notifications ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <label className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                  Sound alerts
                </label>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Play sound when timer completes
                </p>
              </div>
              <button
                onClick={() => updateSetting("soundEnabled", !settings.soundEnabled)}
                className={`relative h-6 w-11 rounded-full transition-colors ${
                  settings.soundEnabled ? "bg-indigo-600" : "bg-zinc-300 dark:bg-zinc-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
                    settings.soundEnabled ? "translate-x-5" : ""
                  }`}
                />
              </button>
            </div>
          </div>
        </div>

        {/* Data Management */}
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 dark:border-red-900 dark:bg-red-950/20">
          <h3 className="mb-4 text-lg font-semibold text-red-900 dark:text-red-400">
            Data Management
          </h3>
          <p className="mb-4 text-sm text-red-700 dark:text-red-300">
            Clear all your data including tasks, sessions, and settings. This action cannot be undone.
          </p>
          <button
            onClick={clearAllData}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-red-700"
          >
            Clear All Data
          </button>
        </div>
      </div>
    </div>
  );
}

