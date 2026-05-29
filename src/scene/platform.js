import * as THREE from 'three';

export function createObserverPlatform(scene) {
  // Raised dais
  const daisGeo = new THREE.CylinderGeometry(2.2, 2.5, 0.18, 32);
  const daisMat = new THREE.MeshStandardMaterial({
    color: 0x0d1e30,
    roughness: 0.35,
    metalness: 0.8,
  });
  const dais = new THREE.Mesh(daisGeo, daisMat);
  dais.position.set(0, 0.09, 7);
  dais.receiveShadow = true;
  scene.add(dais);

  // Glowing perimeter ring
  const ringGeo = new THREE.TorusGeometry(2.2, 0.06, 8, 64);
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x00c8ff,
    emissive: 0x00c8ff,
    emissiveIntensity: 2.0,
    transparent: true,
    opacity: 0.85,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = Math.PI / 2;
  ring.position.set(0, 0.19, 7);
  scene.add(ring);

  // Secondary inner ring
  const ring2Geo = new THREE.TorusGeometry(1.4, 0.025, 6, 48);
  const ring2Mat = new THREE.MeshStandardMaterial({
    color: 0x0080ff,
    emissive: 0x0060cc,
    emissiveIntensity: 1.4,
    transparent: true,
    opacity: 0.6,
  });
  const ring2 = new THREE.Mesh(ring2Geo, ring2Mat);
  ring2.rotation.x = Math.PI / 2;
  ring2.position.set(0, 0.20, 7);
  scene.add(ring2);

  // Floor compass lines
  const lineMat = new THREE.LineBasicMaterial({ color: 0x003355, transparent: true, opacity: 0.5 });
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const pts = [
      new THREE.Vector3(0, 0.21, 7),
      new THREE.Vector3(Math.sin(angle) * 2.1, 0.21, 7 + Math.cos(angle) * 2.1),
    ];
    const lineGeo = new THREE.BufferGeometry().setFromPoints(pts);
    scene.add(new THREE.Line(lineGeo, lineMat));
  }

  function animatePlatform(t) {
    ring.material.emissiveIntensity = 1.6 + Math.sin(t * 1.8) * 0.5;
    ring2.rotation.z = t * 0.4;
  }

  return { dais, ring, animatePlatform };
}
