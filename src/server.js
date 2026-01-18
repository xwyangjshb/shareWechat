const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');
const config = require('../config/default.json');
const VNCProxy = require('./vnc/vncProxy');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// 静态文件服务
app.use(express.static(path.join(__dirname, '../public')));
app.use(express.json());

// API路由
app.use('/api', require('./routes'));

// 主页路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// WebSocket连接处理
wss.on('connection', (ws, req) => {
  console.log('New WebSocket connection from:', req.socket.remoteAddress);

  const vncProxy = new VNCProxy(ws, config.vnc);

  ws.on('message', (message) => {
    try {
      vncProxy.handleClientMessage(message);
    } catch (error) {
      console.error('Error handling client message:', error);
      ws.send(JSON.stringify({ type: 'error', message: error.message }));
    }
  });

  ws.on('close', () => {
    console.log('WebSocket connection closed');
    vncProxy.disconnect();
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    vncProxy.disconnect();
  });

  // 连接到VNC服务器
  vncProxy.connect().catch(error => {
    console.error('Failed to connect to VNC server:', error);
    ws.send(JSON.stringify({
      type: 'error',
      message: 'Failed to connect to VNC server'
    }));
  });
});

// 启动服务器
const PORT = config.server.port;
const HOST = config.server.host;

server.listen(PORT, HOST, () => {
  console.log(`
╔═══════════════════════════════════════════════════╗
║         ShareWechat Server Started               ║
╚═══════════════════════════════════════════════════╝

Server running at: http://${HOST}:${PORT}
VNC Target: ${config.vnc.host}:${config.vnc.port}

Press Ctrl+C to stop the server
  `);
});

// 优雅退出
process.on('SIGINT', () => {
  console.log('\nShutting down server...');
  server.close(() => {
    console.log('Server closed');
    process.exit(0);
  });
});
