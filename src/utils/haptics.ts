export type HapticPattern = 'light' | 'medium' | 'heavy' | 'crown' | 'selection' | 'success';

export interface HapticEventLog {
  id: string;
  pattern: HapticPattern;
  label: string;
  frequencyHz: number;
  durationMs: number;
  timestamp: string;
}

// localStorage throws in sandboxed iframes / blocked-cookie modes; never let that
// break module import (it would blank the whole app).
function safeGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable — keep in-memory value only */
  }
}

class HapticEngine {
  private audioCtx: AudioContext | null = null;
  private enabled: boolean = true;
  private intensity: number = 0.85; // 0 to 1
  private listeners: Array<(event: HapticEventLog) => void> = [];
  private lastCrownTime: number = 0;

  constructor() {
    if (typeof window !== 'undefined') {
      const savedEnabled = safeGet('vision_haptics_enabled');
      const savedIntensity = parseFloat(safeGet('vision_haptics_intensity') ?? '');
      if (savedEnabled !== null) this.enabled = savedEnabled === 'true';
      if (Number.isFinite(savedIntensity)) {
        this.intensity = Math.max(0.1, Math.min(1, savedIntensity));
      }
    }
  }

  public isEnabled(): boolean {
    return this.enabled;
  }

  public setEnabled(val: boolean): void {
    this.enabled = val;
    if (typeof window !== 'undefined') {
      safeSet('vision_haptics_enabled', String(val));
    }
    if (val) {
      this.trigger('selection', 'Haptic Engine Enabled');
    }
  }

  public getIntensity(): number {
    return this.intensity;
  }

  public setIntensity(val: number): void {
    this.intensity = Math.max(0.1, Math.min(1, val));
    if (typeof window !== 'undefined') {
      safeSet('vision_haptics_intensity', String(this.intensity));
    }
  }

  public subscribe(listener: (event: HapticEventLog) => void): () => void {
    this.listeners.push(listener);
    return () => {
      this.listeners = this.listeners.filter((l) => l !== listener);
    };
  }

  private getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {});
    }
    return this.audioCtx;
  }

  public trigger(pattern: HapticPattern = 'light', customLabel?: string): void {
    if (!this.enabled) return;

    // Rate-limit rapid crown ticks to avoid audio distortion
    const nowMs = performance.now();
    if (pattern === 'crown' && nowMs - this.lastCrownTime < 22) {
      return;
    }
    if (pattern === 'crown') {
      this.lastCrownTime = nowMs;
    }

    const specs: Record<HapticPattern, { vibrate: number | number[]; freq: number; endFreq: number; dur: number; gain: number; defaultLabel: string }> = {
      light: {
        vibrate: 10,
        freq: 185,
        endFreq: 65,
        dur: 14,
        gain: 0.18,
        defaultLabel: 'Light Tap Impulse',
      },
      medium: {
        vibrate: 20,
        freq: 145,
        endFreq: 52,
        dur: 22,
        gain: 0.28,
        defaultLabel: 'Medium Tactile Click',
      },
      heavy: {
        vibrate: 35,
        freq: 98,
        endFreq: 36,
        dur: 36,
        gain: 0.4,
        defaultLabel: 'Deep Spatial Thud',
      },
      crown: {
        vibrate: 5,
        freq: 280,
        endFreq: 110,
        dur: 8,
        gain: 0.12,
        defaultLabel: 'Digital Crown Detent',
      },
      selection: {
        vibrate: [8, 24, 12],
        freq: 210,
        endFreq: 85,
        dur: 18,
        gain: 0.22,
        defaultLabel: 'Mode Selection Detent',
      },
      success: {
        vibrate: [12, 35, 24],
        freq: 240,
        endFreq: 160,
        dur: 40,
        gain: 0.26,
        defaultLabel: 'Confirmation Pulse',
      },
    };

    const spec = specs[pattern];

    // 1. Hardware Vibration API (Mobile / Supported Browsers)
    if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
      try {
        navigator.vibrate(spec.vibrate);
      } catch {
        // Ignore if blocked by user agent
      }
    }

    // 2. Web Audio API Taptic Micro-Acoustic Synthesis (Desktop & iOS fallback)
    try {
      const ctx = this.getAudioContext();
      if (ctx) {
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gainNode = ctx.createGain();

        osc.type = pattern === 'heavy' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(spec.freq, now);
        osc.frequency.exponentialRampToValueAtTime(spec.endFreq, now + spec.dur / 1000);

        const peakGain = spec.gain * this.intensity;
        gainNode.gain.setValueAtTime(0.001, now);
        gainNode.gain.linearRampToValueAtTime(peakGain, now + 0.002);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, now + spec.dur / 1000);

        osc.connect(gainNode);
        gainNode.connect(ctx.destination);

        osc.start(now);
        osc.stop(now + spec.dur / 1000 + 0.005);

        if (pattern === 'selection' || pattern === 'success') {
          const osc2 = ctx.createOscillator();
          const gain2 = ctx.createGain();
          const offset = 0.045;
          osc2.type = 'sine';
          osc2.frequency.setValueAtTime(spec.freq * 1.25, now + offset);
          osc2.frequency.exponentialRampToValueAtTime(spec.endFreq * 1.2, now + offset + spec.dur / 1000);

          gain2.gain.setValueAtTime(0.001, now + offset);
          gain2.gain.linearRampToValueAtTime(peakGain * 0.85, now + offset + 0.002);
          gain2.gain.exponentialRampToValueAtTime(0.0001, now + offset + spec.dur / 1000);

          osc2.connect(gain2);
          gain2.connect(ctx.destination);

          osc2.start(now + offset);
          osc2.stop(now + offset + spec.dur / 1000 + 0.005);
        }
      }
    } catch {
      // Audio context not yet unlocked
    }

    const logEvent: HapticEventLog = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      pattern,
      label: customLabel || spec.defaultLabel,
      frequencyHz: spec.freq,
      durationMs: spec.dur,
      timestamp: new Date().toLocaleTimeString([], { hour12: false, hour: '2-digit', minute: '2-digit', second: '2-digit' }),
    };

    this.listeners.forEach((cb) => cb(logEvent));
  }
}

export const haptics = new HapticEngine();
