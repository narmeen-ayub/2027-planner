'use client';

import type { SoundscapeKind } from '@/types/planner';

class CozySoundscapeEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private activeNode: AudioNode | null = null;
  private crackleTimer: ReturnType<typeof setInterval> | null = null;
  private current: SoundscapeKind = 'off';
  private volume = 0.35;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  private createNoiseBuffer(ctx: AudioContext, type: 'pink' | 'brown'): AudioBuffer {
    const bufferSize = ctx.sampleRate * 3;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    if (type === 'brown') {
      let lastOut = 0.0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (lastOut + 0.02 * white) / 1.02;
        lastOut = data[i];
        data[i] *= 3.2;
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + white * 0.0555179;
        b1 = 0.99332 * b1 + white * 0.0750759;
        b2 = 0.96900 * b2 + white * 0.1538520;
        b3 = 0.86650 * b3 + white * 0.3104856;
        b4 = 0.55000 * b4 + white * 0.5329522;
        b5 = -0.7616 * b5 - white * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.08;
        b6 = white * 0.115926;
      }
    }
    return buffer;
  }

  public stop() {
    if (this.crackleTimer) {
      clearInterval(this.crackleTimer);
      this.crackleTimer = null;
    }
    if (this.activeNode) {
      try {
        (this.activeNode as AudioBufferSourceNode).stop?.();
        this.activeNode.disconnect();
      } catch {}
      this.activeNode = null;
    }
    this.current = 'off';
  }

  public play(kind: SoundscapeKind) {
    if (kind === this.current && kind !== 'off') return;
    this.stop();
    if (kind === 'off') return;

    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const source = ctx.createBufferSource();
    source.loop = true;

    const filter = ctx.createBiquadFilter();

    if (kind === 'rain') {
      source.buffer = this.createNoiseBuffer(ctx, 'pink');
      filter.type = 'lowpass';
      filter.frequency.value = 1800;
      source.connect(filter);
      filter.connect(this.masterGain);
    } else if (kind === 'brown') {
      source.buffer = this.createNoiseBuffer(ctx, 'brown');
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      source.connect(filter);
      filter.connect(this.masterGain);
    } else {
      // Cozy fireplace: warm brown rumble + gentle intermittent crackles
      source.buffer = this.createNoiseBuffer(ctx, 'brown');
      filter.type = 'lowpass';
      filter.frequency.value = 260;
      source.connect(filter);
      filter.connect(this.masterGain);

      this.crackleTimer = setInterval(() => {
        if (!this.ctx || !this.masterGain || Math.random() > 0.45) return;
        const osc = this.ctx.createBufferSource();
        const len = Math.floor(this.ctx.sampleRate * 0.018);
        const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = buf.getChannelData(0);
        for (let i = 0; i < len; i++) {
          ch[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.25));
        }
        osc.buffer = buf;
        const g = this.ctx.createGain();
        g.gain.value = 0.14 + Math.random() * 0.18;
        const hp = this.ctx.createBiquadFilter();
        hp.type = 'bandpass';
        hp.frequency.value = 1600 + Math.random() * 2200;
        osc.connect(hp);
        hp.connect(g);
        g.connect(this.masterGain);
        osc.start();
      }, 280);
    }

    source.start();
    this.activeNode = source;
    this.current = kind;
  }

  public setVolume(v: number) {
    this.volume = Math.min(1, Math.max(0, v));
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.volume, this.ctx.currentTime, 0.05);
    }
  }
}

export const soundscapeEngine = new CozySoundscapeEngine();
