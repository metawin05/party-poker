/**
 * Crisp, studio-balanced Natural8-inspired Web Audio API Foley & SFX Engine.
 * - Balanced frequency profile (gentle high-shelf at 6.5 kHz, clean low-mid clarity)
 *   so cards, clay chips, and chimes sound lively and pleasant on both phone & desktop.
 * - Per-event cooldown prevents overlapping / double-triggered sounds.
 * - 100% offline Web Audio synthesis — zero external audio dependencies.
 */
class PokerSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.noiseBuf = null;
    this.enabled = localStorage.getItem('party_poker_sfx') !== 'off';
    this._cooldowns = new Map();
    this._lastSliderTick = 0;
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();

        // Gentle studio air filter: lets crisp card/chip sparkle through while taming harsh >7kHz hiss
        const shelf = this.ctx.createBiquadFilter();
        shelf.type = 'highshelf';
        shelf.frequency.setValueAtTime(5800, this.ctx.currentTime);
        shelf.gain.setValueAtTime(-5.5, this.ctx.currentTime);

        const lp = this.ctx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(7600, this.ctx.currentTime);
        lp.Q.setValueAtTime(0.55, this.ctx.currentTime);

        const comp = this.ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-15, this.ctx.currentTime);
        comp.knee.setValueAtTime(20, this.ctx.currentTime);
        comp.ratio.setValueAtTime(3.2, this.ctx.currentTime);
        comp.attack.setValueAtTime(0.005, this.ctx.currentTime);
        comp.release.setValueAtTime(0.16, this.ctx.currentTime);

        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.76, this.ctx.currentTime);

        shelf.connect(lp);
        lp.connect(comp);
        comp.connect(gain);
        gain.connect(this.ctx.destination);
        this.master = shelf;

        // Pre-build 1.2s natural fine-grain noise buffer (lightly smoothed white noise)
        const len = Math.floor(this.ctx.sampleRate * 1.2);
        this.noiseBuf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
        const ch = this.noiseBuf.getChannelData(0);
        let prev = 0;
        for (let i = 0; i < len; i++) {
          const white = Math.random() * 2 - 1;
          prev = prev * 0.22 + white * 0.78;
          ch[i] = prev;
        }
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  setEnabled(val) {
    this.enabled = Boolean(val);
    localStorage.setItem('party_poker_sfx', this.enabled ? 'on' : 'off');
    if (this.enabled) {
      this.unlock();
      this.playChip(2);
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  canPlay() {
    if (!this.enabled) return false;
    this.unlock();
    return Boolean(this.ctx && this.ctx.state === 'running' && this.master);
  }

  // Prevents accidental double-triggers / overlapping audio clutter
  _cooled(key, minMs = 100) {
    const now = performance.now();
    const last = this._cooldowns.get(key) || 0;
    if (now - last < minMs) return false;
    this._cooldowns.set(key, now);
    return true;
  }

  // Clean filtered noise transient
  _noiseBurst(t, dur, filterType, freqStart, freqEnd, q, peakGain) {
    if (!this.noiseBuf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuf;

    const filter = this.ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(Math.max(80, freqStart), t);
    if (freqEnd && freqEnd !== freqStart) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(80, freqEnd), t + dur);
    }
    filter.Q.setValueAtTime(q || 1.0, t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peakGain, t + Math.min(0.008, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(this.master);

    const offset = Math.random() * Math.max(0.05, 1.0 - dur);
    src.start(t, offset, dur + 0.01);
  }

  // Clear, airy crystal-bell tone (bright & musical, zero harshness)
  _bellAt(t, freq, dur = 0.36, peak = 0.115) {
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const hg = this.ctx.createGain();

    osc.type = 'sine';
    harm.type = 'sine';
    osc.frequency.setValueAtTime(freq, t);
    harm.frequency.setValueAtTime(freq * 2, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    hg.gain.setValueAtTime(0.0001, t);
    hg.gain.linearRampToValueAtTime(peak * 0.26, t + 0.006);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.42);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.master);

    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.02);
    harm.stop(t + dur * 0.46 + 0.02);
  }

  // Crisp, light playing-card flick + gentle felt landing
  _cardSnapAt(t, bright = 1.0, volume = 0.21) {
    // 1. Airy laminated card edge flick (mid-high 1.6kHz -> 3.4kHz)
    this._noiseBurst(t, 0.062, 'bandpass', 1650 * bright, 3400 * bright, 1.25, volume);
    // 2. Light, taut table tap
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(215 * bright, t + 0.012);
    osc.frequency.exponentialRampToValueAtTime(92, t + 0.056);
    g.gain.setValueAtTime(volume * 0.24, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    osc.connect(g);
    g.connect(this.master);
    osc.start(t + 0.012);
    osc.stop(t + 0.066);
  }

  // Realistic bright-yet-smooth casino ceramic poker chip clink
  _clayChipAt(t, pitchScale = 1.0, volume = 0.125) {
    const partials = [2150, 3280, 4560];
    const gains = [1.0, 0.52, 0.24];
    const decays = [0.056, 0.04, 0.025];

    partials.forEach((f, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(f * pitchScale, t);
      osc.frequency.exponentialRampToValueAtTime(f * pitchScale * 0.99, t + decays[idx]);

      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(volume * gains[idx], t + 0.0025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + decays[idx]);

      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + decays[idx] + 0.01);
    });

    this._noiseBurst(t, 0.016, 'bandpass', 2800, 4200, 1.15, volume * 0.48);
  }

  // Single crisp card flip
  playCard() {
    if (!this.canPlay() || !this._cooled('card', 95)) return;
    this._cardSnapAt(this.ctx.currentTime, 1.04, 0.2);
  }

  // Light, rhythmic clockwise deal riffle
  playDealRiffle(playerCount = 4, stepMs = 76) {
    if (!this.canPlay() || !this._cooled('deal', 500)) return;
    const now = this.ctx.currentTime;
    const shots = Math.min(6, Math.max(2, playerCount));
    const dt = Math.max(0.06, Math.min(0.105, stepMs / 1000));
    for (let i = 0; i < shots; i++) {
      const t = now + i * dt;
      this._cardSnapAt(t, 0.96 + (i % 3) * 0.05, 0.15);
    }
  }

  // Smooth community card deal (Flop 3-card glide / Turn & River crisp single flip)
  playBoardFlip(count = 1, slow = false) {
    if (!this.canPlay() || !this._cooled('board', 250)) return;
    const now = this.ctx.currentTime;
    if (count >= 3) {
      this._noiseBurst(now, 0.22, 'bandpass', 1250, 2600, 0.95, 0.13);
      this._cardSnapAt(now + 0.05, 0.98, 0.19);
      this._cardSnapAt(now + 0.19, 1.05, 0.18);
      this._cardSnapAt(now + 0.33, 1.12, 0.2);
    } else {
      const snapOffset = slow ? 0.24 : 0.04;
      this._noiseBurst(now, slow ? 0.18 : 0.085, 'bandpass', 1350, 2800, 1.05, 0.13);
      this._cardSnapAt(now + snapOffset, 1.08, 0.22);
    }
  }

  // Classy suspense pulse for All-In Turn / River tension
  playRunoutSuspense(isRiver = false) {
    if (!this.canPlay() || !this._cooled('suspense', 600)) return;
    const now = this.ctx.currentTime;
    const beats = isRiver ? [0, 0.28] : [0];
    beats.forEach((offset) => {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(118, t);
      osc.frequency.exponentialRampToValueAtTime(62, t + 0.22);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.22, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.26);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.28);
    });
    if (isRiver) {
      this._bellAt(now + 0.05, 587.33, 0.45, 0.045); // Subtle airy D5 tension shimmer
    }
  }

  // Calm one-by-one showdown reveal card flip (820ms cadence matching UI!)
  playShowdownReveal(playerCount = 1) {
    if (!this.canPlay() || !this._cooled('showdown', 800)) return;
    const now = this.ctx.currentTime;
    const n = Math.min(8, Math.max(1, playerCount));
    for (let p = 0; p < n; p++) {
      const base = now + p * 0.82;
      this._cardSnapAt(base, 0.98 + (p % 3) * 0.05, 0.19);
      this._cardSnapAt(base + 0.12, 1.06 + (p % 3) * 0.05, 0.18);
    }
  }

  // Crisp paper rustle when starting River card peel
  playCardPeek() {
    if (!this.canPlay() || !this._cooled('peek', 220)) return;
    this._noiseBurst(this.ctx.currentTime, 0.075, 'bandpass', 1500, 2900, 1.25, 0.12);
  }

  // Bright, realistic ceramic chip clink for Bet / Call / Raise
  playChip(count = 2) {
    if (!this.canPlay() || !this._cooled('chip', 120)) return;
    const now = this.ctx.currentTime;
    this._noiseBurst(now, 0.055, 'bandpass', 900, 1750, 0.95, 0.075);
    const n = Math.min(4, Math.max(1, count));
    for (let i = 0; i < n; i++) {
      const t = now + i * 0.05;
      const pitch = 0.96 + i * 0.045;
      this._clayChipAt(t, pitch, 0.12);
    }
  }

  // Smooth chip rake sweep across felt
  playPotSweep() {
    if (!this.canPlay() || !this._cooled('sweep', 300)) return;
    const now = this.ctx.currentTime;
    this._noiseBurst(now, 0.22, 'bandpass', 720, 1900, 0.9, 0.1);
    for (let i = 0; i < 3; i++) {
      this._clayChipAt(now + 0.04 + i * 0.052, 0.94 + i * 0.06, 0.1);
    }
  }

  // Clean impactful ALL-IN stinger (punchy sub + bright fifth chord + chip cascade)
  playAllIn() {
    if (navigator.vibrate) {
      try { navigator.vibrate([45, 30, 55]); } catch (_) {}
    }
    if (!this.canPlay() || !this._cooled('allin', 500)) return;
    const now = this.ctx.currentTime;

    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(56, now + 0.38);
    sg.gain.setValueAtTime(0.0001, now);
    sg.gain.linearRampToValueAtTime(0.24, now + 0.018);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.42);
    sub.connect(sg);
    sg.connect(this.master);
    sub.start(now);
    sub.stop(now + 0.44);

    // Clear dramatic fifth chord (D4 -> A4 -> D5)
    this._bellAt(now + 0.015, 293.66, 0.44, 0.1);
    this._bellAt(now + 0.045, 440.0, 0.42, 0.095);
    this._bellAt(now + 0.075, 587.33, 0.38, 0.075);
    this.playChip(3);
  }

  // Natural wooden poker-table double knock for Check (mid-bright woody tap)
  playCheck() {
    if (!this.canPlay() || !this._cooled('check', 180)) return;
    const now = this.ctx.currentTime;
    [0, 0.115].forEach((offset, idx) => {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 260 : 285, t);
      osc.frequency.exponentialRampToValueAtTime(105, t + 0.05);
      g.gain.setValueAtTime(0.24, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.062);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.07);

      this._noiseBurst(t, 0.022, 'bandpass', 820, 1450, 1.7, 0.12);
    });
  }

  // Crisp felt card muck slide for Fold
  playFold() {
    if (!this.canPlay() || !this._cooled('fold', 160)) return;
    const now = this.ctx.currentTime;
    this._noiseBurst(now, 0.095, 'bandpass', 1550, 820, 1.15, 0.13);
    this._noiseBurst(now + 0.045, 0.085, 'bandpass', 1350, 740, 1.15, 0.1);
  }

  // Clear, pleasant Natural8 turn chime (A5 -> D6)
  playTurn() {
    if (navigator.vibrate) {
      try { navigator.vibrate([24, 22, 24]); } catch (_) {}
    }
    if (!this.canPlay() || !this._cooled('turn', 400)) return;
    const now = this.ctx.currentTime;
    this._bellAt(now, 880.0, 0.3, 0.1);
    this._bellAt(now + 0.085, 1174.66, 0.38, 0.11);
  }

  // Crisp soft countdown tick for final 5 seconds
  playTick(urgent = false) {
    if (!this.canPlay() || !this._cooled('tick', 400)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(urgent ? 880 : 660, now);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(urgent ? 0.085 : 0.055, now + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.07);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  // Uplifting sparkling Major-9th win chord (G5 -> B5 -> D6 -> G6)
  playWin() {
    if (!this.canPlay() || !this._cooled('win', 900)) return;
    const now = this.ctx.currentTime;
    const notes = [659.25, 783.99, 987.77, 1318.51]; // E5 -> G5 -> B5 -> E6 bright & joyful!
    notes.forEach((freq, i) => {
      this._bellAt(now + i * 0.075, freq, 0.52, 0.1);
    });
  }

  // Sparkling crystal chime for Premium Starting Hand (AA-JJ / AK / TT-99)
  playPremiumHand(tier = 'silver') {
    if (tier === 'gold' && navigator.vibrate) {
      try { navigator.vibrate([16, 18, 22]); } catch (_) {}
    }
    if (!this.canPlay() || !this._cooled('premium', 1200)) return;
    const now = this.ctx.currentTime;
    const notes = tier === 'gold'
      ? [783.99, 987.77, 1174.66, 1567.98] // G5 -> B5 -> D6 -> G6 crystal sparkle!
      : [659.25, 880.0, 1174.66];          // E5 -> A5 -> D6
    notes.forEach((freq, i) => {
      this._bellAt(now + i * 0.068, freq, 0.44, tier === 'gold' ? 0.085 : 0.072);
    });
  }

  // Clean light UI button tap
  playUiClick() {
    if (!this.canPlay() || !this._cooled('ui', 60)) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(980, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.025);
    g.gain.setValueAtTime(0.052, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.035);
  }

  // Crisp subtle raise-slider detent tick
  playSliderTick() {
    if (!this.canPlay()) return;
    const ms = performance.now();
    if (ms - this._lastSliderTick < 60) return;
    this._lastSliderTick = ms;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1280, now);
    osc.frequency.exponentialRampToValueAtTime(780, now + 0.016);
    g.gain.setValueAtTime(0.036, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.02);
    osc.connect(g);
    g.connect(this.master);
    osc.start(now);
    osc.stop(now + 0.024);
  }
}

window.pokerSfx = new PokerSoundEngine();
