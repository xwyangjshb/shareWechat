# 快速开始指南

## 前提条件

1. ✅ 有一台运行Windows的云端主机，已安装微信PC客户端
2. ✅ Windows主机上已安装并配置TightVNC Server
3. ✅ 本地或服务器已安装Node.js 16+

## 5分钟快速部署

### 步骤1：安装依赖

```bash
npm install
```

### 步骤2：配置VNC连接

编辑 `config/default.json` 文件：

```json
{
  "vnc": {
    "host": "YOUR_WINDOWS_IP",      // 替换为Windows主机IP
    "port": 5900,
    "password": "YOUR_VNC_PASSWORD"  // 替换为VNC密码
  },
  "server": {
    "port": 3000,
    "host": "0.0.0.0"
  }
}
```

### 步骤3：启动服务

```bash
npm start
```

### 步骤4：访问Web界面

打开浏览器，访问：

```
http://localhost:3000
```

如果一切配置正确，您将看到微信界面！

## 常见问题

### Q: 显示"连接失败"怎么办？

**检查清单：**
1. Windows主机上的TightVNC Server是否正在运行？
2. 防火墙是否允许5900端口？
3. IP地址和密码是否正确？
4. 尝试用VNC Viewer直接连接测试

### Q: 看到画面但鼠标点击无效？

**解决方案：**
1. 点击画布区域，确保焦点在Canvas上
2. 检查浏览器控制台是否有错误
3. 刷新页面重新连接

### Q: 画面延迟很高怎么办？

**优化建议：**
1. 降低Windows显示分辨率（推荐1280x720）
2. 检查网络延迟（ping命令）
3. 关闭Windows视觉特效
4. 确保网络带宽充足

## 下一步

- 📖 阅读 [完整部署文档](docs/SETUP.md)
- 🏗️ 了解 [系统架构](docs/ARCHITECTURE.md)
- 🔒 配置HTTPS和用户认证（生产环境必需）
- 🚀 使用PM2进行进程管理

## 技术支持

- GitHub Issues: [提交问题](https://github.com/your-repo/issues)
- 文档: 查看 `docs/` 目录
- 日志: 运行 `pm2 logs` 查看运行日志

祝您使用愉快！
