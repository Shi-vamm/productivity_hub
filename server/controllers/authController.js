const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { query } = require('../db');
const fs = require('fs');
const path = require('path');

const JWT_SECRET = process.env.PROMO_JWT_SECRET || 'promo-secret';
const DATA_FILE = path.join(__dirname, '..', 'data.json');

// Fallback: Read from file
function readDataFile() {
  try {
    const raw = fs.readFileSync(DATA_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch (e) {
    return { users: [] };
  }
}

// Fallback: Write to file
function writeDataFile(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

// Register user
async function register(req, res) {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'Missing username or password' });
    }

    // Try MySQL first
    try {
      // Check if user exists
      const existingUsers = await query(
        'SELECT id FROM users WHERE username = ?',
        [username]
      );

      if (existingUsers.length > 0) {
        return res.status(400).json({ error: 'User already exists' });
      }

      // Hash password
      const hash = await bcrypt.hash(password, 10);
      const userId = Date.now().toString();

      // Create user
      await query(
        'INSERT INTO users (id, username, password_hash) VALUES (?, ?, ?)',
        [userId, username, hash]
      );

      // Generate token
      const token = jwt.sign(
        { id: userId, username },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      return res.json({
        token,
        user: { id: userId, username },
      });
    } catch (dbError) {
      // Fallback to file storage
      console.log('MySQL not available, using file storage');
      const data = readDataFile();
      const existing = data.users.find((u) => u.username === username);

      if (existing) {
        return res.status(400).json({ error: 'User already exists' });
      }

      const hash = await bcrypt.hash(password, 10);
      const user = {
        id: Date.now().toString(),
        username,
        passwordHash: hash,
      };

      data.users.push(user);
      writeDataFile(data);

      const token = jwt.sign(
        { id: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      return res.json({
        token,
        user: { id: user.id, username: user.username },
      });
    }
  } catch (error) {
    console.error('Register error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Login user
async function login(req, res) {
  try {
    const { username, password } = req.body || {};

    if (!username || !password) {
      return res.status(400).json({ error: 'Missing username or password' });
    }

    // Try MySQL first
    try {
      const users = await query(
        'SELECT id, username, password_hash FROM users WHERE username = ?',
        [username]
      );

      if (users.length === 0) {
        return res.status(400).json({ error: 'Invalid username or password' });
      }

      const user = users[0];
      const ok = await bcrypt.compare(password, user.password_hash);

      if (!ok) {
        return res.status(400).json({ error: 'Invalid username or password' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      return res.json({
        token,
        user: { id: user.id, username: user.username },
      });
    } catch (dbError) {
      // Fallback to file storage
      console.log('MySQL not available, using file storage');
      const data = readDataFile();
      const user = data.users.find((u) => u.username === username);

      if (!user) {
        return res.status(400).json({ error: 'Invalid username or password' });
      }

      const ok = await bcrypt.compare(password, user.passwordHash);

      if (!ok) {
        return res.status(400).json({ error: 'Invalid username or password' });
      }

      const token = jwt.sign(
        { id: user.id, username: user.username },
        JWT_SECRET,
        { expiresIn: '30d' }
      );

      return res.json({
        token,
        user: { id: user.id, username: user.username },
      });
    }
  } catch (error) {
    console.error('Login error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

// Get current user
async function getMe(req, res) {
  try {
    return res.json({
      id: req.user.id,
      username: req.user.username,
    });
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({ error: 'Internal server error' });
  }
}

module.exports = {
  register,
  login,
  getMe,
};

