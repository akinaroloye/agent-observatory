import * as THREE from 'three';

const W = 16, H = 4.2, D = 22;

// ─── Materials ────────────────────────────────────────────────────────────────

const MAT = {
  floor:   new THREE.MeshStandardMaterial({ color: 0xc8ccd2, roughness: 0.2, metalness: 0.06 }),
  ceiling: new THREE.MeshStandardMaterial({ color: 0xf2f2f2, roughness: 0.95 }),
  wall:    new THREE.MeshStandardMaterial({ color: 0xe4e8ed, roughness: 0.88 }),
  column:  new THREE.MeshStandardMaterial({ color: 0xdde0e5, roughness: 0.55, metalness: 0.15 }),
  desk:    new THREE.MeshStandardMaterial({ color: 0xf0ece6, roughness: 0.55 }),
  metal:   new THREE.MeshStandardMaterial({ color: 0x8898aa, roughness: 0.3, metalness: 0.85 }),
  glass:   new THREE.MeshPhysicalMaterial({
    color: 0xadd8f0, transmission: 0.82, roughness: 0.04,
    metalness: 0.05, transparent: true, opacity: 0.28, side: THREE.DoubleSide,
  }),
  ledStrip: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff8f0, emissiveIntensity: 2.2 }),
  troffer:  new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xfff5e8, emissiveIntensity: 1.8 }),
};

// ─── Floor ────────────────────────────────────────────────────────────────────

function buildFloor(scene) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D, 1, 1), MAT.floor);
  mesh.rotation.x = -Math.PI / 2;
  mesh.receiveShadow = true;
  scene.add(mesh);

  // Subtle tile grid lines
  const grid = new THREE.GridHelper(Math.max(W, D), 44, 0xb0b4ba, 0xb8bcbf);
  grid.position.y = 0.003;
  grid.material.opacity = 0.22;
  grid.material.transparent = true;
  scene.add(grid);
}

// ─── Ceiling ─────────────────────────────────────────────────────────────────

function buildCeiling(scene) {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(W, D), MAT.ceiling);
  mesh.rotation.x = Math.PI / 2;
  mesh.position.y = H;
  scene.add(mesh);

  // Recessed LED troffer panels (2×3 grid)
  const positions = [
    [-4, H - 0.01, -5], [4, H - 0.01, -5],
    [-4, H - 0.01,  0], [4, H - 0.01,  0],
    [-4, H - 0.01,  5], [4, H - 0.01,  5],
  ];
  positions.forEach(([x, y, z]) => {
    const panel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.35), MAT.troffer);
    panel.rotation.x = Math.PI / 2;
    panel.position.set(x, y, z);
    scene.add(panel);
  });

  // Perimeter ceiling edge strip
  const edgeMat = MAT.ledStrip;
  [
    { len: W,  pos: [0, H - 0.01, -D / 2 + 0.05], ry: 0 },
    { len: W,  pos: [0, H - 0.01,  D / 2 - 0.05], ry: 0 },
    { len: D,  pos: [-W / 2 + 0.05, H - 0.01, 0], ry: Math.PI / 2 },
    { len: D,  pos: [ W / 2 - 0.05, H - 0.01, 0], ry: Math.PI / 2 },
  ].forEach(({ len, pos, ry }) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(len, 0.03, 0.08), edgeMat);
    strip.position.set(...pos);
    strip.rotation.y = ry;
    scene.add(strip);
  });
}

// ─── Walls ────────────────────────────────────────────────────────────────────

function buildWalls(scene) {
  // Back wall
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, H), MAT.wall);
  back.position.set(0, H / 2, -D / 2);
  back.receiveShadow = true;
  scene.add(back);

  // Side walls
  [-W / 2, W / 2].forEach((x, i) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(D, H), MAT.wall);
    m.position.set(x, H / 2, 0);
    m.rotation.y = i === 0 ? Math.PI / 2 : -Math.PI / 2;
    m.receiveShadow = true;
    scene.add(m);
  });

  // Glass curtain wall (front — city/sky view)
  const front = new THREE.Mesh(new THREE.PlaneGeometry(W, H), MAT.glass);
  front.position.set(0, H / 2, D / 2);
  front.rotation.y = Math.PI;
  scene.add(front);

  // Sky gradient behind glass
  const skyGeo = new THREE.PlaneGeometry(W * 1.2, H * 1.5);
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      topColor: { value: new THREE.Color(0x6bb3d6) },
      botColor: { value: new THREE.Color(0xd4eaf7) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }
    `,
    fragmentShader: `
      uniform vec3 topColor, botColor;
      varying vec2 vUv;
      void main() { gl_FragColor = vec4(mix(botColor, topColor, vUv.y), 1.0); }
    `,
    side: THREE.BackSide,
    depthWrite: false,
  });
  const sky = new THREE.Mesh(skyGeo, skyMat);
  sky.position.set(0, H / 2, D / 2 + 0.15);
  sky.rotation.y = Math.PI;
  scene.add(sky);

  // City silhouette buildings
  for (let i = 0; i < 18; i++) {
    const bw = 0.4 + Math.random() * 1.2;
    const bh = 0.6 + Math.random() * 2.0;
    const bGeo = new THREE.PlaneGeometry(bw, bh);
    const bMat = new THREE.MeshBasicMaterial({
      color: 0x1a2a3a,
      transparent: true,
      opacity: 0.55 + Math.random() * 0.3,
    });
    const building = new THREE.Mesh(bGeo, bMat);
    building.position.set(
      (Math.random() - 0.5) * W * 0.92,
      bh / 2,
      D / 2 + 0.08
    );
    building.rotation.y = Math.PI;
    scene.add(building);

    // Window grid on city buildings
    for (let wy = 0; wy < Math.floor(bh / 0.25); wy++) {
      for (let wx = 0; wx < Math.floor(bw / 0.2); wx++) {
        if (Math.random() > 0.45) continue;
        const wMesh = new THREE.Mesh(
          new THREE.PlaneGeometry(0.08, 0.1),
          new THREE.MeshBasicMaterial({ color: 0xffe8a0, transparent: true, opacity: 0.5 + Math.random() * 0.5 })
        );
        wMesh.position.set(
          building.position.x - bw / 2 + 0.1 + wx * 0.2,
          0.15 + wy * 0.25,
          D / 2 + 0.06
        );
        wMesh.rotation.y = Math.PI;
        scene.add(wMesh);
      }
    }
  }
}

// ─── Columns ─────────────────────────────────────────────────────────────────

function buildColumns(scene) {
  // Structural columns well away from desks — near the perimeter mid-span
  const positions = [[-6.5, 0, -2], [6.5, 0, -2], [-6.5, 0, 3], [6.5, 0, 3]];
  positions.forEach(([x, , z]) => {
    // Square column cladding — more office-realistic
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.4, H, 0.4), MAT.column);
    col.position.set(x, H / 2, z);
    col.castShadow = true;
    col.receiveShadow = true;
    scene.add(col);
  });
}

// ─── Office props ─────────────────────────────────────────────────────────────

function buildProps(scene) {
  // Plants (3 — corners)
  [[-6.5, -8], [6.5, -8], [0, -9]].forEach(([x, z]) => {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.18, 0.14, 0.3, 8),
      new THREE.MeshStandardMaterial({ color: 0x7a6254, roughness: 0.8 })
    );
    pot.position.set(x, 0.15, z);
    scene.add(pot);
    const bush = new THREE.Mesh(
      new THREE.SphereGeometry(0.38, 8, 6),
      new THREE.MeshStandardMaterial({ color: 0x2d5a2e, roughness: 0.85 })
    );
    bush.position.set(x, 0.65, z);
    scene.add(bush);
  });

  // Central meeting table
  const table = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.06, 1.0), MAT.desk);
  table.position.set(0, 0.76, -0.2);
  table.castShadow = true;
  table.receiveShadow = true;
  scene.add(table);
  // Table legs
  [[-1.1, -0.35], [1.1, -0.35], [-1.1, 0.35], [1.1, 0.35]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.76, 6), MAT.metal);
    leg.position.set(lx, 0.38, -0.2 + lz);
    scene.add(leg);
  });
}

// ─── Workstation ──────────────────────────────────────────────────────────────

export function buildWorkstation(scene, x, z, color, label) {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Desk surface — light wood laminate
  const desk = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.045, 0.85), MAT.desk);
  desk.position.y = 0.74;
  desk.castShadow = true;
  desk.receiveShadow = true;
  group.add(desk);

  // Desk legs — thin black metal
  [[-0.72, 0.38], [0.72, 0.38], [-0.72, -0.34], [0.72, -0.34]].forEach(([lx, lz]) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.74, 0.04), MAT.metal);
    leg.position.set(lx, 0.37, lz);
    group.add(leg);
  });

  // Monitor bezel (black)
  const bezel = new THREE.Mesh(
    new THREE.BoxGeometry(0.88, 0.54, 0.035),
    new THREE.MeshStandardMaterial({ color: 0x1a1a1a, roughness: 0.3, metalness: 0.6 })
  );
  bezel.position.set(0, 1.12, -0.22);
  group.add(bezel);

  // Monitor screen (emissive)
  const screenMat = new THREE.MeshStandardMaterial({
    color: color, emissive: color, emissiveIntensity: 0.85, roughness: 0.05,
  });
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.46), screenMat);
  screen.position.set(0, 1.12, -0.2);
  group.add(screen);

  // Monitor stand
  const stand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.26, 0.05), MAT.metal);
  stand.position.set(0, 0.88, -0.22);
  group.add(stand);

  // Monitor base
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.02, 0.16), MAT.metal);
  base.position.set(0, 0.762, -0.22);
  group.add(base);

  // Keyboard
  const kb = new THREE.Mesh(
    new THREE.BoxGeometry(0.44, 0.018, 0.16),
    new THREE.MeshStandardMaterial({ color: 0xd4d8dc, roughness: 0.6 })
  );
  kb.position.set(0, 0.768, 0.08);
  group.add(kb);

  // Holographic ring (tech overlay)
  const ringMat = new THREE.MeshStandardMaterial({
    color: color, emissive: color, emissiveIntensity: 1.4,
    transparent: true, opacity: 0.65,
  });
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.33, 0.016, 8, 40), ringMat);
  ring.position.set(0, 1.75, 0);
  ring.rotation.x = Math.PI / 7;
  group.add(ring);

  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.009, 6, 30), ringMat);
  ring2.position.set(0, 1.75, 0);
  ring2.rotation.x = -Math.PI / 5;
  group.add(ring2);

  // Agent nameplate above desk
  const canvas = document.createElement('canvas');
  canvas.width = 256; canvas.height = 56;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = 'rgba(10,20,38,0.85)';
  ctx.fillRect(0, 0, 256, 56);
  ctx.strokeStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.lineWidth = 2;
  ctx.strokeRect(1, 1, 254, 54);
  ctx.fillStyle = `#${color.toString(16).padStart(6, '0')}`;
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, 128, 28);
  const spriteMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true });
  const sprite = new THREE.Sprite(spriteMat);
  sprite.position.set(0, 2.15, 0);
  sprite.scale.set(1.1, 0.28, 1);
  group.add(sprite);

  // Desk accent light
  const accentLight = new THREE.PointLight(color, 0.5, 3.5, 2);
  accentLight.position.set(0, 1.2, 0);
  group.add(accentLight);

  scene.add(group);
  return { group, ring, ring2, accentLight };
}

// ─── Entry ────────────────────────────────────────────────────────────────────

export function buildScene(scene) {
  buildFloor(scene);
  buildCeiling(scene);
  buildWalls(scene);
  buildColumns(scene);
  buildProps(scene);
}
