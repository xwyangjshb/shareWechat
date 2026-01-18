# ShareWechat 架构文档

## 概述

ShareWechat是一个基于VNC远程桌面技术的微信Web访问解决方案，允许用户通过浏览器访问运行在云端Windows主机上的微信PC客户端。

## 技术架构

### 整体架构图

```
┌─────────────────────────────────────────────────────────────────┐
│                        用户浏览器层                               │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │  前端应用 (HTML5 + JavaScript)                            │  │
│  │  - Canvas绘制远程桌面画面                                  │  │
│  │  - 捕获用户鼠标、键盘事件                                   │  │
│  │  - WebSocket客户端通信                                    │  │
│  └──────────────────┬───────────────────────────────────────┘  │
└─────────────────────┼───────────────────────────────────────────┘
                      │ WebSocket (JSON消息)
                      │ - 画面数据（Base64编码）
                      │ - 鼠标/键盘事件
                      │ - 控制指令
┌─────────────────────┼───────────────────────────────────────────┐
│                     │   Node.js服务器层                          │
│  ┌──────────────────┴───────────────────────────────────────┐  │
│  │  Express.js Web服务器                                     │  │
│  │  - 提供静态文件服务                                        │  │
│  │  - RESTful API接口                                        │  │
│  │  - WebSocket服务器                                        │  │
│  └──────────────────┬───────────────────────────────────────┘  │
│                     │                                            │
│  ┌──────────────────┴───────────────────────────────────────┐  │
│  │  VNC代理层 (vncProxy.js)                                  │  │
│  │  - 协议转换：WebSocket ↔ VNC(RFB)                        │  │
│  │  - 消息路由和处理                                          │  │
│  │  - 连接状态管理                                            │  │
│  └──────────────────┬───────────────────────────────────────┘  │
│                     │                                            │
│  ┌──────────────────┴───────────────────────────────────────┐  │
│  │  VNC客户端 (vncClient.js)                                 │  │
│  │  - 基于rfb2库                                             │  │
│  │  - RFB协议实现                                            │  │
│  │  - 事件驱动架构                                            │  │
│  └──────────────────┬───────────────────────────────────────┘  │
└─────────────────────┼───────────────────────────────────────────┘
                      │ VNC/RFB协议 (TCP 5900)
                      │ - 屏幕更新数据
                      │ - 指针事件
                      │ - 键盘事件
┌─────────────────────┼───────────────────────────────────────────┐
│                     │   云端Windows主机层                        │
│  ┌──────────────────┴───────────────────────────────────────┐  │
│  │  VNC Server (TightVNC/TigerVNC)                          │  │
│  │  - 捕获Windows桌面画面                                    │  │
│  │  - 接收并执行远程输入指令                                   │  │
│  │  - RFB协议服务端实现                                       │  │
│  └──────────────────┬───────────────────────────────────────┘  │
│                     │ GDI/DirectX                                │
│  ┌──────────────────┴───────────────────────────────────────┐  │
│  │  Windows桌面环境                                          │  │
│  │  ┌────────────────────────────────────────────────────┐  │  │
│  │  │  微信PC客户端                                       │  │  │
│  │  │  - 正常运行的微信应用                                │  │  │
│  │  │  - 接收用户交互                                      │  │  │
│  │  └────────────────────────────────────────────────────┘  │  │
│  └───────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────┘
```

## 核心组件详解

### 1. 前端应用 (public/js/app.js)

#### 职责
- 渲染远程桌面画面到HTML5 Canvas
- 捕获用户输入事件
- 管理WebSocket连接
- 显示连接状态和统计信息

#### 核心类：VNCClient

```javascript
class VNCClient {
  // 主要方法：
  - connect()              // 建立WebSocket连接
  - handleMessage()        // 处理服务器消息
  - handleInit()           // 初始化画布
  - handleRect()           // 处理矩形更新
  - sendPointerEvent()     // 发送鼠标事件
  - sendKeyEvent()         // 发送键盘事件
  - requestUpdate()        // 请求屏幕更新
}
```

#### 数据流
1. 接收服务器的屏幕更新数据（Base64编码的像素数据）
2. 解码并绘制到Canvas
3. 捕获用户的鼠标/键盘事件
4. 转换为协议消息并发送到服务器

### 2. Node.js服务器 (src/server.js)

#### 职责
- HTTP服务器：提供静态资源和API
- WebSocket服务器：处理实时双向通信
- 连接管理：为每个WebSocket连接创建独立的VNC代理

#### 关键代码结构

```javascript
// Express应用
const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// WebSocket连接处理
wss.on('connection', (ws, req) => {
  // 为每个连接创建独立的VNC代理
  const vncProxy = new VNCProxy(ws, config.vnc);

  // 处理来自客户端的消息
  ws.on('message', (message) => {
    vncProxy.handleClientMessage(message);
  });

  // 连接VNC服务器
  vncProxy.connect();
});
```

### 3. VNC代理 (src/vnc/vncProxy.js)

#### 职责
- 协议转换中心
- 连接VNC客户端和WebSocket客户端
- 消息格式转换和路由

#### 消息格式

**WebSocket → VNC方向：**

```json
// 鼠标事件
{
  "type": "pointer",
  "x": 100,
  "y": 200,
  "buttons": 1
}

// 键盘事件
{
  "type": "key",
  "key": 65,  // keyCode
  "down": true
}

// 屏幕更新请求
{
  "type": "update",
  "incremental": true,
  "x": 0,
  "y": 0,
  "width": 1920,
  "height": 1080
}
```

**VNC → WebSocket方向：**

```json
// 初始化信息
{
  "type": "init",
  "width": 1920,
  "height": 1080,
  "title": "VNC Desktop"
}

// 矩形更新
{
  "type": "rect",
  "x": 0,
  "y": 0,
  "width": 100,
  "height": 100,
  "encoding": 0,  // 0=Raw
  "data": "base64EncodedPixelData..."
}

// 错误消息
{
  "type": "error",
  "message": "Connection failed"
}
```

### 4. VNC客户端 (src/vnc/vncClient.js)

#### 职责
- 实现RFB协议客户端
- 连接到VNC服务器
- 接收屏幕更新
- 发送输入事件

#### 核心事件

```javascript
// 连接成功
client.on('connect', () => {
  // 获取屏幕尺寸等信息
});

// 接收到矩形更新
client.on('rect', (rect) => {
  // rect包含像素数据
});

// 连接错误
client.on('error', (error) => {
  // 处理错误
});

// 连接关闭
client.on('close', () => {
  // 清理资源
});
```

## 协议详解

### RFB (Remote Framebuffer) 协议

RFB是VNC使用的核心协议，运行在TCP之上。

#### 连接握手流程

```
客户端                          服务器
  |                              |
  |------ TCP连接 (5900) -------->|
  |                              |
  |<----- ProtocolVersion -------|
  |                              |
  |------ ProtocolVersion ------>|
  |                              |
  |<----- SecurityTypes ---------|
  |                              |
  |------ SecurityType --------->|
  |                              |
  |<----- SecurityResult --------|
  |                              |
  |------ ClientInit ----------->|
  |                              |
  |<----- ServerInit ------------|
  |                              |
  |    正常消息交换开始           |
```

#### 消息类型

**客户端 → 服务器：**
- SetPixelFormat: 设置像素格式
- SetEncodings: 设置支持的编码类型
- FramebufferUpdateRequest: 请求屏幕更新
- KeyEvent: 键盘事件
- PointerEvent: 鼠标事件
- ClientCutText: 剪贴板文本

**服务器 → 客户端：**
- FramebufferUpdate: 屏幕更新（包含矩形数据）
- SetColourMapEntries: 颜色映射
- Bell: 响铃
- ServerCutText: 剪贴板文本

### WebSocket协议

我们使用WebSocket进行浏览器和Node.js服务器之间的实时通信。

#### 优势
- 全双工通信
- 低延迟
- 自动处理连接保持
- 浏览器原生支持

## 性能优化

### 1. 编码选择

RFB支持多种编码格式：
- **Raw**: 未压缩，传输量大，实现简单
- **Hextile**: 分块压缩，性能较好
- **Tight**: 高压缩率，CPU占用高
- **ZRLE**: 平衡压缩率和CPU占用

**当前实现：** Raw编码（简单实现）

**优化方向：** 实现Tight或ZRLE编码，减少带宽占用

### 2. 增量更新

- **Full Update**: 传输整个屏幕
- **Incremental Update**: 只传输变化的区域

**实现：** 在`requestUpdate`中使用`incremental: true`

### 3. 前端优化

- 使用`requestAnimationFrame`控制渲染频率
- Canvas离屏渲染减少重绘
- 压缩传输数据（考虑使用MessagePack替代JSON）

### 4. 网络优化

- WebSocket压缩扩展
- CDN加速静态资源
- HTTP/2支持

## 扩展性设计

### 多用户支持

当前架构支持多用户同时访问：
- 每个WebSocket连接有独立的VNC代理实例
- 可以连接到不同的VNC服务器
- 或多个用户连接到同一个VNC服务器（共享桌面）

### 功能扩展点

1. **认证系统**
   - 中间件：`src/middleware/auth.js`
   - 集成JWT或Session

2. **剪贴板同步**
   - 扩展VNCClient处理剪贴板事件
   - 通过WebSocket传输文本

3. **文件传输**
   - 实现新的WebSocket消息类型
   - 文件上传/下载API

4. **录制回放**
   - 记录所有VNC事件
   - 实现播放器

5. **移动端优化**
   - 触摸事件映射
   - 虚拟键盘
   - 响应式布局

## 安全考虑

### 1. 传输安全
- 使用HTTPS/WSS加密通信
- VNC over SSH隧道

### 2. 认证授权
- 用户登录验证
- 会话管理
- 权限控制

### 3. 输入验证
- 所有客户端输入都需验证
- 防止注入攻击

### 4. 资源限制
- 连接数限制
- 带宽限制
- Rate limiting

## 故障处理

### 连接重试机制

```javascript
// 指数退避重连
let retryDelay = 1000;
function reconnect() {
  setTimeout(() => {
    connect();
    retryDelay = Math.min(retryDelay * 2, 30000);
  }, retryDelay);
}
```

### 心跳检测

定期发送心跳消息检测连接状态：

```javascript
setInterval(() => {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify({ type: 'ping' }));
  }
}, 30000);
```

### 错误处理

- 捕获所有异常
- 友好的错误提示
- 自动恢复机制

## 监控和日志

### 关键指标

- 连接数
- 平均延迟
- FPS (帧率)
- 带宽使用
- 错误率

### 日志级别

- ERROR: 系统错误
- WARN: 警告信息
- INFO: 一般信息
- DEBUG: 调试信息

## 总结

ShareWechat通过VNC远程桌面技术，成功实现了在浏览器中访问微信PC客户端的需求。架构清晰，易于扩展，具有良好的实用性和扩展性。

核心优势：
- 无需修改微信客户端
- 不违反微信服务条款
- 完整的功能支持
- 跨平台访问

未来优化方向：
- 性能优化（编码、压缩）
- 用户体验提升
- 安全加固
- 功能扩展（剪贴板、文件传输等）
