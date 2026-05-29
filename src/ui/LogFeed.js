export class LogFeed {
  constructor() {
    this._el = document.createElement('div');
    this._el.id = 'log-feed';
    this._el.innerHTML = `<div class="log-title">ACTIVITY LOG</div><div id="log-entries"></div>`;
    this._applyStyles();
    document.body.appendChild(this._el);
    this._count = 0;
  }

  _applyStyles() {
    Object.assign(this._el.style, {
      position: 'fixed',
      top: '56px',
      right: '0',
      width: '300px',
      height: 'calc(100vh - 56px)',
      background: 'rgba(8,14,28,0.82)',
      borderLeft: '1px solid rgba(0,200,255,0.18)',
      backdropFilter: 'blur(12px)',
      overflowY: 'auto',
      zIndex: '90',
      padding: '12px 8px',
      boxSizing: 'border-box',
    });

    const style = document.createElement('style');
    style.textContent = `
      .log-title {
        font-family: 'Orbitron', sans-serif;
        font-size: 11px;
        letter-spacing: 3px;
        color: rgba(0,200,255,0.7);
        padding: 0 8px 10px;
        border-bottom: 1px solid rgba(0,200,255,0.15);
        margin-bottom: 10px;
      }
      .log-entry {
        font-size: 10px;
        padding: 5px 8px;
        border-radius: 3px;
        margin-bottom: 4px;
        border-left: 2px solid transparent;
        line-height: 1.5;
        opacity: 0;
        animation: log-in 0.3s forwards;
      }
      @keyframes log-in {
        from { opacity: 0; transform: translateX(8px); }
        to   { opacity: 1; transform: translateX(0); }
      }
      .log-info    { border-color: rgba(0,200,255,0.5); color: rgba(200,224,255,0.8); }
      .log-warn    { border-color: rgba(245,158,11,0.7); color: rgba(245,200,100,0.9); }
      .log-error   { border-color: rgba(239,68,68,0.7); color: rgba(255,180,180,0.9); }
      .log-success { border-color: rgba(34,197,94,0.7); color: rgba(160,240,160,0.9); }
      .log-ts { font-size: 9px; color: rgba(200,224,255,0.3); float: right; }
    `;
    document.head.appendChild(style);
  }

  appendLogs(logs) {
    if (!logs || !logs.length) return;
    const container = document.getElementById('log-entries');
    if (!container) return;

    logs.forEach(entry => {
      if (entry._seen) return;
      entry._seen = true;

      const el = document.createElement('div');
      el.className = `log-entry log-${entry.type || 'info'}`;
      const time = new Date(entry.ts).toLocaleTimeString('en-GB', { hour12: false });
      el.innerHTML = `<span class="log-ts">${time}</span>${entry.message}`;
      container.insertBefore(el, container.firstChild);
      this._count++;

      // Trim to 60 entries
      while (container.children.length > 60) container.removeChild(container.lastChild);
    });
  }

  addLocal(type, message) {
    this.appendLogs([{ type, message, ts: Date.now() }]);
  }

  hide() { this._el.style.display = 'none'; }
  show() { this._el.style.display = ''; }
}
