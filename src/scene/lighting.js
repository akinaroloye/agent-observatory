import * as THREE from 'three';

export function createLighting(scene) {
  // Bright indoor fill — simulates fluorescent/LED office ceiling
  const ambient = new THREE.AmbientLight(0xfff8f4, 1.6);
  scene.add(ambient);

  // Sky/ground hemisphere — warm ceiling bounce, cool floor bounce
  const hemi = new THREE.HemisphereLight(0xddeeff, 0xb0a890, 0.9);
  scene.add(hemi);

  // Window daylight — comes from +Z (front glass wall) toward -Z
  const daylight = new THREE.DirectionalLight(0xfff5e0, 1.1);
  daylight.position.set(0, 3, 9);
  daylight.target.position.set(0, 1, 0);
  daylight.castShadow = true;
  daylight.shadow.mapSize.set(1024, 1024);
  daylight.shadow.camera.left   = -10;
  daylight.shadow.camera.right  =  10;
  daylight.shadow.camera.top    =  8;
  daylight.shadow.camera.bottom = -8;
  scene.add(daylight);
  scene.add(daylight.target);

  // 6x recessed ceiling LED troffers
  const troffer = [
    [-4, 4.35, -5], [4, 4.35, -5],
    [-4, 4.35,  0], [4, 4.35,  0],
    [-4, 4.35,  5], [4, 4.35,  5],
  ];
  troffer.forEach(([x, y, z]) => {
    const spot = new THREE.SpotLight(0xfff8f0, 3.2, 10, Math.PI / 5, 0.55, 1.4);
    spot.position.set(x, y, z);
    spot.target.position.set(x, 0, z);
    spot.castShadow = true;
    spot.shadow.mapSize.set(512, 512);
    spot.shadow.camera.near = 0.5;
    spot.shadow.camera.far  = 12;
    scene.add(spot);
    scene.add(spot.target);
  });

  // Observer platform soft glow
  const platformGlow = new THREE.PointLight(0x60a0ff, 1.0, 5, 2);
  platformGlow.position.set(0, 0.6, 7);
  scene.add(platformGlow);

  return { platformGlow };
}
