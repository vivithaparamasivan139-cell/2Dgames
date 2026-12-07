(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.sfxEnabled = true;
      this.ambienceEnabled = true;
      this.ambienceGain = null;
      this.ambienceOscs = [];
      this.lastSpinTick = 0;
    }

    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        return;
      }
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return;
      try {
        this.ctx = new AudioCtx();
      } catch (e) {
        this.ctx = null;
      }
    }

    setPreferences(sfx, ambience) {
      this.sfxEnabled = !!sfx;
      this.ambienceEnabled = !!ambience;
      if (!this.ambienceEnabled) {
        this.stopAmbience();
      }
    }

    playTone(freq, duration, type, volume, slideTo) {
      if (!this.sfxEnabled) return;
      this.init();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(40, slideTo), now + duration);
      }

      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + duration);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    playSpinTick() {
      const nowMs = performance.now();
      if (nowMs - this.lastSpinTick < 95) return;
      this.lastSpinTick = nowMs;
      this.playTone(340, 0.045, 'triangle', 0.05, 420);
    }

    playRingAlign() {
      this.playTone(523.25, 0.18, 'sine', 0.13, 659.25);
      setTimeout(() => this.playTone(783.99, 0.25, 'triangle', 0.11), 70);
    }

    playPlanisphereLock(flora) {
      const chords = {
        fern: [440, 554.37, 659.25, 880],
        lotus: [392, 493.88, 587.33, 783.99],
        ginkgo: [493.88, 622.25, 739.99, 987.77],
        anise: [523.25, 659.25, 783.99, 1046.5],
        kelp: [349.23, 440, 523.25, 698.46],
        nightshade: [415.3, 523.25, 622.25, 830.61]
      };
      const notes = chords[flora] || chords.fern;
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.28, 'sine', 0.11), idx * 55);
      });
    }

    playPortalOpen() {
      [392, 493.88, 587.33, 783.99, 987.77].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.4, 'triangle', 0.12), idx * 75);
      });
    }

    playCollect(isSpecimen) {
      if (isSpecimen) {
        this.playTone(587.33, 0.16, 'sine', 0.13);
        setTimeout(() => this.playTone(880, 0.28, 'sine', 0.13), 85);
      } else {
        this.playTone(698.46, 0.15, 'sine', 0.09, 880);
      }
    }

    playHurt() {
      this.playTone(190, 0.24, 'sawtooth', 0.12, 95);
    }

    playTideShift() {
      this.playTone(220, 0.35, 'sine', 0.06, 293.66);
    }

    playBossBreak() {
      this.playTone(261.63, 0.25, 'sawtooth', 0.12, 130);
      setTimeout(() => this.playTone(523.25, 0.35, 'triangle', 0.14, 1046.5), 110);
    }

    playVictory() {
      [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 0.45, 'sine', 0.12), idx * 100);
      });
    }

    startAmbience() {
      if (!this.ambienceEnabled || this.ambienceGain) return;
      this.init();
      if (!this.ctx) return;

      try {
        const master = this.ctx.createGain();
        master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
        master.gain.linearRampToValueAtTime(0.025, this.ctx.currentTime + 1.2);
        master.connect(this.ctx.destination);

        const freqs = [110, 164.81, 220];
        this.ambienceOscs = freqs.map((f, i) => {
          const osc = this.ctx.createOscillator();
          osc.type = i === 1 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, this.ctx.currentTime);
          osc.connect(master);
          osc.start();
          return osc;
        });
        this.ambienceGain = master;
      } catch (e) {
        this.ambienceGain = null;
      }
    }

    stopAmbience() {
      if (!this.ambienceGain || !this.ctx) return;
      try {
        this.ambienceOscs.forEach((o) => {
          try { o.stop(); } catch (e) {}
        });
        this.ambienceGain.disconnect();
      } catch (e) {}
      this.ambienceOscs = [];
      this.ambienceGain = null;
    }
  }

  global.HerbariumGame = global.HerbariumGame || {};
  global.HerbariumGame.Audio = new SoundEngine();
})(typeof window !== 'undefined' ? window : globalThis);

