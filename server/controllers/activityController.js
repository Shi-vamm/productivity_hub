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
    return { activities: {} };
  }
}

// Fallback: Write to file
function writeDataFile(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Get all activities for user
async function getActivities(req, res) {
  try {
    const userId = req.user.id;

    // Try MySQL first
    try {
      const activities = await query(
        'SELECT * FROM activities WHERE user_id = ? ORDER BY timestamp DESC LIMIT 100',
        [userId]
      );

      const formattedActivities = activities.map((activity) => ({
        id: activity.id,
        type: activity.type,
        action: activity.action,
        description: activity.description,
        icon: activity.icon,
        details: activity.details ? JSON.parse(activity.details) : undefined,
        timestamp: activity.timestamp,
      }));

      return res.json(formattedActivities);
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      const userActivities = data.activities[userId] || [];
      return res.json(userActivities);
    }
  } catch (error) {
    console.error('Get activities error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Create activity
async function createActivity(req, res) {
  try {
    const userId = req.user.id;
    const activity = req.body;

    // Try MySQL first
    try {
      await query(
        'INSERT INTO activities (id, user_id, type, action, description, icon, details, timestamp) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          activity.id,
          userId,
          activity.type,
          activity.action,
          activity.description || null,
          activity.icon || null,
          activity.details ? JSON.stringify(activity.details) : null,
          activity.timestamp || Date.now(),
        ]
      );

      // Get all activities (keep last 100)
      const allActivities = await query(
        'SELECT * FROM activities WHERE user_id = ? ORDER BY timestamp DESC LIMIT 100',
        [userId]
      );

      // Delete older activities
      if (allActivities.length > 100) {
        const idsToKeep = allActivities.slice(0, 100).map((a) => a.id);
        await query(
          `DELETE FROM activities WHERE user_id = ? AND id NOT IN (${idsToKeep.map(() => '?').join(',')})`,
          [userId, ...idsToKeep]
        );
      }

      const formattedActivities = allActivities.map((a) => ({
        id: a.id,
        type: a.type,
        action: a.action,
        description: a.description,
        icon: a.icon,
        details: a.details ? JSON.parse(a.details) : undefined,
        timestamp: a.timestamp,
      }));

      return res.json({ ok: true, activities: formattedActivities });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.activities[userId] = data.activities[userId] || [];
      data.activities[userId].unshift(activity);
      // Keep last 100
      data.activities[userId] = data.activities[userId].slice(0, 100);
      writeDataFile(data);
      return res.json({ ok: true, activities: data.activities[userId] });
    }
  } catch (error) {
    console.error('Create activity error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Delete all activities for user
async function deleteActivities(req, res) {
  try {
    const userId = req.user.id;

    // Try MySQL first
    try {
      await query('DELETE FROM activities WHERE user_id = ?', [userId]);
      return res.json({ ok: true, activities: [] });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.activities[userId] = [];
      writeDataFile(data);
      return res.json({ ok: true, activities: [] });
    }
  } catch (error) {
    console.error('Delete activities error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getActivities,
  createActivity,
  deleteActivities,
};

