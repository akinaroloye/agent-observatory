import * as THREE from 'three';

const RAY_LENGTH = 8;

export class VRPointer {
  constructor(renderer, scene, camera) {
    this._renderer = renderer;
    this._scene = scene;
    this._camera = camera;
    this._raycaster = new THREE.Raycaster();
    this._pointer = null;
    this._vrPanel = null;
    this._buildPointer();
    this._buildVRPanel();
  }

  _buildPointer() {
    const geo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(0, 0, -RAY_LENGTH),
    ]);
    const mat = new THREE.LineBasicMaterial({ color: 0x00c8ff, transparent: true, opacity: 0.6 });
    this._pointer = new THREE.Line(geo, mat);

    // Dot at tip
    const dotGeo = new THREE.SphereGeometry(0.01, 6, 6);
    const dotMat = new THREE.MeshBasicMaterial({ color: 0x00c8ff });
    this._dot = new THREE.Mesh(dotGeo, dotMat);
    this._dot.position.z = -RAY_LENGTH;
    this._pointer.add(this._dot);
  }

  _buildVRPanel() {
    // Canvas-texture panel for permission requests in VR
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 256;
    this._panelCanvas = canvas;
    this._panelCtx = canvas.getContext('2d');

    const tex = new THREE.CanvasTexture(canvas);
    const geo = new THREE.PlaneGeometry(0.6, 0.3);
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      transparent: true,
      side: THREE.DoubleSide,
      depthTest: false,
    });
    this._vrPanel = new THREE.Mesh(geo, mat);
    this._vrPanel.visible = false;
    // Positioned in front of camera in camera-space — attached to camera in main.js
  }

  attachToController(controller) {
    controller.add(this._pointer);
  }

  attachPanelToCamera(camera) {
    camera.add(this._vrPanel);
    this._vrPanel.position.set(0, -0.12, -0.7);
  }

  showVRPanel(data) {
    const ctx = this._panelCtx;
    const canvas = this._panelCanvas;
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Background
    ctx.fillStyle = 'rgba(8,14,28,0.95)';
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = 'rgba(255,107,53,0.8)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, 508, 252);

    ctx.fillStyle = '#ff6b35';
    ctx.font = 'bold 22px monospace';
    ctx.fillText((data.agentName || 'AGENT') + ' — PERMISSION REQUEST', 20, 36);

    ctx.fillStyle = 'rgba(200,224,255,0.7)';
    ctx.font = '16px monospace';
    const req = data.permissionRequest || {};
    ctx.fillText(`TYPE:   ${req.type || '—'}`, 20, 72);
    ctx.fillText(`SCOPE:  ${req.scope || '—'}`, 20, 96);
    ctx.fillText(`PATH:   ${req.path || '—'}`, 20, 120);
    ctx.fillText(`RISK:   ${req.risk || '—'}`, 20, 144);

    ctx.fillStyle = 'rgba(200,224,255,0.5)';
    ctx.font = '14px monospace';
    ctx.fillText(`REASON: ${req.reason || '—'}`, 20, 170);

    ctx.fillStyle = '#22c55e';
    ctx.fillText('[ TRIGGER ] APPROVE', 20, 216);
    ctx.fillStyle = '#ef4444';
    ctx.fillText('[ GRIP ]    DENY', 260, 216);

    this._vrPanel.material.map.needsUpdate = true;
    this._vrPanel.visible = true;
  }

  hideVRPanel() {
    this._vrPanel.visible = false;
  }

  get panel() { return this._vrPanel; }
}
