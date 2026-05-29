# Agent Observatory

A spatial AI agent management interface — a VR-ready 3D environment where a human observer watches autonomous agents work inside a corporate office and grants or denies permission requests in real time. Agents physically navigate to the observer platform via A* pathfinding when they need approval, then return to their task on response.

## Tech stack

- **Three.js r158** — raw 3D rendering and WebXR, no framework overhead
- **Tone.js** — spatial audio synthesis for agent states and UI events
- **WebSockets (ws)** — real-time message passing between agents and observer
- **Vite** — dev server and bundler

## Setup

**Terminal 1 — WebSocket server:**
```bash
npm install
node server/index.js
```

**Terminal 2 — Frontend:**
```bash
npm run dev
```

Open `http://localhost:5173` in Chrome or Edge (or any WebXR-capable browser for VR mode).

## Controls

| Input | Action |
|---|---|
| Click canvas | Lock pointer |
| WASD | Move camera |
| Mouse drag | Look around |
| Scroll | Zoom FOV |
| Click agent card (left panel) | Focus camera on agent |
| OBSERVER input | Command line |
| Approve / Deny buttons | Respond to permission modal |

### Command line

- `focus <agent-id>` — e.g. `focus nexus-1`
- `status` — print agent summary to log
- `approve all` / `deny all` — batch decision

## Permission system

When an agent needs to perform a sensitive operation it enters a `REQUESTING` state, turns to face the observer platform, walks there using A* on a 0.5 m grid (navigating around desks and columns), plays a pointing animation for ~1.5 s, then the permission modal appears. Approving resumes the task; denying returns the agent to idle.

## VR

1. Open in Chrome on a Meta Quest via Link or Air Link (or any OpenXR browser).
2. Click **ENTER VR**.
3. **Right trigger** — Approve.
4. **Either grip** — Deny.

The DOM HUD is hidden in VR; Three.js canvas panels replace it.

## Adding character models

Download **Ty** or **Kaya** from [mixamo.com](https://www.mixamo.com) with these animation clips:

- `agent_idle.glb`
- `agent_walk.glb`
- `agent_point.glb`

Place them in `public/models/`. The app auto-loads them; if absent it falls back to a procedural humanoid robot mesh.

## What I learned

Building directly on raw Three.js (rather than a higher-level library like A-Frame) forced me to think carefully about the rendering loop, scene graph, and WebXR session lifecycle. Implementing A* on a discretised floor grid was a good exercise in keeping pathfinding deterministic and obstacle-aware without pulling in a navmesh library. Combining WebSockets for real-time agent state with Three.js animation blending in the same loop highlighted some subtle timing issues around frame scheduling vs message delivery that were interesting to solve.
