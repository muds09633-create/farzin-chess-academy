/**
 * Farzin Chess Academy — Web Audio API Synthesized Sound Effects
 * Pleasant wooden board sounds, captures, check chimes, mistakes, and victory fanfare.
 */
(function (global) {
  'use strict';

  class SoundFX {
    constructor() {
      this.ctx = null;
      this.enabled = true;
    }

    _ensureCtx() {
      if (!this.enabled) return null;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return null;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx;
    }

    _tone(freq, dur, type = 'sine', vol = 0.14, delay = 0, freqEnd = null) {
      const ctx = this._ensureCtx();
      if (!ctx) return;
      const t = ctx.currentTime + delay;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t);
      if (freqEnd) osc.frequency.exponentialRampToValueAtTime(freqEnd, t + dur);
      gain.gain.setValueAtTime(0.001, t);
      gain.gain.linearRampToValueAtTime(vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.001, t + dur);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(t);
      osc.stop(t + dur + 0.02);
    }

    move() {
      this._tone(210, 0.07, 'triangle', 0.16, 0, 120);
      this._tone(520, 0.03, 'sine', 0.05, 0, 260);
    }

    capture() {
      this._tone(160, 0.11, 'sawtooth', 0.14, 0, 70);
      this._tone(340, 0.06, 'triangle', 0.12, 0.01, 140);
    }

    castle() {
      this._tone(220, 0.06, 'triangle', 0.14, 0, 140);
      this._tone(260, 0.06, 'triangle', 0.14, 0.09, 160);
    }

    check() {
      this._tone(660, 0.12, 'triangle', 0.14, 0, 580);
      this._tone(880, 0.16, 'sine', 0.11, 0.06, 740);
    }

    correct() {
      this._tone(523.25, 0.11, 'sine', 0.12, 0);
      this._tone(659.25, 0.14, 'sine', 0.12, 0.07);
    }

    mistake() {
      this._tone(220, 0.14, 'sawtooth', 0.09, 0, 165);
      this._tone(175, 0.18, 'triangle', 0.1, 0.1, 140);
    }

    victory() {
      const notes = [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((n, i) => this._tone(n, 0.24, 'triangle', 0.14, i * 0.09));
    }
  }

  global.ChessAcademy = global.ChessAcademy || {};
  global.ChessAcademy.soundFX = new SoundFX();
})(window);
