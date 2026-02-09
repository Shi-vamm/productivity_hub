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
    return { sessions: {} };
  }
}

// Fallback: Write to file
function writeDataFile(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Get all sessions for user
async function getSessions(req, res) {
  try {
    const userId = req.user.id;

    // Try MySQL first
    try {
      const sessions = await query(
        'SELECT * FROM pomodoro_sessions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50',
        [userId]
      );

      const formattedSessions = sessions.map((session) => ({
        id: session.id,
        mode: session.mode,
        duration: session.duration,
        completed: Boolean(session.completed),
        timestamp: session.timestamp,
      }));

      return res.json(formattedSessions);
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      const userSessions = data.sessions[userId] || [];
      return res.json(userSessions);
    }
  } catch (error) {
    console.error('Get sessions error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Create session
async function createSession(req, res) {
  try {
    const userId = req.user.id;
    const session = req.body;

    // Try MySQL first
    try {
      await query(
        'INSERT INTO pomodoro_sessions (id, user_id, mode, duration, completed, timestamp) VALUES (?, ?, ?, ?, ?, ?)',
        [
          session.id,
          userId,
          session.mode,
          session.duration,
          session.completed || false,
          session.timestamp,
        ]
      );

      // Get all sessions (keep last 50)
      const allSessions = await query(
        'SELECT * FROM pomodoro_sessions WHERE user_id = ? ORDER BY timestamp DESC LIMIT 50',
        [userId]
      );

      // Delete older sessions
      if (allSessions.length > 50) {
        const idsToKeep = allSessions.slice(0, 50).map((s) => s.id);
        await query(
          `DELETE FROM pomodoro_sessions WHERE user_id = ? AND id NOT IN (${idsToKeep.map(() => '?').join(',')})`,
          [userId, ...idsToKeep]
        );
      }

      const formattedSessions = allSessions.map((s) => ({
        id: s.id,
        mode: s.mode,
        duration: s.duration,
        completed: Boolean(s.completed),
        timestamp: s.timestamp,
      }));

      return res.json({ ok: true, sessions: formattedSessions });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.sessions[userId] = data.sessions[userId] || [];
      data.sessions[userId].unshift(session);
      // Keep last 50
      data.sessions[userId] = data.sessions[userId].slice(0, 50);
      writeDataFile(data);
      return res.json({ ok: true, sessions: data.sessions[userId] });
    }
  } catch (error) {
    console.error('Create session error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getSessions,
  createSession,
};

