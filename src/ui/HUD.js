export class HUD {
  constructor({ onCommand }) {
    this._onCommand = onCommand;
    this._el = null;
    this._buildDOM();
    this._startClock();
  }

  _buildDOM() {
    const hud = document.createElement('div');
    hud.id = 'hud-root';

    // Top bar
    hud.innerHTML = `
      <div id="hud-topbar">
        <span id="hud-logo">AGENT OBSERVATORY</span>
        <div id="hud-stats">
          <span class="stat"><span class="stat-label">AGENTS</span> <span id="stat-agents">4</span></span>
          <span class="stat"><span class="stat-label">PENDING</span> <span id="stat-pending">0</span></span>
          <span class="stat"><span class="stat-label">UPTIME</span> <span id="stat-clock">00:00:00</span></span>
        </div>
        <div id="hud-ws-indicator" class="ws-offline">WS OFFLINE</div>
      </div>
      <div id="hud-bottom">
        <div id="hud-cmdline">
          <span class="prompt">OBSERVER &gt; </span>
          <input id="hud-cmd-input" type="text" autocomplete="off" spellcheck="false" placeholder="focus nexus-1 | approve all | status" />
        </div>
        <div id="hud-chips">
          <button class="chip" data-cmd="status">STATUS</button>
          <button class="chip" data-cmd="approve all">APPROVE ALL</button>
          <button class="chip" data-cmd="deny all">DENY ALL</button>
          <button class="chip" data-cmd="focus nexus-1">NEXUS-1</button>
          <button class="chip" data-cmd="focus cipher-2">CIPHER-2</button>
        </div>
        <div id="hud-resources">
          <span class="res-label">CPU</span>
          <div class="res-bar"><div id="res-cpu" class="res-fill" style="width:34%"></div></div>
          <span class="res-label">MEM</span>
          <div class="res-bar"><div id="res-mem" class="res-fill" style="width:51%"></div></div>
          <span class="res-label">NET</span>
          <div class="res-bar"><div id="res-net" class="res-fill" style="width:22%"></div></div>
        </div>
      </div>
    `;

    document.body.appendChild(hud);
    this._el = hud;
    this._injectStyles();
    this._bindInput();
  }

  _bindInput() {
    const input = document.getElementById('hud-cmd-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim();
        if (cmd && this._onCommand) this._onCommand(cmd);
        input.value = '';
      }
    });
    document.querySelectorAll('.chip').forEach(btn => {
      btn.addEventListener('click', () => {
        if (this._onCommand) this._onCommand(btn.dataset.cmd);
      });
    });
  }

  _startClock() {
    const start = Date.now();
    setInterval(() => {
      const el = document.getElementById('stat-clock');
      if (!el) return;
      const s = Math.floor((Date.now() - start) / 1000);
      const h = String(Math.floor(s / 3600)).padStart(2, '0');
      const m = String(Math.floor((s % 3600) / 60)).padStart(2, '0');
      const sec = String(s % 60).padStart(2, '0');
      el.textContent = `${h}:${m}:${sec}`;
    }, 1000);

    // Fake resource fluctuation
    setInterval(() => {
      const nudge = (id, base, range) => {
        const el = document.getElementById(id);
        if (el) el.style.width = `${Math.max(5, Math.min(95, base + (Math.random() - 0.5) * range))}%`;
      };
      nudge('res-cpu', 34, 20);
      nudge('res-mem', 51, 10);
      nudge('res-net', 22, 30);
    }, 2000);
  }

  updateConnection(connected) {
    const el = document.getElementById('hud-ws-indicator');
    if (!el) return;
    el.textContent = connected ? 'WS LIVE' : 'WS OFFLINE';
    el.className = connected ? 'ws-live' : 'ws-offline';
  }

  updatePending(count) {
    const el = document.getElementById('stat-pending');
    if (el) el.textContent = count;
    if (el) el.style.color = count > 0 ? '#ff6b35' : '#c8e0ff';
  }

  _injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #hud-root { pointer-events: none; }

      #hud-topbar {
        position: fixed;
        top: 0; left: 0; right: 0;
        height: 48px;
        background: rgba(8,14,28,0.9);
        border-bottom: 1px solid rgba(0,200,255,0.18);
        backdrop-filter: blur(12px);
        display: flex;
        align-items: center;
        padding: 0 16px;
        gap: 24px;
        z-index: 100;
        pointer-events: auto;
      }

      #hud-logo {
        font-family: 'Orbitron', sans-serif;
        font-size: 14px;
        font-weight: 900;
        letter-spacing: 3px;
        color: #00c8ff;
        text-shadow: 0 0 12px rgba(0,200,255,0.5);
      }

      #hud-stats {
        display: flex;
        gap: 20px;
        margin-left: auto;
      }

      .stat {
        font-size: 11px;
        color: rgba(200,224,255,0.5);
      }

      .stat-label {
        font-family: 'Orbitron', sans-serif;
        font-size: 9px;
        letter-spacing: 1.5px;
        margin-right: 4px;
        color: rgba(200,224,255,0.3);
      }

      .ws-live    { font-size: 10px; font-family: 'Orbitron',sans-serif; letter-spacing: 1.5px; color: #22c55e; }
      .ws-offline { font-size: 10px; font-family: 'Orbitron',sans-serif; letter-spacing: 1.5px; color: #ef4444; }

      #hud-bottom {
        position: fixed;
        bottom: 0; left: 280px; right: 300px;
        background: rgba(8,14,28,0.88);
        border-top: 1px solid rgba(0,200,255,0.18);
        backdrop-filter: blur(12px);
        padding: 10px 16px;
        z-index: 100;
        pointer-events: auto;
      }

      #hud-cmdline {
        display: flex;
        align-items: center;
        gap: 8px;
        margin-bottom: 8px;
      }

      .prompt {
        font-family: 'Share Tech Mono', monospace;
        font-size: 13px;
        color: #00c8ff;
        white-space: nowrap;
      }

      #hud-cmd-input {
        flex: 1;
        background: transparent;
        border: none;
        outline: none;
        font-family: 'Share Tech Mono', monospace;
        font-size: 13px;
        color: #c8e0ff;
        caret-color: #00c8ff;
      }

      #hud-chips {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
        margin-bottom: 8px;
      }

      .chip {
        background: rgba(0,200,255,0.08);
        border: 1px solid rgba(0,200,255,0.25);
        color: rgba(0,200,255,0.8);
        font-family: 'Orbitron', sans-serif;
        font-size: 9px;
        letter-spacing: 1.5px;
        padding: 4px 10px;
        border-radius: 3px;
        cursor: pointer;
        transition: background 0.15s;
      }

      .chip:hover { background: rgba(0,200,255,0.2); }

      #hud-resources {
        display: flex;
        align-items: center;
        gap: 8px;
      }

      .res-label {
        font-family: 'Orbitron', sans-serif;
        font-size: 9px;
        letter-spacing: 1px;
        color: rgba(200,224,255,0.35);
        min-width: 28px;
      }

      .res-bar {
        flex: 1;
        height: 3px;
        background: rgba(255,255,255,0.08);
        border-radius: 2px;
        overflow: hidden;
      }

      .res-fill {
        height: 100%;
        background: linear-gradient(90deg, #0060ff, #00c8ff);
        border-radius: 2px;
        transition: width 1.5s ease;
      }
    `;
    document.head.appendChild(style);
  }

  hide() { this._el.style.display = 'none'; }
  show() { this._el.style.display = ''; }
}
