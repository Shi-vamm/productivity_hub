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
    return { tasks: {} };
  }
}

// Fallback: Write to file
function writeDataFile(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Get all tasks for user
async function getTasks(req, res) {
  try {
    const userId = req.user.id;

    // Try MySQL first
    try {
      const tasks = await query(
        'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
        [userId]
      );

      // Convert MySQL format to frontend format
      const formattedTasks = tasks.map((task) => ({
        id: task.id,
        text: task.text,
        done: Boolean(task.done),
        priority: task.priority || 'medium',
        category: task.category || undefined,
        createdAt: task.created_at,
        completedAt: task.completed_at || undefined,
      }));

      return res.json(formattedTasks);
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      const userTasks = data.tasks[userId] || [];
      return res.json(userTasks);
    }
  } catch (error) {
    console.error('Get tasks error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Create task
async function createTask(req, res) {
  try {
    const userId = req.user.id;
    const task = req.body;

    // Try MySQL first
    try {
      await query(
        'INSERT INTO tasks (id, user_id, text, done, priority, category, created_at, completed_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
        [
          task.id,
          userId,
          task.text,
          task.done || false,
          task.priority || 'medium',
          task.category || null,
          task.createdAt || Date.now(),
          task.completedAt || null,
        ]
      );

      const tasks = await query(
        'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
        [userId]
      );

      const formattedTasks = tasks.map((t) => ({
        id: t.id,
        text: t.text,
        done: Boolean(t.done),
        priority: t.priority || 'medium',
        category: t.category || undefined,
        createdAt: t.created_at,
        completedAt: t.completed_at || undefined,
      }));

      return res.json({ ok: true, tasks: formattedTasks });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.tasks[userId] = data.tasks[userId] || [];
      data.tasks[userId].unshift(task);
      writeDataFile(data);
      return res.json({ ok: true, tasks: data.tasks[userId] });
    }
  } catch (error) {
    console.error('Create task error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Update task
async function updateTask(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;
    const updates = req.body;

    // Try MySQL first
    try {
      // Check if task exists and belongs to user
      const existing = await query(
        'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
        [id, userId]
      );

      if (existing.length === 0) {
        return res.status(404).json({ error: 'Task not found' });
      }

      // Build update query dynamically
      const updateFields = [];
      const updateValues = [];

      if (updates.text !== undefined) {
        updateFields.push('text = ?');
        updateValues.push(updates.text);
      }
      if (updates.done !== undefined) {
        updateFields.push('done = ?');
        updateValues.push(updates.done);
      }
      if (updates.priority !== undefined) {
        updateFields.push('priority = ?');
        updateValues.push(updates.priority);
      }
      if (updates.category !== undefined) {
        updateFields.push('category = ?');
        updateValues.push(updates.category || null);
      }
      if (updates.completedAt !== undefined) {
        updateFields.push('completed_at = ?');
        updateValues.push(updates.completedAt || null);
      }

      updateValues.push(id, userId);

      await query(
        `UPDATE tasks SET ${updateFields.join(', ')} WHERE id = ? AND user_id = ?`,
        updateValues
      );

      const updated = await query(
        'SELECT * FROM tasks WHERE id = ? AND user_id = ?',
        [id, userId]
      );

      const formattedTask = {
        id: updated[0].id,
        text: updated[0].text,
        done: Boolean(updated[0].done),
        priority: updated[0].priority || 'medium',
        category: updated[0].category || undefined,
        createdAt: updated[0].created_at,
        completedAt: updated[0].completed_at || undefined,
      };

      return res.json({ ok: true, task: formattedTask });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.tasks[userId] = data.tasks[userId] || [];
      const index = data.tasks[userId].findIndex((t) => t.id === id);

      if (index === -1) {
        return res.status(404).json({ error: 'Task not found' });
      }

      data.tasks[userId][index] = {
        ...data.tasks[userId][index],
        ...updates,
      };
      writeDataFile(data);
      return res.json({ ok: true, task: data.tasks[userId][index] });
    }
  } catch (error) {
    console.error('Update task error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Delete task
async function deleteTask(req, res) {
  try {
    const userId = req.user.id;
    const { id } = req.params;

    // Try MySQL first
    try {
      await query('DELETE FROM tasks WHERE id = ? AND user_id = ?', [id, userId]);

      const tasks = await query(
        'SELECT * FROM tasks WHERE user_id = ? ORDER BY created_at DESC',
        [userId]
      );

      const formattedTasks = tasks.map((t) => ({
        id: t.id,
        text: t.text,
        done: Boolean(t.done),
        priority: t.priority || 'medium',
        category: t.category || undefined,
        createdAt: t.created_at,
        completedAt: t.completed_at || undefined,
      }));

      return res.json({ ok: true, tasks: formattedTasks });
    } catch (dbError) {
      // Fallback to file storage
      const data = readDataFile();
      data.tasks[userId] = data.tasks[userId] || [];
      data.tasks[userId] = data.tasks[userId].filter((t) => t.id !== id);
      writeDataFile(data);
      return res.json({ ok: true, tasks: data.tasks[userId] });
    }
  } catch (error) {
    console.error('Delete task error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  getTasks,
  createTask,
  updateTask,
  deleteTask,
};

