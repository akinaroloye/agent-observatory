import { WebSocketServer } from 'ws';
import { AgentSimulator } from './agents.js';

const PORT = 8080;
const TICK_MS = 500;

const wss = new WebSocketServer({ port: PORT });
const sim = new AgentSimulator();
let lastTick = Date.now();

console.log(`[Observatory Server] Listening on ws://localhost:${PORT}`);

wss.on('connection', (ws) => {
  console.log('[Observatory Server] Client connected');

  // Send current state immediately on connect
  ws.send(JSON.stringify(sim.getSnapshot()));

  ws.on('message', (raw) => {
    try {
      const msg = JSON.parse(raw.toString());
      if (msg.type === 'decision') {
        sim.receiveDecision(msg.agentId, msg.approved);
        broadcast(JSON.stringify(sim.getSnapshot()));
      }
    } catch {}
  });

  ws.on('close', () => console.log('[Observatory Server] Client disconnected'));
  ws.on('error', (err) => console.error('[Observatory Server] Error:', err.message));
});

function broadcast(data) {
  wss.clients.forEach(c => {
    if (c.readyState === 1) c.send(data);
  });
}

setInterval(() => {
  const now = Date.now();
  const dt = (now - lastTick) / 1000;
  lastTick = now;
  sim.tick(dt);
  broadcast(JSON.stringify(sim.getSnapshot()));
}, TICK_MS);
