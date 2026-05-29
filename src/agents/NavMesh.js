// A* pathfinding on a 0.5m grid covering the building floor
const CELL = 0.5;
const COLS = 34; // -8 to +8 world x  → 32 cells, +1 each side buffer
const ROWS = 44; // -10 to +11 world z → 42 cells, +1 each side buffer
const OX = -8.5; // world x of cell 0
const OZ = -11;  // world z of cell 0

function worldToCell(wx, wz) {
  return {
    c: Math.round((wx - OX) / CELL),
    r: Math.round((wz - OZ) / CELL),
  };
}

function cellToWorld(c, r) {
  return { x: OX + c * CELL, z: OZ + r * CELL };
}

function idx(c, r) { return r * COLS + c; }

function buildGrid() {
  const blocked = new Uint8Array(COLS * ROWS);

  function blockRect(wxMin, wxMax, wzMin, wzMax) {
    const c0 = Math.max(0, Math.floor((wxMin - OX) / CELL));
    const c1 = Math.min(COLS - 1, Math.ceil((wxMax - OX) / CELL));
    const r0 = Math.max(0, Math.floor((wzMin - OZ) / CELL));
    const r1 = Math.min(ROWS - 1, Math.ceil((wzMax - OZ) / CELL));
    for (let r = r0; r <= r1; r++)
      for (let c = c0; c <= c1; c++)
        blocked[idx(c, r)] = 1;
  }

  function blockCircle(wx, wz, radius) {
    const cell = worldToCell(wx, wz);
    const rad = Math.ceil(radius / CELL) + 1;
    for (let dr = -rad; dr <= rad; dr++)
      for (let dc = -rad; dc <= rad; dc++) {
        const c = cell.c + dc, r = cell.r + dr;
        if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue;
        const wx2 = OX + c * CELL, wz2 = OZ + r * CELL;
        if (Math.sqrt((wx2 - wx) ** 2 + (wz2 - wz) ** 2) <= radius)
          blocked[idx(c, r)] = 1;
      }
  }

  // Walls (perimeter)
  blockRect(-8.5, -7.5, -11, 11);
  blockRect(7.5, 8.5, -11, 11);
  blockRect(-8.5, 8.5, -11, -10);
  blockRect(-8.5, 8.5, 10, 11);

  // Columns (0.6m radius + 0.3 clearance = 0.9)
  [[-5, -4], [5, -4], [-5, 4], [5, 4]].forEach(([cx, cz]) => blockCircle(cx, cz, 0.9));

  // Desks (1.6×0.8 + 0.3 clearance each side)
  const deskDefs = [
    [-5, -4], [5, -4], [-5, 4], [5, 4],
  ];
  deskDefs.forEach(([dx, dz]) => {
    blockRect(dx - 1.1, dx + 1.1, dz - 0.7, dz + 0.7);
  });

  return blocked;
}

const GRID = buildGrid();

export class NavMesh {
  static findPathSync(startWX, startWZ, endWX, endWZ) {
    const start = worldToCell(startWX, startWZ);
    const end   = worldToCell(endWX,   endWZ);

    if (start.c === end.c && start.r === end.r) return [];

    const open = new Map();
    const came = new Map();
    const gScore = new Float32Array(COLS * ROWS).fill(Infinity);
    const fScore = new Float32Array(COLS * ROWS).fill(Infinity);

    const h = (c, r) => Math.abs(c - end.c) + Math.abs(r - end.r);

    const si = idx(start.c, start.r);
    gScore[si] = 0;
    fScore[si] = h(start.c, start.r);
    open.set(si, { c: start.c, r: start.r });

    const dirs = [[0,1],[0,-1],[1,0],[-1,0],[1,1],[1,-1],[-1,1],[-1,-1]];
    const costs = [1,1,1,1,1.414,1.414,1.414,1.414];

    while (open.size > 0) {
      let bestF = Infinity, bestI = -1;
      for (const [i] of open) {
        if (fScore[i] < bestF) { bestF = fScore[i]; bestI = i; }
      }
      const cur = open.get(bestI);
      open.delete(bestI);

      if (cur.c === end.c && cur.r === end.r) {
        const path = [];
        let ci = bestI;
        while (came.has(ci)) {
          const node = came.get(ci).node;
          const w = cellToWorld(node.c, node.r);
          path.unshift({ x: w.x, z: w.z });
          ci = came.get(ci).from;
        }
        // Add start and end in world coords
        path.unshift({ x: startWX, z: startWZ });
        const ew = cellToWorld(end.c, end.r);
        path.push({ x: ew.x, z: ew.z });
        return path;
      }

      for (let d = 0; d < 8; d++) {
        const nc = cur.c + dirs[d][0];
        const nr = cur.r + dirs[d][1];
        if (nc < 0 || nc >= COLS || nr < 0 || nr >= ROWS) continue;
        const ni = idx(nc, nr);
        if (GRID[ni]) continue;
        const tentG = gScore[bestI] + costs[d];
        if (tentG < gScore[ni]) {
          came.set(ni, { from: bestI, node: { c: nc, r: nr } });
          gScore[ni] = tentG;
          fScore[ni] = tentG + h(nc, nr);
          open.set(ni, { c: nc, r: nr });
        }
      }
    }
    return [];
  }
}
