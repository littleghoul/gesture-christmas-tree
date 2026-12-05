// Procedural Web Audio Christmas Music Box & Gesture SFX Engine
// Zero external audio dependencies — plays smoothly on any browser after user gesture.

const MELODY = [
  // "We Wish You a Merry Christmas" music-box celesta sequence (MIDI, beats)
  [62, 1], [67, 1], [67, 0.5], [69, 0.5], [67, 0.5], [66, 0.5],
  [64, 1], [64, 1], [64, 1], [69, 1], [69, 0.5], [71, 0.5], [69, 0.5], [67, 0.5],
  [66, 1], [62, 1], [62, 1], [71, 1], [71, 0.5], [72, 0.5], [71, 0.5], [69, 0.5],
  [67, 1], [64, 1], [62, 0.5], [62, 0.5], [64, 1], [69, 1], [66, 1], [67, 2],
  // Sparkling gentle arpeggio bridge
  [74, 1], [71, 1], [67, 1], [69, 1], [71, 1], [74, 1], [79, 2],
];

function midiToFreq(midi) {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export class SoundEngine {
  constructor() {
    this.ctx = null;
    this.musicPlaying = false;
    this.stepIndex = 0;
    this.timerId = null;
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

  toggleMusic() {
    this._ensureContext();
    if (this.musicPlaying) {
      this.musicPlaying = false;
      clearTimeout(this.timerId);
      return false;
    }
    this.musicPlaying = true;
    this._scheduleNextNote();
    return true;
  }

  _scheduleNextNote() {
    if (!this.musicPlaying) return;
    const [midi, beats] = MELODY[this.stepIndex % MELODY.length];
    this.stepIndex++;

    this._playMusicBoxTone(midiToFreq(midi), 0.11, 1.35);
    // Soft lower harmony every 4th step
    if (this.stepIndex % 4 === 1) {
      this._playMusicBoxTone(midiToFreq(midi - 12), 0.055, 1.8);
    }

    const ms = beats * 430;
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
    const notes = opening ? [67, 71, 74, 79, 83] : [79, 74, 71, 67, 62];
    notes.forEach((m, idx) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(m), 0.075, 0.95);
      }, idx * 65);
    });
  }

  playFireworkSparkle() {
    this._ensureContext();
    const now = this.ctx.currentTime;

    // Gentle magical chime + warm soft boom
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

    // High crystalline sparkles
    [86, 91, 95, 98].forEach((m, i) => {
      setTimeout(() => {
        this._playMusicBoxTone(midiToFreq(m), 0.05, 0.65);
      }, 140 + i * 70);
    });
  }

  playSleighBells() {
    this._ensureContext();
    // Crisp crystalline jingle bells rhythm ("Jingle bells, jingle bells!")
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
