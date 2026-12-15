import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function generateAuthToken(user) {
  return jwt.sign(
    {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn }
  );
}

/**
 * Verify Zero-Trust JWT session token
 */
export function verifyZeroTrustToken(req, res, next) {
  const authHeader = req.headers['authorization'];
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      error: 'Access Denied: Missing Zero-Trust Security Token',
      code: 'AUTH_TOKEN_MISSING',
    });
  }

  const token = authHeader.slice(7).trim();
  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    req.user = decoded;
    next();
  } catch {
    return res.status(403).json({
      error: 'Security Token Expired or Invalid',
      code: 'AUTH_TOKEN_INVALID',
    });
  }
}

export function optionalZeroTrustToken(req, _res, next) {
  const authHeader = req.headers['authorization'];
  if (authHeader && authHeader.startsWith('Bearer ')) {
    try {
      req.user = jwt.verify(authHeader.slice(7).trim(), env.jwtSecret);
    } catch {
      req.user = null;
    }
  }
  next();
}

/**
 * Role-Based Access Control (RBAC)
 */
export function requireRole(allowedRoles = []) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        error: 'Forbidden: Insufficient privileges for this enterprise resource',
        code: 'INSUFFICIENT_PERMISSIONS',
      });
    }
    next();
  };
}

/**
 * Generate Short-Lived Anti-Leak Signed Token
 * Encodes user ID, client IP, resource ID, and short expiry timestamp
 */
export function generateSignedContentToken(userId, ipAddress, resourceId, durationMinutes = 15) {
  return jwt.sign(
    {
      sub: userId,
      ip: ipAddress,
      res: resourceId,
      purpose: 'STREAMING_DECRYPT',
      watermarkToken: `WM-${userId}-${Date.now().toString(36)}`,
    },
    env.jwtSecret,
    { expiresIn: `${durationMinutes}m` }
  );
}

export function verifySignedContentToken(token) {
  return jwt.verify(token, env.jwtSecret);
}
