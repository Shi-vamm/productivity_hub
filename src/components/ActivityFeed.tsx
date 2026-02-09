"use client";
import { useEffect, useState } from "react";

export interface Activity {
  id: string;
  type: "task" | "pomodoro" | "settings" | "system";
  action: string;
  description: string;
  details?: {
    what?: string;
    why?: string;
    when?: string;
    who?: string;
  };
  timestamp: number;
  icon: string;
}

export default function ActivityFeed() {
  const [activities, setActivities] = useState<Activity[]>([]);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    // Load activities from localStorage
    const loadActivities = () => {
      try {
        const saved = localStorage.getItem("promo:activities");
        if (saved) {
          const parsed = JSON.parse(saved);
          const activitiesArray = Array.isArray(parsed) ? parsed : [];
          setActivities(activitiesArray);
        } else {
          setActivities([]);
        }
      } catch (error) {
        console.error("Error loading activities:", error);
        setActivities([]);
      }
    };

    // Load immediately on mount
    loadActivities();

    // Also reload on focus (in case data changed in another tab/window)
    const handleFocus = () => {
      loadActivities();
    };
    window.addEventListener("focus", handleFocus);

    // Listen for custom activity events
    const handleActivity = (event: CustomEvent<Activity>) => {
      const newActivity = event.detail;
      
      // Always read from localStorage to get the latest state
      // This prevents race conditions where React state might be stale
      try {
        const saved = localStorage.getItem("promo:activities");
        const existing: Activity[] = saved ? JSON.parse(saved) : [];
        
        // Check if this activity already exists (prevent duplicates)
        const exists = existing.some((a) => a.id === newActivity.id);
        if (exists) {
          // Still update state to reflect current localStorage state
          setActivities(existing);
          return;
        }
        
        const updated = [newActivity, ...existing].slice(0, 100); // Keep last 100
        localStorage.setItem("promo:activities", JSON.stringify(updated));
        setActivities(updated);
      } catch (error) {
        console.error("Error handling activity:", error);
        // On error, try to reload from localStorage
        loadActivities();
      }
    };

    // Listen for storage changes (sync across tabs/components)
    const handleStorageChange = (e: StorageEvent) => {
      if (e.key === "promo:activities") {
        loadActivities();
      }
    };

    window.addEventListener("activity-log" as any, handleActivity as EventListener);
    window.addEventListener("storage", handleStorageChange);
    
    return () => {
      window.removeEventListener("activity-log" as any, handleActivity as EventListener);
      window.removeEventListener("storage", handleStorageChange);
      window.removeEventListener("focus", handleFocus);
    };
  }, []);

  function formatTime(timestamp: number) {
    const date = new Date(timestamp);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  }

  function getActivityColor(type: Activity["type"]) {
    switch (type) {
      case "task":
        return "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300";
      case "pomodoro":
        return "bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-300";
      case "settings":
        return "bg-orange-100 text-orange-700 dark:bg-orange-900/30 dark:text-orange-300";
      case "system":
        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
      default:
        return "bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-300";
    }
  }

  // Safety check: if activities state is empty but localStorage has data, reload
  useEffect(() => {
    if (activities.length === 0) {
      const saved = localStorage.getItem("promo:activities");
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setActivities(parsed);
          }
        } catch (error) {
          console.error("Error reloading activities:", error);
        }
      }
    }
  }, [activities.length]);

  const displayedActivities = isExpanded ? activities : activities.slice(0, 5);
  const recentActivities = activities.slice(0, 3);

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          Activity Feed
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Real-time tracking of your productivity activities
        </p>
      </div>

      {/* Quick Stats */}
      {activities.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="rounded-xl border bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">
              {activities.length}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Total Activities</div>
          </div>
          <div className="rounded-xl border bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-2xl font-bold text-blue-600 dark:text-blue-400">
              {activities.filter((a) => a.type === "task").length}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Task Actions</div>
          </div>
          <div className="rounded-xl border bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-2xl font-bold text-purple-600 dark:text-purple-400">
              {activities.filter((a) => a.type === "pomodoro").length}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Pomodoro Sessions</div>
          </div>
          <div className="rounded-xl border bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="text-2xl font-bold text-orange-600 dark:text-orange-400">
              {activities.filter((a) => a.type === "settings").length}
            </div>
            <div className="text-sm text-zinc-600 dark:text-zinc-400">Settings Changes</div>
          </div>
        </div>
      )}

      {/* Activity List */}
      <div className="rounded-xl border bg-white shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <div className="border-b border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">
              Recent Activities
            </h3>
            {activities.length > 5 && (
              <button
                onClick={() => setIsExpanded(!isExpanded)}
                className="text-sm text-indigo-600 hover:text-indigo-700 dark:text-indigo-400"
              >
                {isExpanded ? "Show Less" : `Show All (${activities.length})`}
              </button>
            )}
          </div>
        </div>

        <div className="divide-y divide-zinc-200 dark:divide-zinc-800">
          {displayedActivities.length === 0 ? (
            <div className="p-8 text-center">
              <p className="text-zinc-500 dark:text-zinc-400">
                No activities yet. Start using the app to see your activity feed!
              </p>
            </div>
          ) : (
            displayedActivities.map((activity) => (
              <div
                key={activity.id}
                className="p-4 transition-colors hover:bg-zinc-50 dark:hover:bg-zinc-900/50"
              >
                <div className="flex items-start gap-4">
                  <div
                    className={`flex h-10 w-10 items-center justify-center rounded-lg text-lg ${getActivityColor(
                      activity.type
                    )}`}
                  >
                    {activity.icon}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="mb-1 flex items-center gap-2">
                          <span className="font-semibold text-zinc-900 dark:text-zinc-50">
                            {activity.action}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 text-xs font-medium ${getActivityColor(
                              activity.type
                            )}`}
                          >
                            {activity.type}
                          </span>
                        </div>
                        <p className="mb-2 text-sm text-zinc-600 dark:text-zinc-400">
                          {activity.description}
                        </p>
                        {activity.details && (
                          <div className="mt-2 space-y-1 rounded-lg bg-zinc-50 p-3 text-xs dark:bg-zinc-900/50">
                            {activity.details.what && (
                              <div className="flex gap-2">
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  What:
                                </span>
                                <span className="text-zinc-600 dark:text-zinc-400">
                                  {activity.details.what}
                                </span>
                              </div>
                            )}
                            {activity.details.why && (
                              <div className="flex gap-2">
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  Why:
                                </span>
                                <span className="text-zinc-600 dark:text-zinc-400">
                                  {activity.details.why}
                                </span>
                              </div>
                            )}
                            {activity.details.when && (
                              <div className="flex gap-2">
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  When:
                                </span>
                                <span className="text-zinc-600 dark:text-zinc-400">
                                  {activity.details.when}
                                </span>
                              </div>
                            )}
                            {activity.details.who && (
                              <div className="flex gap-2">
                                <span className="font-medium text-zinc-700 dark:text-zinc-300">
                                  Who:
                                </span>
                                <span className="text-zinc-600 dark:text-zinc-400">
                                  {activity.details.who}
                                </span>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                      <div className="text-xs text-zinc-500 dark:text-zinc-400">
                        {formatTime(activity.timestamp)}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Clear Activities Button */}
      {activities.length > 0 && (
        <div className="flex justify-end">
          <button
            onClick={() => {
              if (
                confirm(
                  "Are you sure you want to clear all activity history? This action cannot be undone."
                )
              ) {
                try {
                  setActivities([]);
                  localStorage.removeItem("promo:activities");
                } catch (error) {
                  console.error("Error clearing activities:", error);
                }
              }
            }}
            className="rounded-lg border border-red-200 bg-red-50 px-4 py-2 text-sm font-medium text-red-700 transition-colors hover:bg-red-100 dark:border-red-900 dark:bg-red-950/20 dark:text-red-400"
          >
            Clear Activity History
          </button>
        </div>
      )}
    </div>
  );
}

// Helper function to log activities
export function logActivity(activity: Omit<Activity, "id" | "timestamp">) {
  // Ensure we only run in the browser
  if (typeof window === "undefined") return;

  const fullActivity: Activity = {
    ...activity,
    id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
    timestamp: Date.now(),
  };

  try {
    // Persist directly to localStorage so activities survive page refresh
    const existingRaw = window.localStorage.getItem("promo:activities");
    let existing: Activity[] = [];
    
    if (existingRaw) {
      try {
        const parsed = JSON.parse(existingRaw);
        existing = Array.isArray(parsed) ? parsed : [];
      } catch (parseError) {
        console.error("Error parsing existing activities:", parseError);
        existing = [];
      }
    }
    
    // Check if this activity already exists (prevent duplicates based on id)
    const exists = existing.some((a) => a.id === fullActivity.id);
    if (exists) {
      // Activity already exists, don't add duplicate
      return;
    }
    
    const updated = [fullActivity, ...existing].slice(0, 100); // Keep last 100
    window.localStorage.setItem("promo:activities", JSON.stringify(updated));
  } catch (error) {
    // Log error but don't break the app
    console.error("Error saving activity to localStorage:", error);
  }

  // Also dispatch an event so any mounted ActivityFeed instances update immediately
  try {
    const event = new CustomEvent("activity-log", { detail: fullActivity });
    window.dispatchEvent(event);
  } catch (error) {
    console.error("Error dispatching activity event:", error);
  }
}

