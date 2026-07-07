/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

class AudioEngine {
  private ctx: AudioContext | null = null;
  private soundOn: boolean = true;

  constructor() {
    // Lazy loaded on user interaction
  }

  setSoundOn(on: boolean) {
    this.soundOn = on;
  }

  isSoundOn() {
    return this.soundOn;
  }

  private initCtx() {
    if (!this.ctx) {
      const AudioCtxClass = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtxClass) {
        this.ctx = new AudioCtxClass();
      }
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
    return this.ctx;
  }

  play(kind: "key" | "chime" | "page" | "notify") {
    if (!this.soundOn) return;
    const ctx = this.initCtx();
    if (!ctx) return;

    const now = ctx.currentTime;
    const mainGain = ctx.createGain();
    mainGain.connect(ctx.destination);

    if (kind === "key") {
      // Very short high click for keyboard clicks
      const osc = ctx.createOscillator();
      osc.type = "square";
      osc.frequency.setValueAtTime(1050 + Math.random() * 180, now);
      mainGain.gain.setValueAtTime(0.015, now);
      mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
      osc.connect(mainGain);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (kind === "chime") {
      // Ascending pleasant chime for achievements or success
      [523.25, 783.99].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + i * 0.09);
        g.gain.setValueAtTime(0.0001, now + i * 0.09);
        g.gain.exponentialRampToValueAtTime(0.06, now + i * 0.09 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.5);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.55);
      });
    } else if (kind === "page") {
      // Bandpass noise burst simulating a paper turn
      try {
        const bufferSize = ctx.sampleRate * 0.18;
        const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
          data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
        }
        const noise = ctx.createBufferSource();
        noise.buffer = buffer;
        const filter = ctx.createBiquadFilter();
        filter.type = "bandpass";
        filter.frequency.value = 1800;
        mainGain.gain.setValueAtTime(0.03, now);
        mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
        noise.connect(filter);
        filter.connect(mainGain);
        noise.start(now);
        noise.stop(now + 0.2);
      } catch (e) {
        // Fallback tone if buffer creation fails
        const osc = ctx.createOscillator();
        osc.type = "sine";
        osc.frequency.setValueAtTime(300, now);
        mainGain.gain.setValueAtTime(0.02, now);
        mainGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.1);
        osc.connect(mainGain);
        osc.start(now);
        osc.stop(now + 0.1);
      }
    } else if (kind === "notify") {
      // Gentle triple alarm for focus completions
      [660, 660, 880].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "triangle";
        osc.frequency.setValueAtTime(freq, now + i * 0.16);
        g.gain.setValueAtTime(0.0001, now + i * 0.16);
        g.gain.exponentialRampToValueAtTime(0.08, now + i * 0.16 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.16 + 0.4);
        osc.connect(g);
        g.connect(ctx.destination);
        osc.start(now + i * 0.16);
        osc.stop(now + i * 0.16 + 0.45);
      });
    }
  }
}

export const audioEngine = new AudioEngine();
