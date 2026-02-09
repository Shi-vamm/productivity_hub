# Backend API Structure

This backend follows a modular architecture with clear separation of concerns.

## Project Structure

```
server/
├── db.js                    # MySQL database connection and initialization
├── server.js                # Main server file
├── middleware/
│   └── auth.js             # Authentication middleware
├── controllers/
│   ├── authController.js   # Authentication logic (register, login, getMe)
│   ├── taskController.js   # Task CRUD operations
│   ├── pomodoroController.js # Pomodoro session management
│   ├── activityController.js  # Activity feed management
│   └── statisticsController.js # Statistics calculation
└── routes/
    ├── authRoutes.js       # Authentication routes
    ├── taskRoutes.js       # Task routes
    ├── pomodoroRoutes.js   # Pomodoro routes
    ├── activityRoutes.js   # Activity routes
    └── statisticsRoutes.js # Statistics routes
```

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - Update database credentials and JWT secret

3. **Setup MySQL database:**
   - Create a MySQL database named `productivity_hub` (or your preferred name)
   - Update `DB_NAME` in `.env`
   - The tables will be created automatically on first run

4. **Start the server:**
   ```bash
   npm run server
   # or for development with auto-reload:
   npm run server:dev
   ```

## Database Schema

The following tables are automatically created:

- **users**: User accounts
- **tasks**: User tasks
- **pomodoro_sessions**: Pomodoro timer sessions
- **activities**: Activity feed entries

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login user
- `GET /api/auth/me` - Get current user (protected)

### Tasks
- `GET /api/tasks` - Get all tasks (protected)
- `POST /api/tasks` - Create task (protected)
- `PUT /api/tasks/:id` - Update task (protected)
- `DELETE /api/tasks/:id` - Delete task (protected)

### Pomodoro
- `GET /api/pomodoro/sessions` - Get all sessions (protected)
- `POST /api/pomodoro/sessions` - Create session (protected)

### Activities
- `GET /api/activities` - Get all activities (protected)
- `POST /api/activities` - Create activity (protected)
- `DELETE /api/activities` - Delete all activities (protected)

### Statistics
- `GET /api/statistics` - Get user statistics (protected)

## Fallback to File Storage

If MySQL is not available, the backend automatically falls back to file-based storage using `data.json`. This ensures the application works even without a database setup.

## Authentication

All protected routes require a JWT token in the Authorization header:
```
Authorization: Bearer <token>
```

Tokens expire after 30 days.

