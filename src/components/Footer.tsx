"use client";

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-12 border-t bg-white transition-all duration-300 dark:border-zinc-800 dark:bg-zinc-900 animate-fade-in">
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-3">
          {/* About Section */}
          <div>
            <div className="mb-4 flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600">
                <span className="text-lg font-bold text-white">P</span>
              </div>
              <h3 className="text-lg font-bold text-zinc-900 dark:text-zinc-50">
                Productivity Hub
              </h3>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Your all-in-one productivity companion. Manage tasks, track time, and boost your
              focus with the Pomodoro technique.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h4 className="mb-4 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Features
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <span className="text-zinc-600 dark:text-zinc-400">📊 Dashboard & Analytics</span>
              </li>
              <li>
                <span className="text-zinc-600 dark:text-zinc-400">✓ Task Management</span>
              </li>
              <li>
                <span className="text-zinc-600 dark:text-zinc-400">⏱️ Pomodoro Timer</span>
              </li>
              <li>
                <span className="text-zinc-600 dark:text-zinc-400">⚙️ Customizable Settings</span>
              </li>
            </ul>
          </div>

          {/* Info Section */}
          <div>
            <h4 className="mb-4 text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              About
            </h4>
            <ul className="space-y-2 text-sm text-zinc-600 dark:text-zinc-400">
              <li>Built with Next.js & React</li>
              <li>Fully responsive design</li>
              <li>Dark mode supported</li>
              <li>Data stored locally</li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="mt-8 border-t border-zinc-200 pt-6 dark:border-zinc-800">
          <div className="flex flex-col items-center justify-between gap-4 sm:flex-row">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              © {currentYear} Productivity Hub. All rights reserved.
            </p>
            <div className="flex items-center gap-6 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="flex items-center gap-1">
                <span>Made with</span>
                <span className="text-red-500">❤️</span>
                <span>for productivity</span>
              </span>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}

