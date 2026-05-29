import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Behaviour, STATE } from './Behaviour.js';
import { NavMesh } from './NavMesh.js';
import { distanceXZ } from '../utils/math.js';

const OBSERVER_POS = { x: 0, z: 5.5 }; // 1.5m from platform edge
const WALK_SPEED = 1.4; // m/s
const APPROACH_SLOW_DIST = 2.5;

export class Agent {
  constructor({ id, name, role, color, deskX, deskZ, scene }) {
    this.id = id;
    this.name = name;
    this.role = role;
    this.color = color;
    this.deskX = deskX;
    this.deskZ = deskZ;
    this.scene = scene;

    this.behaviour = new Behaviour(this);
    this.mixer = null;
    this.actions = {};
    this.currentAction = null;
    this.group = new THREE.Group();
    this.group.position.set(deskX, 0, deskZ);
    scene.add(this.group);

    this._path = [];
    this._pathIdx = 0;
    this._walkTarget = null;
    this.lastDecisionApproved = false;

    this._pointingTimer = 0;
    this._labelSprite = null;
    this._permissionRequest = null;
    this._serverState = null;
    this._onStateChange = null; // set by AgentManager

    this._buildFallbackMesh();
    this._buildLabel();
  }

  _buildFallbackMesh() {
    const colorHex = this.color;
    // Light grey body — clearly visible in a bright office scene
    const bodyMat = new THREE.MeshStandardMaterial({
      color: 0x5a6a7a,
      roughness: 0.55,
      metalness: 0.45,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: colorHex,
      emissiveIntensity: 2.5,
      roughness: 0.05,
      metalness: 0.2,
    });
    const jointMat = new THREE.MeshStandardMaterial({ color: 0x2a3848, metalness: 0.9, roughness: 0.3 });

    // Torso
    const torsoGeo = new THREE.BoxGeometry(0.38, 0.45, 0.22);
    const torso = new THREE.Mesh(torsoGeo, bodyMat);
    torso.position.y = 1.2;
    torso.castShadow = true;
    this.group.add(torso);

    // Chest panel emissive
    const panelGeo = new THREE.BoxGeometry(0.2, 0.15, 0.01);
    const panel = new THREE.Mesh(panelGeo, visorMat);
    panel.position.set(0, 1.24, 0.115);
    this.group.add(panel);

    // Head
    const headGeo = new THREE.BoxGeometry(0.26, 0.26, 0.26);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = 1.58;
    head.castShadow = true;
    this.group.add(head);
    this._head = head;

    // Visor
    const visorGeo = new THREE.BoxGeometry(0.18, 0.06, 0.01);
    const visor = new THREE.Mesh(visorGeo, visorMat);
    visor.position.set(0, 1.58, 0.135);
    this.group.add(visor);

    // Head antenna
    const antGeo = new THREE.CylinderGeometry(0.01, 0.01, 0.12, 4);
    const ant = new THREE.Mesh(antGeo, jointMat);
    ant.position.set(0, 1.76, 0);
    this.group.add(ant);

    // Pelvis
    const pelvisGeo = new THREE.BoxGeometry(0.32, 0.12, 0.18);
    const pelvis = new THREE.Mesh(pelvisGeo, bodyMat);
    pelvis.position.y = 0.94;
    this.group.add(pelvis);

    // Upper arms
    this._arms = [];
    [-0.26, 0.26].forEach((sx, i) => {
      const uaGeo = new THREE.BoxGeometry(0.1, 0.3, 0.1);
      const ua = new THREE.Mesh(uaGeo, bodyMat);
      ua.position.set(sx, 1.15, 0);
      ua.castShadow = true;
      this.group.add(ua);

      const laGeo = new THREE.BoxGeometry(0.09, 0.28, 0.09);
      const la = new THREE.Mesh(laGeo, bodyMat);
      la.position.set(sx, 0.86, 0);
      la.castShadow = true;
      this.group.add(la);
      this._arms.push({ ua, la, side: i === 0 ? -1 : 1 });
    });

    // Legs
    this._legs = [];
    [-0.1, 0.1].forEach((sx, i) => {
      const ulGeo = new THREE.BoxGeometry(0.12, 0.36, 0.12);
      const ul = new THREE.Mesh(ulGeo, bodyMat);
      ul.position.set(sx, 0.6, 0);
      ul.castShadow = true;
      this.group.add(ul);

      const llGeo = new THREE.BoxGeometry(0.11, 0.34, 0.11);
      const ll = new THREE.Mesh(llGeo, bodyMat);
      ll.position.set(sx, 0.25, 0);
      ll.castShadow = true;
      this.group.add(ll);

      const footGeo = new THREE.BoxGeometry(0.12, 0.07, 0.18);
      const foot = new THREE.Mesh(footGeo, jointMat);
      foot.position.set(sx, 0.06, 0.03);
      this.group.add(foot);

      this._legs.push({ ul, ll, foot, phase: i * Math.PI });
    });
  }

  _buildLabel() {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 48;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 48);
    ctx.fillStyle = `#${this.color.toString(16).padStart(6, '0')}`;
    ctx.font = 'bold 18px monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(this.name, 128, 24);
    const tex = new THREE.CanvasTexture(canvas);
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthTest: false });
    this._labelSprite = new THREE.Sprite(mat);
    this._labelSprite.scale.set(1.1, 0.22, 1);
    this._labelSprite.position.set(0, 2.0, 0);
    this.group.add(this._labelSprite);
  }

  tryLoadGLB(idlePath, _walkPath, _pointPath) {
    const loader = new GLTFLoader();
    const self = this;
    loader.load(idlePath, (gltf) => {
      // Remove fallback mesh children except label
      const toRemove = [];
      self.group.children.forEach(c => { if (c !== self._labelSprite) toRemove.push(c); });
      toRemove.forEach(c => self.group.remove(c));

      const model = gltf.scene;
      model.scale.set(0.01, 0.01, 0.01);
      model.castShadow = true;
      model.traverse(n => { if (n.isMesh) n.castShadow = true; });
      self.group.add(model);
      self.group.add(self._labelSprite);

      self.mixer = new THREE.AnimationMixer(model);
      if (gltf.animations.length) {
        const idle = self.mixer.clipAction(gltf.animations[0]);
        idle.play();
        self.actions.idle = idle;
        self.currentAction = idle;
      }
    }, undefined, () => {}); // silently ignore missing GLB
  }

  _animateFallback(t) {
    const state = this.behaviour.current;
    const isWalking = state === STATE.WALKING_TO_OBSERVER || state === STATE.WALKING_BACK;
    const isPointing = state === STATE.AWAITING_DECISION;

    if (this._head) {
      if (state === STATE.IDLE) {
        this._head.rotation.y = Math.sin(t * 0.5) * 0.3;
      } else if (!isPointing) {
        this._head.rotation.y = THREE.MathUtils.lerp(this._head.rotation.y, 0, 0.05);
      }
    }

    this._legs.forEach(({ ul, ll, phase }) => {
      if (isWalking) {
        const swing = Math.sin(t * 4 + phase) * 0.5;
        ul.rotation.x = swing;
        ll.rotation.x = -Math.abs(swing) * 0.6;
      } else {
        ul.rotation.x = THREE.MathUtils.lerp(ul.rotation.x, 0, 0.1);
        ll.rotation.x = THREE.MathUtils.lerp(ll.rotation.x, 0, 0.1);
      }
    });

    this._arms.forEach(({ ua, la, side }) => {
      if (isWalking) {
        const swing = Math.sin(t * 4 + (side > 0 ? Math.PI : 0)) * 0.4;
        ua.rotation.x = swing;
      } else if (isPointing && side > 0) {
        ua.rotation.x = THREE.MathUtils.lerp(ua.rotation.x, -1.1, 0.08);
        la.rotation.x = THREE.MathUtils.lerp(la.rotation.x, -0.4, 0.08);
      } else if (state === STATE.WORKING) {
        ua.rotation.x = Math.sin(t * 3 + (side > 0 ? 0.5 : 0)) * 0.15;
      } else {
        ua.rotation.x = THREE.MathUtils.lerp(ua.rotation.x, 0, 0.1);
        la.rotation.x = THREE.MathUtils.lerp(la.rotation.x, 0, 0.1);
      }
    });
  }

  startWalkToObserver() {
    this._path = NavMesh.findPathSync(
      this.group.position.x, this.group.position.z,
      OBSERVER_POS.x, OBSERVER_POS.z
    );
    this._pathIdx = 0;
    this._walkTarget = null;
  }

  startWalkBack() {
    this._path = NavMesh.findPathSync(
      this.group.position.x, this.group.position.z,
      this.deskX, this.deskZ
    );
    this._pathIdx = 0;
    this._walkTarget = null;
  }

  _advancePath(dt) {
    if (!this._path.length) return;

    if (this._pathIdx >= this._path.length) {
      this._path = [];
      const state = this.behaviour.current;
      if (state === STATE.WALKING_TO_OBSERVER) {
        this.behaviour.onArriveAtObserver();
      } else if (state === STATE.WALKING_BACK) {
        this.behaviour.onArriveAtDesk();
      }
      return;
    }

    const target = this._path[this._pathIdx];
    const pos = this.group.position;
    const dx = target.x - pos.x;
    const dz = target.z - pos.z;
    const dist = Math.sqrt(dx * dx + dz * dz);

    // Slow down near observer
    let speed = WALK_SPEED;
    const state = this.behaviour.current;
    if (state === STATE.WALKING_TO_OBSERVER) {
      const distToObs = distanceXZ(pos, OBSERVER_POS);
      if (distToObs < APPROACH_SLOW_DIST) {
        speed *= Math.max(0.3, distToObs / APPROACH_SLOW_DIST);
      }
    }

    const step = speed * dt;
    if (dist < step + 0.05) {
      pos.x = target.x;
      pos.z = target.z;
      this._pathIdx++;
    } else {
      pos.x += (dx / dist) * step;
      pos.z += (dz / dist) * step;
    }

    // Face direction of travel
    const angle = Math.atan2(dx, dz);
    this.group.rotation.y = THREE.MathUtils.lerp(
      this.group.rotation.y,
      angle,
      Math.min(1, dt * 6)
    );
  }

  applyServerState(state) {
    this._serverState = state;
  }

  update(dt, elapsed, serverAgentData) {
    if (serverAgentData) {
      this._permissionRequest = serverAgentData.permissionRequest;
      this.behaviour.update(dt, serverAgentData.state);
    } else {
      this.behaviour.update(dt, null);
    }

    if (this.mixer) this.mixer.update(dt);
    this._animateFallback(elapsed);

    const state = this.behaviour.current;
    if (state === STATE.WALKING_TO_OBSERVER || state === STATE.WALKING_BACK) {
      this._advancePath(dt);
    }

    if (state === STATE.AWAITING_DECISION) {
      this._pointingTimer += dt;
    } else {
      this._pointingTimer = 0;
    }
  }

  onStateChange(newState) {
    // Hook for AgentManager to emit events
    if (this._onStateChange) this._onStateChange(this, newState);
  }

  get permissionRequest() { return this._permissionRequest; }
  get pointingTimer()     { return this._pointingTimer; }
  get position()          { return this.group.position; }
}
