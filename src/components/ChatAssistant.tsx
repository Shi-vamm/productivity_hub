"use client";
import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: number;
}

export default function ChatAssistant() {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isMinimized, setIsMinimized] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    // Load saved messages
    const saved = localStorage.getItem("promo:chat-messages");
    if (saved) {
      setMessages(JSON.parse(saved));
    } else {
      // Initial welcome message
      const welcomeMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: "👋 Hello! I'm your productivity assistant. I can help you with:\n\n• Managing tasks and priorities\n• Understanding your productivity stats\n• Setting up Pomodoro sessions\n• Answering questions about the app\n• Providing productivity tips\n\nWhat would you like to know?",
        timestamp: Date.now(),
      };
      setMessages([welcomeMessage]);
    }
  }, []);

  useEffect(() => {
    // Save messages
    if (messages.length > 0) {
      localStorage.setItem("promo:chat-messages", JSON.stringify(messages));
    }
    // Scroll to bottom
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function getContextualResponse(userInput: string): string {
    const lowerInput = userInput.toLowerCase();

    // Get current app data for context
    const tasksRaw = localStorage.getItem("promo:tasks");
    const tasks = tasksRaw ? JSON.parse(tasksRaw) : [];
    const activeTasks = tasks.filter((t: any) => !t.done).length;
    const completedTasks = tasks.filter((t: any) => t.done).length;

    const sessionsRaw = localStorage.getItem("promo:sessions");
    const sessions = sessionsRaw ? JSON.parse(sessionsRaw) : [];
    const workSessions = sessions.filter((s: any) => s.mode === "work" && s.completed).length;

    // Task-related queries
    if (lowerInput.includes("task") || lowerInput.includes("todo")) {
      if (lowerInput.includes("how many") || lowerInput.includes("count")) {
        return `📊 You currently have:\n• ${activeTasks} active task${activeTasks !== 1 ? "s" : ""}\n• ${completedTasks} completed task${completedTasks !== 1 ? "s" : ""}\n• ${tasks.length} total task${tasks.length !== 1 ? "s" : ""}\n\n${activeTasks > 0 ? `You have ${activeTasks} task${activeTasks !== 1 ? "s" : ""} to complete. Keep going! 💪` : "Great job! All tasks are completed! 🎉"}`;
      }
      if (lowerInput.includes("add") || lowerInput.includes("create") || lowerInput.includes("new")) {
        return "To add a new task:\n1. Go to the Tasks tab\n2. Type your task in the input field\n3. Set priority (High/Medium/Low)\n4. Optionally add a category\n5. Click 'Add Task'\n\n💡 Tip: Use high priority for urgent tasks!";
      }
      if (lowerInput.includes("complete") || lowerInput.includes("done") || lowerInput.includes("finish")) {
        return `You've completed ${completedTasks} task${completedTasks !== 1 ? "s" : ""} so far! 🎉\n\nTo complete a task, simply check the checkbox next to it in the Tasks tab. Completed tasks will be marked with a strikethrough.`;
      }
      return `I can help you with tasks! You have ${activeTasks} active task${activeTasks !== 1 ? "s" : ""} and ${completedTasks} completed. Ask me about:\n• How to add tasks\n• Task priorities\n• Task categories\n• Your task statistics`;
    }

    // Pomodoro-related queries
    if (lowerInput.includes("pomodoro") || lowerInput.includes("timer") || lowerInput.includes("focus")) {
      if (lowerInput.includes("how many") || lowerInput.includes("sessions") || lowerInput.includes("count")) {
        return `⏱️ Pomodoro Statistics:\n• ${workSessions} work session${workSessions !== 1 ? "s" : ""} completed\n• Great job staying focused! 🎯\n\nTo start a Pomodoro session:\n1. Go to the Timer tab\n2. Set your work duration (default: 25 min)\n3. Set break duration (default: 5 min)\n4. Click Start!`;
      }
      if (lowerInput.includes("start") || lowerInput.includes("begin")) {
        return "To start a Pomodoro session:\n1. Navigate to the Timer tab\n2. Adjust work/break durations if needed\n3. Click the 'Start' button\n4. Focus on your work until the timer completes\n5. Take a break when it's done!\n\n💡 The Pomodoro Technique helps maintain focus and prevent burnout.";
      }
      if (lowerInput.includes("what") || lowerInput.includes("explain")) {
        return "🍅 The Pomodoro Technique:\n\n• Work for 25 minutes (or your chosen duration)\n• Take a 5-minute break\n• Repeat 4 times\n• Take a longer 15-30 minute break\n\nBenefits:\n✓ Improved focus\n✓ Better time management\n✓ Reduced mental fatigue\n✓ Increased productivity\n\nTry it out in the Timer tab!";
      }
      return `You've completed ${workSessions} work session${workSessions !== 1 ? "s" : ""}! 🎯\n\nI can help you with:\n• Starting Pomodoro sessions\n• Understanding the technique\n• Setting custom durations\n• Viewing your session history`;
    }

    // Statistics/Dashboard queries
    if (lowerInput.includes("stat") || lowerInput.includes("dashboard") || lowerInput.includes("progress") || lowerInput.includes("productivity")) {
      return `📊 Your Productivity Overview:\n\n• Active Tasks: ${activeTasks}\n• Completed Tasks: ${completedTasks}\n• Work Sessions: ${workSessions}\n\nVisit the Dashboard tab to see:\n• Detailed statistics\n• Completion rates\n• Work time tracking\n• Productivity insights\n\n💡 Tip: Check your History tab to see trends over time!`;
    }

    // Settings queries
    if (lowerInput.includes("setting") || lowerInput.includes("theme") || lowerInput.includes("dark mode") || lowerInput.includes("notification")) {
      return "⚙️ Settings Help:\n\nYou can customize:\n• Theme (Light/Dark/System)\n• Default Pomodoro durations\n• Notifications\n• Sound alerts\n• Auto-start breaks\n\nGo to the Settings tab to adjust these preferences!";
    }

    // Greetings
    if (lowerInput.includes("hello") || lowerInput.includes("hi") || lowerInput.includes("hey")) {
      return "👋 Hello! I'm here to help you be more productive. You can ask me about:\n\n• Your tasks and progress\n• Pomodoro timer usage\n• Productivity statistics\n• App features and settings\n• General productivity tips\n\nWhat would you like to know?";
    }

    // Help queries
    if (lowerInput.includes("help") || lowerInput.includes("what can you")) {
      return "🤖 I'm your Productivity Assistant! I can help with:\n\n📝 **Tasks**\n• View task statistics\n• Learn how to add/manage tasks\n• Understand priorities\n\n⏱️ **Pomodoro Timer**\n• Start sessions\n• View session history\n• Understand the technique\n\n📊 **Statistics**\n• View your productivity metrics\n• Check completion rates\n• See work time\n\n⚙️ **Settings**\n• Customize the app\n• Change themes\n• Configure notifications\n\nJust ask me anything!";
    }

    // Productivity tips
    if (lowerInput.includes("tip") || lowerInput.includes("advice") || lowerInput.includes("improve")) {
      const tips = [
        "💡 Break large tasks into smaller, manageable chunks",
        "🎯 Use the Pomodoro Technique to maintain focus",
        "📌 Prioritize tasks by importance and urgency",
        "✅ Complete high-priority tasks first thing in the morning",
        "⏰ Set specific time blocks for different activities",
        "🔄 Take regular breaks to avoid burnout",
        "📝 Write down tasks to clear your mind",
        "🎯 Focus on one task at a time",
      ];
      return `Here are some productivity tips:\n\n${tips[Math.floor(Math.random() * tips.length)]}\n\n${tips[Math.floor(Math.random() * tips.length)]}\n\n${tips[Math.floor(Math.random() * tips.length)]}\n\nWant more tips? Just ask!`;
    }

    // Default response
    return `I understand you're asking about "${userInput}". Let me help!\n\nI can assist with:\n• Task management\n• Pomodoro timer\n• Productivity statistics\n• App features\n• Productivity tips\n\nTry asking:\n• "How many tasks do I have?"\n• "How do I start a Pomodoro?"\n• "Show my statistics"\n• "Give me productivity tips"\n\nWhat would you like to know?`;
  }

  async function handleSend() {
    const text = input.trim();
    if (!text || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: "user",
      content: text,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    // Simulate thinking time for better UX
    await new Promise((resolve) => setTimeout(resolve, 500));

    const response = getContextualResponse(text);
    const assistantMessage: Message = {
      id: (Date.now() + 1).toString(),
      role: "assistant",
      content: response,
      timestamp: Date.now(),
    };

    setMessages((prev) => [...prev, assistantMessage]);
    setIsLoading(false);
    inputRef.current?.focus();
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function clearChat() {
    if (confirm("Clear all chat messages?")) {
      setMessages([]);
      localStorage.removeItem("promo:chat-messages");
      // Reset welcome message
      const welcomeMessage: Message = {
        id: Date.now().toString(),
        role: "assistant",
        content: "👋 Hello! I'm your productivity assistant. How can I help you today?",
        timestamp: Date.now(),
      };
      setMessages([welcomeMessage]);
    }
  }

  return (
    <div className="w-full space-y-6">
      <div>
        <h2 className="mb-2 text-2xl font-bold text-zinc-900 dark:text-zinc-50">
          Chat Assistant
        </h2>
        <p className="text-zinc-600 dark:text-zinc-400">
          Ask me anything about your productivity and the app
        </p>
      </div>

      <div className="flex h-[600px] flex-col rounded-xl border bg-white shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
        {/* Chat Header */}
        <div className="flex items-center justify-between border-b border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-500 to-purple-600">
              <span className="text-xl">🤖</span>
            </div>
            <div>
              <h3 className="font-semibold text-zinc-900 dark:text-zinc-50">Productivity Assistant</h3>
              <p className="text-xs text-zinc-500 dark:text-zinc-400">Always here to help</p>
            </div>
          </div>
          <button
            onClick={clearChat}
            className="rounded-lg px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-800"
          >
            Clear
          </button>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  message.role === "user"
                    ? "bg-indigo-600 text-white"
                    : "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                }`}
              >
                <div className="whitespace-pre-wrap text-sm">{message.content}</div>
                <div
                  className={`mt-1 text-xs ${
                    message.role === "user"
                      ? "text-indigo-100"
                      : "text-zinc-500 dark:text-zinc-400"
                  }`}
                >
                  {new Date(message.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </div>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="rounded-2xl bg-zinc-100 px-4 py-3 dark:bg-zinc-800">
                <div className="flex gap-1">
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.3s]"></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400 [animation-delay:-0.15s]"></span>
                  <span className="h-2 w-2 animate-bounce rounded-full bg-zinc-400"></span>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="border-t border-zinc-200 p-4 dark:border-zinc-800">
          <div className="flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask me anything about productivity..."
              className="flex-1 rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-200 dark:border-zinc-700 dark:bg-zinc-800 dark:text-zinc-50"
              disabled={isLoading}
            />
            <button
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              className="rounded-lg bg-gradient-to-r from-indigo-600 to-purple-600 px-6 py-2 font-medium text-white transition-all hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Send
            </button>
          </div>
          <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
            💡 Try: "How many tasks do I have?", "Start a Pomodoro", "Show my stats"
          </p>
        </div>
      </div>
    </div>
  );
}

