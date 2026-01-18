# ShareWechat - 云端微信Web访问方案

## 项目简介

由于微信不支持多客户端登录，本项目提供了一个解决方案：在云端主机上运行微信PC客户端，通过Web界面远程访问和操作。

## 技术架构

### 方案：远程桌面 + Web封装

```
┌─────────────────────────────────────────────────┐
│              云端服务器 (Windows)                 │
│  ┌──────────────┐         ┌─────────────────┐  │
│  │  微信PC客户端  │ ◄─────► │  VNC Server     │  │
│  └──────────────┘         │  (TightVNC/     │  │
│                           │   TigerVNC)     │  │
│                           └────────┬────────┘  │
│                                    │            │
└────────────────────────────────────┼────────────┘
                                     │
                          VNC Protocol (RFB)
                                     │
┌────────────────────────────────────┼────────────┐
│            Node.js 服务器           │            │
│  ┌──────────────────────────────────┴─────────┐ │
│  │  VNC Client (rfb2/node-vnc)               │ │
│  └──────────────┬────────────────────────────┘ │
│                 │                               │
│  ┌──────────────┴────────────────────────────┐ │
│  │  Express.js + WebSocket Server            │ │
│  │  - VNC画面转WebSocket                      │ │
│  │  - 鼠标键盘事件转VNC协议                    │ │
│  └──────────────┬────────────────────────────┘ │
└─────────────────┼────────────────────────────────┘
                  │
         WebSocket + HTTP
                  │
┌─────────────────┼────────────────────────────────┐
│              Web浏览器                           │
│  ┌──────────────┴────────────────────────────┐  │
│  │  前端界面 (HTML5 Canvas + JavaScript)      │  │
│  │  - 显示微信界面                            │  │
│  │  - 捕获鼠标键盘事件                         │  │
│  │  - noVNC客户端库                           │  │
│  └───────────────────────────────────────────┘  │
└─────────────────────────────────────────────────┘
```

## 技术栈

### 后端
- **Node.js**: 运行时环境
- **Express.js**: Web服务器框架
- **ws**: WebSocket库
- **rfb2/node-vnc**: VNC客户端库

### 前端
- **noVNC**: HTML5 VNC客户端
- **原生 JavaScript/HTML5 Canvas**

### 云端环境
- **Windows Server**: 运行微信PC客户端
- **TightVNC/TigerVNC**: VNC服务器

## 目录结构

```
shareWechat/
├── src/
│   ├── server.js           # 主服务器入口
│   ├── vnc/
│   │   ├── vncClient.js    # VNC客户端连接管理
│   │   └── vncProxy.js     # VNC到WebSocket代理
│   ├── routes/
│   │   └── index.js        # API路由
│   └── middleware/
│       └── auth.js         # 认证中间件
├── public/
│   ├── index.html          # Web界面
│   ├── css/
│   │   └── style.css
│   ├── js/
│   │   ├── app.js          # 前端主逻辑
│   │   └── novnc/          # noVNC库文件
│   └── assets/
├── config/
│   └── default.json        # 配置文件
├── docs/
│   ├── SETUP.md            # 部署指南
│   └── ARCHITECTURE.md     # 架构文档
├── package.json
├── .gitignore
└── README.md
```

## 核心功能

### 已规划功能
1. ✅ VNC远程桌面连接
2. ✅ Web界面实时显示微信窗口
3. ✅ 鼠标键盘操作转发
4. ✅ WebSocket实时通信
5. ⏳ 用户认证和会话管理
6. ⏳ 多用户支持（可选）
7. ⏳ 连接状态监控

### 可扩展功能
- 剪贴板同步
- 文件传输
- 屏幕分辨率自适应
- 移动端优化

## 部署要求

### 云端服务器要求
- 操作系统: Windows Server 2016+
- 内存: 4GB+
- 安装软件:
  - 微信PC客户端
  - TightVNC Server 或 TigerVNC
  - Node.js 16+

### Node.js服务器要求
- Node.js 16+
- 网络: 需要能访问云端VNC服务器

## 快速开始

### 1. 安装依赖
```bash
npm install
```

### 2. 配置VNC连接
编辑 `config/default.json`:
```json
{
  "vnc": {
    "host": "your-windows-server-ip",
    "port": 5900,
    "password": "your-vnc-password"
  },
  "server": {
    "port": 3000
  }
}
```

### 3. 启动服务
```bash
npm start
```

### 4. 访问Web界面
打开浏览器访问: `http://localhost:3000`

## 开发计划

- [x] 项目初始化
- [ ] 实现VNC客户端连接
- [ ] 实现WebSocket服务器
- [ ] 开发Web前端界面
- [ ] 添加认证功能
- [ ] 编写部署文档
- [ ] 性能优化和测试

## 安全注意事项

1. **强制使用HTTPS**: 生产环境必须启用SSL/TLS
2. **VNC密码**: 设置强密码
3. **认证机制**: 添加用户登录验证
4. **防火墙**: 限制VNC端口访问
5. **定期更新**: 保持依赖包更新

## 许可证

MIT License

## 贡献

欢迎提交Issue和Pull Request
