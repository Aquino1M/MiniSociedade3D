(function () {
  window.MiniSoc = window.MiniSoc || {};

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.musicEnabled = false;
      this.musicTimer = null;
      this.chordStep = 0;
    }

    init() {
      if (!this.ctx && (window.AudioContext || window.webkitAudioContext)) {
        const AC = window.AudioContext || window.webkitAudioContext;
        this.ctx = new AC();
      }
      if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
    }

    toggleMute() {
      this.muted = !this.muted;
      return this.muted;
    }

    toggleMusic() {
      this.musicEnabled = !this.musicEnabled;
      if (this.musicEnabled) {
        this.init();
        if (!this.musicTimer) {
          this.musicTimer = setInterval(() => this._playAmbientPad(), 3200);
          this._playAmbientPad();
        }
      } else if (this.musicTimer) {
        clearInterval(this.musicTimer);
        this.musicTimer = null;
      }
      return this.musicEnabled;
    }

    _playAmbientPad() {
      if (!this.musicEnabled || this.muted) return;
      const chords = [
        [261.63, 329.63, 392.00], // C
        [220.00, 261.63, 329.63], // Am
        [174.61, 220.00, 261.63], // F
        [196.00, 246.94, 293.66]  // G
      ];
      const chord = chords[this.chordStep % chords.length];
      this.chordStep++;
      for (const f of chord) {
        this.tone(f, 2.8, 'sine', 0.016, 0);
      }
    }

    tone(freq, dur, type = 'sine', vol = 0.08, delay = 0) {
      if (this.muted) return;
      this.init();
      if (!this.ctx) return;
      try {
        const now = this.ctx.currentTime + delay;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, now);
        gain.gain.setValueAtTime(0.0001, now);
        gain.gain.exponentialRampToValueAtTime(vol, now + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + dur + 0.03);
      } catch (e) {}
    }

    playCoin() { this.tone(987.77, 0.09, 'triangle', 0.07, 0); this.tone(1318.51, 0.16, 'triangle', 0.07, 0.07); }
    playPop() { this.tone(520, 0.06, 'sine', 0.05, 0); this.tone(740, 0.05, 'sine', 0.04, 0.04); }
    playAlert() { this.tone(330, 0.14, 'sawtooth', 0.05, 0); this.tone(247, 0.22, 'sawtooth', 0.05, 0.12); }
    playFanfare() {
      this.tone(523.25, 0.12, 'triangle', 0.07, 0);
      this.tone(659.25, 0.12, 'triangle', 0.07, 0.1);
      this.tone(783.99, 0.14, 'triangle', 0.07, 0.2);
      this.tone(1046.5, 0.28, 'triangle', 0.08, 0.3);
    }
    playPhone() { this.tone(880, 0.07, 'sine', 0.06, 0); this.tone(1174, 0.09, 'sine', 0.06, 0.08); }
    playClick() { this.tone(600, 0.035, 'square', 0.03, 0); }
  }

  window.MiniSoc.audio = new SoundEngine();
})();
