import * as THREE from 'three';

export class VRController {
  constructor(renderer, scene) {
    this._renderer = renderer;
    this._scene = scene;
    this._controllers = [];
    this._onApprove = null;
    this._onDeny = null;
    this._setup();
  }

  _setup() {
    for (let i = 0; i < 2; i++) {
      const ctrl = this._renderer.xr.getController(i);
      ctrl.addEventListener('selectstart', () => this._handleTrigger(i));
      ctrl.addEventListener('squeezestart', () => this._handleGrip(i));
      this._scene.add(ctrl);

      // Controller grip visual
      const grip = this._renderer.xr.getControllerGrip(i);
      const geo = new THREE.BoxGeometry(0.04, 0.1, 0.03);
      const mat = new THREE.MeshStandardMaterial({ color: 0x1a3050, metalness: 0.8, roughness: 0.3 });
      grip.add(new THREE.Mesh(geo, mat));
      this._scene.add(grip);

      this._controllers.push({ ctrl, grip, index: i });
    }
  }

  _haptic(controllerIndex, intensity = 0.5, duration = 80) {
    const ctrl = this._controllers[controllerIndex]?.ctrl;
    if (!ctrl) return;
    const gp = ctrl.inputSource?.gamepad;
    if (gp?.hapticActuators?.[0]) {
      gp.hapticActuators[0].pulse(intensity, duration);
    }
  }

  _handleTrigger(index) {
    // Right controller trigger → approve
    if (index === 1) {
      this._haptic(index, 0.5, 80);
      if (this._onApprove) this._onApprove();
    }
  }

  _handleGrip(index) {
    // Either grip → deny
    this._haptic(index, 0.8, 120);
    if (this._onDeny) this._onDeny();
  }

  onApprove(cb) { this._onApprove = cb; }
  onDeny(cb)    { this._onDeny = cb; }

  getRightController() {
    return this._controllers[1]?.ctrl || null;
  }
}
