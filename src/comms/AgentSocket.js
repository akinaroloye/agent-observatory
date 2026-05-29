const WS_URL = 'ws://localhost:8080';
const RECONNECT_DELAY = 3000;

export class AgentSocket {
  constructor() {
    this._listeners = new Map();
    this._ws = null;
    this._connected = false;
    this._connect();
  }

  _connect() {
    try {
      this._ws = new WebSocket(WS_URL);
    } catch {
      setTimeout(() => this._connect(), RECONNECT_DELAY);
      return;
    }

    this._ws.addEventListener('open', () => {
      this._connected = true;
      console.log('[AgentSocket] Connected');
      this._emit('connected', {});
    });

    this._ws.addEventListener('message', (ev) => {
      try {
        const data = JSON.parse(ev.data);
        this._emit('update', data);
      } catch {}
    });

    this._ws.addEventListener('close', () => {
      this._connected = false;
      console.warn('[AgentSocket] Disconnected — reconnecting in 3s');
      this._emit('disconnected', {});
      setTimeout(() => this._connect(), RECONNECT_DELAY);
    });

    this._ws.addEventListener('error', () => {
      this._ws.close();
    });
  }

  on(event, callback) {
    if (!this._listeners.has(event)) this._listeners.set(event, []);
    this._listeners.get(event).push(callback);
    return () => this.off(event, callback);
  }

  off(event, callback) {
    const arr = this._listeners.get(event);
    if (arr) {
      const i = arr.indexOf(callback);
      if (i !== -1) arr.splice(i, 1);
    }
  }

  _emit(event, data) {
    (this._listeners.get(event) || []).forEach(cb => cb(data));
  }

  sendDecision(agentId, approved) {
    if (this._ws && this._ws.readyState === WebSocket.OPEN) {
      this._ws.send(JSON.stringify({ type: 'decision', agentId, approved }));
    }
  }

  get isConnected() { return this._connected; }
}
