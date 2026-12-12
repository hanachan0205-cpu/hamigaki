const BGM_URL = new URL('../bgm/PerituneMaterial_Radiant Sunshine_loop.mp3', import.meta.url).href;

/**
 * Web Audio API によるポップなカートゥーン効果音（外部音声ファイル不要）＆ BGM 管理
 */
class SoundFX {
  constructor() {
    this.ctx = null;
    this.lastShotTime = 0;
    this.lastEmptyTime = 0;
    this.lastPopTime = 0;

    this.bgm = null;
    this.bgmMuted = false;
    this.bgmStarted = false;
    this.bgmBaseVolume = 0.45;
    this.bgmTargetVolume = 0.45;
    this.bgmTargetRate = 1.0;
  }

  _ensureBgm() {
    if (this.bgm) return this.bgm;
    const audio = new Audio(BGM_URL);
    audio.loop = true;
    audio.preload = 'auto';
    audio.volume = this.bgmBaseVolume;
    audio.muted = this.bgmMuted;
    if ('preservesPitch' in audio) {
      audio.preservesPitch = false;
    }
    this.bgm = audio;
    return audio;
  }

  unlockBgm() {
    this.ensureContext();
    const audio = this._ensureBgm();
    if (this.bgmMuted) return;
    if (!this.bgmStarted || audio.paused) {
      audio
        .play()
        .then(() => {
          this.bgmStarted = true;
        })
        .catch(() => {});
    }
  }

  toggleBgmMute() {
    this.ensureContext();
    const audio = this._ensureBgm();
    this.bgmMuted = !this.bgmMuted;
    audio.muted = this.bgmMuted;
    if (!this.bgmMuted && audio.paused) {
      audio
        .play()
        .then(() => {
          this.bgmStarted = true;
        })
        .catch(() => {});
    }
    return this.bgmMuted;
  }

  setBgmUrgency(isUrgent) {
    this.bgmTargetRate = isUrgent ? 1.15 : 1.0;
  }

  setBgmCleared(isCleared) {
    this.bgmTargetVolume = isCleared ? 0.16 : this.bgmBaseVolume;
  }

  resetBgm() {
    this.bgmTargetRate = 1.0;
    this.bgmTargetVolume = this.bgmBaseVolume;
    if (this.bgm) {
      this.bgm.playbackRate = 1.0;
      this.bgm.volume = this.bgmBaseVolume;
      if (!this.bgmMuted && this.bgm.paused && this.bgmStarted) {
        this.bgm.play().catch(() => {});
      }
    }
  }

  updateBgm(dt) {
    if (!this.bgm || this.bgm.paused) return;
    const t = 1 - Math.exp(-3.5 * dt);
    if (Math.abs(this.bgm.playbackRate - this.bgmTargetRate) > 0.002) {
      this.bgm.playbackRate += (this.bgmTargetRate - this.bgm.playbackRate) * t;
    }
    if (Math.abs(this.bgm.volume - this.bgmTargetVolume) > 0.002) {
      this.bgm.volume = Math.max(
        0,
        Math.min(1, this.bgm.volume + (this.bgmTargetVolume - this.bgm.volume) * t)
      );
    }
  }

  ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
  }

  playJump() {
    if (this.bgmMuted) return;
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const pitch = 0.94 + Math.random() * 0.12; // ±6% の自然なピッチ揺らぎ
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280 * pitch, now);
    osc.frequency.exponentialRampToValueAtTime(650 * pitch, now + 0.12);
    osc.frequency.exponentialRampToValueAtTime(590 * pitch, now + 0.15);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.linearRampToValueAtTime(0.18, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  }

  /**
   * シャボン玉ランチャー発射音（ポッ！ポッ！）
   */
  playBubbleShot() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastShotTime < 0.055) return;
    this.lastShotTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 360 + Math.random() * 140;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.1, now + 0.065);

    gain.gain.setValueAtTime(0.11, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.075);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  /**
   * シャボン液切れの空撃ち音（カチッ・プシュ）
   */
  playEmptyClick() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastEmptyTime < 0.22) return;
    this.lastEmptyTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'square';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(95, now + 0.055);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.06);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.065);
  }

  /**
   * シャボン玉命中・破裂音（パチン！）
   */
  playBubblePop(isHeadshot = false) {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    if (now - this.lastPopTime < 0.045) return;
    this.lastPopTime = now;

    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    const startFreq = isHeadshot ? 820 : 560 + Math.random() * 140;
    osc.frequency.setValueAtTime(startFreq, now);
    osc.frequency.exponentialRampToValueAtTime(startFreq * 1.65, now + 0.05);

    gain.gain.setValueAtTime(isHeadshot ? 0.14 : 0.09, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.06);
  }

  /**
   * 泡ボトル取得・シャボン液回復音
   */
  playBottlePickup() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.04;
      osc.frequency.setValueAtTime(freq, t);

      gain.gain.setValueAtTime(0.13, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.18);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.2);
    });
  }

  /**
   * 巨大クマの腕振り下ろし重低音
   */
  playBearSlam() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.28);

    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.32);
  }

  /**
   * 照準モード切替の軽快なクリック音
   */
  playAimToggle(entering) {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(entering ? 420 : 560, now);
    osc.frequency.exponentialRampToValueAtTime(entering ? 620 : 380, now + 0.07);

    gain.gain.setValueAtTime(0.08, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.085);
  }

  playStageClear() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const melody = [
      { f: 523.25, t: 0.0, d: 0.14 },
      { f: 659.25, t: 0.12, d: 0.14 },
      { f: 783.99, t: 0.24, d: 0.14 },
      { f: 1046.5, t: 0.38, d: 0.52 }
    ];
    melody.forEach(({ f, t, d }) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(f, now + t);
      gain.gain.setValueAtTime(0.16, now + t);
      gain.gain.exponentialRampToValueAtTime(0.001, now + t + d);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now + t);
      osc.stop(now + t + d + 0.02);
    });
  }

  playBounce() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(190, now);
    osc.frequency.exponentialRampToValueAtTime(680, now + 0.16);
    osc.frequency.exponentialRampToValueAtTime(520, now + 0.26);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  }

  playDive() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(480, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.15);

    gain.gain.setValueAtTime(0.14, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.18);
  }

  playBonk() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(75, now + 0.18);

    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  playCheckpoint() {
    this.ensureContext();
    if (!this.ctx) return;

    const now = this.ctx.currentTime;
    const notes = [587.33, 880, 1174.66];
    notes.forEach((freq, i) => {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sine';
      const t = now + i * 0.055;
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.14, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    });
  }
}

export const soundFX = new SoundFX();
