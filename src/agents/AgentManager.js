import * as THREE from 'three';
import { Agent } from './Agent.js';
import { buildWorkstation } from '../scene/building.js';
import { STATE } from './Behaviour.js';

const AGENT_DEFS = [
  { id: 'nexus-1',  name: 'NEXUS-1',  role: 'Research',  color: 0x00c8ff, deskX: -5, deskZ: -4 },
  { id: 'cipher-2', name: 'CIPHER-2', role: 'Security',  color: 0xff6b35, deskX:  5, deskZ: -4 },
  { id: 'vector-3', name: 'VECTOR-3', role: 'Analysis',  color: 0xa855f7, deskX: -5, deskZ:  4 },
  { id: 'sigma-4',  name: 'SIGMA-4',  role: 'Synthesis', color: 0x22c55e, deskX:  5, deskZ:  4 },
];

export class AgentManager {
  constructor(scene, eventBus) {
    this.scene = scene;
    this.eventBus = eventBus;
    this.agents = new Map();
    this._workstations = new Map();
    this._connectionBeams = [];
    this._pendingApprovals = new Set();

    AGENT_DEFS.forEach(def => this._spawnAgent(def));
    this._buildConnectionBeams();
  }

  _spawnAgent(def) {
    const agent = new Agent({ ...def, scene: this.scene });
    agent._onStateChange = (ag, state) => this._handleStateChange(ag, state);

    const ws = buildWorkstation(this.scene, def.deskX, def.deskZ, def.color, def.name);
    this._workstations.set(def.id, ws);

    // Try to load GLB (silently fails to fallback if missing)
    agent.tryLoadGLB(
      '/models/agent_idle.glb',
      '/models/agent_walk.glb',
      '/models/agent_point.glb'
    );

    this.agents.set(def.id, agent);
  }

  _buildConnectionBeams() {
    // Animated dashed lines between workstations
    const pairs = [
      ['nexus-1', 'cipher-2'],
      ['cipher-2', 'vector-3'],
      ['vector-3', 'sigma-4'],
      ['sigma-4', 'nexus-1'],
    ];
    pairs.forEach(([a, b]) => {
      const defA = AGENT_DEFS.find(d => d.id === a);
      const defB = AGENT_DEFS.find(d => d.id === b);
      const pts = [
        new THREE.Vector3(defA.deskX, 1.5, defA.deskZ),
        new THREE.Vector3(defB.deskX, 1.5, defB.deskZ),
      ];
      const geo = new THREE.BufferGeometry().setFromPoints(pts);
      const mat = new THREE.LineDashedMaterial({
        color: 0x1a4060,
        dashSize: 0.3,
        gapSize: 0.2,
        transparent: true,
        opacity: 0.5,
      });
      const line = new THREE.Line(geo, mat);
      line.computeLineDistances();
      this.scene.add(line);
      this._connectionBeams.push({ line, mat });
    });
  }

  _handleStateChange(agent, state) {
    if (state === STATE.AWAITING_DECISION) {
      this._pendingApprovals.add(agent.id);
      // Delay modal slightly so agent can play pointing animation
      setTimeout(() => {
        if (this.eventBus) {
          this.eventBus.emit('permission-request', {
            agentId: agent.id,
            agentName: agent.name,
            agentColor: agent.color,
            permissionRequest: agent.permissionRequest,
          });
        }
      }, 1500);
    } else if (state === STATE.WALKING_BACK) {
      this._pendingApprovals.delete(agent.id);
    }

    if (this.eventBus) {
      this.eventBus.emit('agent-state-change', { agentId: agent.id, state });
    }
  }

  applyDecision(agentId, approved) {
    const agent = this.agents.get(agentId);
    if (agent && agent.behaviour.current === STATE.AWAITING_DECISION) {
      agent.behaviour.onDecision(approved);
      this._pendingApprovals.delete(agentId);
    }
  }

  applyServerUpdate(serverData) {
    if (!serverData || !serverData.agents) return;
    serverData.agents.forEach(data => {
      const agent = this.agents.get(data.id);
      if (agent) agent.applyServerState(data);
    });
  }

  get pendingCount() { return this._pendingApprovals.size; }

  update(dt, elapsed, serverData) {
    if (serverData) this.applyServerUpdate(serverData);

    for (const [, agent] of this.agents) {
      const sData = serverData?.agents?.find(a => a.id === agent.id);
      agent.update(dt, elapsed, sData);
    }

    // Animate holographic rings
    for (const [, ws] of this._workstations) {
      ws.ring.rotation.z += dt * 0.6;
      ws.ring2.rotation.y += dt * 1.1;
      ws.ring.material.opacity = 0.5 + Math.sin(elapsed * 2) * 0.2;
    }

    // Animate beam dash offsets (dashOffset alone suffices — no recompute needed)
    this._connectionBeams.forEach(({ mat }, i) => {
      mat.dashOffset -= dt * 0.4 * (i % 2 === 0 ? 1 : -1);
    });
  }

  getAgentsArray() {
    return [...this.agents.values()];
  }
}
