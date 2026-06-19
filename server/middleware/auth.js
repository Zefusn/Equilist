const { verifyToken } = require('../config/jwt');

// 认证中间件
function authMiddleware(req, res, next) {
  // 从header获取token
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({
      code: 401,
      msg: '未提供认证token',
      data: null
    });
  }

  const token = authHeader.substring(7); // 移除 "Bearer " 前缀
  const decoded = verifyToken(token);

  if (!decoded) {
    return res.status(401).json({
      code: 401,
      msg: 'token无效或已过期',
      data: null
    });
  }

  // 将用户信息挂载到req对象
  req.user = decoded;
  next();
}

module.exports = authMiddleware;
