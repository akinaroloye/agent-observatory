export class PermissionModal {
  constructor(onDecision) {
    this._onDecision = onDecision;
    this._el = null;
    this._currentAgentId = null;
    this._buildDOM();
  }

  _buildDOM() {
    const overlay = document.createElement('div');
    overlay.id = 'permission-overlay';

    const modal = document.createElement('div');
    modal.id = 'permission-modal';
    modal.innerHTML = `
      <div id="perm-header">
        <span id="perm-agent-name">AGENT</span>
        <span id="perm-type-badge">TYPE</span>
      </div>
      <div id="perm-body">
        <div class="perm-row"><span class="perm-label">SCOPE</span><span id="perm-scope">—</span></div>
        <div class="perm-row"><span class="perm-label">PATH</span><span id="perm-path">—</span></div>
        <div class="perm-row perm-reason"><span class="perm-label">REASON</span><span id="perm-reason">—</span></div>
        <div class="perm-row">
          <span class="perm-label">RISK</span>
          <span id="perm-risk">—</span>
          <span id="perm-reversible">—</span>
        </div>
      </div>
      <div id="perm-actions">
        <button id="perm-deny">DENY</button>
        <button id="perm-approve">APPROVE</button>
      </div>
    `;
    overlay.appendChild(modal);
    document.body.appendChild(overlay);
    this._el = overlay;

    document.getElementById('perm-approve').addEventListener('click', () => this._decide(true));
    document.getElementById('perm-deny').addEventListener('click', () => this._decide(false));

    this._injectStyles();
    overlay.style.display = 'none';
  }

  _injectStyles() {
    const style = document.createElement('style');
    style.textContent = `
      #permission-overlay {
        position: fixed;
        inset: 0;
        display: flex;
        align-items: center;
        justify-content: center;
        background: rgba(0,0,0,0.55);
        backdrop-filter: blur(4px);
        z-index: 200;
      }
      #permission-modal {
        width: 440px;
        background: rgba(8,14,28,0.96);
        border: 1.5px solid rgba(255,107,53,0.75);
        border-radius: 10px;
        overflow: hidden;
        box-shadow: 0 0 40px rgba(255,107,53,0.25), 0 0 80px rgba(0,0,0,0.8);
        animation: modal-in 0.25s cubic-bezier(0.34,1.56,0.64,1);
      }
      @keyframes modal-in {
        from { opacity:0; transform: scale(0.88) translateY(12px); }
        to   { opacity:1; transform: scale(1) translateY(0); }
      }
      #perm-header {
        background: rgba(255,107,53,0.12);
        padding: 14px 18px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        border-bottom: 1px solid rgba(255,107,53,0.3);
      }
      #perm-agent-name {
        font-family: 'Orbitron', sans-serif;
        font-size: 14px;
        font-weight: 700;
        color: #ff6b35;
        letter-spacing: 2px;
      }
      #perm-type-badge {
        font-family: 'Share Tech Mono', monospace;
        font-size: 10px;
        background: rgba(255,107,53,0.2);
        border: 1px solid rgba(255,107,53,0.5);
        border-radius: 3px;
        padding: 2px 8px;
        color: #ffaa80;
        letter-spacing: 1px;
        text-transform: uppercase;
      }
      #perm-body {
        padding: 16px 18px;
      }
      .perm-row {
        display: flex;
        gap: 10px;
        margin-bottom: 8px;
        align-items: flex-start;
        font-size: 12px;
      }
      .perm-label {
        font-family: 'Orbitron', sans-serif;
        font-size: 9px;
        letter-spacing: 1.5px;
        color: rgba(200,224,255,0.4);
        min-width: 64px;
        padding-top: 1px;
      }
      #perm-scope, #perm-path { color: #c8e0ff; }
      #perm-reason { color: rgba(200,224,255,0.8); line-height: 1.5; }
      #perm-risk {
        font-weight: 700;
        font-family: 'Orbitron', sans-serif;
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 1px;
      }
      #perm-reversible {
        font-size: 10px;
        color: rgba(200,224,255,0.5);
        margin-left: 8px;
      }
      #perm-actions {
        display: flex;
        gap: 10px;
        padding: 14px 18px;
        border-top: 1px solid rgba(255,255,255,0.06);
      }
      #perm-actions button {
        flex: 1;
        padding: 11px 0;
        border: none;
        border-radius: 5px;
        font-family: 'Orbitron', sans-serif;
        font-size: 12px;
        letter-spacing: 2px;
        cursor: pointer;
        transition: opacity 0.15s, transform 0.1s;
      }
      #perm-actions button:active { transform: scale(0.97); }
      #perm-deny    { background: rgba(239,68,68,0.15); color: #ef4444; border: 1px solid rgba(239,68,68,0.4); }
      #perm-deny:hover    { background: rgba(239,68,68,0.28); }
      #perm-approve { background: rgba(34,197,94,0.15); color: #22c55e; border: 1px solid rgba(34,197,94,0.4); }
      #perm-approve:hover { background: rgba(34,197,94,0.28); }
    `;
    document.head.appendChild(style);
  }

  show({ agentId, agentName, agentColor, permissionRequest }) {
    this._currentAgentId = agentId;
    const req = permissionRequest || {};

    document.getElementById('perm-agent-name').textContent = agentName || agentId;
    document.getElementById('perm-type-badge').textContent = (req.type || 'unknown').replace(/_/g, ' ');
    document.getElementById('perm-scope').textContent = req.scope || '—';
    document.getElementById('perm-path').textContent = req.path || '—';
    document.getElementById('perm-reason').textContent = req.reason || '—';

    const riskEl = document.getElementById('perm-risk');
    const riskColors = { low: '#22c55e', medium: '#f59e0b', high: '#ef4444' };
    riskEl.textContent = (req.risk || 'unknown').toUpperCase();
    riskEl.style.color = riskColors[req.risk] || '#c8e0ff';

    document.getElementById('perm-reversible').textContent = req.reversible ? '(reversible)' : '(irreversible)';

    const nameEl = document.getElementById('perm-agent-name');
    nameEl.style.color = agentColor ? `#${agentColor.toString(16).padStart(6, '0')}` : '#ff6b35';

    this._el.style.display = 'flex';
  }

  _decide(approved) {
    this._el.style.display = 'none';
    if (this._onDecision && this._currentAgentId) {
      this._onDecision(this._currentAgentId, approved);
    }
    this._currentAgentId = null;
  }

  get isVisible() { return this._el && this._el.style.display !== 'none'; }
}
