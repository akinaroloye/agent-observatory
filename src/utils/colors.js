export const AGENT_COLORS = {
  'nexus-1':  { hex: '#00c8ff', three: 0x00c8ff },
  'cipher-2': { hex: '#ff6b35', three: 0xff6b35 },
  'vector-3': { hex: '#a855f7', three: 0xa855f7 },
  'sigma-4':  { hex: '#22c55e', three: 0x22c55e },
};

export const UI = {
  bg:          'rgba(8, 14, 28, 0.82)',
  border:      'rgba(0, 200, 255, 0.25)',
  borderHot:   'rgba(255, 107, 53, 0.8)',
  textPrimary: '#c8e0ff',
  textDim:     '#4a6a8a',
  approve:     '#22c55e',
  deny:        '#ef4444',
  warn:        '#f59e0b',
};

export function hexToRgb(hex) {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  return { r, g, b };
}
