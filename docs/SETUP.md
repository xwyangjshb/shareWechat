# ShareWechat 部署指南

本指南将帮助您从零开始部署ShareWechat系统。

## 系统架构概览

```
用户浏览器 <--WebSocket--> Node.js服务器 <--VNC协议--> Windows云端主机(微信)
```

## 第一部分：云端Windows主机配置

### 1.1 系统要求

- 操作系统: Windows 10/11 或 Windows Server 2016+
- 内存: 4GB以上
- CPU: 2核以上
- 网络: 公网IP或可通过内网穿透访问

### 1.2 安装微信PC客户端

1. 下载并安装最新版微信PC客户端
2. 登录您的微信账号
3. 建议设置开机自动启动

### 1.3 安装和配置TightVNC Server

#### 下载安装

1. 访问 [TightVNC官网](https://www.tightvnc.com/download.php)
2. 下载 TightVNC 安装包
3. 运行安装程序，选择"Custom"安装
4. 确保选中"TightVNC Server"组件

#### 配置TightVNC

1. 安装完成后，右键点击系统托盘的TightVNC图标，选择"Configuration"

2. 在"Server"标签页配置：
   ```
   Main server port: 5900 (默认)
   Accept RFB connections: 勾选
   Require VNC authentication: 勾选
   ```

3. 在"Administration"标签页：
   - 点击"Set Password"设置VNC访问密码
   - **请务必设置强密码并妥善保管**

4. 在"Access Control"标签页：
   - 如果Node.js服务器和Windows主机在同一内网，可以不限制
   - 如果跨网络，建议添加允许的IP地址

5. 点击"Apply"保存配置

#### 设置Windows防火墙

1. 打开"Windows Defender 防火墙"
2. 点击"高级设置"
3. 创建入站规则：
   - 规则类型：端口
   - 协议：TCP
   - 端口：5900
   - 操作：允许连接
   - 配置文件：全部勾选
   - 名称：TightVNC Server

#### 测试VNC连接

1. 下载TightVNC Viewer（或其他VNC客户端）
2. 连接到 `localhost:5900`
3. 输入密码，确认能看到桌面

### 1.4 优化Windows设置（可选）

为了更好的远程体验：

1. **禁用屏幕保护程序**
   - 设置 → 个性化 → 锁屏界面 → 屏幕保护程序设置
   - 选择"无"

2. **关闭自动睡眠**
   - 设置 → 系统 → 电源和睡眠
   - 将"屏幕"和"睡眠"都设置为"从不"

3. **设置固定分辨率**
   - 建议使用 1280x720 或 1920x1080
   - 较低的分辨率可以获得更好的传输性能

4. **禁用Windows更新自动重启**（可选）
   - 避免微信意外退出

## 第二部分：Node.js服务器部署

### 2.1 系统要求

- Node.js 16+
- 内存: 1GB以上
- 操作系统: Linux/Windows/macOS
- 网络: 能访问云端Windows主机的VNC端口(5900)

### 2.2 安装Node.js

#### Ubuntu/Debian
```bash
curl -fsSL https://deb.nodesource.com/setup_18.x | sudo -E bash -
sudo apt-get install -y nodejs
```

#### CentOS/RHEL
```bash
curl -fsSL https://rpm.nodesource.com/setup_18.x | sudo bash -
sudo yum install -y nodejs
```

#### Windows
从 [Node.js官网](https://nodejs.org/) 下载安装包

#### 验证安装
```bash
node --version
npm --version
```

### 2.3 部署ShareWechat

#### 克隆或下载项目
```bash
cd /opt  # Linux
# 或 cd C:\Projects  # Windows

git clone <your-repo-url> shareWechat
# 或手动复制项目文件
```

#### 安装依赖
```bash
cd shareWechat
npm install
```

#### 配置连接参数

编辑 `config/default.json`:

```json
{
  "vnc": {
    "host": "192.168.1.100",     // Windows主机的IP地址
    "port": 5900,                 // VNC端口
    "password": "your-vnc-password"  // VNC密码
  },
  "server": {
    "port": 3000,                 // Web服务端口
    "host": "0.0.0.0"            // 监听所有网卡
  },
  "auth": {
    "enabled": false              // 暂不启用认证
  }
}
```

#### 测试运行
```bash
npm start
```

如果看到以下输出，说明启动成功：
```
╔═══════════════════════════════════════════════════╗
║         ShareWechat Server Started               ║
╚═══════════════════════════════════════════════════╝

Server running at: http://0.0.0.0:3000
VNC Target: 192.168.1.100:5900
```

### 2.4 访问Web界面

在浏览器中访问：
```
http://<服务器IP>:3000
```

如果一切正常，您应该能看到微信界面！

## 第三部分：生产环境配置

### 3.1 使用PM2进程管理

PM2可以让Node.js应用在后台运行，并支持自动重启。

#### 安装PM2
```bash
npm install -g pm2
```

#### 创建PM2配置文件

创建 `ecosystem.config.js`:

```javascript
module.exports = {
  apps: [{
    name: 'shareWechat',
    script: './src/server.js',
    instances: 1,
    autorestart: true,
    watch: false,
    max_memory_restart: '1G',
    env: {
      NODE_ENV: 'production'
    }
  }]
};
```

#### 启动应用
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup  # 设置开机自启
```

#### 常用PM2命令
```bash
pm2 status          # 查看状态
pm2 logs            # 查看日志
pm2 restart all     # 重启
pm2 stop all        # 停止
pm2 delete all      # 删除
```

### 3.2 配置反向代理（推荐）

使用Nginx作为反向代理，提供HTTPS支持。

#### 安装Nginx

Ubuntu/Debian:
```bash
sudo apt update
sudo apt install nginx
```

#### 配置Nginx

创建配置文件 `/etc/nginx/sites-available/shareWechat`:

```nginx
map $http_upgrade $connection_upgrade {
    default upgrade;
    '' close;
}

server {
    listen 80;
    server_name your-domain.com;  # 替换为您的域名

    # 重定向到HTTPS（配置SSL后启用）
    # return 301 https://$server_name$request_uri;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection $connection_upgrade;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # WebSocket支持
        proxy_read_timeout 86400;
        proxy_send_timeout 86400;
    }
}
```

#### 启用配置
```bash
sudo ln -s /etc/nginx/sites-available/shareWechat /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl restart nginx
```

### 3.3 配置SSL证书（强烈推荐）

使用Let's Encrypt免费证书：

```bash
sudo apt install certbot python3-certbot-nginx
sudo certbot --nginx -d your-domain.com
```

Certbot会自动修改Nginx配置，添加HTTPS支持。

### 3.4 防火墙配置

#### Ubuntu/Debian (UFW)
```bash
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp
sudo ufw enable
```

#### CentOS/RHEL (firewalld)
```bash
sudo firewall-cmd --permanent --add-service=http
sudo firewall-cmd --permanent --add-service=https
sudo firewall-cmd --reload
```

## 第四部分：网络配置场景

### 场景1：云端Windows和Node.js在同一内网

```
Windows(VNC) <--内网--> Node.js服务器 <--公网--> 用户
```

配置：
- VNC host: 内网IP（如 192.168.1.100）
- 防火墙：允许Node.js服务器访问Windows的5900端口

### 场景2：云端Windows和Node.js都有公网IP

```
Windows(VNC) <--公网--> Node.js服务器 <--公网--> 用户
```

配置：
- VNC host: Windows公网IP
- 安全措施：
  - 设置VNC强密码
  - Windows防火墙限制只允许Node.js服务器IP访问5900端口
  - 考虑使用VPN

### 场景3：使用内网穿透（frp/ngrok）

如果Windows主机没有公网IP，可以使用frp等工具进行内网穿透。

## 第五部分：安全建议

1. **VNC密码**: 使用强密码，定期更换
2. **HTTPS**: 生产环境必须使用HTTPS
3. **认证**: 后续版本将添加用户认证功能
4. **防火墙**: 严格限制端口访问
5. **日志监控**: 定期检查访问日志
6. **定期更新**: 保持系统和依赖包更新

## 第六部分：故障排查

### 问题1：无法连接到VNC服务器

**检查清单：**
- [ ] VNC Server是否正在运行？
- [ ] Windows防火墙是否允许5900端口？
- [ ] Node.js服务器能ping通Windows主机吗？
- [ ] VNC密码是否正确？
- [ ] 使用VNC Viewer能否直接连接？

### 问题2：Web界面显示"连接失败"

**检查清单：**
- [ ] Node.js服务是否正常运行？(`pm2 status`)
- [ ] 查看服务器日志：`pm2 logs`
- [ ] 浏览器控制台是否有错误？
- [ ] WebSocket连接是否被防火墙/代理阻止？

### 问题3：画面卡顿或延迟高

**优化建议：**
- 降低Windows显示分辨率（如1280x720）
- 检查网络带宽
- 减少Windows桌面特效
- 关闭不必要的后台程序

### 问题4：鼠标/键盘无响应

**检查：**
- 浏览器控制台是否有错误？
- 点击Canvas区域，确保焦点在画布上
- 刷新页面重新连接

## 技术支持

如遇到问题，请查看：
- 项目README.md
- GitHub Issues
- 服务器日志：`pm2 logs shareWechat`

## 附录：常用命令速查

```bash
# 启动服务（开发）
npm start

# 启动服务（生产）
pm2 start ecosystem.config.js

# 查看日志
pm2 logs

# 重启服务
pm2 restart shareWechat

# 查看状态
pm2 status

# 停止服务
pm2 stop shareWechat

# 测试Nginx配置
sudo nginx -t

# 重启Nginx
sudo systemctl restart nginx
```
