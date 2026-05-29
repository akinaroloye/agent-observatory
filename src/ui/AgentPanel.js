export class AgentPanel {
  constructor(onFocus) {
    this._onFocus = onFocus;
    this._el = document.createElement('div');
    this._el.id = 'agent-panel';
    this._el.innerHTML = `<div class="panel-title">AGENTS <span id="pending-badge" class="badge hidden">0</span></div>
      <div id="agent-list"></div>`;
    this._applyStyles();
    document.body.appendChild(this._el);
    this._cards = new Map();
  }

  _applyStyles() {
    Object.assign(this._el.style, {
      position: 'fixed',
      top: '56px',
      left: '0',
      width: '280px',
      height: 'calc(100vh - 56px)',
      background: 'rgba(8,14,28,0.82)',
      borderRight: '1px solid rgba(0,200,255,0.18)',
      backdropFilter: 'blur(12px)',
      overflowY: 'auto',
      zIndex: '90',
      padding: '12px 8px',
      boxSizing: 'border-box',
    });

    const style = document.createElement('style');
    style.textContent = `
      .panel-title {
        font-family: 'Orbitron', sans-serif;
        font-size: 11px;
        letter-spacing: 3px;
        color: rgba(0,200,255,0.7);
        padding: 0 8px 10px;
        border-bottom: 1px solid rgba(0,200,255,0.15);
        margin-bottom: 10px;
        display: flex;
        align-items: center;
        gap: 8px;
      }
      .badge {
        background: #ff6b35;
        color: #fff;
        font-size: 10px;
        padding: 1px 6px;
        border-radius: 10px;
        font-family: 'Share Tech Mono', monospace;
      }
      .badge.hidden { display: none; }
      .agent-card {
        background: rgba(255,255,255,0.03);
        border: 1px solid rgba(255,255,255,0.07);
        border-radius: 6px;
        padding: 10px 12px;
        margin-bottom: 8px;
        cursor: pointer;
        transition: border-color 0.2s, background 0.2s;
      }
      .agent-card:hover { background: rgba(0,200,255,0.06); border-color: rgba(0,200,255,0.3); }
      .agent-card.requesting { border-color: rgba(255,107,53,0.7) !important; animation: pulse-border 1s infinite; }
      .agent-card.awaiting_decision { border-color: rgba(255,107,53,0.9) !important; }
      @keyframes pulse-border {
        0%,100% { box-shadow: 0 0 0 0 rgba(255,107,53,0.3); }
        50%      { box-shadow: 0 0 0 4px rgba(255,107,53,0.1); }
      }
      .agent-name { font-family: 'Orbitron', sans-serif; font-size: 12px; font-weight: 700; margin-bottom: 4px; }
      .agent-role { font-size: 10px; color: rgba(200,224,255,0.45); margin-bottom: 6px; letter-spacing: 1px; }
      .agent-task { font-size: 10px; color: rgba(200,224,255,0.75); margin-bottom: 6px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
      .agent-state { font-size: 9px; letter-spacing: 1px; text-transform: uppercase; margin-bottom: 6px; }
      .progress-bar { height: 3px; background: rgba(255,255,255,0.1); border-radius: 2px; overflow: hidden; }
      .progress-fill { height: 100%; border-radius: 2px; transition: width 0.5s; }
    `;
    document.head.appendChild(style);
  }

  _stateColor(state) {
    const map = {
      idle: '#4a6a8a',
      working: '#22c55e',
      requesting: '#ff6b35',
      walking_to_observer: '#f59e0b',
      awaiting_decision: '#ff6b35',
      walking_back: '#f59e0b',
    };
    return map[state] || '#4a6a8a';
  }

  update(agentsData, pendingCount) {
    const badge = document.getElementById('pending-badge');
    if (badge) {
      badge.textContent = pendingCount;
      badge.classList.toggle('hidden', pendingCount === 0);
    }

    if (!agentsData) return;
    const list = document.getElementById('agent-list');
    if (!list) return;

    agentsData.forEach(data => {
      let card = this._cards.get(data.id);
      if (!card) {
        card = document.createElement('div');
        card.className = 'agent-card';
        card.addEventListener('click', () => this._onFocus(data.id));
        list.appendChild(card);
        this._cards.set(data.id, card);
      }

      card.className = `agent-card ${data.state || ''}`;
      const col = `#${(data.colorHex || '00c8ff')}`;
      const pct = ((data.progress || 0) * 100).toFixed(1);
      card.innerHTML = `
        <div class="agent-name" style="color:${col}">${data.name}</div>
        <div class="agent-role">${data.role}</div>
        <div class="agent-task">${data.task || '—'}</div>
        <div class="agent-state" style="color:${this._stateColor(data.state)}">${(data.state || 'idle').replace(/_/g,' ')}</div>
        <div class="progress-bar"><div class="progress-fill" style="width:${pct}%;background:${col}"></div></div>
      `;
    });
  }

  hide() { this._el.style.display = 'none'; }
  show() { this._el.style.display = ''; }
}
