class VNCClient {
  constructor() {
    this.ws = null;
    this.canvas = document.getElementById('vnc-canvas');
    this.ctx = this.canvas.getContext('2d');
    this.connected = false;
    this.lastUpdate = Date.now();
    this.frameCount = 0;
    this.fps = 0;

    this.initUI();
    this.connect();
  }

  initUI() {
    // 状态元素
    this.statusElement = document.getElementById('status');
    this.statusText = this.statusElement.querySelector('.status-text');
    this.loadingOverlay = document.getElementById('loading');
    this.errorOverlay = document.getElementById('error');
    this.errorMessage = document.getElementById('error-message');

    // 信息显示
    this.resolutionElement = document.getElementById('resolution');
    this.latencyElement = document.getElementById('latency');
    this.fpsElement = document.getElementById('fps');

    // 按钮
    this.reconnectBtn = document.getElementById('reconnect-btn');
    this.retryBtn = document.getElementById('retry-btn');
    this.fullscreenBtn = document.getElementById('fullscreen-btn');

    // 事件绑定
    this.reconnectBtn.addEventListener('click', () => this.connect());
    this.retryBtn.addEventListener('click', () => this.connect());
    this.fullscreenBtn.addEventListener('click', () => this.toggleFullscreen());

    // Canvas事件
    this.canvas.addEventListener('mousedown', (e) => this.handleMouseDown(e));
    this.canvas.addEventListener('mouseup', (e) => this.handleMouseUp(e));
    this.canvas.addEventListener('mousemove', (e) => this.handleMouseMove(e));
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    // 键盘事件
    document.addEventListener('keydown', (e) => this.handleKeyDown(e));
    document.addEventListener('keyup', (e) => this.handleKeyUp(e));

    // FPS计算
    setInterval(() => {
      this.fps = this.frameCount;
      this.frameCount = 0;
      this.updateStats();
    }, 1000);
  }

  connect() {
    this.showLoading();
    this.hideError();
    this.updateStatus('connecting', '连接中...');

    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${protocol}//${window.location.host}`;

    try {
      this.ws = new WebSocket(wsUrl);

      this.ws.onopen = () => {
        console.log('WebSocket connected');
        this.connected = true;
        this.updateStatus('connected', '已连接');
        this.reconnectBtn.disabled = true;
      };

      this.ws.onmessage = (event) => {
        this.handleMessage(JSON.parse(event.data));
      };

      this.ws.onerror = (error) => {
        console.error('WebSocket error:', error);
        this.handleError('连接错误，请检查网络或服务器状态');
      };

      this.ws.onclose = () => {
        console.log('WebSocket closed');
        this.connected = false;
        this.updateStatus('disconnected', '已断开');
        this.reconnectBtn.disabled = false;
        this.handleError('连接已断开');
      };

    } catch (error) {
      console.error('Failed to create WebSocket:', error);
      this.handleError('无法创建连接：' + error.message);
    }
  }

  handleMessage(data) {
    switch (data.type) {
      case 'init':
        this.handleInit(data);
        break;
      case 'rect':
        this.handleRect(data);
        break;
      case 'error':
        this.handleError(data.message);
        break;
      case 'closed':
        this.handleError('VNC服务器连接已关闭');
        break;
      default:
        console.warn('Unknown message type:', data.type);
    }
  }

  handleInit(data) {
    console.log('VNC initialized:', data);
    this.canvas.width = data.width;
    this.canvas.height = data.height;
    this.resolutionElement.textContent = `分辨率: ${data.width}x${data.height}`;
    this.hideLoading();

    // 请求初始画面
    this.requestUpdate(false);
  }

  handleRect(rect) {
    this.frameCount++;

    // 简单的原始像素渲染
    if (rect.data && rect.encoding === 0) { // Raw encoding
      const imageData = this.ctx.createImageData(rect.width, rect.height);
      const buffer = Uint8Array.from(atob(rect.data), c => c.charCodeAt(0));

      // 假设是32位RGBA格式
      for (let i = 0; i < buffer.length; i++) {
        imageData.data[i] = buffer[i];
      }

      this.ctx.putImageData(imageData, rect.x, rect.y);
    }

    // 请求下一次更新
    this.requestUpdate(true);
  }

  requestUpdate(incremental) {
    if (this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'update',
        incremental: incremental,
        x: 0,
        y: 0,
        width: this.canvas.width,
        height: this.canvas.height
      }));
    }
  }

  handleMouseDown(event) {
    const coords = this.getCanvasCoordinates(event);
    const buttons = this.getMouseButtons(event);
    this.sendPointerEvent(coords.x, coords.y, buttons);
  }

  handleMouseUp(event) {
    const coords = this.getCanvasCoordinates(event);
    this.sendPointerEvent(coords.x, coords.y, 0);
  }

  handleMouseMove(event) {
    if (event.buttons > 0) {
      const coords = this.getCanvasCoordinates(event);
      const buttons = this.getMouseButtons(event);
      this.sendPointerEvent(coords.x, coords.y, buttons);
    }
  }

  getCanvasCoordinates(event) {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;

    return {
      x: Math.floor((event.clientX - rect.left) * scaleX),
      y: Math.floor((event.clientY - rect.top) * scaleY)
    };
  }

  getMouseButtons(event) {
    let buttons = 0;
    if (event.buttons & 1) buttons |= 1; // Left
    if (event.buttons & 2) buttons |= 4; // Right
    if (event.buttons & 4) buttons |= 2; // Middle
    return buttons;
  }

  sendPointerEvent(x, y, buttons) {
    if (this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'pointer',
        x: x,
        y: y,
        buttons: buttons
      }));
    }
  }

  handleKeyDown(event) {
    if (this.connected && document.activeElement === document.body) {
      event.preventDefault();
      this.sendKeyEvent(event.keyCode, true);
    }
  }

  handleKeyUp(event) {
    if (this.connected && document.activeElement === document.body) {
      event.preventDefault();
      this.sendKeyEvent(event.keyCode, false);
    }
  }

  sendKeyEvent(key, down) {
    if (this.connected && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({
        type: 'key',
        key: key,
        down: down
      }));
    }
  }

  updateStatus(state, text) {
    this.statusElement.className = `status ${state}`;
    this.statusText.textContent = text;
  }

  updateStats() {
    this.fpsElement.textContent = `FPS: ${this.fps}`;

    if (this.connected) {
      const latency = Date.now() - this.lastUpdate;
      this.latencyElement.textContent = `延迟: ${latency}ms`;
    }
  }

  showLoading() {
    this.loadingOverlay.style.display = 'flex';
  }

  hideLoading() {
    this.loadingOverlay.style.display = 'none';
  }

  showError(message) {
    this.errorMessage.textContent = message;
    this.errorOverlay.style.display = 'flex';
    this.hideLoading();
  }

  hideError() {
    this.errorOverlay.style.display = 'none';
  }

  handleError(message) {
    console.error('Error:', message);
    this.showError(message);
    this.updateStatus('disconnected', '连接失败');
  }

  toggleFullscreen() {
    const app = document.getElementById('app');

    if (!document.fullscreenElement) {
      app.requestFullscreen().catch(err => {
        console.error('Failed to enter fullscreen:', err);
      });
    } else {
      document.exitFullscreen();
    }
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    this.connected = false;
  }
}

// 初始化应用
let vncClient;

document.addEventListener('DOMContentLoaded', () => {
  vncClient = new VNCClient();
});

// 页面关闭时清理
window.addEventListener('beforeunload', () => {
  if (vncClient) {
    vncClient.disconnect();
  }
});
