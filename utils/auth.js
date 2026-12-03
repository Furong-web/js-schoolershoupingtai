const { verifyToken } = require('./token');
const { hasPermission, canAccessResource, checkNoteOwner, RESOURCE_TYPES, ACTIONS } = require('../models/permissionModel');

const checkLogin = (req, res, next) => {
  if (!req.session || !req.session.user) {
    if (req.xhr || req.headers.accept?.includes('application/json')) {
      return res.status(401).json({
        code: 401,
        message: '请先登录'
      });
    }
    return res.redirect('/login');
  }
  next();
};

const checkGuest = (req, res, next) => {
  if (req.session && req.session.user) {
    return res.redirect('/');
  }
  next();
};

const checkRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        code: 401,
        message: '请先登录'
      });
    }

    const userRole = req.session.user.role;
    if (!allowedRoles.includes(userRole)) {
      return res.status(403).json({
        code: 403,
        message: '权限不足'
      });
    }
    next();
  };
};

const checkPermission = (requiredPermission) => {
  return (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        code: 401,
        message: '请先登录'
      });
    }

    const userRole = req.session.user.role;
    if (!userModel.hasPermission(userRole, requiredPermission)) {
      return res.status(403).json({
        code: 403,
        message: '权限不足'
      });
    }
    next();
  };
};

const checkResourcePermission = (resourceType, action) => {
  return async (req, res, next) => {
    if (!req.session || !req.session.user) {
      return res.status(401).json({
        code: 401,
        message: '请先登录'
      });
    }

    const userRole = req.session.user.role;
    const userId = req.session.user.id;
    const result = await canAccessResource(userRole, resourceType, action);

    if (!result.allowed) {
      return res.status(403).json({
        code: 403,
        message: result.reason
      });
    }

    if (req.params.id && (action === ACTIONS.UPDATE || action === ACTIONS.DELETE)) {
      const noteCheck = await checkNoteOwner(req.params.id, userId);
      if (!noteCheck.exists) {
        return res.status(404).json({
          code: 404,
          message: '资源不存在'
        });
      }
      if (!noteCheck.isOwner && userRole !== 'admin') {
        return res.status(403).json({
          code: 403,
          message: '只能操作自己的资源'
        });
      }
    }

    next();
  };
};

const checkNotePublishPermission = async (req, res, next) => {
  if (!req.session || !req.session.user) {
    return res.status(401).json({
      code: 401,
      message: '请先登录'
    });
  }

  const userRole = req.session.user.role;
  const userId = req.session.user.id;
  const noteId = req.params.id;

  if (noteId) {
    const noteCheck = await checkNoteOwner(noteId, userId);
    if (!noteCheck.exists) {
      return res.status(404).json({
        code: 404,
        message: '笔记不存在'
      });
    }
    if (!noteCheck.isOwner && userRole !== 'admin') {
      return res.status(403).json({
        code: 403,
        message: '只能操作自己的笔记'
      });
    }
  }

  const canPublish = await hasPermission(userRole, RESOURCE_TYPES.NOTE, ACTIONS.PUBLISH);
  if (!canPublish) {
    return res.status(403).json({
      code: 403,
      message: '权限不足：需要发布权限'
    });
  }

  next();
};

const verifyTokenAuth = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) {
    return res.status(401).json({
      code: 401,
      message: '未提供token'
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      code: 401,
      message: 'token无效或已过期'
    });
  }

  req.user = decoded;
  next();
};

const securityHeaders = (req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'SAMEORIGIN');
  res.setHeader('X-XSS-Protection', '1; mode=block');
  next();
};

const rateLimiter = (() => {
  const requests = new Map();
  return (req, res, next) => {
    const key = req.ip + (req.session?.user?.id || '');
    const now = Date.now();
    const windowMs = 60 * 1000;
    const maxRequests = 100;

    if (!requests.has(key)) {
      requests.set(key, { count: 1, resetTime: now + windowMs });
      return next();
    }

    const record = requests.get(key);
    if (now > record.resetTime) {
      record.count = 1;
      record.resetTime = now + windowMs;
      return next();
    }

    if (record.count >= maxRequests) {
      return res.status(429).json({
        code: 429,
        message: '请求过于频繁，请稍后再试'
      });
    }

    record.count++;
    next();
  };
})();

module.exports = {
  checkLogin,
  checkGuest,
  checkRole,
  checkPermission,
  checkResourcePermission,
  checkNotePublishPermission,
  verifyTokenAuth,
  securityHeaders,
  rateLimiter
};
