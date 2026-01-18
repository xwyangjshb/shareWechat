const rfb = require('rfb2');
const EventEmitter = require('events');

class VNCClient extends EventEmitter {
  constructor(config) {
    super();
    this.config = config;
    this.client = null;
    this.connected = false;
  }

  connect() {
    return new Promise((resolve, reject) => {
      try {
        const options = {
          host: this.config.host,
          port: this.config.port
        };

        if (this.config.password) {
          options.password = this.config.password;
        }

        if (this.config.path) {
          options.path = this.config.path;
        }

        this.client = rfb.createConnection(options);

        this.client.on('connect', () => {
          console.log('Connected to VNC server');
          this.connected = true;
          this.emit('connected', {
            width: this.client.width,
            height: this.client.height,
            title: this.client.title
          });
          resolve(this.client);
        });

        this.client.on('rect', (rect) => {
          this.emit('rect', rect);
        });

        this.client.on('error', (error) => {
          console.error('VNC client error:', error);
          this.connected = false;
          this.emit('error', error);
          reject(error);
        });

        this.client.on('close', () => {
          console.log('VNC connection closed');
          this.connected = false;
          this.emit('closed');
        });

      } catch (error) {
        reject(error);
      }
    });
  }

  sendPointerEvent(x, y, buttons) {
    if (this.client && this.connected) {
      this.client.pointerEvent(x, y, buttons);
    }
  }

  sendKeyEvent(key, down) {
    if (this.client && this.connected) {
      this.client.keyEvent(key, down);
    }
  }

  requestUpdate(incremental, x, y, width, height) {
    if (this.client && this.connected) {
      this.client.requestUpdate(incremental, x, y, width, height);
    }
  }

  disconnect() {
    if (this.client) {
      this.client.end();
      this.client = null;
      this.connected = false;
    }
  }

  isConnected() {
    return this.connected;
  }
}

module.exports = VNCClient;
