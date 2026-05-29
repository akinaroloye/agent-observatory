# Agent Observatory

A VR-ready 3D environment where autonomous agents work inside a virtual office and request real-time permission from a human observer before performing sensitive operations. Agents navigate to the observer platform via A* when they need approval, wait for a response, then carry on with their task.

## Tech stack

- **Three.js r158** — raw 3D rendering and WebXR, no framework overhead
- **Tone.js** — spatial audio for agent states and UI events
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

Agents enter `REQUESTING` state, face the observer platform, and walk there on a 0.5 m grid navigating around desks and columns. After a ~1.5 s pointing animation the permission modal appears. Approve to resume the task, deny to return the agent to idle.

## VR

1. Open in Chrome on a Meta Quest via Link or Air Link.
2. Click **ENTER VR**.
3. **Right trigger** — Approve.
4. **Either grip** — Deny.

The DOM HUD hides in VR and is replaced by Three.js canvas panels.

## Adding character models

Download **Ty** or **Kaya** from [mixamo.com](https://www.mixamo.com) with these animation clips:

- `agent_idle.glb`
- `agent_walk.glb`
- `agent_point.glb`

Place them in `public/models/`. If absent the app falls back to a procedural humanoid mesh.

## What I learned

Using raw Three.js rather than A-Frame meant actually understanding the rendering loop and WebXR session lifecycle instead of letting a library abstract it away. The A* pathfinding on a discretised floor grid was straightforward, but making it reliably obstacle-aware without a proper navmesh library needed some iteration. The trickiest part was the interaction between WebSocket delivery and Three.js animation blending, since they operate on different timing models and it caused some subtle frame-ordering bugs.
