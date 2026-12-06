const jwt = require('jsonwebtoken');

function extractToken(req) {
  const headerToken = req.header('x-auth-token');
  if (headerToken) return headerToken;
  const authHeader = req.header('authorization') || '';
  if (authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

const auth = (req, res, next) => {
  const token = extractToken(req);
  if (!token) return res.status(401).json({ message: 'No token, authorization denied' });

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = decoded.user;
    next();
  } catch (err) {
    res.status(401).json({ message: 'Token is not valid' });
  }
};

const optionalAuth = (req, res, next) => {
  const token = extractToken(req);
  if (token) {
    try {
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      req.user = decoded.user;
    } catch {
      // ignore invalid optional token
    }
  }
  next();
};

module.exports = auth;
module.exports.optionalAuth = optionalAuth;
