const express = require('express');
const router = express.Router();

// 获取配置信息（不包含敏感信息）
router.get('/config', (req, res) => {
  res.json({
    version: '1.0.0',
    features: {
      auth: false,
      clipboard: false,
      fileTransfer: false
    }
  });
});

// 连接状态
router.get('/status', (req, res) => {
  res.json({
    status: 'running',
    uptime: process.uptime(),
    memory: process.memoryUsage()
  });
});

module.exports = router;
