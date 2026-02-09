"use client";
import { useEffect, useState } from "react";
import { logActivity } from "./ActivityFeed";
import {
  CheckSquare2,
  Plus,
  Trash2,
  Filter,
  Info,
  CheckCircle2,
  Circle,
  AlertCircle,
  Tag,
  ListTodo,
  Target,
  Zap,
} from "lucide-react";

type Task = {
  id: string;
  text: string;
  done: boolean;
  priority?: "low" | "medium" | "high";
  category?: string;
  createdAt: number;
  completedAt?: number;
};

export default function TodoList() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [input, setInput] = useState("");
  const [priority, setPriority] = useState<"low" | "medium" | "high">("medium");
  const [category, setCategory] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "completed">("all");
  const [showCompleted, setShowCompleted] = useState(true);
  const [loading, setLoading] = useState(true);
  const API = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:4000";

  useEffect(() => {
    const token = localStorage.getItem("promo:token");
    if (token) {
      fetch(`${API}/api/tasks`, {
        headers: { Authorization: `Bearer ${token}` },
      })
        .then((r) => (r.ok ? r.json() : []))
        .then((data) => {
          setTasks(Array.isArray(data) ? data : []);
          setLoading(false);
        })
        .catch(() => {
          // Fallback to localStorage
          const raw = localStorage.getItem("promo:tasks");
          if (raw) setTasks(JSON.parse(raw));
          setLoading(false);
        });
    } else {
      // Fallback to localStorage
      const raw = localStorage.getItem("promo:tasks");
      if (raw) setTasks(JSON.parse(raw));
      setLoading(false);
    }
  }, []);

  async function syncTask(task: Task, method: "POST" | "PUT" | "DELETE") {
    const token = localStorage.getItem("promo:token");
    if (!token) {
      // Fallback to localStorage
      localStorage.setItem("promo:tasks", JSON.stringify(tasks));
      return;
    }

    try {
      if (method === "DELETE") {
        await fetch(`${API}/api/tasks/${task.id}`, {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        });
        const res = await fetch(`${API}/api/tasks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setTasks(Array.isArray(data) ? data : []);
        }
      } else if (method === "PUT") {
        await fetch(`${API}/api/tasks/${task.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(task),
        });
        const res = await fetch(`${API}/api/tasks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setTasks(Array.isArray(data) ? data : []);
        }
      } else if (method === "POST") {
        const res = await fetch(`${API}/api/tasks`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(task),
        });
        if (res.ok) {
          const data = await res.json();
          if (data.tasks) {
            setTasks(Array.isArray(data.tasks) ? data.tasks : []);
          } else {
            // Refetch to get updated list
            const fetchRes = await fetch(`${API}/api/tasks`, {
              headers: { Authorization: `Bearer ${token}` },
            });
            if (fetchRes.ok) {
              const fetchData = await fetchRes.json();
              setTasks(Array.isArray(fetchData) ? fetchData : []);
            }
          }
        }
      }
    } catch (error) {
      console.error("Error syncing task:", error);
      // Fallback to localStorage
      localStorage.setItem("promo:tasks", JSON.stringify(tasks));
    }
  }

  async function addTask() {
    const text = input.trim();
    if (!text) return;
    const newTask: Task = {
      id: Date.now().toString(),
      text,
      done: false,
      priority,
      category: category.trim() || undefined,
      createdAt: Date.now(),
    };
    setTasks((t) => [newTask, ...t]);
    await syncTask(newTask, "POST");
    
    // Log activity
    logActivity({
      type: "task",
      action: "Task Created",
      description: `Created new task: "${text}"`,
      icon: "➕",
      details: {
        what: text,
        why: `Priority: ${priority}${category ? `, Category: ${category}` : ""}`,
        when: new Date().toLocaleString(),
        who: "You",
      },
    });
    
    setInput("");
    setCategory("");
    setPriority("medium");
  }

  async function toggleDone(id: string) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    
    const updatedTask = {
      ...task,
      done: !task.done,
      completedAt: !task.done ? Date.now() : undefined,
    };
    
    setTasks((t) =>
      t.map((task) => {
        if (task.id === id) {
          return updatedTask;
        }
        return task;
      })
    );
    
    await syncTask(updatedTask, "PUT");
    
    // Log activity
    logActivity({
      type: "task",
      action: task.done ? "Task Reopened" : "Task Completed",
      description: task.done ? `Reopened task: "${task.text}"` : `Completed task: "${task.text}"`,
      icon: task.done ? "↩️" : "✅",
      details: {
        what: task.text,
        why: task.done ? "Task marked as incomplete" : "Task marked as complete",
        when: new Date().toLocaleString(),
        who: "You",
      },
    });
  }

  async function deleteTask(id: string) {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    
    setTasks((t) => t.filter((task) => task.id !== id));
    await syncTask(task, "DELETE");
    
    // Log activity
    logActivity({
      type: "task",
      action: "Task Deleted",
      description: `Deleted task: "${task.text}"`,
      icon: "🗑️",
      details: {
        what: task.text,
        why: "Task removed from list",
        when: new Date().toLocaleString(),
        who: "You",
      },
    });
  }

  async function updatePriority(id: string, newPriority: "low" | "medium" | "high") {
    const task = tasks.find((t) => t.id === id);
    if (!task) return;
    
    const updatedTask = { ...task, priority: newPriority };
    setTasks((t) => t.map((task) => (task.id === id ? updatedTask : task)));
    await syncTask(updatedTask, "PUT");
    
    // Log activity
    logActivity({
      type: "task",
      action: "Priority Updated",
      description: `Changed priority of "${task.text}" to ${newPriority}`,
      icon: "📌",
      details: {
        what: task.text,
        why: `Priority changed from ${task.priority || "medium"} to ${newPriority}`,
        when: new Date().toLocaleString(),
        who: "You",
      },
    });
  }

  const filteredTasks = tasks.filter((task) => {
    if (filter === "active") return !task.done;
    if (filter === "completed") return task.done;
    return true;
  });

  const sortedTasks = [...filteredTasks].sort((a, b) => {
    if (a.done !== b.done) return a.done ? 1 : -1;
    const priorityOrder = { high: 3, medium: 2, low: 1 };
    const aPriority = priorityOrder[a.priority || "medium"];
    const bPriority = priorityOrder[b.priority || "medium"];
    if (aPriority !== bPriority) return bPriority - aPriority;
    return b.createdAt - a.createdAt;
  });

  const priorityColors = {
    high: "border-red-500 bg-red-50 dark:bg-red-950/20",
    medium: "border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20",
    low: "border-green-500 bg-green-50 dark:bg-green-950/20",
  };

  const priorityLabels = {
    high: "High",
    medium: "Medium",
    low: "Low",
  };

  const activeTasks = tasks.filter((t) => !t.done).length;
  const completedTasks = tasks.filter((t) => t.done).length;

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="text-center">
          <div className="mb-4 inline-block h-8 w-8 animate-spin rounded-full border-4 border-solid border-indigo-600 border-r-transparent"></div>
          <p className="text-zinc-600 dark:text-zinc-400">Loading tasks...</p>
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
            <ListTodo className="h-6 w-6 text-white" />
          </div>
          <div>
            <h2 className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">Task Manager</h2>
            <p className="text-zinc-600 dark:text-zinc-400">
              Organize your work with priorities and categories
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
                Effective Task Management
              </h3>
              <p className="text-sm leading-relaxed text-zinc-700 dark:text-zinc-300">
                Task management is the process of organizing, tracking, and completing tasks
                efficiently. By using priorities (High, Medium, Low) and categories, you can focus
                on what matters most and maintain clarity in your workflow. This approach helps
                reduce stress, increase productivity, and ensure important tasks don't get
                overlooked.
              </p>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-start gap-2">
                <Target className="h-4 w-4 mt-0.5 text-red-600 dark:text-red-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    High Priority
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Urgent and important tasks
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <AlertCircle className="h-4 w-4 mt-0.5 text-yellow-600 dark:text-yellow-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Medium Priority
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Important but not urgent
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2">
                <CheckCircle2 className="h-4 w-4 mt-0.5 text-green-600 dark:text-green-400 shrink-0" />
                <div>
                  <div className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">
                    Low Priority
                  </div>
                  <div className="text-xs text-zinc-600 dark:text-zinc-400">
                    Nice to have, can wait
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Add Task Form */}
      <div className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-lg transition-all hover:shadow-xl dark:border-zinc-800 dark:bg-zinc-900">
        <div className="mb-4 flex items-center gap-2">
          <Plus className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h3 className="text-lg font-semibold text-zinc-900 dark:text-zinc-50">Add New Task</h3>
        </div>
        <div className="space-y-4">
          <div>
            <input
              className="w-full rounded-xl border border-zinc-300 bg-white px-4 py-3 text-sm shadow-sm transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              placeholder="What needs to be done?"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && addTask()}
            />
          </div>
          <div className="flex flex-wrap gap-3">
            <div className="flex-1 min-w-[120px]">
              <label className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <Target className="h-3 w-3" />
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as "low" | "medium" | "high")}
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>
            <div className="flex-1 min-w-[120px]">
              <label className="mb-1 flex items-center gap-1 text-xs font-medium text-zinc-600 dark:text-zinc-400">
                <Tag className="h-3 w-3" />
                Category (optional)
              </label>
              <input
                type="text"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                placeholder="e.g., Work, Personal"
                className="w-full rounded-xl border border-zinc-300 bg-white px-3 py-2 text-sm shadow-sm transition-all focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              />
            </div>
            <div className="flex items-end">
              <button
                className="group flex items-center gap-2 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2.5 font-medium text-white shadow-lg transition-all duration-200 hover:scale-105 hover:from-indigo-700 hover:to-purple-700 hover:shadow-xl"
                onClick={addTask}
              >
                <Plus className="h-4 w-4" />
                <span>Add Task</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 rounded-xl bg-zinc-100 p-1.5 dark:bg-zinc-800">
          <Filter className="h-4 w-4 text-zinc-500 dark:text-zinc-400" />
          {[
            { id: "all" as const, label: "All", count: tasks.length, icon: ListTodo },
            { id: "active" as const, label: "Active", count: activeTasks, icon: Circle },
            { id: "completed" as const, label: "Completed", count: completedTasks, icon: CheckCircle2 },
          ].map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`group flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
                  filter === tab.id
                    ? "bg-white text-indigo-600 shadow-md dark:bg-zinc-700 dark:text-indigo-400"
                    : "text-zinc-600 hover:bg-white/60 hover:text-indigo-600 dark:text-zinc-400 dark:hover:bg-zinc-700/60 dark:hover:text-indigo-400"
                }`}
              >
                <Icon className={`h-4 w-4 ${filter === tab.id ? "scale-110" : "group-hover:scale-110"} transition-transform`} />
                <span>{tab.label}</span>
                <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-xs dark:bg-zinc-700">
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Tasks List */}
      <div className="space-y-3">
        {sortedTasks.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-gradient-to-br from-zinc-50 to-zinc-100 p-12 text-center dark:border-zinc-700 dark:from-zinc-900 dark:to-zinc-950">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-zinc-200 dark:bg-zinc-800">
              <CheckSquare2 className="h-8 w-8 text-zinc-400 dark:text-zinc-600" />
            </div>
            <p className="text-zinc-500 dark:text-zinc-400">
              {filter === "active"
                ? "No active tasks. Great job! 🎉"
                : filter === "completed"
                ? "No completed tasks yet"
                : "No tasks yet. Add one to get started!"}
            </p>
          </div>
        ) : (
          sortedTasks.map((task) => (
            <div
              key={task.id}
              className={`group rounded-2xl border p-5 shadow-md transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg ${
                task.done
                  ? "border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900/50"
                  : `border-l-4 ${priorityColors[task.priority || "medium"]} bg-white dark:bg-zinc-900`
              }`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-1 items-start gap-3">
                  <button
                    onClick={() => toggleDone(task.id)}
                    className={`mt-1 flex h-5 w-5 items-center justify-center rounded transition-all ${
                      task.done
                        ? "bg-green-500 text-white"
                        : "border-2 border-zinc-300 hover:border-indigo-500 dark:border-zinc-600"
                    }`}
                  >
                    {task.done && <CheckCircle2 className="h-4 w-4" />}
                  </button>
                  <div className="flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={`text-sm font-medium ${
                          task.done
                            ? "text-zinc-400 line-through"
                            : "text-zinc-900 dark:text-zinc-50"
                        }`}
                      >
                        {task.text}
                      </span>
                      {task.category && (
                        <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300">
                          {task.category}
                        </span>
                      )}
                      {!task.done && (
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                            task.priority === "high"
                              ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                              : task.priority === "medium"
                              ? "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-300"
                              : "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                          }`}
                        >
                          {priorityLabels[task.priority || "medium"]}
                        </span>
                      )}
                    </div>
                    {!task.done && (
                      <div className="mt-2 flex gap-2">
                        {(["high", "medium", "low"] as const).map((p) => (
                          <button
                            key={p}
                            onClick={() => updatePriority(task.id, p)}
                            className={`text-xs px-2 py-1 rounded transition-colors ${
                              task.priority === p
                                ? "bg-indigo-100 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300"
                                : "text-zinc-500 hover:text-zinc-700 dark:text-zinc-400 dark:hover:text-zinc-300"
                            }`}
                          >
                            {priorityLabels[p]}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
                <button
                  onClick={() => deleteTask(task.id)}
                  className="group flex items-center gap-1.5 rounded-lg bg-red-100 px-3 py-1.5 text-sm font-medium text-red-700 transition-all duration-200 hover:scale-105 hover:bg-red-200 hover:shadow-md dark:bg-red-900/30 dark:text-red-300 dark:hover:bg-red-900/50"
                  aria-label={`Delete ${task.text}`}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>Delete</span>
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
