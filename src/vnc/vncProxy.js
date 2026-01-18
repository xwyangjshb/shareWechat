const VNCClient = require('./vncClient');

class VNCProxy {
  constructor(websocket, vncConfig) {
    this.ws = websocket;
    this.vncConfig = vncConfig;
    this.vncClient = null;
  }

  async connect() {
    this.vncClient = new VNCClient(this.vncConfig);

    this.vncClient.on('connected', (info) => {
      this.sendToClient({
        type: 'init',
        width: info.width,
        height: info.height,
        title: info.title || 'VNC Desktop'
      });
    });

    this.vncClient.on('rect', (rect) => {
      // 将VNC矩形更新转换为WebSocket消息
      this.sendToClient({
        type: 'rect',
        x: rect.x,
        y: rect.y,
        width: rect.width,
        height: rect.height,
        encoding: rect.encoding,
        data: rect.data ? rect.data.toString('base64') : null
      });
    });

    this.vncClient.on('error', (error) => {
      this.sendToClient({
        type: 'error',
        message: error.message
      });
    });

    this.vncClient.on('closed', () => {
      this.sendToClient({
        type: 'closed',
        message: 'VNC connection closed'
      });
    });

    await this.vncClient.connect();
  }

  handleClientMessage(message) {
    let data;

    try {
      data = typeof message === 'string' ? JSON.parse(message) : message;
    } catch (error) {
      console.error('Failed to parse client message:', error);
      return;
    }

    if (!this.vncClient || !this.vncClient.isConnected()) {
      console.warn('VNC client not connected, ignoring message');
      return;
    }

    switch (data.type) {
      case 'pointer':
        this.vncClient.sendPointerEvent(data.x, data.y, data.buttons || 0);
        break;

      case 'key':
        this.vncClient.sendKeyEvent(data.key, data.down);
        break;

      case 'update':
        this.vncClient.requestUpdate(
          data.incremental !== false,
          data.x || 0,
          data.y || 0,
          data.width,
          data.height
        );
        break;

      default:
        console.warn('Unknown message type:', data.type);
    }
  }

  sendToClient(data) {
    if (this.ws && this.ws.readyState === 1) { // WebSocket.OPEN
      this.ws.send(JSON.stringify(data));
    }
  }

  disconnect() {
    if (this.vncClient) {
      this.vncClient.disconnect();
      this.vncClient = null;
    }
  }
}

module.exports = VNCProxy;
