"use strict";
// Every sound is made here in code. Each one is a function of a small set of
// tools, so it can be played live or checked without speakers.

// from and to are pitches in hertz, at and long are in seconds.
// speed: slower than 1 is longer and deeper too.
function soundTools(audio, out, start, speed = 1) {
  const deep = speed ** 0.5;
  const shape = (at, long, volume, attack = 0.005) => {
    const gain = audio.createGain();
    gain.gain.setValueAtTime(0.0001, start + at);
    gain.gain.exponentialRampToValueAtTime(volume, start + at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + at + long);
    gain.connect(out);
    return gain;
  };
  return {
    tone(type, from, to, at, long, volume = 0.2, attack = 0.005) {
      [from, to, at, long, attack] = [from * deep, to * deep, at / speed, long / speed, attack / speed];
      const wave = audio.createOscillator();
      wave.type = type;
      wave.frequency.setValueAtTime(from, start + at);
      wave.frequency.exponentialRampToValueAtTime(to, start + at + long);
      wave.connect(shape(at, long, volume, attack));
      wave.start(start + at);
      wave.stop(start + at + long);
    },
    // Hiss, muffled or thinned out by a filter
    noise(filter, from, to, at, long, volume = 0.2, attack = 0.005) {
      [from, to, at, long, attack] = [from * deep, to * deep, at / speed, long / speed, attack / speed];
      const length = Math.ceil(audio.sampleRate * long);
      const buffer = audio.createBuffer(1, length, audio.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < length; i++) data[i] = Math.random() * 2 - 1;
      const source = audio.createBufferSource();
      source.buffer = buffer;
      const pass = audio.createBiquadFilter();
      pass.type = filter;
      pass.frequency.setValueAtTime(from, start + at);
      pass.frequency.exponentialRampToValueAtTime(to, start + at + long);
      source.connect(pass);
      pass.connect(shape(at, long, volume, attack));
      source.start(start + at);
    },
  };
}

const tune = (tone, type, notes, each, volume) =>
  notes.forEach((note, i) => note && tone(type, note, note, i * each, each * 1.8, volume));

const SOUNDS = {
  // Footsteps, by what is underfoot. No two in a row are quite alike.
  stepGrass({ noise }) {
    noise("bandpass", 2600 + Math.random() * 900, 1500, 0, 0.13, 0.32, 0.04);
    noise("lowpass", 350, 180, 0.02, 0.07, 0.25);
  },
  stepDirt: ({ noise }) => noise("lowpass", 520 + Math.random() * 200, 180, 0, 0.09, 0.8),
  stepSand({ noise }) {
    noise("highpass", 3800 + Math.random() * 800, 5200, 0, 0.17, 0.1, 0.06);
    noise("bandpass", 900, 500, 0, 0.12, 0.18, 0.03);
  },
  stepSoil({ noise, tone }) {
    noise("lowpass", 420 + Math.random() * 80, 160, 0, 0.15, 0.7, 0.03);
    noise("bandpass", 650, 1100, 0.07, 0.08, 0.3, 0.03); // A squelch as the foot comes up
    tone("sine", 150, 70, 0, 0.1, 0.16, 0.02);
  },
  stepStone({ noise, tone }) {
    noise("bandpass", 1700 + Math.random() * 400, 1100, 0, 0.04, 0.8);
    tone("triangle", 240, 130, 0, 0.05, 0.1);
  },
  stepWood({ noise, tone }) {
    tone("triangle", 175 + Math.random() * 35, 95, 0, 0.11, 0.24);
    noise("bandpass", 700, 400, 0, 0.05, 0.25);
  },
  stepRock({ noise }) {
    for (const at of [0, 0.035, 0.08]) noise("bandpass", 1300 + Math.random() * 1500, 900, at, 0.04, 0.3);
  },
  stepTile({ noise, tone }) {
    noise("highpass", 3000, 2200, 0, 0.025, 0.25);
    tone("sine", 900 + Math.random() * 120, 700, 0, 0.05, 0.09);
    tone("sine", 900, 700, 0.09, 0.05, 0.025); // A little echo
  },
  // Activities
  woodcutting({ noise, tone }) {
    noise("bandpass", 1400, 500, 0, 0.09, 0.5);
    tone("triangle", 190, 90, 0, 0.12, 0.3);
  },
  mining({ tone, noise }) {
    tone("square", 1700, 1500, 0, 0.06, 0.08);
    tone("triangle", 2600, 2400, 0, 0.16, 0.12);
    noise("highpass", 3000, 2000, 0, 0.05, 0.2);
  },
  smithing({ tone }) {
    tone("triangle", 1250, 1230, 0, 0.45, 0.2);
    tone("sine", 3130, 3100, 0, 0.3, 0.1);
    tone("square", 420, 200, 0, 0.05, 0.12);
  },
  heat: ({ noise }) => noise("lowpass", 300, 1400, 0, 0.3, 0.3, 0.12),
  fishing({ noise, tone }) {
    noise("bandpass", 700, 2200, 0, 0.25, 0.3);
    tone("sine", 500, 1100, 0.05, 0.12, 0.12);
  },
  cooking: ({ noise }) => noise("highpass", 3500, 5500, 0, 0.35, 0.16, 0.03),
  prayer: ({ tone }) => [523, 784].forEach((note, i) => tone("sine", note, note, i * 0.07, 0.4, 0.14)),
  agility: ({ tone }) => tone("sine", 260, 620, 0, 0.16, 0.22),
  firemaking({ noise }) {
    noise("lowpass", 400, 1800, 0, 0.35, 0.35, 0.08);
    noise("highpass", 4000, 3000, 0.1, 0.05, 0.12);
  },
  pool({ tone, noise }) {
    noise("lowpass", 900, 300, 0, 0.35, 0.25);
    [392, 523, 659, 784].forEach((note, i) => tone("sine", note, note * 1.02, 0.08 + i * 0.09, 0.28, 0.15));
  },
  herbs: ({ noise }) => noise("highpass", 2500, 4500, 0, 0.12, 0.2, 0.03),
  potion: ({ tone }) => [0, 0.08, 0.15].forEach((at, i) => tone("sine", 320 + i * 130, 620 + i * 160, at, 0.09, 0.18)),
  attack({ noise, tone }) {
    noise("bandpass", 2600, 900, 0, 0.1, 0.35);
    tone("triangle", 1900, 1700, 0.07, 0.14, 0.12);
  },
  strength({ noise, tone }) {
    tone("triangle", 120, 40, 0, 0.35, 0.5);
    noise("lowpass", 1600, 200, 0.02, 0.4, 0.5);
    for (const at of [0.16, 0.25, 0.31]) noise("bandpass", 900, 500, at, 0.06, 0.3);
  },
  // A blow landing on a shield, and one being shown
  defence({ noise, tone }) {
    noise("bandpass", 900, 400, 0, 0.08, 0.5);
    tone("triangle", 620, 560, 0, 0.22, 0.2);
  },
  swing: ({ noise }) => noise("bandpass", 600, 2400, 0, 0.18, 0.4, 0.06),
  hitpoints({ noise, tone }) {
    for (const at of [0, 0.12]) noise("bandpass", 1300, 700, at, 0.07, 0.4);
    tone("sine", 440, 660, 0.2, 0.2, 0.14);
  },
  ranged({ tone, noise }) {
    tone("sawtooth", 240, 120, 0, 0.12, 0.14);
    noise("highpass", 2500, 5000, 0.03, 0.15, 0.14);
    tone("triangle", 210, 110, 0.2, 0.1, 0.4);
  },
  magic({ tone }) {
    [660, 880, 1320].forEach((note, i) => tone("sine", note, note * 1.25, i * 0.05, 0.25, 0.1));
  },
  runecraft({ tone, noise }) {
    tone("sine", 196, 392, 0, 0.5, 0.2, 0.08);
    tone("sine", 587, 784, 0.1, 0.45, 0.12, 0.08);
    noise("highpass", 4000, 7000, 0.1, 0.4, 0.06, 0.1);
  },
  // A stone being turned over
  turn: ({ noise }) => noise("lowpass", 900, 400, 0, 0.1, 0.45, 0.02),
  construction({ noise, tone }) {
    for (const at of [0, 0.14]) {
      noise("bandpass", 1100, 500, at, 0.06, 0.45);
      tone("triangle", 330, 180, at, 0.08, 0.3);
    }
  },
  thieving({ tone, noise }) {
    noise("highpass", 3500, 2500, 0, 0.03, 0.3);
    tone("square", 1400, 1100, 0.03, 0.04, 0.07);
  },
  crafting: ({ noise }) => [0, 0.09].forEach((at) => noise("bandpass", 2400, 3600, at, 0.07, 0.25, 0.03)),
  fletching({ noise, tone }) {
    noise("bandpass", 1800, 3200, 0, 0.16, 0.3, 0.05);
    tone("triangle", 500, 420, 0.14, 0.06, 0.15);
  },
  slayer({ tone, noise }) {
    noise("highpass", 4000, 1200, 0, 0.12, 0.25);
    tone("sawtooth", 210, 60, 0.05, 0.4, 0.16);
  },
  hunter({ noise, tone }) {
    noise("lowpass", 1500, 300, 0, 0.09, 0.6);
    for (const at of [0.14, 0.24]) tone("sine", 1300, 1900, at, 0.08, 0.12);
  },
  rustle: ({ noise }) => noise("highpass", 2200, 3800, 0, 0.22, 0.14, 0.08),
  sailing({ noise }) {
    noise("lowpass", 400, 1200, 0, 0.3, 0.35, 0.12);
    noise("lowpass", 1100, 300, 0.28, 0.35, 0.3, 0.05);
  },
  crash({ noise, tone }) {
    noise("lowpass", 1400, 150, 0, 0.4, 0.7);
    tone("triangle", 110, 50, 0, 0.3, 0.4);
  },
  wrong: ({ tone }) => tone("sawtooth", 170, 110, 0, 0.22, 0.13),
  done: ({ tone }) => tune(tone, "triangle", [523, 659, 784, 1047], 0.09, 0.2),
  // Game events
  start: ({ tone }) => tune(tone, "triangle", [392, 392, 587, 784], 0.13, 0.2),
  startPker({ tone }) {
    tone("sawtooth", 98, 98, 0, 0.9, 0.12, 0.05);
    tone("sawtooth", 104, 104, 0.25, 0.9, 0.12, 0.05);
  },
  kill({ noise, tone }) {
    noise("highpass", 5000, 1500, 0, 0.12, 0.25);
    tone("triangle", 150, 45, 0.06, 0.3, 0.4);
  },
  claws({ noise, tone }) {
    // As the four of them land, in emotes.js
    for (const at of [0.14, 0.36, 0.7, 0.96]) {
      noise("bandpass", 1800, 4200, at, 0.12, 0.35);
      noise("lowpass", 900, 250, at + 0.05, 0.09, 0.45);
      tone("sawtooth", 420, 160, at + 0.03, 0.08, 0.05);
    }
  },
  dds({ noise, tone }) {
    // Down across, then back up
    for (const [at, from, to] of [[0.17, 4200, 1500], [0.55, 1700, 5200]]) {
      noise("bandpass", from, to, at, 0.18, 0.5, 0.06);
      noise("lowpass", 900, 250, at + 0.09, 0.08, 0.35);
    }
  },
  fang({ noise, tone }) {
    // A hiss as it is drawn back, the thrust, and a deep bite with a ring of gold
    noise("highpass", 5200, 2600, 0.08, 0.3, 0.1, 0.2);
    noise("bandpass", 1200, 5200, 0.4, 0.15, 0.55, 0.04);
    noise("lowpass", 1300, 120, 0.54, 0.24, 0.8);
    tone("sine", 190, 55, 0.54, 0.26, 0.5);
    for (const note of [1244, 1865]) tone("triangle", note, note * 0.985, 0.56, 0.4, 0.07);
  },
  godsword({ noise, tone }) {
    // Shwing, like a sword leaving its sheath. First the wind of the spin,
    noise("bandpass", 350, 1500, 0.05, 0.6, 0.4, 0.3);
    // then steel scraping along steel, faster and higher,
    for (let i = 0; i < 9; i++) noise("bandpass", 2600 + i * 650, 3400 + i * 750, 0.2 + i * 0.03, 0.055, 0.16 + i * 0.03, 0.008);
    noise("highpass", 3500, 9500, 0.2, 0.34, 0.2, 0.24);
    // and a short ring as it comes free. Those notes do not make a chord, as with real metal.
    for (const [note, volume] of [[2310, 0.05], [3470, 0.07], [5190, 0.06], [7240, 0.04], [9130, 0.02]]) {
      for (const off of [1, 1.006]) tone("sine", note * 0.94 * off, note * off, 0.44, 0.75, volume, 0.012);
    }
  },
  whip({ noise, tone }) {
    // The swing back, a sharp crack, and the coil shimmering up
    noise("bandpass", 500, 1600, 0.16, 0.3, 0.3, 0.15);
    noise("highpass", 2500, 7000, 0.53, 0.06, 0.9, 0.005);
    noise("bandpass", 1800, 600, 0.55, 0.12, 0.5);
    for (const [i, note] of [523, 659, 784].entries()) tone("sine", note, note * 1.5, 0.5 + i * 0.09, 0.4, 0.05, 0.1);
  },
  scimitar({ noise, tone }) {
    // One long, bright sweep
    noise("bandpass", 700, 4200, 0.36, 0.24, 0.6, 0.12);
    noise("lowpass", 1000, 250, 0.53, 0.12, 0.45);
    for (const note of [1960, 2930]) tone("sine", note, note * 0.98, 0.5, 0.4, 0.04);
  },
  scythe({ noise, tone }) {
    // A heavy swoosh, then the blade biting
    noise("bandpass", 300, 1900, 0.24, 0.3, 0.7, 0.18);
    noise("highpass", 5200, 2600, 0.4, 0.22, 0.25, 0.04);
    for (const at of [0.48, 0.53, 0.58]) noise("lowpass", 1100, 220, at, 0.1, 0.45);
    for (const note of [1630, 2470]) tone("sine", note, note * 0.99, 0.46, 0.4, 0.03);
  },
  shadow({ noise, tone }) {
    // A hum that gathers, a launch, and a deep burst
    tone("sine", 90, 260, 0.05, 0.5, 0.3, 0.35);
    tone("triangle", 180, 524, 0.05, 0.5, 0.1, 0.35);
    noise("bandpass", 500, 1800, 0.48, 0.42, 0.35, 0.05);
    tone("sine", 520, 200, 0.5, 0.4, 0.12);
    noise("lowpass", 1300, 90, 0.91, 0.6, 0.9);
    tone("sine", 150, 45, 0.91, 0.55, 0.4);
    for (const note of [622, 932]) tone("sine", note, note, 0.93, 0.6, 0.05);
  },
  twistedbow({ noise, tone }) {
    // The creak of the draw, the string, the arrow, and the thud
    for (let i = 0; i < 6; i++) tone("sawtooth", 150 + i * 22, 165 + i * 22, 0.16 + i * 0.045, 0.035, 0.035);
    tone("triangle", 330, 150, 0.5, 0.25, 0.35);
    tone("sine", 660, 300, 0.5, 0.12, 0.12);
    noise("bandpass", 2600, 5200, 0.51, 0.24, 0.35, 0.03);
    noise("lowpass", 900, 150, 0.74, 0.16, 0.7);
  },
  darkbow({ noise, tone }) {
    // A long, low creak, then two dragons roaring away, and each of them landing
    for (let i = 0; i < 8; i++) tone("sawtooth", 90 + i * 14, 98 + i * 14, 0.12 + i * 0.05, 0.045, 0.04);
    tone("triangle", 210, 80, 0.55, 0.3, 0.4);
    tone("sawtooth", 120, 62, 0.56, 0.4, 0.14, 0.05);
    noise("bandpass", 420, 1300, 0.55, 0.4, 0.5, 0.08);
    for (const at of [0.82, 0.96]) noise("lowpass", 1100, 100, at, 0.3, 0.75), tone("sine", 130, 45, at, 0.28, 0.4);
  },
  shortbow({ noise, tone }) {
    // Two quick snaps of the string, a glitter over them, and two hits
    for (const [shot, hit] of [[0.22, 0.46], [0.48, 0.72]]) {
      tone("triangle", 520, 230, shot, 0.14, 0.32);
      noise("bandpass", 3200, 6200, shot + 0.01, 0.18, 0.32, 0.02);
      noise("lowpass", 1200, 220, hit, 0.1, 0.6);
    }
    for (const [i, note] of [1760, 2217, 2637, 3136].entries()) tone("sine", note, note * 1.01, 0.05 + i * 0.09, 0.2, 0.045);
  },
  loose({ noise, tone }) {
    for (let i = 0; i < 4; i++) tone("sawtooth", 110 + i * 18, 120 + i * 18, 0.16 + i * 0.06, 0.04, 0.03);
    tone("triangle", 260, 110, 0.5, 0.22, 0.3);
    noise("bandpass", 2000, 4200, 0.51, 0.22, 0.28, 0.03);
    noise("lowpass", 900, 150, 0.77, 0.13, 0.65);
  },
  nip({ noise, tone }) {
    tone("triangle", 480, 220, 0.29, 0.14, 0.28);
    noise("bandpass", 3000, 5600, 0.3, 0.17, 0.26, 0.02);
    noise("lowpass", 1100, 220, 0.5, 0.09, 0.5);
  },
  bowfa({ noise, tone }) {
    // Light drawn tight, let go, and glass breaking
    for (let i = 0; i < 5; i++) tone("sine", 700 + i * 110, 760 + i * 110, 0.16 + i * 0.05, 0.1, 0.05);
    tone("triangle", 520, 240, 0.5, 0.25, 0.3);
    noise("bandpass", 3600, 7000, 0.51, 0.24, 0.3, 0.02);
    for (const [pitch, at] of [[2093, 0.74], [2637, 0.77], [3136, 0.81], [2349, 0.86]]) tone("sine", pitch, pitch * 0.97, at, 0.22, 0.12);
    noise("highpass", 4500, 7500, 0.74, 0.16, 0.25);
  },
  // The Hunllef: its attacks, crystals out of the ground, and a tornado setting off
  hunllef({ noise, tone }) {
    tone("sawtooth", 130, 70, 0, 0.6, 0.16);
    noise("bandpass", 500, 1400, 0.05, 0.6, 0.25, 0.2);
    for (const [pitch, at] of [[784, 0.2], [988, 0.4], [1319, 0.6]]) tone("triangle", pitch, pitch * 1.02, at, 0.5, 0.12);
  },
  crystals({ noise, tone }) {
    noise("lowpass", 700, 120, 0, 0.35, 0.7);
    for (const [pitch, at] of [[1568, 0], [2093, 0.04], [2794, 0.09], [1865, 0.15], [3322, 0.2]]) tone("sine", pitch, pitch * 0.96, at, 0.3, 0.14);
    noise("highpass", 4000, 7000, 0.02, 0.3, 0.3);
  },
  tornado({ noise }) {
    noise("bandpass", 300, 1100, 0, 0.9, 0.5, 0.35);
    noise("bandpass", 1100, 350, 0.8, 0.9, 0.45, 0.1);
  },
  blowpipe({ noise, tone }) {
    // A breath in, a sharp puff, and the prick of the dart
    noise("highpass", 1500, 3000, 0.12, 0.24, 0.08, 0.15);
    noise("bandpass", 1500, 500, 0.4, 0.13, 0.9, 0.01);
    tone("sine", 480, 190, 0.4, 0.1, 0.25);
    noise("highpass", 3500, 1500, 0.6, 0.08, 0.3);
  },
  trident({ noise, tone }) {
    // Power gathering, a watery launch, and a bubbling burst
    tone("sine", 180, 420, 0.08, 0.36, 0.2, 0.25);
    noise("bandpass", 500, 1700, 0.42, 0.34, 0.45, 0.04);
    tone("triangle", 620, 260, 0.43, 0.3, 0.18);
    noise("lowpass", 1500, 200, 0.79, 0.4, 0.7);
    for (let i = 0; i < 4; i++) tone("sine", 260 + i * 90, 420 + i * 90, 0.8 + i * 0.06, 0.08, 0.14);
  },
  voidwaker({ noise, tone }) {
    tone("sawtooth", 90, 420, 0, 0.6, 0.08, 0.3);
    noise("highpass", 6000, 1200, 0.62, 0.18, 0.4);
    noise("lowpass", 900, 80, 0.66, 0.7, 0.9);
    tone("sawtooth", 240, 40, 0.62, 0.5, 0.18);
  },
  barrage({ noise, tone }) {
    noise("highpass", 2500, 7000, 0, 0.35, 0.16);
    for (const [i, note] of [1568, 2093, 2637, 3136].entries()) tone("triangle", note, note * 0.97, 0.12 + i * 0.05, 0.3, 0.09);
    noise("bandpass", 900, 250, 0.3, 0.25, 0.4);
  },
  splash({ noise }) {
    noise("highpass", 2500, 7000, 0, 0.25, 0.1);
    noise("lowpass", 1800, 300, 0.2, 0.35, 0.4);
  },
  death: ({ tone }) => tune(tone, "triangle", [392, 370, 349, 262], 0.2, 0.22),
  thud({ noise, tone }) {
    noise("bandpass", 380, 1100, 0.18, 0.2, 0.3, 0.1);
    tone("sine", 170, 55, 0.45, 0.22, 0.6);
    noise("lowpass", 1200, 200, 0.45, 0.14, 0.7);
  },
  bolt({ noise, tone }) {
    tone("square", 180, 90, 0.42, 0.06, 0.14);
    noise("bandpass", 2400, 900, 0.42, 0.12, 0.45);
    noise("lowpass", 1500, 300, 0.64, 0.09, 0.6);
  },
  maul({ noise, tone }) {
    // Two smashes, back to back
    for (const at of [0.26, 0.53]) {
      noise("bandpass", 500, 1900, at - 0.13, 0.13, 0.4, 0.08);
      tone("sine", 150, 38, at, 0.4, 0.9);
      noise("lowpass", 1700, 150, at, 0.24, 0.85);
      for (let i = 0; i < 3; i++) noise("bandpass", 900 + i * 230, 500, at + 0.1 + i * 0.05, 0.04, 0.18); // Chips of stone
    }
  },
  warhammer({ noise, tone }) {
    for (const at of [0.08, 0.27]) noise("bandpass", 350, 1300, at, 0.22, 0.35, 0.1);
    tone("sine", 150, 40, 0.62, 0.5, 0.8);
    noise("lowpass", 2200, 200, 0.62, 0.25, 0.8);
    // Plate armour giving way
    for (const [i, pitch] of [1180, 1730, 2390, 1460, 2050].entries()) tone("triangle", pitch, pitch * 0.94, 0.64 + i * 0.06, 0.3, 0.12);
    noise("highpass", 4200, 6800, 0.64, 0.3, 0.2);
  },
  zaryte({ noise, tone }) {
    tone("sawtooth", 110, 480, 0.06, 0.42, 0.09, 0.3);
    tone("square", 210, 80, 0.48, 0.08, 0.18);
    noise("bandpass", 3000, 800, 0.48, 0.24, 0.5);
    tone("sine", 620, 90, 0.72, 0.5, 0.45);
    noise("lowpass", 2600, 200, 0.72, 0.3, 0.6);
  },
  dinhs({ noise, tone }) {
    noise("lowpass", 260, 520, 0.08, 0.3, 0.5, 0.2); // Stone scraping as it goes up
    tone("sine", 110, 28, 0.55, 1, 0.95);
    noise("lowpass", 900, 70, 0.55, 0.7, 0.9);
    for (const pitch of [196, 293, 415]) tone("sine", pitch, pitch * 0.98, 0.57, 0.9, 0.12);
  },
  // The one that ends a fight in the arena
  finalBlow({ tone, noise }) {
    tone("sine", 150, 34, 0, 1.3, 0.9);
    tone("triangle", 90, 40, 0, 0.5, 0.4);
    noise("lowpass", 900, 90, 0, 0.7, 0.7);
  },
  trapdoor({ tone, noise }) {
    tone("sawtooth", 130, 210, 0, 0.25, 0.08, 0.05);
    noise("lowpass", 700, 150, 0.25, 0.15, 0.6);
  },
  bell({ tone }) {
    for (const at of [0, 0.55]) {
      tone("sine", 880, 875, at, 1, 0.22);
      tone("sine", 1760 * 1.2, 1760 * 1.19, at, 0.6, 0.1);
    }
  },
  report: ({ tone }) => tune(tone, "square", [440, 330, 440, 330], 0.15, 0.09),
  voting: ({ tone }) => tune(tone, "triangle", [587, 880], 0.14, 0.2),
  vote({ noise, tone }) {
    noise("lowpass", 1200, 300, 0, 0.06, 0.4);
    tone("sine", 700, 700, 0.02, 0.09, 0.12);
  },
  hurry: ({ tone }) => tone("square", 990, 990, 0, 0.05, 0.05),
  // Sabotage
  lights({ tone, noise }) {
    tone("sawtooth", 420, 40, 0, 1, 0.13);
    noise("lowpass", 900, 80, 0, 0.9, 0.3);
  },
  roar({ tone, noise }) {
    noise("lowpass", 250, 700, 0, 1.3, 0.9, 0.25);
    tone("sawtooth", 95, 48, 0, 1.3, 0.25, 0.2);
    tone("sawtooth", 70, 41, 0, 1.3, 0.2, 0.2);
  },
  flames({ noise }) {
    noise("lowpass", 500, 2400, 0, 0.9, 0.7, 0.1);
    noise("bandpass", 1500, 800, 0.05, 0.8, 0.25, 0.1);
  },
  // Jad drawing breath, rearing up, and either of them landing on someone
  jadMagic({ noise, tone }) {
    tone("sawtooth", 70, 190, 0, 1.2, 0.16, 0.5);
    noise("bandpass", 400, 2600, 0.1, 1.2, 0.3, 0.7);
  },
  jadRanged({ noise, tone }) {
    tone("square", 120, 60, 0, 0.35, 0.1, 0.02);
    tone("square", 120, 55, 0.4, 0.35, 0.1, 0.02);
    noise("lowpass", 300, 60, 1.8, 0.5, 1);
    tone("sine", 80, 30, 1.8, 0.5, 0.5);
  },
  jadBlocked({ tone }) {
    tone("sine", 880, 880, 0, 0.25, 0.12);
    tone("sine", 1318, 1318, 0.05, 0.3, 0.09);
  },
  jadHit({ noise, tone }) {
    noise("lowpass", 1400, 200, 0, 0.3, 0.7);
    tone("triangle", 160, 50, 0, 0.3, 0.4);
  },
  // Zulrah hissing as it spits, and going under or coming up
  spit({ noise, tone }) {
    noise("highpass", 3200, 6000, 0, 0.7, 0.22, 0.25);
    noise("bandpass", 1800, 500, 1.1, 0.25, 0.5, 0.02);
    tone("sawtooth", 220, 90, 1.1, 0.2, 0.07);
  },
  dive({ noise, tone }) {
    noise("lowpass", 1500, 250, 0, 0.7, 0.8, 0.05);
    noise("bandpass", 700, 1800, 0.25, 0.6, 0.3, 0.1);
    tone("sine", 160, 50, 0, 0.5, 0.25);
  },
  // The Barrows
  // Unrolling a clue scroll, and a casket opening
  scroll: ({ noise }) => [0, 0.09, 0.2].forEach((at) => noise("highpass", 2500, 5200, at, 0.12, 0.25, 0.02)),
  casket({ tone }) {
    [[523, 0], [523, 0.12], [523, 0.24], [698, 0.36], [880, 0.56], [1047, 0.76]].forEach(([pitch, at], i) => tone("triangle", pitch, pitch, at, i === 5 ? 0.6 : 0.2, 0.3));
  },
  dig({ noise, tone }) {
    for (const at of [0, 0.28]) {
      noise("bandpass", 900, 2200, at, 0.12, 0.4, 0.02);
      noise("lowpass", 500, 160, at + 0.1, 0.16, 0.8, 0.02);
    }
    tone("sine", 220, 60, 0.5, 0.45, 0.3); // And down you go.
    noise("lowpass", 900, 120, 0.8, 0.25, 0.8);
  },
  climb({ noise }) {
    for (let i = 0; i < 4; i++) noise("bandpass", 1500 + i * 130, 1000, i * 0.13, 0.05, 0.55);
  },
  coffin({ noise, tone }) {
    noise("bandpass", 260, 420, 0, 0.7, 0.9, 0.15);
    noise("lowpass", 700, 100, 0.65, 0.3, 0.9);
    tone("sawtooth", 92, 61, 0.3, 0.9, 0.09, 0.3); // He groans.
  },
  tunnel({ noise, tone }) {
    noise("bandpass", 260, 420, 0, 0.6, 0.8, 0.15);
    [196, 233, 294, 392].forEach((note, i) => tone("sine", note, note, 0.4 + i * 0.16, 0.6, 0.13));
  },
  // A bolt drawn back, and heavy wood on stone
  doorOpens({ noise, tone }) {
    tone("square", 320, 180, 0, 0.06, 0.08);
    noise("bandpass", 900, 500, 0.08, 0.07, 0.25);
    noise("lowpass", 420, 160, 0.16, 0.6, 0.4, 0.08);
    tone("sawtooth", 95, 60, 0.18, 0.5, 0.05, 0.1);
  },
  brotherDown({ noise, tone }) {
    tone("sawtooth", 300, 45, 0, 0.8, 0.12, 0.05);
    noise("bandpass", 1800, 250, 0, 0.8, 0.3, 0.05);
    [392, 523].forEach((note, i) => tone("triangle", note, note, 0.5 + i * 0.12, 0.3, 0.14));
  },
  raceWon({ tone, noise }) {
    noise("bandpass", 260, 520, 0, 0.6, 0.8, 0.15); // The lid
    tune(tone, "triangle", [0, 0, 0, 392, 392, 523, 0, 659, 587, 659, 784, 0, 1047], 0.15, 0.2);
    tune(tone, "sine", [0, 0, 0, 196, 196, 262, 0, 330, 294, 330, 392, 0, 523], 0.15, 0.16);
    for (let i = 0; i < 24; i++) tone("sine", 2100 + (i % 4) * 260, 2000 + (i % 4) * 260, 0.9 + i * 0.12, 0.12, 0.04);
  },
  slain(tools) {
    SOUNDS.roar(tools);
    tools.tone("triangle", 90, 35, 0.9, 0.5, 0.5);
    tools.noise("lowpass", 700, 120, 0.9, 0.6, 0.7);
  },
  teleblock({ tone, noise }) {
    tone("sawtooth", 180, 900, 0, 0.18, 0.09, 0.03);
    tone("sine", 1200, 240, 0.16, 0.5, 0.16);
    noise("bandpass", 3000, 600, 0.12, 0.4, 0.12, 0.05);
  },
  // The weather, as it comes, and then while it is here
  fogRolls({ tone, noise }) {
    for (const at of [0, 1.3]) {
      tone("sawtooth", 98, 92, at, 1, 0.07, 0.2); // A horn, far away
      tone("sine", 196, 184, at, 1, 0.12, 0.2);
    }
    noise("lowpass", 300, 500, 0, 2.4, 0.2, 0.8);
  },
  thunder({ noise }) {
    noise("lowpass", 900, 120, 0, 0.5, 0.8, 0.01);
    noise("lowpass", 260, 60, 0.15, 2.2, 0.9, 0.15);
  },
  strike({ noise }) {
    noise("highpass", 1800, 700, 0, 0.18, 0.3, 0.005); // The crack, and then the roll of it
    noise("lowpass", 1400, 90, 0.1, 1.1, 0.9, 0.01);
    noise("lowpass", 240, 60, 0.5, 2.6, 0.8, 0.3);
  },
  owl({ tone }) {
    for (const [at, long] of [[0, 0.22], [0.34, 0.14], [0.54, 0.5]]) tone("sine", 410, 370, at, long, 0.2, 0.05);
  },
  rain: ({ noise }) => noise("bandpass", 2800, 2600, 0, 2.2, 0.16, 0.7),
  rainOnRoof: ({ noise }) => noise("lowpass", 520, 480, 0, 2.2, 0.22, 0.7),
  wind: ({ noise }) => noise("bandpass", 260 + Math.random() * 120, 420, 0, 3, 0.22, 1.2),
  crickets({ tone }) {
    for (let i = 0; i < 6; i++) tone("sine", 4300, 4200, i * 0.07 + (i > 2 ? 0.3 : 0), 0.05, 0.03);
  },
  alarm: ({ tone }) => tune(tone, "square", [620, 465], 0.18, 0.05),
  safe: ({ tone }) => tune(tone, "sine", [440, 554, 659], 0.12, 0.2),
  // Scenes, timed to match the drawings
  fire(tools) {
    SOUNDS.roar(tools);
    tools.noise("lowpass", 500, 2200, 1.2, 1.9, 0.9, 0.2);
    tools.noise("bandpass", 1500, 900, 1.3, 1.7, 0.3, 0.2);
    tools.noise("highpass", 3500, 5000, 3.1, 1.2, 0.08, 0.1);
  },
  victory({ tone, noise }) {
    tune(tone, "triangle", [523, 523, 523, 659, 0, 587, 659, 784, 0, 784, 880, 1047], 0.15, 0.2);
    tune(tone, "sine", [262, 0, 0, 330, 0, 294, 330, 392, 0, 392, 440, 523], 0.15, 0.16);
    for (let i = 0; i < 12; i++) {
      noise("lowpass", 1800, 200, 0.7 + i * 0.5, 0.35, 0.22); // One pop for each firework
    }
  },
  emote({ tone }) {
    tone("triangle", 520, 700, 0, 0.09, 0.12);
    tone("triangle", 700, 880, 0.08, 0.1, 0.1);
  },
  energy({ tone, noise }) {
    // The tab cracks, it fizzes, then four gulps, a crunch and a gasp, as ENERGY in emotes.js has them
    noise("highpass", 2600, 1800, 0.9, 0.04, 0.5);
    tone("square", 1500, 500, 0.9, 0.04, 0.12);
    noise("highpass", 6500, 3500, 0.95, 0.6, 0.16);
    for (let i = 0; i < 4; i++) {
      tone("sine", 170, 330, 1.95 + i * 0.5, 0.12, 0.3, 0.02);
      noise("lowpass", 500, 250, 2.05 + i * 0.5, 0.1, 0.2);
    }
    tone("sine", 160, 60, 4.3, 0.12, 0.4);
    for (let i = 0; i < 5; i++) noise("bandpass", 3200 - i * 350, 1400, 4.3 + i * 0.035, 0.05, 0.5 - i * 0.07);
    noise("bandpass", 1500, 700, 4.95, 0.6, 0.22, 0.08);
  },
  clap({ noise }) {
    for (let i = 0; i < 8; i++) noise("bandpass", 1500 + (i % 3) * 250, 1200, i * 0.24, 0.05, 0.22);
  },
  visitor({ tone }) {
    [392, 523, 659, 523, 784].forEach((note, i) => tone("triangle", note, note, i * 0.08, 0.14, 0.16));
  },
  capeEmote({ tone }) {
    [523, 659, 784, 1047].forEach((note, i) => tone("triangle", note, note, i * 0.09, 0.3, 0.14));
    for (let i = 0; i < 6; i++) tone("sine", 1500 + i * 220, 1500 + i * 220, 0.4 + i * 0.07, 0.2, 0.04);
  },
  pkVictory({ tone, noise }) {
    // A grim march over drums, then the graves come up
    tune(tone, "sawtooth", [147, 147, 0, 147, 175, 0, 165, 147, 0, 131, 139, 147, 0, 220, 208, 147], 0.2, 0.1);
    tune(tone, "triangle", [73, 0, 0, 73, 87, 0, 82, 73, 0, 65, 69, 73, 0, 110, 104, 73], 0.2, 0.3);
    for (let i = 0; i < 9; i++) {
      tone("sine", 95, 42, i * 0.4, 0.22, 0.4);
      noise("lowpass", 500, 150, 0.5 + i * 0.18, 0.12, 0.3); // One thud for each grave
    }
    for (let i = 0; i < 10; i++) tone("sine", 2100 + (i % 4) * 260, 2000 + (i % 4) * 260, 3.4 + i * 0.13, 0.12, 0.04); // Loot
  },
};

// What each letter of the map's floor sounds like
const SURFACES = {
  Grass: "glij3",
  Dirt: "pz",
  Sand: "af",
  Soil: "ev",
  Stone: "bqwsrtu1",
  Wood: "dk",
  Rock: "mx",
  Tile: "chyn2",
};
function stepSound(map, [x, y]) {
  if ("xyzuvw".includes(map.objects[y][x])) return "stepWood"; // A trapdoor
  const surface = Object.keys(SURFACES).find((name) => SURFACES[name].includes(map.floor[y][x]));
  return surface && "step" + surface; // Ghosts also cross water, without a sound.
}

// How many tiles away each of these can be heard. The rest are not from a
// place on the map, or are alarms that everyone has to hear.
const REACH = { step: 8, emote: 10, energy: 10, clap: 12, capeEmote: 12, kill: 13, barrage: 13, breath: 14, blow: 8, repair: 16, teleblock: 16 };
// How loud something is from where you are: full beside you, fading to nothing
function nearness(name, [x, y], me) {
  if (!me) return 0;
  const far = Math.hypot(x - me.x, y - me.y);
  return Math.max(0, Math.min(1, 1 - (far - 1) / (REACH[name] - 1))) ** 1.5;
}

const sound = {
  audio: null,
  playing: null, // The scene being played, so that skipping it stops the sound
  on: localStorage.getItem("sound") !== "off",
  level: Math.min(100, Math.max(5, Number(localStorage.getItem("volume")) || 100)), // Percent
  master: null, // Everything plays through this, so the volume can change midway
  // Browsers only allow sound after a click or a key.
  wake() {
    if (!this.on) return;
    if (!this.audio) {
      this.audio = new AudioContext();
      this.master = this.audio.createGain();
      this.master.gain.value = this.loudness();
      this.master.connect(this.audio.destination);
    }
    if (this.audio.state === "suspended") this.audio.resume();
  },
  play(name, volume = 1, speed = 1) {
    if (!this.on || volume <= 0 || this.audio?.state !== "running") return null;
    const out = this.audio.createGain();
    out.gain.value = volume * 0.7;
    out.connect(this.master);
    SOUNDS[name](soundTools(this.audio, out, this.audio.currentTime + 0.01, speed));
    return out;
  },
  scene(name) {
    this.hush();
    this.playing = this.play(name);
  },
  hush() {
    this.playing?.disconnect();
    this.playing = null;
  },
  // Squared, as ears hear it, so that halfway sounds about half as loud
  loudness() {
    return (this.level / 100) ** 2;
  },
  // All the way down is the same as turning it off.
  setLevel(level) {
    if (level > 0) {
      this.level = level;
      localStorage.setItem("volume", level);
      if (this.master) this.master.gain.value = this.loudness();
    }
    if (this.on !== level > 0) this.toggle();
  },
  toggle() {
    this.on = !this.on;
    localStorage.setItem("sound", this.on ? "on" : "off");
    if (this.on) this.wake();
    else {
      this.audio?.close();
      this.audio = this.master = this.playing = null;
    }
  },
};
for (const event of ["pointerdown", "keydown"]) addEventListener(event, () => sound.wake());

// How far along a task is, in whatever it counts
const taskProgress = (t) =>
  t.kind === "cooking"
    ? t.fish.filter((f) => f === "taken").length
    : t.kind === "potion"
      ? t.made * 10 + t.added
      : (t.chopped ?? t.mined ?? t.caught ?? t.jumped ?? t.blocked ?? t.done ?? t.hits ?? t.picked);
const MISTAKES = ["broke", "wrong", "cold", "melted", "spoiled", "fell", "hit"]; // "hit" is good news for a smith

// The newer tasks count their right and wrong moves.
function drillSound(was, task) {
  if (task.bad > was.bad) return task.kind === "sailing" ? "crash" : "wrong";
  if (task.good > was.good) return task.kind;
  if (task.kind === "defence" && task.move && !was.move) return "swing";
  if (task.kind === "hunter" && task.swaps > was.swaps) return "rustle";
  if (task.kind === "runecraft" && task.stones.filter(Boolean).length > was.stones.filter(Boolean).length) return "turn";
  return null;
}

function taskSound(was, task) {
  if (task.good !== undefined) return drillSound(was, task);
  const change = taskProgress(task) - taskProgress(was);
  const slip = MISTAKES.includes(task.last) && !(task.kind === "smithing" && task.last === "hit");
  if (change > 0) return task.kind;
  if (change < 0 || (slip && was.last !== task.last)) return "wrong";
  if (task.kind === "cooking" && task.fish.some((f, i) => f === "burnt" && was.fish[i] !== "burnt")) return "wrong";
  if (task.kind === "smithing" && task.heat > was.heat) return "heat";
  if (task.kind === "fishing" && task.using && !was.using && task.using !== task.right) return "wrong";
  return null;
}

// Compares two states in a row, and says what should be heard, with how loud
// if it comes from somewhere on the map. It only knows what the server lets
// this player see, so sounds give nothing away.
// What your own race sounds like. Digging and climbing are heard in the lobby too.
function raceSounds(before, state, id) {
  if (!before.race) return [];
  const heard = [];
  const at = (s) => s.players.find((p) => p.id === id);
  const [from, to] = [at(before), at(state)];
  const [was, now] = [before.race.you, state.race.you];
  if (from && to && Math.abs(from.x - to.x) + Math.abs(from.y - to.y) > 8 && state.you.trapdoorWait <= before.you.trapdoorWait) heard.push(!was?.inside && now?.inside ? "tunnel" : to.y > from.y ? "dig" : "climb");
  if (!was || !now) return heard;
  const mine = (s) => s.race.foes.some((f) => f.id === id);
  if (mine(state) && !mine(before)) heard.push("coffin");
  if (was.puzzle && !now.puzzle && now.puzzles.length < was.puzzles.length) heard.push("doorOpens");
  if (was.puzzle && now.puzzle && now.puzzle.wrong > was.puzzle.wrong) heard.push("wrong");
  if (now.beaten.length > was.beaten.length) heard.push("brotherDown");
  for (const hit of now.hits) if (hit.on === "you" && !was.hits.some((h) => h.id === hit.id)) heard.push(hit.blocked ? "jadBlocked" : "jadHit");
  return heard;
}

// What a blow in the arena sounds like
const PLAIN_SOUNDS = { staff: "trident", maul: "thud", warhammer: "thud", dinhs: "thud", greataxe: "thud", hammers: "thud", flail: "thud", ahrimstaff: "trident", karilbow: "bolt", zaryte: "bolt", darkbow: "loose", shortbow: "nip" };
const blowSound = (weapon, special) => (weapon === "staff" ? "trident" : weapon in SPEC_HITS && (special || SAME_MOVE.includes(weapon)) ? weapon : (PLAIN_SOUNDS[weapon] ?? "attack"));

function soundsFor(before, state, id) {
  const heard = [];
  const { you, phase } = state;
  const was = before.you;
  const me = state.players.find((p) => p.id === id);
  const from = (name, reach, spots) => heard.push([name, Math.max(0, ...spots.map((spot) => nearness(reach, spot, me)))]);
  if (phase === "play" && before.phase === "lobby") heard.push(you.imposter ? "startPker" : "start");
  if (state.race && phase === before.phase) heard.push(...raceSounds(before, state, id));
  if (phase === "meeting" && before.phase === "play") heard.push(state.meeting.includes("bell") ? "bell" : "report");
  if (state.voting && !before.voting) heard.push("voting");
  if (phase === "meeting") {
    const votes = (s) => s.roster.filter((r) => r.voted).length;
    if (votes(state) > votes(before)) heard.push("vote");
    if (state.voting && !you.voted && you.alive && state.seconds <= 5 && state.seconds < before.seconds) heard.push("hurry");
  }
  if (phase === before.phase && (phase === "play" || phase === "lobby")) {
    const { boss } = state;
    if (boss && !before.boss) heard.push("roar");
    if (boss?.ending && !before.boss?.ending) heard.push(boss.ending === "slain" ? "slain" : "roar");
    if (boss?.breath?.ticks === 0) from({ fire: "flames", ice: "barrage", shock: "teleblock", tail: "crash", venom: "splash", crystal: "crystals" }[boss.breath.kind], "breath", [[boss.breath.x, boss.breath.y]]);
    const { attack } = boss ?? {};
    if (attack && before.boss?.attack?.id !== attack.id) from(boss.kind === "zulrah" ? "spit" : boss.kind === "hunllef" ? "hunllef" : attack.kind === "magic" ? "jadMagic" : "jadRanged", "breath", [[boss.x, boss.y]]);
    if (attack?.ticks === 0) {
      for (const blocked of [true, false]) {
        const at = attack.on.filter((o) => o.blocked === blocked).flatMap(({ id: who }) => [...state.players, ...state.bodies].filter((p) => p.id === who));
        if (at.length) from(blocked ? "jadBlocked" : "jadHit", "breath", at.map((p) => [p.x, p.y]));
      }
    }
    if (boss && before.boss && boss.under !== before.boss.under) from("dive", "breath", [[boss.x, boss.y]]);
    const stung = (boss?.hurts ?? []).filter((h) => !before.boss?.hurts.some((o) => o.id === h.id)).flatMap(({ on }) => [...state.players, ...state.bodies].filter((p) => p.id === on));
    const winds = (boss?.storms ?? []).filter(({ id: storm }) => !before.boss?.storms.some((o) => o.id === storm));
    if (winds.length) from("tornado", "breath", winds.map(({ x, y }) => [x, y]));
    if (stung.length) from("jadHit", "breath", stung.map((p) => [p.x, p.y]));
    const swung = state.arena ? [] : state.players.filter((p) => p.swung); // Those come with the hits.
    // Weapons with moves of their own sound like them too.
    const soundOf = ({ id: who }) => {
      const weapon = state.roster.find((r) => r.id === who)?.gear?.weapon;
      return weapon in SPEC_HITS ? weapon : (PLAIN_SOUNDS[weapon] ?? "attack");
    };
    for (const kind of new Set(swung.map(soundOf))) from(kind, "blow", swung.filter((p) => soundOf(p) === kind).map((p) => [p.x, p.y]));
  }
  if (before.phase === "play" && (phase === "play" || (phase === "over" && state.final.length))) {
    if (was.alive && !you.alive) heard.push("death");
    else {
      const fallen = state.bodies.filter((b) => before.players.some((p) => p.id === b.id && !p.ghost) && !before.bodies.some((o) => o.id === b.id));
      if (fallen.length) from("kill", "kill", fallen.map((b) => [b.x, b.y]));
    }
  }
  if (phase === "play" && before.phase === "play") {
    const [now, then] = [state.sabotage, before.sabotage];
    if (now && !then) heard.push(now.kind === "dragon" ? "roar" : "lights");
    else if (now && now.left.length < then.left.length) {
      const fixed = then.left.filter(([x, y]) => !now.left.some(([a, b]) => a === x && b === y));
      from(now.kind === "dragon" ? "smithing" : "firemaking", "repair", fixed);
    }
    else if (now?.kind === "dragon" && state.tick % 3 === 0) heard.push("alarm");
    if (then && !now) heard.push("safe");
    if (state.race?.caveIn && !before.race?.caveIn) heard.push("crash");
  }
  if (phase === before.phase) {
    for (const { id: cast, x, y, splash } of state.casts) {
      if (!before.casts.some((c) => c.id === cast)) from(splash ? "splash" : "barrage", "barrage", [[x, y]]);
    }
  }
  if (state.arena?.you && before.arena?.you && state.arena.you.sharks < before.arena.you.sharks) heard.push("pool");
  const struck = new Set(); // One blow can hit several people, and is still heard once.
  for (const { id: spec, by, target, kind: weapon, special, spot } of state.specs) {
    if (weapon === "staff" && special) continue; // The ice is heard instead.
    const kind = blowSound(weapon, special);
    const at = spot ? { x: spot[0], y: spot[1] } : state.players.find((p) => p.id === target);
    if (at && !struck.has(by) && !before.specs.some((s) => s.id === spec)) {
      struck.add(by);
      from(kind, "blow", [[at.x, at.y]]);
    }
  }
  if (phase === before.phase && you.trapdoorWait > was.trapdoorWait) heard.push("trapdoor");
  const parts = (y) => y.tasks.reduce((sum, t) => sum + t.done, 0);
  const forFun = state.chat.some((line) => !line.name && line.text.startsWith("Task finished"));
  if ((phase === before.phase && parts(you) > parts(was)) || forFun) heard.push("done");
  else if (you.task && was.task?.kind === you.task.kind) {
    const name = taskSound(was.task, you.task);
    if (name) heard.push(name);
  }
  if (phase === "play" && you.alive && was.clue && (you.clue ? you.clue.step > was.clue.step : phase === before.phase)) heard.push(you.clue ? "done" : "casket");
  else if (you.clue && !was.clue) heard.push("scroll");
  if (phase === before.phase && you.atPool && you.energy > was.energy + 5 && !was.visitor) heard.push("pool");
  if (state.weather && !before.weather && phase === before.phase && !state.sabotage) heard.push(WEATHER[state.weather.kind].comes);
  if (state.weather?.flash && !before.weather?.flash) heard.push("strike");
  if (state.teleblock && !before.teleblock) from("teleblock", "teleblock", state.teleblock.doors);
  if (you.visitor && !was.visitor) heard.push("visitor");
  else if (you.visitor && you.visitor.won !== was.visitor.won) heard.push(you.visitor.won ? "done" : "wrong");
  else if (was.visitor?.won === false && !you.visitor && phase === "play") heard.push("trapdoor");
  return heard;
}

function playSounds(before, state) {
  if (game.killCam && before.phase === "play") {
    // Everyone is right beside it, so to speak.
    const { kind, special } = state.specs.findLast((s) => s.target === game.lastKill.id) ?? {};
    return killCamSounds(blowSound(kind, special));
  }
  for (const heard of soundsFor(before, state, game.id)) sound.play(...[heard].flat());
  const me = state.players.find((p) => p.id === game.id);
  const walk = ({ steps }, volume) =>
    // Two steps in a tick when running
    steps.forEach((tile, i) => {
      const name = stepSound(game.map, tile);
      if (name) setTimeout(() => sound.play(name, volume), 300 * i);
    });
  if (me) walk(me, state.you.alive ? 1 : 0.4);
  const { weather } = state;
  if (weather && me) {
    const indoors = game.buildings.some((b) => within(b, me.x, me.y));
    const { stays, inside = stays, every } = WEATHER[weather.kind];
    if (state.tick % every === 0) sound.play(indoors ? inside : stays, indoors ? 0.5 : 0.9);
  }
  const muffled = weather?.kind === "rain" ? 0.3 : 1; // It drowns them out.
  // The nearest few of everyone else you can see, and quieter than your own
  state.players
    .filter((p) => p !== me && !p.ghost && p.steps.length)
    .map((p) => [p, 0.6 * muffled * nearness("step", [p.x, p.y], me)])
    .filter(([, volume]) => volume > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .forEach(([p, volume]) => walk(p, volume));
}
