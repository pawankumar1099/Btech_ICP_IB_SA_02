// Web Audio API synthesized chess sound effects (zero external asset dependencies)
let audioCtx = null;

function getCtx() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (AudioCtx) audioCtx = new AudioCtx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(freq, duration, type = 'triangle', gainPeak = 0.14) {
  const ctx = getCtx();
  if (!ctx) return;

  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(0.001, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(gainPeak, ctx.currentTime + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration + 0.02);
}

export function playChessSound(kind, enabled = true) {
  if (!enabled) return;
  try {
    switch (kind) {
      case 'capture':
        playTone(260, 0.08, 'sawtooth', 0.12);
        setTimeout(() => playTone(180, 0.07, 'triangle', 0.1), 25);
        break;
      case 'check':
        playTone(540, 0.12, 'square', 0.11);
        setTimeout(() => playTone(720, 0.12, 'triangle', 0.1), 65);
        break;
      case 'castle':
        playTone(320, 0.07, 'triangle', 0.12);
        setTimeout(() => playTone(400, 0.07, 'triangle', 0.12), 70);
        break;
      case 'gameEnd':
        playTone(440, 0.14, 'triangle', 0.14);
        setTimeout(() => playTone(554, 0.14, 'triangle', 0.14), 100);
        setTimeout(() => playTone(659, 0.22, 'triangle', 0.14), 210);
        break;
      case 'move':
      default:
        playTone(300, 0.06, 'sine', 0.13);
        break;
    }
  } catch {
    // Ignore Web Audio errors when autoplay is restricted
  }
}
