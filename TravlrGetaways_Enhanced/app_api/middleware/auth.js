const jwt = require('jsonwebtoken');
const config = require('../../config');

/**
 * JWT authorization middleware.
 * - Requires a Bearer token
 * - Verifies token before allowing access to protected routes
 * - Attaches decoded token to req.auth on success
 */
function authenticateJWT(req, res, next) {
  const authHeader = req.headers.authorization || '';

  if (!authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Authorization header must be a Bearer token' });
  }

  const token = authHeader.substring(7).trim();

  if (!token) {
    return res.status(401).json({ message: 'Missing Bearer token' });
  }

  if (!config.jwtSecret) {
    // Fail closed if the server is misconfigured
    return res.status(500).json({ message: 'Server misconfiguration: JWT secret not set' });
  }

  jwt.verify(token, config.jwtSecret, (err, decoded) => {
    if (err) {
      return res.status(401).json({ message: 'Invalid or expired token' });
    }
    req.auth = decoded;
    return next();
  });
}

module.exports = {
  authenticateJWT
};
