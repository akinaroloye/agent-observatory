import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { VRButton } from 'three/examples/jsm/webxr/VRButton.js';

import { buildScene } from './scene/building.js';
import { createLighting } from './scene/lighting.js';
import { createEnvironment } from './scene/environment.js';
import { createObserverPlatform } from './scene/platform.js';
import { AgentManager } from './agents/AgentManager.js';
import { AgentSocket } from './comms/AgentSocket.js';
import { HUD } from './ui/HUD.js';
import { AgentPanel } from './ui/AgentPanel.js';
import { LogFeed } from './ui/LogFeed.js';
import { PermissionModal } from './ui/PermissionModal.js';
import { VRController } from './vr/VRController.js';
import { VRPointer } from './vr/VRPointer.js';
import { initAudio } from './audio.js';

// ─── Renderer ────────────────────────────────────────────────────────────────

const container = document.getElementById('canvas-container');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 0.9;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.xr.enabled = true;
container.appendChild(renderer.domElement);
document.body.appendChild(VRButton.createButton(renderer));

// ─── Scene / Camera ──────────────────────────────────────────────────────────

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(65, window.innerWidth / window.innerHeight, 0.05, 120);
camera.position.set(0, 1.65, 8.5);
camera.lookAt(0, 1.2, 0);

// ─── Post processing ─────────────────────────────────────────────────────────

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
// Bloom only on genuinely bright emissives (monitor screens, rings) — not the whole lit room
const bloom = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.28,   // strength  — lower so white walls don't wash out
  0.55,   // radius
  0.88    // threshold — only fire on very bright emissive surfaces
);
composer.addPass(bloom);

// ─── Build world ─────────────────────────────────────────────────────────────

buildScene(scene);
createLighting(scene);
const { updateParticles } = createEnvironment(scene);
const { animatePlatform } = createObserverPlatform(scene);

// ─── Event bus (tiny) ────────────────────────────────────────────────────────

const eventBus = {
  _h: new Map(),
  on(e, cb)  { if (!this._h.has(e)) this._h.set(e, []); this._h.get(e).push(cb); },
  emit(e, d) { (this._h.get(e) || []).forEach(cb => cb(d)); },
};

// ─── Agents ──────────────────────────────────────────────────────────────────

const agentManager = new AgentManager(scene, eventBus);

// ─── UI ──────────────────────────────────────────────────────────────────────

const logFeed = new LogFeed();

const permissionModal = new PermissionModal((agentId, approved) => {
  agentManager.applyDecision(agentId, approved);
  socket.sendDecision(agentId, approved);
  logFeed.addLocal(approved ? 'success' : 'error',
    `Decision: ${agentId} — ${approved ? 'APPROVED' : 'DENIED'}`);
  audio.playDecision(approved);
  hud.updatePending(agentManager.pendingCount);
  if (vrPointer && renderer.xr.isPresenting) vrPointer.hideVRPanel();
});

const agentPanel = new AgentPanel((agentId) => focusAgent(agentId));

const hud = new HUD({ onCommand: handleCommand });

// ─── Audio ───────────────────────────────────────────────────────────────────

const audio = initAudio();

// ─── WebSocket ───────────────────────────────────────────────────────────────

let latestServerData = null;
const socket = new AgentSocket();

socket.on('connected',    ()  => hud.updateConnection(true));
socket.on('disconnected', ()  => hud.updateConnection(false));
socket.on('update', (data) => {
  latestServerData = data;
  agentPanel.update(
    data.agents?.map(a => ({ ...a, colorHex: a.color?.replace('#', '') })),
    agentManager.pendingCount
  );
  logFeed.appendLogs(data.logs);
});

// ─── Permission events ───────────────────────────────────────────────────────

eventBus.on('permission-request', (payload) => {
  audio.playChime();
  if (!renderer.xr.isPresenting) {
    permissionModal.show(payload);
  } else if (vrPointer) {
    vrPointer.showVRPanel(payload);
    vrController.onApprove(() => {
      permissionModal._decide(true);
      agentManager.applyDecision(payload.agentId, true);
      socket.sendDecision(payload.agentId, true);
      vrPointer.hideVRPanel();
    });
    vrController.onDeny(() => {
      agentManager.applyDecision(payload.agentId, false);
      socket.sendDecision(payload.agentId, false);
      vrPointer.hideVRPanel();
    });
  }
  hud.updatePending(agentManager.pendingCount);
});

// ─── VR ──────────────────────────────────────────────────────────────────────

const vrController = new VRController(renderer, scene);
const vrPointer = new VRPointer(renderer, scene, camera);
vrPointer.attachToController(vrController.getRightController());
vrPointer.attachPanelToCamera(camera);

renderer.xr.addEventListener('sessionstart', () => {
  hud.hide(); agentPanel.hide(); logFeed.hide();
});
renderer.xr.addEventListener('sessionend', () => {
  hud.show(); agentPanel.show(); logFeed.show();
});

// ─── Camera controls (non-VR) ────────────────────────────────────────────────

const camState = {
  yaw: 0, pitch: 0,
  forward: false, back: false, left: false, right: false,
  pointerLocked: false,
  targetPos: new THREE.Vector3(0, 1.65, 8.5),
  lerpTarget: null,
  lerpT: 1,
};

renderer.domElement.addEventListener('click', () => {
  if (!renderer.xr.isPresenting && !permissionModal.isVisible)
    renderer.domElement.requestPointerLock();
});

document.addEventListener('pointerlockchange', () => {
  camState.pointerLocked = document.pointerLockElement === renderer.domElement;
});

document.addEventListener('mousemove', (e) => {
  if (!camState.pointerLocked) return;
  camState.yaw   -= e.movementX * 0.0018;
  camState.pitch -= e.movementY * 0.0018;
  camState.pitch  = Math.max(-1.2, Math.min(1.2, camState.pitch));
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'w' || e.key === 'W') camState.forward = true;
  if (e.key === 's' || e.key === 'S') camState.back    = true;
  if (e.key === 'a' || e.key === 'A') camState.left    = true;
  if (e.key === 'd' || e.key === 'D') camState.right   = true;
  if (e.key === 'Escape') document.exitPointerLock?.();
});

document.addEventListener('keyup', (e) => {
  if (e.key === 'w' || e.key === 'W') camState.forward = false;
  if (e.key === 's' || e.key === 'S') camState.back    = false;
  if (e.key === 'a' || e.key === 'A') camState.left    = false;
  if (e.key === 'd' || e.key === 'D') camState.right   = false;
});

renderer.domElement.addEventListener('wheel', (e) => {
  camera.fov = Math.max(40, Math.min(85, camera.fov + e.deltaY * 0.04));
  camera.updateProjectionMatrix();
});

function focusAgent(agentId) {
  const agent = agentManager.agents.get(agentId);
  if (!agent) return;
  camState.lerpTarget = agent.position.clone().add(new THREE.Vector3(0, 0.8, 2.5));
  camState.lerpT = 0;
  // Adjust yaw to face agent
  const dx = agent.position.x - camera.position.x;
  const dz = agent.position.z - camera.position.z;
  camState.yaw = Math.atan2(-dx, -dz);
  camState.pitch = -0.2;
}

function handleCommand(cmd) {
  const c = cmd.toLowerCase().trim();
  if (c.startsWith('focus ')) focusAgent(c.slice(6));
  else if (c === 'status') logFeed.addLocal('info', `Agents: 4 | Pending: ${agentManager.pendingCount}`);
  else if (c === 'approve all') {
    agentManager.agents.forEach((_, id) => {
      if (agentManager._pendingApprovals.has(id)) {
        agentManager.applyDecision(id, true);
        socket.sendDecision(id, true);
      }
    });
    if (permissionModal.isVisible) permissionModal._decide(true);
    hud.updatePending(agentManager.pendingCount);
  } else if (c === 'deny all') {
    agentManager.agents.forEach((_, id) => {
      if (agentManager._pendingApprovals.has(id)) {
        agentManager.applyDecision(id, false);
        socket.sendDecision(id, false);
      }
    });
    if (permissionModal.isVisible) permissionModal._decide(false);
    hud.updatePending(agentManager.pendingCount);
  }
}

// ─── Resize ──────────────────────────────────────────────────────────────────

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  composer.setSize(window.innerWidth, window.innerHeight);
});

// ─── Render loop ─────────────────────────────────────────────────────────────

const clock = new THREE.Clock();

renderer.setAnimationLoop(() => {
  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  // Camera movement
  if (!renderer.xr.isPresenting) {
    const speed = 4 * dt;
    const dir = new THREE.Vector3();
    const right = new THREE.Vector3();

    dir.set(Math.sin(camState.yaw), 0, Math.cos(camState.yaw));
    right.set(Math.cos(camState.yaw), 0, -Math.sin(camState.yaw));

    if (camState.forward) camState.targetPos.addScaledVector(dir, -speed);
    if (camState.back)    camState.targetPos.addScaledVector(dir,  speed);
    if (camState.left)    camState.targetPos.addScaledVector(right, -speed);
    if (camState.right)   camState.targetPos.addScaledVector(right,  speed);

    // Clamp inside building
    camState.targetPos.x = Math.max(-7, Math.min(7, camState.targetPos.x));
    camState.targetPos.z = Math.max(-9, Math.min(9, camState.targetPos.z));
    camState.targetPos.y = Math.max(0.5, Math.min(4, camState.targetPos.y));

    // Agent focus lerp
    if (camState.lerpT < 1 && camState.lerpTarget) {
      camState.lerpT = Math.min(1, camState.lerpT + dt * 0.5);
      const t = camState.lerpT * camState.lerpT * (3 - 2 * camState.lerpT);
      camState.targetPos.lerp(camState.lerpTarget, t * dt * 0.5);
    }

    camera.position.lerp(camState.targetPos, 0.18);

    const qTarget = new THREE.Quaternion().setFromEuler(
      new THREE.Euler(camState.pitch, camState.yaw, 0, 'YXZ')
    );
    camera.quaternion.slerp(qTarget, 0.2);
  }

  // Update world
  updateParticles();
  animatePlatform(elapsed);
  agentManager.update(dt, elapsed, latestServerData);

  // Audio: footsteps for walking agents
  agentManager.getAgentsArray().forEach(agent => {
    const state = agent.behaviour.current;
    if (state === 'walking_to_observer' || state === 'walking_back') {
      audio.tickFootstep(agent.id, elapsed, agent.position);
    }
  });

  // Render
  if (renderer.xr.isPresenting) {
    renderer.render(scene, camera);
  } else {
    composer.render();
  }
});
