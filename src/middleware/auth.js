// 认证中间件（未来功能）
// 当前版本暂不启用，后续可以集成JWT或Session认证

const config = require('../../config/default.json');

/**
 * 简单的HTTP Basic认证中间件
 * 仅作为示例，生产环境建议使用JWT或OAuth
 */
function basicAuth(req, res, next) {
  if (!config.auth.enabled) {
    return next();
  }

  const authHeader = req.headers.authorization;

  if (!authHeader) {
    res.setHeader('WWW-Authenticate', 'Basic realm="ShareWechat"');
    return res.status(401).json({ error: 'Authentication required' });
  }

  const auth = Buffer.from(authHeader.split(' ')[1], 'base64').toString().split(':');
  const username = auth[0];
  const password = auth[1];

  if (username === config.auth.username && password === config.auth.password) {
    return next();
  }

  res.setHeader('WWW-Authenticate', 'Basic realm="ShareWechat"');
  return res.status(401).json({ error: 'Invalid credentials' });
}

/**
 * WebSocket认证中间件（示例）
 * 可以通过URL参数或消息进行认证
 */
function wsAuth(req, callback) {
  if (!config.auth.enabled) {
    return callback(true);
  }

  // 从URL参数获取token
  const url = require('url');
  const params = url.parse(req.url, true).query;
  const token = params.token;

  // 这里应该验证token
  // 示例：简单的token验证
  if (token === 'your-secret-token') {
    callback(true);
  } else {
    callback(false, 401, 'Unauthorized');
  }
}

module.exports = {
  basicAuth,
  wsAuth
};
