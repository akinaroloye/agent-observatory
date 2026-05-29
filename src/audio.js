// Tone.js spatial audio — lazy-initialised on first user gesture
let _started = false;
const _footstepTimers = new Map();
const FOOTSTEP_INTERVAL = 0.32; // seconds between clicks

export function initAudio() {
  let Tone;
  let synth, chime, approveChord, denyTone, bgDrone;

  async function start() {
    if (_started) return;
    _started = true;
    try {
      Tone = await import('tone');
      await Tone.start();

      // Footstep synth (short percussive click)
      synth = new Tone.MembraneSynth({
        pitchDecay: 0.02,
        octaves: 2,
        envelope: { attack: 0.001, decay: 0.08, sustain: 0, release: 0.05 },
        volume: -24,
      }).toDestination();

      // Permission chime (ascending tri-tone)
      chime = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'triangle' },
        envelope: { attack: 0.01, decay: 0.4, sustain: 0.1, release: 0.6 },
        volume: -18,
      }).toDestination();

      // Approval warm chord
      approveChord = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sine' },
        envelope: { attack: 0.05, decay: 0.5, sustain: 0.3, release: 0.8 },
        volume: -20,
      }).toDestination();

      // Denial two-tone descend
      denyTone = new Tone.PolySynth(Tone.Synth, {
        oscillator: { type: 'sawtooth' },
        envelope: { attack: 0.02, decay: 0.3, sustain: 0, release: 0.3 },
        volume: -22,
      }).toDestination();

      // Background drone
      bgDrone = new Tone.Synth({
        oscillator: { type: 'sine' },
        envelope: { attack: 3, decay: 0, sustain: 1, release: 2 },
        volume: -38,
      }).toDestination();
      bgDrone.triggerAttack('C1');
    } catch {}
  }

  // Kick start on first user interaction
  document.addEventListener('click', start, { once: true });
  document.addEventListener('keydown', start, { once: true });

  return {
    playChime() {
      if (!chime) return;
      try {
        chime.triggerAttackRelease(['C5', 'E5', 'G5'], '8n', Tone.now());
        setTimeout(() => chime.triggerAttackRelease(['D5', 'F#5', 'A5'], '8n'), 200);
        setTimeout(() => chime.triggerAttackRelease(['E5', 'G#5', 'B5'], '8n'), 400);
      } catch {}
    },

    playDecision(approved) {
      if (approved && approveChord) {
        try { approveChord.triggerAttackRelease(['C4','E4','G4','C5'], '4n'); } catch {}
      } else if (!approved && denyTone) {
        try {
          denyTone.triggerAttackRelease(['G4'], '8n', Tone.now());
          setTimeout(() => denyTone.triggerAttackRelease(['D4'], '8n'), 200);
        } catch {}
      }
    },

    tickFootstep(agentId, elapsed, _position) {
      if (!synth) return;
      const last = _footstepTimers.get(agentId) || 0;
      if (elapsed - last > FOOTSTEP_INTERVAL) {
        _footstepTimers.set(agentId, elapsed);
        try { synth.triggerAttackRelease('C1', '32n'); } catch {}
      }
    },
  };
}
