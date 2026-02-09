const { query } = require('../db');
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data.json');

// Fallback: Read from file
function readDataFile() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return { tasks: {}, sessions: {} };
  }
}

// Get statistics for user
async function getStatistics(req, res) {
  try {
    const userId = req.user.id;

    // Try MySQL first
    try {
      // Get tasks
      const tasks = await query(
        'SELECT * FROM tasks WHERE user_id = ?',
        [userId]
      );

      // Get sessions
      const sessions = await query(
        'SELECT * FROM pomodoro_sessions WHERE user_id = ? AND completed = 1',
        [userId]
      );

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTimestamp = today.getTime();

      const completedTasks = tasks.filter((t) => t.done);
      const todayCompleted = completedTasks.filter(
        (t) => t.completed_at && t.completed_at >= todayTimestamp
      );

      const workSessions = sessions.filter((s) => s.mode === 'work');
      const breakSessions = sessions.filter((s) => s.mode === 'break');

      const totalWorkTime = workSessions.reduce((sum, s) => sum + s.duration, 0);
      const todayWorkSessions = workSessions.filter(
        (s) => s.timestamp >= todayTimestamp
      );
      const todayWorkTime = todayWorkSessions.reduce(
        (sum, s) => sum + s.duration,
        0
      );

      return res.json({
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        activeTasks: tasks.filter((t) => !t.done).length,
        totalWorkSessions: workSessions.length,
        totalBreakSessions: breakSessions.length,
        totalWorkTime,
        todayWorkTime,
        todayCompletedTasks: todayCompleted.length,
      });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      const tasks = data.tasks[userId] || [];
      const sessions = data.sessions[userId] || [];

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const todayTimestamp = today.getTime();

      const completedTasks = tasks.filter((t) => t.done);
      const todayCompleted = completedTasks.filter(
        (t) => t.completedAt && t.completedAt >= todayTimestamp
      );

      const workSessions = sessions.filter(
        (s) => s.mode === 'work' && s.completed
      );
      const breakSessions = sessions.filter(
        (s) => s.mode === 'break' && s.completed
      );

      const totalWorkTime = workSessions.reduce((sum, s) => sum + s.duration, 0);
      const todayWorkSessions = workSessions.filter(
        (s) => s.timestamp >= todayTimestamp
      );
      const todayWorkTime = todayWorkSessions.reduce(
        (sum, s) => sum + s.duration,
        0
      );

      return res.json({
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        activeTasks: tasks.filter((t) => !t.done).length,
        totalWorkSessions: workSessions.length,
        totalBreakSessions: breakSessions.length,
        totalWorkTime,
        todayWorkTime,
        todayCompletedTasks: todayCompleted.length,
      });
    }
  } catch (error) {
    console.error('Get statistics error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getStatistics,
};

