const jwt = require('jsonwebtoken');

function getJwtSecret() {
  return process.env.JWT_SECRET || process.env.SESSION_SECRET || 'dev-secret-change-me';
}

function parseBearerToken(req) {
  const header = req.headers && (req.headers.authorization || req.headers.Authorization);
  if (!header || typeof header !== 'string') return null;
  const [type, token] = header.split(' ');
  if (type !== 'Bearer' || !token) return null;
  return token.trim();
}

function optionalOwnerAuth(req, res, next) {
  const token = parseBearerToken(req);
  if (!token) return next();

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.owner = payload;
    return next();
  } catch {
    return next();
  }
}

function requireOwnerAuth(req, res, next) {
  const token = parseBearerToken(req);
  if (!token) return res.status(401).json({ success: false, message: 'Unauthorized' });

  try {
    const payload = jwt.verify(token, getJwtSecret());
    req.owner = payload;
    return next();
  } catch {
    return res.status(401).json({ success: false, message: 'Invalid token' });
  }
}

module.exports = {
  optionalOwnerAuth,
  requireOwnerAuth,
};
