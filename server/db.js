const mysql = require('mysql2/promise');

// Database configuration
const dbConfig = {
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'productivity_hub',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
  charset: 'utf8mb4',
};

// Create connection pool
const pool = mysql.createPool(dbConfig);

// Test connection
async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('✅ MySQL database connected successfully');
    connection.release();
    
    // Initialize database tables if they don't exist
    await initializeDatabase();
  } catch (error) {
    console.error('❌ Database connection error:', error.message);
    console.log('⚠️  Falling back to file-based storage (data.json)');
  }
}

// Initialize database tables
async function initializeDatabase() {
  const createTables = [
    `CREATE TABLE IF NOT EXISTS users (
      id VARCHAR(255) PRIMARY KEY,
      username VARCHAR(255) UNIQUE NOT NULL,
      password_hash VARCHAR(255) NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    
    `CREATE TABLE IF NOT EXISTS tasks (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      text TEXT NOT NULL,
      done TINYINT(1) DEFAULT 0,
      priority ENUM('low', 'medium', 'high') DEFAULT 'medium',
      category VARCHAR(255),
      created_at BIGINT NOT NULL,
      completed_at BIGINT,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_tasks_user_id (user_id),
      INDEX idx_tasks_created_at (created_at)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    
    `CREATE TABLE IF NOT EXISTS pomodoro_sessions (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      mode ENUM('work', 'break') NOT NULL,
      duration INT NOT NULL,
      completed TINYINT(1) DEFAULT 0,
      timestamp BIGINT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_sessions_user_id (user_id),
      INDEX idx_sessions_timestamp (timestamp)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`,
    
    `CREATE TABLE IF NOT EXISTS activities (
      id VARCHAR(255) PRIMARY KEY,
      user_id VARCHAR(255) NOT NULL,
      type ENUM('task', 'pomodoro', 'settings', 'system') NOT NULL,
      action VARCHAR(255) NOT NULL,
      description TEXT,
      icon VARCHAR(50),
      details JSON,
      timestamp BIGINT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      INDEX idx_activities_user_id (user_id),
      INDEX idx_activities_timestamp (timestamp)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;`
  ];

  try {
    const connection = await pool.getConnection();
    
    // Execute each CREATE TABLE statement separately
    for (const sql of createTables) {
      await connection.query(sql);
    }
    
    connection.release();
    console.log('✅ Database tables initialized');
  } catch (error) {
    console.error('❌ Error initializing database tables:', error.message);
    throw error;
  }
}

// Execute query helper
async function query(sql, params = []) {
  try {
    const [results] = await pool.execute(sql, params);
    return results;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
}

// Get connection from pool
async function getConnection() {
  return await pool.getConnection();
}

module.exports = {
  pool,
  query,
  getConnection,
  testConnection,
  initializeDatabase,
};

