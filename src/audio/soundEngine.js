// Procedural Web Audio Christmas Music Box (3 Built-in Classics, Default: Jingle Bells)
// + 100% Browser-Local Custom Audio File Player (zero server upload) + Gesture SFX

const BUILTIN_TRACKS = {
  jingle_bells: {
    id: 'jingle_bells',
    name: 'Jingle Bells · 铃儿响叮当',
    tempoMs: 300,
    // Iconic chorus + joyful bridge in C major (MIDI, beats, optional bass MIDI)
    notes: [
      // "Jingle bells, jingle bells, jingle all the way"
      [64, 1, 48], [64, 1], [64, 2, 55],
      [64, 1, 48], [64, 1], [64, 2, 55],
      [64, 1, 48], [67, 1], [60, 1.5, 52], [62, 0.5], [64, 4, 48],
      // "Oh what fun it is to ride in a one-horse open sleigh"
      [65, 1, 53], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1, 48], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [64, 1, 50], [62, 1], [62, 1], [64, 1], [62, 2, 55], [67, 2, 55],
      // Repeat chorus ending with triumphant tonic resolve!
      [64, 1, 48], [64, 1], [64, 2, 55],
      [64, 1, 48], [64, 1], [64, 2, 55],
      [64, 1, 48], [67, 1], [60, 1.5, 52], [62, 0.5], [64, 4, 48],
      [65, 1, 53], [65, 1], [65, 1.5], [65, 0.5],
      [65, 1, 48], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
      [67, 1, 55], [67, 1], [65, 1], [62, 1], [60, 4, 48],
    ],
  },
  merry_xmas: {
    id: 'merry_xmas',
    name: 'We Wish You a Merry Christmas',
    tempoMs: 410,
    notes: [
      [62, 1, 50], [67, 1, 55], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5],
      [64, 1, 52], [64, 1], [64, 1], [69, 1, 57], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
      [66, 1, 50], [62, 1], [62, 1], [71, 1, 55], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5],
      [67, 1, 52], [64, 1], [62, 0.5], [62, 0.5], [64, 1, 48], [69, 1, 50], [66, 1, 50], [67, 2.5, 55],
      [74, 1, 55], [71, 1], [67, 1], [69, 1, 50], [71, 1], [74, 1], [79, 2.5, 55],
    ],
  },
  silent_night: {
    id: 'silent_night',
    name: 'Silent Night · 平安夜',
    tempoMs: 460,
    notes: [
      [67, 1.5, 48], [69, 0.5], [67, 1], [64, 3, 52],
      [67, 1.5, 48], [69, 0.5], [67, 1], [64, 3, 52],
      [74, 2, 55], [74, 1], [71, 3, 55],
      [72, 2, 48], [72, 1], [67, 3, 52],
      [69, 2, 53], [69, 1], [72, 1.5, 53], [71, 0.5], [69, 1],
      [67, 1.5, 48], [69, 0.5], [67, 1], [64, 3, 52],
      [74, 2, 55], [74, 1], [77, 1.5, 55], [74, 0.5], [71, 1],
      [72, 3, 48], [76, 3, 52],
      [72, 1.5, 48], [67, 0.5], [64, 1], [67, 1.5, 55], [65, 0.5], [62, 1], [60, 4, 48],
    ],
  },
};

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicPlaying = false;
    this.currentTrackId = 'jingle_bells'; // Default: Jingle Bells!
    this.stepIndex = 0;
    this.timerId = null;

    // Local custom audio player (100% browser-local blob URL)
    this.customAudio = new Audio();
    this.customAudio.loop = true;
    this.customAudio.volume = 0.72;
    this.customObjectUrl = null;
    this.customTrackName = null;
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume();
    }
  }

  getTrackLabel() {
    if (this.currentTrackId === 'custom' && this.customTrackName) {
      return this.customTrackName;
    }
    return BUILTIN_TRACKS[this.currentTrackId]?.name || 'Jingle Bells';
  }

  play() {
    this._ensureContext();
    if (this.currentTrackId === 'custom' && this.customObjectUrl) {
      clearTimeout(this.timerId);
      this.customAudio.play().catch(() => {});
      this.musicPlaying = true;
      return true;
    }

    this.customAudio.pause();
    if (!this.musicPlaying) {
      this.musicPlaying = true;
      this._scheduleNextNote();
    }
    return true;
  }

  pause() {
    this.musicPlaying = false;
    clearTimeout(this.timerId);
    this.customAudio.pause();
    return false;
  }

  toggleMusic() {
    if (this.musicPlaying) {
      return this.pause();
    }
    return this.play();
  }

  selectBuiltinTrack(trackId) {
    if (!BUILTIN_TRACKS[trackId]) return;
    this.currentTrackId = trackId;
    this.stepIndex = 0;
    clearTimeout(this.timerId);
    this.customAudio.pause();
    this.musicPlaying = false;
    return this.play();
  }

  loadCustomFile(file) {
    if (this.customObjectUrl) {
      URL.revokeObjectURL(this.customObjectUrl);
    }
    this.customObjectUrl = URL.createObjectURL(file);
    this.customTrackName = file.name.replace(/\.[^/.]+$/, '').slice(0, 22) || '本地自定义音乐';
    this.customAudio.src = this.customObjectUrl;
    this.currentTrackId = 'custom';
    clearTimeout(this.timerId);
    this.musicPlaying = false;
    this.play();
    return this.customTrackName;
  }

  _scheduleNextNote() {
    if (!this.musicPlaying || this.currentTrackId === 'custom') return;
    const track = BUILTIN_TRACKS[this.currentTrackId] || BUILTIN_TRACKS.jingle_bells;
    const entry = track.notes[this.stepIndex % track.notes.length];
    this.stepIndex++;

    const [midi, beats, bassMidi] = entry;
    const durSec = Math.max(0.55, (beats * track.tempoMs) / 1000 + 0.45);
    this._playMusicBoxTone(midiToFreq(midi), 0.115, durSec);

    if (bassMidi) {
      this._playMusicBoxTone(midiToFreq(bassMidi), 0.055, durSec + 0.55);
    }

    const ms = beats * track.tempoMs;
    this.timerId = setTimeout(() => this._scheduleNextNote(), ms);
  }

  _playMusicBoxTone(freq, gainPeak = 0.1, duration = 1.2) {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const overtone = this.ctx.createOscillator();
    const gain = this.ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2.0, now);

    const overtoneGain = this.ctx.createGain();
    overtoneGain.gain.setValueAtTime(0.18, now);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(gain);
    overtone.connect(overtoneGain);
    overtoneGain.connect(gain);
    gain.connect(this.ctx.destination);

    osc.start(now);
    overtone.start(now);
    osc.stop(now + duration + 0.05);
    overtone.stop(now + duration + 0.05);
  }

  playMorphChime(opening = true) {
    this._ensureContext();
    const now = this.ctx.currentTime;

    if (opening) {
      // 🖐 OPEN PALM: Brief breath -> deep warm sub-impact + radiant ascending starlight harp burst!
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(110, now + 0.14);
      sub.frequency.exponentialRampToValueAtTime(36, now + 0.72);
      subGain.gain.setValueAtTime(0.0001, now);
      subGain.gain.setValueAtTime(0.2, now + 0.14);
      subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.78);
      sub.connect(subGain);
      subGain.connect(this.ctx.destination);
      sub.start(now + 0.13);
      sub.stop(now + 0.8);

      const notes = [60, 67, 71, 74, 79, 83, 86, 91];
      notes.forEach((m, idx) => {
        setTimeout(() => {
          this._playMusicBoxTone(midiToFreq(m), 0.085, 1.25);
        }, 140 + idx * 42);
      });
    } else {
      // ✊ FIST: Swirling vacuum build -> crisp triumphant golden tree ignition chord!
      const riser = this.ctx.createOscillator();
      const riserGain = this.ctx.createGain();
      riser.type = 'triangle';
      riser.frequency.setValueAtTime(180, now);
      riser.frequency.exponentialRampToValueAtTime(620, now + 0.62);
      riserGain.gain.setValueAtTime(0.0001, now);
      riserGain.gain.exponentialRampToValueAtTime(0.075, now + 0.58);
      riserGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.72);
      riser.connect(riserGain);
      riserGain.connect(this.ctx.destination);
      riser.start(now);
      riser.stop(now + 0.75);

      // Lock-in golden ignition hit at 640ms
      const notes = [60, 64, 67, 72, 76, 79, 84];
      notes.forEach((m, idx) => {
        setTimeout(() => {
          this._playMusicBoxTone(midiToFreq(m), 0.09, 1.35);
        }, 620 + idx * 45);
      });
    }
  }

  playFireworkSparkle() {
    this._ensureContext();
    const now = this.ctx.currentTime;

    const boom = this.ctx.createOscillator();
    const boomGain = this.ctx.createGain();
    boom.type = 'sine';
    boom.frequency.setValueAtTime(128, now);
    boom.frequency.exponentialRampToValueAtTime(38, now + 0.42);
    boomGain.gain.setValueAtTime(0.16, now);
    boomGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.45);
    boom.connect(boomGain);
    boomGain.connect(this.ctx.destination);
    boom.start(now);
    boom.stop(now + 0.48);

    [86, 91, 95, 98].forEach((m, i) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(m), 0.05, 0.65);
      }, 140 + i * 70);
    });
  }

  playSleighBells() {
    this._ensureContext();
    const pattern = [
      [88, 0], [93, 20], [88, 130], [93, 150], [88, 260], [93, 280],
      [91, 460], [95, 480], [91, 590], [95, 610], [98, 760],
    ];
    pattern.forEach(([midi, delay]) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(midi), 0.062, 0.45);
      }, delay);
    });
  }

  playThemeShift() {
    this._ensureContext();
    [72, 76, 79, 84, 88].forEach((m, i) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(m), 0.065, 1.0);
      }, i * 55);
    });
  }

  playBlessingFanfare() {
    this._ensureContext();
    [67, 71, 74, 79, 83, 86, 91].forEach((m, i) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(m), 0.072, 1.15);
      }, i * 75);
    });
  }
}
