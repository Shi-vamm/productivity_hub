const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.PROMO_JWT_SECRET || 'promo-secret';

// Authentication middleware
function authMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization;
    
    if (!auth) {
      return res.status(401).json({ error: 'Unauthorized - No token provided' });
    }

    const parts = auth.split(' ');
    
    if (parts.length !== 2 || parts[0] !== 'Bearer') {
      return res.status(401).json({ error: 'Unauthorized - Invalid token format' });
    }

    const token = parts[1];

    try {
      const payload = jwt.verify(token, JWT_SECRET);
      req.user = payload; // { id, username }
      next();
    } catch (err) {
      if (err.name === 'TokenExpiredError') {
        return res.status(401).json({ error: 'Token expired' });
      }
      return res.status(401).json({ error: 'Invalid token' });
    }
  } catch (error) {
    return res.status(500).json({ error: 'Authentication error' });
  }
}

// Optional auth middleware (doesn't fail if no token)
function optionalAuthMiddleware(req, res, next) {
  try {
    const auth = req.headers.authorization;
    
    if (auth) {
      const parts = auth.split(' ');
      if (parts.length === 2 && parts[0] === 'Bearer') {
        try {
          const payload = jwt.verify(parts[1], JWT_SECRET);
          req.user = payload;
        } catch (err) {
          // Ignore invalid tokens in optional auth
        }
      }
    }
    
    next();
  } catch (error) {
    next();
  }
}

module.exports = {
  authMiddleware,
  optionalAuthMiddleware,
};

