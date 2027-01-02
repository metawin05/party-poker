/**
 * Authentic Sample-Based Poker Audio Engine (Real Casino Card & Clay Chip Recordings).
 * - Preloads 17 studio-mastered MP3 samples (/sfx/*.mp3, CC0 Kenney Casino & UI Audio)
 *   into decoded Web Audio AudioBuffers for zero-latency playback across iOS Safari, Android, and PC.
 * - Adds subtle natural playback-rate variation (±3%) so consecutive deals and chips sound organic.
 * - Layers restrained, classy studio chimes only for Turn Alert, Pot Win, and Premium Hands.
 * - Per-event cooldowns prevent double-triggers; 100% offline.
 */
class PokerSoundEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.outGain = null;
    this.buffers = new Map();
    this._loadingPromise = null;
    this.enabled = localStorage.getItem('party_poker_sfx') !== 'off';
    const rawVol = localStorage.getItem('party_poker_sfx_vol');
    const savedVol = rawVol === null || rawVol === '' ? NaN : Number(rawVol);
    this.volume = Number.isFinite(savedVol) && savedVol >= 0 && savedVol <= 1 ? savedVol : 0.34;
    // Soft studio master trim so SFX sit gently under voice/chat like Natural8 (even for saved volumes)
    this.masterScale = 0.5;
    this._cooldowns = new Map();
    this._lastSliderTick = 0;

    this._manifest = {
      deal1: '/sfx/card-deal-1.mp3',
      deal2: '/sfx/card-deal-2.mp3',
      flip1: '/sfx/card-flip-1.mp3',
      flip2: '/sfx/card-flip-2.mp3',
      flop: '/sfx/card-flop.mp3',
      fold: '/sfx/card-fold.mp3',
      check: '/sfx/check-tap.mp3',
      call1: '/sfx/chip-call-1.mp3',
      call2: '/sfx/chip-call-2.mp3',
      raise1: '/sfx/chip-raise-1.mp3',
      raise2: '/sfx/chip-raise-2.mp3',
      sweep: '/sfx/chip-sweep.mp3',
      allin: '/sfx/chip-allin.mp3',
      win: '/sfx/chip-win.mp3',
      ui: '/sfx/ui-click.mp3',
      slider: '/sfx/slider-tick.mp3',
      tick: '/sfx/timer-tick.mp3'
    };
  }

  _canVibrate() {
    return Boolean(
      navigator.vibrate &&
      (!navigator.userActivation || navigator.userActivation.hasBeenActive)
    );
  }

  _vibrate(pattern) {
    if (!this._canVibrate()) return;
    try { navigator.vibrate(pattern); } catch (_) {}
  }

  unlock() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        this.ctx = ctx;

        const comp = ctx.createDynamicsCompressor();
        comp.threshold.setValueAtTime(-12, ctx.currentTime);
        comp.knee.setValueAtTime(16, ctx.currentTime);
        comp.ratio.setValueAtTime(2.6, ctx.currentTime);
        comp.attack.setValueAtTime(0.003, ctx.currentTime);
        comp.release.setValueAtTime(0.14, ctx.currentTime);

        const out = ctx.createGain();
        out.gain.setValueAtTime(this.volume * this.masterScale, ctx.currentTime);

        comp.connect(out);
        out.connect(ctx.destination);
        this.master = comp;
        this.outGain = out;
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (this.ctx && !this._loadingPromise) {
      this._preloadSamples();
    }
  }

  _preloadSamples() {
    const entries = Object.entries(this._manifest);
    this._loadingPromise = Promise.all(
      entries.map(async ([key, url]) => {
        try {
          const res = await fetch(url);
          if (!res.ok) return;
          const arr = await res.arrayBuffer();
          const decoded = await this.ctx.decodeAudioData(arr);
          this.buffers.set(key, decoded);
        } catch (_) {}
      })
    );
    return this._loadingPromise;
  }

  setVolume(val) {
    const v = Math.max(0, Math.min(1, Number(val)));
    this.volume = Number.isFinite(v) ? v : 0.34;
    localStorage.setItem('party_poker_sfx_vol', String(this.volume));
    if (this.outGain && this.ctx) {
      this.outGain.gain.setTargetAtTime(this.volume * this.masterScale, this.ctx.currentTime, 0.015);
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

  _cooled(key, minMs = 90) {
    const now = performance.now();
    const last = this._cooldowns.get(key) || 0;
    if (now - last < minMs) return false;
    this._cooldowns.set(key, now);
    return true;
  }

  _playSample(key, { delay = 0, volume = 1.0, rate = 1.0, jitter = 0.03 } = {}) {
    const buf = this.buffers.get(key);
    if (!buf || !this.ctx || !this.master) return false;
    const t = this.ctx.currentTime + Math.max(0, delay);
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    const r = jitter > 0 ? rate * (1 + (Math.random() * 2 - 1) * jitter) : rate;
    src.playbackRate.setValueAtTime(Math.max(0.5, Math.min(2.0, r)), t);

    const g = this.ctx.createGain();
    g.gain.setValueAtTime(volume, t);
    src.connect(g);
    g.connect(this.master);
    src.start(t);
    return true;
  }

  _pick(keys) {
    return keys[Math.floor(Math.random() * keys.length)];
  }

  // Clean subtle studio chime note (used sparingly for Turn Alert, Win Accent & Premium Hand)
  _chimeAt(t, freq, dur = 0.28, peak = 0.08) {
    const osc = this.ctx.createOscillator();
    const harm = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    const hg = this.ctx.createGain();

    osc.type = 'sine';
    harm.type = 'triangle';
    osc.frequency.setValueAtTime(freq, t);
    harm.frequency.setValueAtTime(freq * 2, t);

    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    hg.gain.setValueAtTime(0.0001, t);
    hg.gain.linearRampToValueAtTime(peak * 0.2, t + 0.004);
    hg.gain.exponentialRampToValueAtTime(0.0001, t + dur * 0.3);

    osc.connect(g);
    harm.connect(hg);
    hg.connect(g);
    g.connect(this.master);

    osc.start(t);
    harm.start(t);
    osc.stop(t + dur + 0.02);
    harm.stop(t + dur * 0.35 + 0.02);
  }

  // ==================== PUBLIC GAMEPLAY SFX API ====================

  // Crisp real card flip (soft & snappy like Natural8)
  playCard() {
    if (!this.canPlay() || !this._cooled('card', 80)) return;
    this._playSample(this._pick(['flip1', 'flip2']), { volume: 0.56, rate: 1.08 });
  }

  // Clockwise dealing riffle (light, crisp card slides)
  playDealRiffle(playerCount = 4, stepMs = 70) {
    if (!this.canPlay() || !this._cooled('deal', 420)) return;
    const shots = Math.min(7, Math.max(2, playerCount));
    const dt = Math.max(0.052, Math.min(0.092, stepMs / 1000));
    for (let i = 0; i < shots; i++) {
      const k = i % 2 === 0 ? 'deal1' : 'deal2';
      this._playSample(k, {
        delay: i * dt,
        volume: 0.42,
        rate: 1.06 + (i % 3) * 0.03,
        jitter: 0.025
      });
    }
  }

  // Community board reveal (Flop crisp 3-card fan; Turn/River clean single snap)
  playBoardFlip(count = 1, slow = false) {
    if (!this.canPlay() || !this._cooled('board', 200)) return;
    if (count >= 3) {
      this._playSample('flop', { delay: 0, volume: 0.54, rate: 1.06, jitter: 0.02 });
      this._playSample('flip1', { delay: 0.11, volume: 0.44, rate: 1.04 });
      this._playSample('flip2', { delay: 0.22, volume: 0.48, rate: 1.09 });
    } else {
      const delay = slow ? 0.16 : 0;
      if (slow) {
        this._playSample('deal1', { delay: 0, volume: 0.34, rate: 0.9, jitter: 0.01 });
      }
      this._playSample(this._pick(['flip1', 'flip2']), {
        delay,
        volume: slow ? 0.68 : 0.58,
        rate: slow ? 0.98 : 1.06
      });
    }
  }

  // Restrained All-In Turn/River heartbeat pulse
  playRunoutSuspense(isRiver = false) {
    if (!this.canPlay() || !this._cooled('suspense', 550)) return;
    const now = this.ctx.currentTime;
    const beats = isRiver ? [0, 0.28] : [0];
    beats.forEach((offset, idx) => {
      const t = now + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(idx === 0 ? 84 : 92, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.2);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
      osc.connect(g);
      g.connect(this.master);
      osc.start(t);
      osc.stop(t + 0.26);
    });
  }

  // Smooth one-by-one Showdown card reveals (640ms cadence matching UI)
  playShowdownReveal(playerCount = 1) {
    if (!this.canPlay() || !this._cooled('showdown', 680)) return;
    const n = Math.min(8, Math.max(1, playerCount));
    for (let p = 0; p < n; p++) {
      const base = p * 0.64;
      this._playSample('flip1', { delay: base, volume: 0.54, rate: 1.02 + (p % 3) * 0.03 });
      this._playSample('flip2', { delay: base + 0.09, volume: 0.5, rate: 1.08 + (p % 3) * 0.03 });
    }
  }

  // Real card slide rustle when peeling the 5th card
  playCardPeek() {
    if (!this.canPlay() || !this._cooled('peek', 200)) return;
    this._playSample('deal2', { volume: 0.36, rate: 0.9, jitter: 0.02 });
  }

  // Dry, crisp Natural8 clay chip clicks (Call = light click, Bet/Raise = firm stack)
  playChip(count = 2) {
    if (!this.canPlay() || !this._cooled('chip', 100)) return;
    if (count >= 4) {
      this._playSample(this._pick(['raise1', 'raise2']), { volume: 0.68, rate: 1.04 });
      this._playSample('call2', { delay: 0.06, volume: 0.4, rate: 1.1 });
    } else {
      this._playSample(this._pick(['call1', 'call2']), { volume: 0.62, rate: 1.05 });
      if (count >= 2) {
        this._playSample('call1', { delay: 0.055, volume: 0.36, rate: 1.12 });
      }
    }
  }

  // Real dealer chip rake sweeping street chips into center pot
  playPotSweep() {
    if (!this.canPlay() || !this._cooled('sweep', 260)) return;
    this._playSample('sweep', { volume: 0.56, rate: 1.06 });
  }

  // Controlled Natural8 All-In: heavy stacked chip toss + subtle sub thump
  playAllIn() {
    this._vibrate([45, 28, 55]);
    if (!this.canPlay() || !this._cooled('allin', 480)) return;
    this._playSample('allin', { volume: 0.78, rate: 1.0, jitter: 0.015 });
    const now = this.ctx.currentTime;
    const sub = this.ctx.createOscillator();
    const sg = this.ctx.createGain();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(98, now + 0.01);
    sub.frequency.exponentialRampToValueAtTime(42, now + 0.3);
    sg.gain.setValueAtTime(0.0001, now + 0.01);
    sg.gain.linearRampToValueAtTime(0.15, now + 0.025);
    sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
    sub.connect(sg);
    sg.connect(this.master);
    sub.start(now + 0.01);
    sub.stop(now + 0.34);
  }

  // Soft muted wooden knuckle-tap for Check (like Natural8 video)
  playCheck() {
    if (!this.canPlay() || !this._cooled('check', 170)) return;
    this._playSample('check', { volume: 0.62, rate: 1.1, jitter: 0.02 });
  }

  // Quick, light card muck slide for Fold
  playFold() {
    if (!this.canPlay() || !this._cooled('fold', 150)) return;
    this._playSample('fold', { volume: 0.56, rate: 1.08 });
  }

  // Subtle Natural8 Turn Alert double-pop
  playTurn() {
    this._vibrate([20, 22, 20]);
    if (!this.canPlay() || !this._cooled('turn', 380)) return;
    const now = this.ctx.currentTime;
    this._chimeAt(now, 783.99, 0.18, 0.055);          // G5
    this._chimeAt(now + 0.078, 1046.5, 0.24, 0.062);  // C6
  }

  // Subtle countdown tick for final 5 seconds
  playTick(urgent = false) {
    if (!this.canPlay() || !this._cooled('tick', 380)) return;
    this._playSample('tick', {
      volume: urgent ? 0.52 : 0.34,
      rate: urgent ? 1.18 : 0.98,
      jitter: 0.01
    });
    if (urgent) {
      this._playSample('tick', { delay: 0.12, volume: 0.32, rate: 1.32, jitter: 0.01 });
    }
  }

  // Smooth Natural8 Pot Win: cascading chip sweep + soft warm resolve
  playWin() {
    if (!this.canPlay() || !this._cooled('win', 850)) return;
    this._playSample('win', { volume: 0.68, rate: 1.02, jitter: 0.015 });
    const now = this.ctx.currentTime;
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      this._chimeAt(now + 0.08 + i * 0.07, freq, 0.38, 0.044);
    });
  }

  // Restrained sparkle for Premium Starting Hands (AA-JJ / AK / TT-99)
  playPremiumHand(tier = 'silver') {
    if (tier === 'gold') this._vibrate([16, 18, 22]);
    if (!this.canPlay() || !this._cooled('premium', 1100)) return;
    const now = this.ctx.currentTime;
    const notes = tier === 'gold'
      ? [783.99, 987.77, 1174.66, 1567.98]
      : [659.25, 880.0, 1174.66];
    notes.forEach((freq, i) => {
      this._chimeAt(now + i * 0.062, freq, 0.3, tier === 'gold' ? 0.048 : 0.038);
    });
  }

  // Soft matte UI click
  playUiClick() {
    if (!this.canPlay() || !this._cooled('ui', 55)) return;
    this._playSample('ui', { volume: 0.42, rate: 1.04, jitter: 0.02 });
  }

  // Soft precision raise-slider detent tick
  playSliderTick() {
    if (!this.canPlay()) return;
    const ms = performance.now();
    if (ms - this._lastSliderTick < 55) return;
    this._lastSliderTick = ms;
    this._playSample('slider', { volume: 0.34, rate: 1.06, jitter: 0.02 });
  }
}

window.pokerSfx = new PokerSoundEngine();
