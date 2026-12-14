export type SoundCue = "unlock" | "click" | "success" | "squash";

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") {
    return null;
  }

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) {
      return null;
    }

    if (!sharedAudioCtx) {
      sharedAudioCtx = new AudioCtx();
    }

    if (sharedAudioCtx.state === "suspended") {
      void sharedAudioCtx.resume().catch(() => {});
    }

    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function scheduleTone(
  ctx: AudioContext,
  startAt: number,
  freqStart: number,
  freqEnd: number,
  durationSec: number,
  peakGain: number,
  type: OscillatorType
): void {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(freqStart, startAt);
  if (freqEnd !== freqStart) {
    osc.frequency.exponentialRampToValueAtTime(
      Math.max(40, freqEnd),
      startAt + durationSec
    );
  }

  gain.gain.setValueAtTime(0.0001, startAt);
  gain.gain.linearRampToValueAtTime(peakGain, startAt + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, startAt + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startAt);
  osc.stop(startAt + durationSec + 0.01);
}

/**
 * Plays a soft, zero-asset WebAudio blip. Callers must gate on `soundEnabled === true`.
 */
export function playBlip(cue: SoundCue): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    switch (cue) {
      case "click":
        scheduleTone(ctx, now, 680, 420, 0.035, 0.03, "sine");
        break;
      case "squash":
        scheduleTone(ctx, now, 520, 240, 0.045, 0.045, "triangle");
        break;
      case "unlock":
        scheduleTone(ctx, now, 523.25, 523.25, 0.075, 0.045, "sine");
        scheduleTone(ctx, now + 0.065, 783.99, 783.99, 0.11, 0.05, "sine");
        break;
      case "success":
        scheduleTone(ctx, now, 659.25, 659.25, 0.06, 0.035, "sine");
        scheduleTone(ctx, now + 0.05, 830.61, 830.61, 0.06, 0.035, "sine");
        scheduleTone(ctx, now + 0.1, 987.77, 987.77, 0.095, 0.04, "sine");
        break;
    }
  } catch {
    // Never fail gameplay or UI if browser WebAudio is restricted.
  }
}
