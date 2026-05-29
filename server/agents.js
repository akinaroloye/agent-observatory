const AGENT_DEFS = [
  { id: 'nexus-1',  name: 'NEXUS-1',  role: 'Research',  color: '#00c8ff' },
  { id: 'cipher-2', name: 'CIPHER-2', role: 'Security',  color: '#ff6b35' },
  { id: 'vector-3', name: 'VECTOR-3', role: 'Analysis',  color: '#a855f7' },
  { id: 'sigma-4',  name: 'SIGMA-4',  role: 'Synthesis', color: '#22c55e' },
];

const TASKS = {
  'nexus-1':  ['Parsing 14 arxiv papers', 'Indexing research corpus', 'Generating embeddings'],
  'cipher-2': ['Scanning for anomalies', 'Auditing access logs', 'Running threat model'],
  'vector-3': ['Processing telemetry', 'Building regression model', 'Clustering event data'],
  'sigma-4':  ['Synthesising weekly report', 'Cross-referencing outputs', 'Preparing briefing'],
};

const PERMISSION_REQUESTS = [
  {
    type: 'filesystem_write',
    scope: 'System File',
    path: '/etc/hosts',
    reason: 'Adding local DNS entries for dev environment',
    risk: 'medium',
    reversible: true,
  },
  {
    type: 'network_access',
    scope: 'External API',
    path: 'api.openai.com:443',
    reason: 'Fetching embeddings for document corpus',
    risk: 'low',
    reversible: true,
  },
  {
    type: 'process_spawn',
    scope: 'System Process',
    path: '/usr/bin/python3',
    reason: 'Executing data pipeline script',
    risk: 'medium',
    reversible: false,
  },
  {
    type: 'database_write',
    scope: 'Production DB',
    path: 'postgres://prod-db/agents',
    reason: 'Persisting analysis results to shared store',
    risk: 'high',
    reversible: true,
  },
];

export class AgentSimulator {
  constructor() {
    this.states = {};
    this.logs = [];
    this._elapsed = 0;
    this._requestSchedule = new Map();

    AGENT_DEFS.forEach(def => {
      this.states[def.id] = {
        ...def,
        state: 'idle',
        task: TASKS[def.id][0],
        progress: 0,
        permissionRequest: null,
      };
    });

    // CIPHER-2 triggers first request 15s after start, then every 60s
    this._nextCipherRequest = 15;
    this._nextRandomRequest = 30;
  }

  _randomTask(id) {
    const tasks = TASKS[id];
    return tasks[Math.floor(Math.random() * tasks.length)];
  }

  _triggerRequest(agentId) {
    const req = PERMISSION_REQUESTS[Math.floor(Math.random() * PERMISSION_REQUESTS.length)];
    const agent = this.states[agentId];
    if (agent.state === 'working' || agent.state === 'idle') {
      agent.state = 'requesting';
      agent.permissionRequest = { agentId, ...req };
      this._log('warn', `${agent.name} is requesting permission: ${req.type}`);
      // Reset after 30s if no decision received
      setTimeout(() => {
        if (agent.state === 'requesting' || agent.state === 'awaiting_decision') {
          agent.state = 'idle';
          agent.permissionRequest = null;
        }
      }, 30000);
    }
  }

  receiveDecision(agentId, approved) {
    const agent = this.states[agentId];
    if (!agent) return;
    agent.state = approved ? 'working' : 'idle';
    agent.permissionRequest = null;
    this._log(approved ? 'success' : 'error',
      `${agent.name}: permission ${approved ? 'APPROVED' : 'DENIED'}`);
  }

  _log(type, message) {
    this.logs.unshift({ type, message, ts: Date.now() });
    if (this.logs.length > 100) this.logs.length = 100;
  }

  tick(dt) {
    this._elapsed += dt;

    // CIPHER-2 scheduled requests
    if (this._elapsed >= this._nextCipherRequest) {
      this._triggerRequest('cipher-2');
      this._nextCipherRequest = this._elapsed + 60;
    }

    // Random agent requests (other agents)
    if (this._elapsed >= this._nextRandomRequest) {
      const others = ['nexus-1', 'vector-3', 'sigma-4'];
      this._triggerRequest(others[Math.floor(Math.random() * others.length)]);
      this._nextRandomRequest = this._elapsed + 45 + Math.random() * 30;
    }

    // Progress working agents
    AGENT_DEFS.forEach(def => {
      const agent = this.states[def.id];
      if (agent.state === 'working') {
        agent.progress = Math.min(1, agent.progress + dt * 0.015);
        if (agent.progress >= 1) {
          agent.progress = 0;
          agent.task = this._randomTask(def.id);
          this._log('info', `${agent.name}: completed task — now ${agent.task}`);
        }
      } else if (agent.state === 'idle') {
        // 20% chance per second to start working
        if (Math.random() < dt * 0.2) {
          agent.state = 'working';
          agent.task = this._randomTask(def.id);
          agent.progress = 0;
          this._log('info', `${agent.name}: starting — ${agent.task}`);
        }
      }
    });
  }

  getSnapshot() {
    return {
      agents: AGENT_DEFS.map(def => ({ ...this.states[def.id] })),
      logs: this.logs.slice(0, 20),
      timestamp: Date.now(),
    };
  }
}
