const config = require('../config/env');
const { prisma } = require('../config/prisma');
const { verifyToken } = require('../utils/jwt');
const { UnauthorizedError, ForbiddenError } = require('../utils/errors');

function extractToken(req) {
  if (req.cookies && req.cookies[config.cookieName]) {
    return req.cookies[config.cookieName];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

async function authenticate(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) {
      return next(new UnauthorizedError('Authentication required. Please log in.'));
    }

    let decoded;
    try {
      decoded = verifyToken(token);
    } catch (_err) {
      return next(new UnauthorizedError('Invalid or expired session token.'));
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        phone: true,
        role: true,
        avatarUrl: true,
        isActive: true,
        createdAt: true,
        providerProfile: {
          select: {
            id: true,
            businessName: true,
            approvalStatus: true,
            serviceAreas: true,
            primaryCategory: true,
            experienceYears: true,
            startingPrice: true,
            bio: true,
            rejectionReason: true,
          },
        },
      },
    });

    if (!user || !user.isActive) {
      return next(new UnauthorizedError('Account not found or inactive.'));
    }

    req.user = user;
    next();
  } catch (err) {
    next(err);
  }
}

async function optionalAuth(req, _res, next) {
  try {
    const token = extractToken(req);
    if (!token) return next();
    const decoded = verifyToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: {
        id: true,
        name: true,
        email: true,
        role: true,
        isActive: true,
        providerProfile: { select: { id: true, approvalStatus: true } },
      },
    });
    if (user && user.isActive) {
      req.user = user;
    }
  } catch (_err) {
    // Ignore invalid tokens for optional auth
  }
  next();
}

function authorize(...roles) {
  return (req, _res, next) => {
    if (!req.user) {
      return next(new UnauthorizedError('Authentication required.'));
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError('You do not have permission to access this resource.'));
    }
    next();
  };
}

module.exports = { authenticate, optionalAuth, authorize, extractToken };
