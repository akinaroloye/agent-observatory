import * as THREE from 'three';
import { AGENT_COLORS } from '../utils/colors.js';

const PARTICLE_COUNT = 120;

export function createEnvironment(scene) {
  // Very subtle haze — matches a real office with sunlight coming in
  scene.fog = new THREE.FogExp2(0xc8d8e8, 0.010);

  const positions = new Float32Array(PARTICLE_COUNT * 3);
  const colors = new Float32Array(PARTICLE_COUNT * 3);
  const agentColorList = Object.values(AGENT_COLORS).map(c => new THREE.Color(c.three));

  for (let i = 0; i < PARTICLE_COUNT; i++) {
    positions[i * 3]     = (Math.random() - 0.5) * 14;
    positions[i * 3 + 1] = 0.5 + Math.random() * 3.5;
    positions[i * 3 + 2] = (Math.random() - 0.5) * 20;

    const col = agentColorList[Math.floor(Math.random() * agentColorList.length)];
    colors[i * 3]     = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.PointsMaterial({
    size: 0.03,
    vertexColors: true,
    transparent: true,
    opacity: 0.5,
    sizeAttenuation: true,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  const particles = new THREE.Points(geo, mat);
  scene.add(particles);

  const velocities = Array.from({ length: PARTICLE_COUNT }, () => ({
    x: (Math.random() - 0.5) * 0.002,
    y: (Math.random() - 0.5) * 0.0015 + 0.0006,
    z: (Math.random() - 0.5) * 0.002,
  }));

  function updateParticles() {
    const pos = geo.attributes.position.array;
    for (let i = 0; i < PARTICLE_COUNT; i++) {
      pos[i * 3]     += velocities[i].x;
      pos[i * 3 + 1] += velocities[i].y;
      pos[i * 3 + 2] += velocities[i].z;
      if (pos[i * 3 + 1] > 4.0)  pos[i * 3 + 1] = 0.5;
      if (pos[i * 3]     >  7)   pos[i * 3]     = -7;
      if (pos[i * 3]     < -7)   pos[i * 3]     =  7;
      if (pos[i * 3 + 2] >  10)  pos[i * 3 + 2] = -10;
      if (pos[i * 3 + 2] < -10)  pos[i * 3 + 2] =  10;
    }
    geo.attributes.position.needsUpdate = true;
  }

  return { particles, updateParticles };
}
