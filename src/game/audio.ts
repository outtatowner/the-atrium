const MUTE_KEY = 'covalent_game_muted_v1';

let audioCtx: AudioContext | null = null;
let masterGain: GainNode | null = null;
let mutedState =
  typeof window !== 'undefined' ? window.localStorage.getItem(MUTE_KEY) === 'true' : false;

function getContext(): { ctx: AudioContext; master: GainNode } | null {
  if (typeof window === 'undefined') return null;
  const AudioCtor =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return null;

  if (audioCtx && audioCtx.state === 'closed') {
    audioCtx = null;
    masterGain = null;
  }
  if (!audioCtx) {
    audioCtx = new AudioCtor();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = mutedState ? 0 : 0.22;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return { ctx: audioCtx, master: masterGain! };
}

export function isMuted(): boolean {
  return mutedState;
}

export function setMuted(muted: boolean): void {
  mutedState = muted;
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(MUTE_KEY, muted ? 'true' : 'false');
    } catch {
      // Ignore storage error
    }
  }
  if (audioCtx && masterGain) {
    masterGain.gain.setTargetAtTime(muted ? 0 : 0.22, audioCtx.currentTime, 0.02);
  }
}

export function playChime(baseFreq: number, streak = 0): void {
  if (mutedState) return;
  const ac = getContext();
  if (!ac) return;
  const { ctx, master } = ac;
  const now = ctx.currentTime;
  const lift = 1 + Math.min(streak, 12) * 0.008;
  const freq = baseFreq * lift;

  const osc1 = ctx.createOscillator();
  const gain1 = ctx.createGain();
  osc1.type = 'sine';
  osc1.frequency.setValueAtTime(freq, now);
  gain1.gain.setValueAtTime(0, now);
  gain1.gain.linearRampToValueAtTime(0.32, now + 0.012);
  gain1.gain.exponentialRampToValueAtTime(0.0008, now + 0.65);
  osc1.connect(gain1);
  gain1.connect(master);
  osc1.start(now);
  osc1.stop(now + 0.68);

  const osc2 = ctx.createOscillator();
  const gain2 = ctx.createGain();
  osc2.type = 'triangle';
  osc2.frequency.setValueAtTime(freq * 2, now);
  gain2.gain.setValueAtTime(0, now);
  gain2.gain.linearRampToValueAtTime(0.09, now + 0.01);
  gain2.gain.exponentialRampToValueAtTime(0.0008, now + 0.36);
  osc2.connect(gain2);
  gain2.connect(master);
  osc2.start(now);
  osc2.stop(now + 0.38);
}

export function playMismatch(): void {
  if (mutedState) return;
  const ac = getContext();
  if (!ac) return;
  const { ctx, master } = ac;
  const now = ctx.currentTime;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'triangle';
  osc.frequency.setValueAtTime(165, now);
  osc.frequency.exponentialRampToValueAtTime(98, now + 0.14);
  gain.gain.setValueAtTime(0, now);
  gain.gain.linearRampToValueAtTime(0.24, now + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0008, now + 0.16);
  osc.connect(gain);
  gain.connect(master);
  osc.start(now);
  osc.stop(now + 0.18);
}

export function playCompletionChord(cadence: number[]): void {
  if (mutedState) return;
  const ac = getContext();
  if (!ac) return;
  const notes = cadence.length >= 3 ? cadence.slice(0, 5) : [264, 396, 528, 639];
  notes.forEach((freq, idx) => {
    const startDelay = idx * 0.09;
    const { ctx, master } = ac;
    const now = ctx.currentTime + startDelay;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.24, now + 0.03);
    gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.35);
    osc.connect(gain);
    gain.connect(master);
    osc.start(now);
    osc.stop(now + 1.4);
  });
}
