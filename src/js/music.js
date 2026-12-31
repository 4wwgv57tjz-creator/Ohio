// Musikken: egne låter skrevet som noter og spilt med Web Audio (ingen lydfiler).
// Én låt per kapittel, to kamplåter (jorda og rommet) og én for sjefene. Alt er laget for dette spillet.
//
// Slik leses notene
//   akkorder  «1 4 5D b7»: trinn i skalaen, én per takt. D = dominant 7, M = stor 7, m = moll 7, o = dim, s = sus4, 5 = kvint, b foran = senket
//   melodi    «1_3. 5'_2,.»: takter skilles med |, og takten deles likt på tegnene i den. Tall = trinn, ' og , = oktav opp/ned,
//             # og b = halvtone opp/ned, _ = hold tonen, . = pause
//   arp       «0121»: nummer i akkorden fra bunnen, x = hele akkorden
//   bass      r = grunntone, 5 = kvint, 3 = ters, o = oktav, n = halvtone under neste grunntone (gjennomgang)
//   trommer   X = hardt, x = vanlig, o = svakt
import { audioGraph } from './audio.js';

const SCALES = {
  major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], lydian: [0, 2, 4, 6, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10], dorian: [0, 2, 3, 5, 7, 9, 10], phryg: [0, 1, 3, 5, 7, 8, 10], spanish: [0, 1, 4, 5, 7, 8, 10],
};
const QUAL = { M: [0, 4, 7, 11], m: [0, 3, 7, 10], D: [0, 4, 7, 10], o: [0, 3, 6, 9], s: [0, 5, 7], 5: [0, 7, 12] };

// ---------- instrumentene ----------
// w: bølge (p25/p12 = smal puls)   n: antall stemmer, det: hvor ustemte (cent)   a/d/s/r: anslag, fall, nivå, slipp
// cut: filter (Hz), env: hvor mye filteret åpner i anslaget, q: klang   vib: vibrato (cent)   send: ekko   v: volum
const INS = {
  fiddle: { w: 'sawtooth', a: 0.035, d: 0.2, s: 0.75, r: 0.09, cut: 2300, q: 0.8, vib: 14, send: 0.16, v: 0.13 },
  banjo: { w: 'p25', a: 0.002, d: 0.16, s: 0.001, r: 0.03, cut: 1500, env: 3600, q: 1.4, send: 0.08, v: 0.15 },
  guitar: { w: 'sawtooth', a: 0.003, d: 0.17, s: 0.001, r: 0.04, cut: 1300, env: 1900, q: 0.8, send: 0.05, v: 0.06 },
  nylon: { w: 'triangle', a: 0.003, d: 0.34, s: 0.05, r: 0.08, cut: 2600, env: 1600, q: 0.6, send: 0.14, v: 0.17 },
  crunch: { w: 'sawtooth', n: 2, det: 9, a: 0.004, d: 0.22, s: 0.5, r: 0.05, cut: 2100, q: 0.9, send: 0.04, v: 0.06 },
  square: { w: 'p25', a: 0.006, d: 0.2, s: 0.6, r: 0.07, cut: 3000, q: 0.7, vib: 10, send: 0.18, v: 0.1 },
  trumpet: { w: 'sawtooth', a: 0.025, d: 0.16, s: 0.7, r: 0.07, cut: 1700, env: 1400, q: 1.1, vib: 9, send: 0.15, v: 0.12 },
  flute: { w: 'triangle', a: 0.045, d: 0.2, s: 0.85, r: 0.12, cut: 3400, q: 0.5, vib: 16, send: 0.22, v: 0.2 },
  saw: { w: 'sawtooth', n: 2, det: 11, a: 0.012, d: 0.3, s: 0.65, r: 0.14, cut: 2500, env: 900, q: 1, vib: 7, send: 0.3, v: 0.085 },
  pluck: { w: 'sawtooth', a: 0.003, d: 0.15, s: 0.001, r: 0.05, cut: 900, env: 2600, q: 2.2, send: 0.24, v: 0.085 },
  bell: { w: 'sine', fm: 3.01, a: 0.003, d: 1.1, s: 0.001, r: 0.5, send: 0.42, v: 0.16 },
  glass: { w: 'triangle', a: 0.004, d: 0.5, s: 0.001, r: 0.2, send: 0.4, v: 0.11 },
  weird: { w: 'square', a: 0.02, d: 0.2, s: 0.7, r: 0.1, cut: 1500, env: 700, q: 6, vib: 26, glide: 0.07, send: 0.26, v: 0.085 },
  brass: { w: 'sawtooth', n: 2, det: 8, a: 0.03, d: 0.22, s: 0.72, r: 0.09, cut: 1500, env: 1700, q: 0.9, vib: 5, send: 0.12, v: 0.1 },
  strings: { w: 'sawtooth', a: 0.004, d: 0.1, s: 0.25, r: 0.04, cut: 1900, q: 0.8, send: 0.05, v: 0.075 },
  growl: { w: 'square', n: 2, det: 14, a: 0.004, d: 0.18, s: 0.45, r: 0.04, cut: 1900, q: 2, send: 0.06, v: 0.07 },
  pad: { w: 'sawtooth', n: 2, det: 13, a: 0.5, d: 0.6, s: 0.8, r: 0.7, cut: 850, q: 0.5, send: 0.2, v: 0.03 },
  choir: { w: 'triangle', n: 2, det: 10, a: 0.7, d: 0.6, s: 0.9, r: 0.9, cut: 1500, q: 0.5, vib: 6, send: 0.3, v: 0.055 },
  organ: { w: 'square', a: 0.01, d: 0.1, s: 0.8, r: 0.04, cut: 1500, q: 0.5, send: 0.06, v: 0.03 },
  // bassen har litt av oktaven over, så den høres på små høyttalere
  bass: { w: 'triangle', oct: 0.42, a: 0.006, d: 0.24, s: 0.55, r: 0.05, cut: 1200, q: 0.6, v: 0.15 },
  rbass: { w: 'sawtooth', oct: 0.3, a: 0.004, d: 0.16, s: 0.5, r: 0.04, cut: 900, q: 1, v: 0.12 },
  sbass: { w: 'square', oct: 0.32, a: 0.004, d: 0.15, s: 0.4, r: 0.05, cut: 850, q: 2, v: 0.1 },
};

// ---------- låtene ----------
// root: grunntonen (midi)   lead/comp/bass/pad: instrumentene   lo: laveste tone i akkordene   order: rekkefølgen på delene
// vol: justert så alle låtene er like høye på en mobilhøyttaler (kamp og sjef litt høyere)
export const SONGS = {
  // 1 Ohio: country med banjo og fele
  ohio: {
    vol: 1, bpm: 112, root: 67, scale: 'major', lead: 'fiddle', arpIns: 'banjo', compIns: 'guitar', bass: 'bass', lo: 59, swing: 0.12,
    order: 'A A B A C B A C',
    parts: {
      A: {
        ch: '1 1 4 1 1 1 5 1',
        lead: "1.123.5.|56531_..|4.456.1'.|6535_...|1.123.5.|56531_12|2.7,.5,.2.|1__.5,6,1.",
        arp: '0212321203123212', comp: '..x...x.', bs: 'r.5.', dr: { k: 'x...x...', s: '..x...x.', h: 'xoxoxoxo' },
      },
      B: {
        ch: '6 3 4 1 4 1 2 5',
        lead: "6.656.1'.|7.5.3_..|4.434.6.|5.3.1_..|6.1'.6.4.|5.1'.5.3.|4.6.4.2.|2327,5,_..",
        arp: '0123212301232123', comp: '..x...x.', bs: 'r.5.', dr: { k: 'x...x...', s: '..x...xo', h: 'xoxoxoxo' },
      },
      C: {
        ch: '1 4 1 5',
        lead: '....|....|....|....', arp: '0321032103210321', bs: 'r___5___', dr: { h: 'x.o.x.o.' },
      },
    },
  },
  // 2 USA: rock
  usa: {
    vol: 1.22, bpm: 126, root: 64, scale: 'mixo', lead: 'square', compIns: 'crunch', arpIns: 'organ', bass: 'rbass', lo: 57,
    order: 'A A B A C A B C',
    parts: {
      A: {
        ch: '1 1 7 4 1 1 7 4',
        lead: "1'.1'1'.65.|3.5.653.|2'.2'1'7.4.|6.4.6_..|1'.1'1'.65.|3.56.1'..|7.7.2'.7.|1'_6.4_..",
        comp: 'x..x..x.', bs: 'r.rrr.5r', dr: { k: 'x.....x.x.......', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.' },
      },
      B: {
        ch: '4 4 1 1 2m 4 7 7',
        lead: "4.6.1'.6.|456.4_..|3.5.1'.5.|345.3_..|2.4.6.4.|6.1'.2'.1'.|7.7.2'.7.|7___4'__.",
        comp: 'x.xx.xx.', arp: 'x_______', bs: 'r.r.r.r5', dr: { k: 'x.......x.x.....', s: '....X.......X..o', h: 'x...x...x...x...', o: '..x...x...x...x.' },
      },
      C: {
        ch: '1 7 4 1',
        lead: '....|....|....|....', comp: 'x..x....', bs: 'r.r.r.r.', dr: { k: 'x...x...x...x...', s: '....x.......x.x.', h: 'x.x.x.x.x.x.x.x.' },
      },
    },
  },
  // 3 Nord-Amerika: vals med trompeter i terser
  na: {
    vol: 0.78, bpm: 164, beats: 3, root: 65, scale: 'major', lead: 'trumpet', third: 0.6, compIns: 'nylon', arpIns: 'nylon', bass: 'bass', lo: 57,
    order: 'A B A C B',
    parts: {
      A: {
        ch: '1 1 5D 5D 5D 5D 1 1 4 4 1 1 5D 5D 1 1',
        lead: "5_543_|1_3_5_|4_432_|7,_2_4_|2_234_|5_7_2'_|1'_7_1'_|5___..|6_654_|4_6_1'_|5_543_|1_3_5_|2'_2'1'7_|5_4_2_|1_3_1_|1___..",
        comp: '.xx', bs: 'r..', dr: { k: 'x..', s: '.oo', m: 'xoxoxo' },
      },
      B: {
        ch: '6 6 3 3 4 4 1 1 2 2 5D 5D 1 1 5D 5D', third: 0, lead2: 'flute',
        lead: "6__7_1'|2'_1'_6_|7__6_5|3___..|4__5_6|1'_6_4_|5__6_5|3___..|4_4_6_|2'_1'_6_|5_6_7_|4'_2'_7_|3'_2'_1'_|5_6_1'_|2'_____|7__...",
        arp: '012321', bs: 'r..', dr: { m: 'xoxoxo' },
      },
      C: {
        ch: '1 1 4 4 1 1 5D 5D',
        lead: '...|...|...|...|...|...|...|...', comp: '.xx', bs: 'r..', dr: { k: 'x..', s: '.oo', w: 'x..x.x' },
      },
    },
  },
  // 4 Sør-Amerika: bossa nova
  sa: {
    vol: 0.57, bpm: 128, root: 65, scale: 'major', lead: 'flute', compIns: 'nylon', arpIns: 'nylon', bass: 'bass', lo: 55,
    order: 'A A B A C',
    parts: {
      A: {
        ch: '1M 6m 2m 5D 3m 6D 2m 5D',
        lead: ".35.1'.7.|6.53.5..|.46.1'.6.|5.42.4..|.57.2'.7.|1#'.65.6..|.46.1'.2'.|7.5.42..",
        comp: 'x..x..x.', bs: 'r..55..n', dr: { k: 'x..xx..x', r: 'x..x..x...x..x..', m: 'xoxxoxxo' },
      },
      B: {
        ch: '4M 4m 3m 6D 2m 5D 1M 5D',
        lead: "3'_.1'_.6.|3b'_.1'_.6b.|2'_.7_.5.|1#'_.5_.3.|4_.6_.1'.|7_.5_.2'.|1'___5.3.|2_..5,6,7,.",
        comp: 'x..x..x.', arp: '....3.2.', bs: 'r..55..n', dr: { k: 'x..xx..x', r: '..x..x..x..x..x.', m: 'xoxxoxxo' },
      },
      C: {
        ch: '1M 2m 3m 5D',
        lead: '....|....|....|....', comp: 'x.xx.x.x', bs: 'r..55..n', dr: { k: 'x..xx..x', r: 'x..x..x...x..x..', m: 'xxxxxxxx', w: '....x.x.....x.x.' },
      },
    },
  },
  // 5 Hele jorda: stor synth-låt
  world: {
    vol: 0.89, bpm: 120, root: 55, scale: 'minor', lead: 'saw', oct: 1, arpIns: 'pluck', compIns: 'pad', bass: 'sbass', lo: 57,
    order: 'A A B A C B',
    parts: {
      A: {
        ch: '1 6 3 7 1 6 3 7',
        lead: "1'__71'_5_|6__56_3_|5__45_3_|2_4_7_2'_|3'__2'1'_5_|6__1'3'_1'_|7_5_7_3'_|2'___2'__.",
        arp: '0123231201232312', comp: 'x_______', bs: '.r.r.r.r', dr: { k: 'X...X...X...X...', s: '....x.......x...', h: '..x...x...x...x.' },
      },
      B: {
        ch: '4 6 1 7 4 6 5D 5D',
        lead: "1'_6_4_6_|3'_1'_6_1'_|5_3_1_3_|4_7_2'_4'_|6'_4'_1'_4'_|3'_1'_6_1'_|2'__7#__5_|2'___7#___",
        arp: '3210321032103210', comp: 'x_______', bs: 'r.r.r.r.', dr: { k: 'X...X...X...X...', s: '....x.......x.x.', h: 'x.x.x.x.x.x.x.x.' },
      },
      C: {
        ch: '1 3 6 7',
        lead: '....|....|....|....', arp: '0.1.2.3.2.1.2.1.', comp: 'x_______', bs: 'r_______', dr: { h: '..o...o...o...o.' },
      },
    },
  },
  // 6 Solsystemet: svevende, med klokker
  solar: {
    vol: 0.69, bpm: 82, root: 67, scale: 'lydian', lead: 'bell', arpIns: 'glass', compIns: 'choir', bass: 'bass', lo: 59,
    order: 'A B A C',
    parts: {
      A: {
        ch: '1M 2 1M 2 6m 5 3m 2',
        lead: "5___3_|6_4___|7___5_|2'_6___|3'_1'_6_|2'__7_5|7_5_3_|4_6___",
        arp: '01232123', comp: 'x___', bs: 'r___', dr: { k: 'o.......', m: '..o...o.' },
      },
      B: {
        ch: '6m 6m 3m 3m 2 2 5s 5',
        lead: "1'___|3'_2'1'|7___|5_7_|6___|4'_2'_|1'___|7_2'_",
        arp: '0.2.3.2.', comp: 'x___', bs: 'r___', dr: { k: 'o...o...', m: 'o.o.o.o.' },
      },
      C: {
        ch: '1M 2 1M 2',
        lead: '....|....|....|....', arp: '0_2_3_2_', comp: 'x___', bs: 'r___',
      },
    },
  },
  // 7 Alien-galaksen: rar og funky
  galaxy: {
    vol: 0.95, bpm: 106, root: 60, scale: 'spanish', lead: 'weird', arpIns: 'pluck', compIns: 'organ', bass: 'sbass', lo: 58, swing: 0.1,
    order: 'A A B A C B',
    parts: {
      A: {
        ch: '1 2 1 2 1 7m 2 1',
        lead: "1'.2'1'7.5.|6.4.654.|3.5.1'.3'.|2'_6.4_..|1'.2'1'7.5.|7.2'.4'.2'.|6.4.2.4.|1__.11..",
        arp: '0.13.1.20.13.12.', bs: 'r..r.ro.', dr: { k: 'x..x..x...x.....', s: '....X.......X..o', h: 'x.xxx.xxx.xxx.xx' },
      },
      B: {
        ch: '4m 1 4m 2 7m 1 2 1',
        lead: "4_6_1'_6_|5_3_1_3_|4_6_1'_4'_|2'_1'_6_4_|7_2'_4'_2'_|3'_1'_5_3_|2_4_6_2'_|1'___5_..",
        comp: '..x...x.', arp: '3.2.1.0.3.2.1.0.', bs: 'r.o.r.5.', dr: { k: 'x.......x..x....', s: '....x.......x...', h: 'x.x.x.x.x.x.x.x.', w: '..x..x....x..x..' },
      },
      C: {
        ch: '1 2 1 2',
        lead: '....|....|....|....', arp: '0.3.1.3.2.3.1.3.', bs: 'r..r..r.', dr: { k: 'x..x..x...x.....', w: 'x..x..x...x..x..' },
      },
    },
  },
  // kamp på jorda: marsj med messing og skarptromme
  battle: {
    vol: 1.21, bpm: 148, root: 62, scale: 'minor', lead: 'brass', arpIns: 'strings', compIns: 'crunch', bass: 'rbass', lo: 57,
    order: 'A B A C',
    parts: {
      A: {
        ch: '1 1 6 7 1 1 4 5D',
        lead: "1_.13_2_|1_5,_1_..|6,_.6,1_3_|2___7,_2_|5_.56_5_|3_1_3_5_|6_.41'_6_|5___7#__.",
        arp: '0010201000102010', bs: 'r.rrr.rr', dr: { k: 'x.......x.......', s: 'x.xxx.x.x.xxx.xx', c: 'x...............' },
      },
      B: {
        ch: '6 7 1 1 6 7 5D 5D',
        lead: "3_.36_5_|4_.47_6_|5_3_1_3_|5_____..|1'_.1'3'_1'_|2'_.2'7_4_|5_7#_2'_4'_|3'_2'_7#_5_",
        arp: '0120312001203120', comp: 'x...x...', bs: 'r.r.r.rr', dr: { k: 'x...x...x...x...', s: '....X.......X.xx', h: 'x.x.x.x.x.x.x.x.' },
      },
      C: {
        ch: '1 1 7 7',
        lead: '....|....|....|....', arp: '0010201000102010', bs: 'r..r..r.', dr: { t: 'x..x..x.x..x..xx', s: '..............xx' },
      },
    },
  },
  // kamp i rommet: samme puls, men med synth
  space: {
    vol: 1.21, bpm: 150, root: 61, scale: 'minor', lead: 'saw', oct: 0, arpIns: 'pluck', compIns: 'pad', bass: 'sbass', lo: 57,
    order: 'A B A C',
    parts: {
      A: {
        ch: '1 1 6 6 4 4 7 7',
        lead: "1'_.1'_.5_|3'_.2'_.1'_|1'_.1'_.6_|3_.6_.1'_|4'_.4'_.1'_|6_.1'_.4'_|2'_.2'_.7_|4_.7_.2'_",
        arp: '0123012301230123', comp: 'x_______', bs: 'r.rrr.rr', dr: { k: 'X...X...X...X...', s: '....X.......X...', h: '..x...x...x...x.' },
      },
      B: {
        ch: '6 7 1 3 6 7 1 1',
        lead: "6__5_4_3|4__7__2'_|3'__2'_1'_7|5_3_5_7_|1'__3'__1'_|2'__4'__2'_|3'___1'___|5'_____..",
        arp: '3021302130213021', comp: 'x_______', bs: '.r.r.r.r', dr: { k: 'X...X...X...X...', s: '....X.......X.x.', h: 'x.x.x.x.x.x.x.x.' },
      },
      C: {
        ch: '1 1 7 7',
        lead: '....|....|....|....', arp: '0.0.3.0.0.2.0.1.', bs: 'r.......', dr: { k: 'X.......X.......', h: 'x.x.x.x.x.x.x.x.' },
      },
    },
  },
  // sjefen: tungt og truende
  boss: {
    vol: 1.16, bpm: 164, root: 64, scale: 'phryg', lead: 'brass', arpIns: 'growl', compIns: 'crunch', bass: 'rbass', lo: 52, oct: 0,
    order: 'A B A C B',
    parts: {
      A: {
        ch: '15 15 25 15 15 15 65 75',
        lead: "1___5_4_|3_2_1___|2___6_4_|3_1_5,___|1___5_7_|1'_7_5___|6___1'_6_|7___2'___",
        arp: '0.00.00.0.00.01.', bs: 'rr.rr.rr', dr: { k: 'x..x..x.x..x..x.', s: '....X.......X...', h: 'x.x.x.x.x.x.x.x.', c: 'x...............' },
      },
      B: {
        ch: '65 75 15 15 45 25 7m 1',
        lead: "1'_1'_3'_1'_|2'_2'_4'_2'_|3'_2'_1'_5_|5_____..|4_4_6_1'_|2'_1'_6_4_|7_7_2'_4'_|3'___1'__.",
        arp: '0.0.0.0.0.0.0.00', comp: 'x...x...', bs: 'r.r.r.r.', dr: { k: 'X...X...X...X...', s: '....X.......X.xx', h: 'xxxxxxxxxxxxxxxx' },
      },
      C: {
        ch: '15 25 15 25',
        lead: '....|....|....|....', arp: '0..0..0.0..0....', bs: 'r..r..r.', dr: { t: 'X..x..x.X..x..xx', k: 'X.......X.......' },
      },
    },
  },
};
export const SONG_IDS = Object.keys(SONGS);

// ---------- fra tekst til noter ----------
// En linje blir til toner: takt, start og lengde (andel av takten)
export function parseLine(str) {
  const out = [];
  let hold = null;
  str.split('|').forEach((bar, b) => {
    const sy = bar.match(/\d[#b]?[',]*|[._]/g) || [], w = 1 / sy.length;
    sy.forEach((x, i) => {
      if (x === '_') { if (hold) hold.len += w; return; }
      if (x === '.') { hold = null; return; }
      const acc = x.includes('#') ? 1 : x.includes('b') ? -1 : 0;
      const oct = (x.match(/'/g) || []).length - (x.match(/,/g) || []).length;
      hold = { bar: b, at: i * w, len: w, deg: Number(x[0]), acc, oct };
      out.push(hold);
    });
  });
  return out;
}
const step = (song, d) => { const s = SCALES[song.scale], k = d - 1; return s[((k % 7) + 7) % 7] + 12 * Math.floor(k / 7); };
export const midiOf = (song, n) => song.root + step(song, n.deg) + 12 * (n.oct + (song.oct || 0)) + n.acc;
export function chordOf(song, txt) {
  const m = txt.match(/^(b?)(\d)([MmDos5]?)$/);
  const deg = Number(m[2]), root = step(song, deg) - (m[1] ? 1 : 0);
  const tones = m[3] ? QUAL[m[3]] : m[1] ? [0, 4, 7] : [0, step(song, deg + 2) - step(song, deg), step(song, deg + 4) - step(song, deg)];
  return { root: song.root + root, tones };
}
// Akkordtonene lagt så lavt som mulig over lo (gir jevne overganger mellom akkordene)
export function voicing(song, ch) {
  const lo = song.lo || 57;
  if (ch.tones[2] === 12) { const r = lo + ((((ch.root - lo) % 12) + 12) % 12); return [r, r + 7, r + 12]; } // kvintakkord: grunntonen nederst
  return ch.tones.map((x) => { const p = ch.root + x; return lo + ((((p - lo) % 12) + 12) % 12); }).sort((a, b) => a - b);
}
const symbols = (str) => str.replace(/[\s|]/g, '').split('');

// ---------- lyden ----------
const freq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const waves = new WeakMap();
function pulse(ctx, duty) {
  let w = waves.get(ctx);
  if (!w) { w = {}; waves.set(ctx, w); }
  if (w[duty]) return w[duty];
  const n = 24, re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
  return (w[duty] = ctx.createPeriodicWave(re, im));
}
function noiseOf(ctx) {
  let w = waves.get(ctx);
  if (!w) { w = {}; waves.set(ctx, w); }
  if (w.noise) return w.noise;
  const b = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return (w.noise = b);
}

// Spiller én låt i en lydkontekst. schedule(until) legger noter i kø fram til et tidspunkt.
export function createPlayer(ctx, out, id, { level = 1, at = 0 } = {}) {
  const song = SONGS[id], beats = song.beats || 4;
  const bus = ctx.createGain(), wet = ctx.createGain(), echo = ctx.createDelay(1.5), fb = ctx.createGain(), damp = ctx.createBiquadFilter();
  let tempo = 1, beat = 60 / song.bpm;
  bus.gain.value = level * (song.vol || 1);
  echo.delayTime.value = Math.min(1.4, beat * 0.75);
  fb.gain.value = 0.34;
  damp.type = 'lowpass';
  damp.frequency.value = 2400;
  wet.connect(echo).connect(damp).connect(bus);
  damp.connect(fb).connect(echo);
  bus.connect(out);
  // rekkefølgen på taktene, og notene i hver del
  const seq = [];
  for (const k of song.order.split(' ')) {
    const p = song.parts[k], ch = p.ch.split(' ').map((c) => chordOf(song, c)), lead = parseLine(p.lead);
    ch.forEach((c, i) => seq.push({ p, c, v: voicing(song, c), lead: lead.filter((n) => n.bar === i), next: ch[i + 1] || ch[0], last: i === ch.length - 1 }));
  }
  let bar = 0, barAt = at, queue = [], lastLead = 0, loops = 0, dead = false;

  // Hvert instrument har en kanal med filter, ekko og vibrato som deles av alle tonene. Da trengs bare
  // en tonegenerator og en volumkurve per tone, og musikken koster lite også på gamle telefoner.
  const slow = (p) => { try { p.automationRate = 'k-rate'; } catch { /* eldre nettlesere */ } return p; };
  const lfo = ctx.createOscillator();
  lfo.frequency.value = 5.4;
  lfo.start(at);
  const chans = {};
  function chan(name) {
    if (chans[name]) return chans[name];
    const q = INS[name], into = ctx.createGain(), c = { into, vib: null };
    let tail = into;
    if (q.cut && !q.env) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = q.cut; f.Q.value = q.q || 0.7; into.connect(f); tail = f; }
    tail.connect(bus);
    if (q.send) { const g = ctx.createGain(); g.gain.value = q.send; tail.connect(g).connect(wet); }
    if (q.vib) { c.vib = ctx.createGain(); c.vib.gain.value = q.vib; lfo.connect(c.vib); }
    return (chans[name] = c);
  }
  function voice(name, midi, t, dur, vel = 1) {
    const q = INS[name], c = chan(name);
    const g = ctx.createGain(), end = t + Math.max(q.a + 0.02, dur), stop = end + q.r * 1.4 + 0.03, peak = q.v * vel, f0 = freq(midi);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + q.a);
    g.gain.setTargetAtTime(peak * q.s, t + q.a, q.d / (q.s < 0.02 ? 5 : 3));
    g.gain.setTargetAtTime(0, end, q.r / 4);
    let into = g;
    if (q.env) {
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.Q.value = q.q || 0.7;
      slow(f.frequency).setValueAtTime(q.cut + q.env * vel, t);
      f.frequency.exponentialRampToValueAtTime(q.cut, t + q.d);
      f.connect(g);
      into = f;
    }
    const n = q.n || 1;
    for (let k = 0; k < n; k++) {
      const o = ctx.createOscillator();
      if (q.w === 'p25') o.setPeriodicWave(pulse(ctx, 0.25)); else o.type = q.w;
      slow(o.frequency); slow(o.detune);
      if (q.glide && lastLead && name === song.lead) { o.frequency.setValueAtTime(freq(lastLead), t); o.frequency.exponentialRampToValueAtTime(f0, t + q.glide); } else o.frequency.value = f0;
      if (n > 1) o.detune.value = (k / (n - 1) - 0.5) * 2 * q.det;
      const vib = c.vib && dur > 0.22;
      if (vib) c.vib.connect(o.detune);
      if (q.fm) { // klokke: en overtone som dør raskere ut
        o.frequency.automationRate = 'a-rate';
        const mo = ctx.createOscillator(), mg = ctx.createGain();
        mo.frequency.value = f0 * q.fm;
        mg.gain.setValueAtTime(f0 * 1.6, t);
        mg.gain.exponentialRampToValueAtTime(1, t + 0.4);
        mo.connect(mg).connect(o.frequency);
        mo.start(t); mo.stop(t + 0.45);
      }
      o.connect(into);
      o.start(t); o.stop(stop);
      o.onended = () => { if (vib) { try { c.vib.disconnect(o.detune); } catch { /* allerede koblet fra */ } } if (!k) g.disconnect(); };
    }
    if (q.oct) { const o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.value = f0 * 2; og.gain.value = q.oct; o.connect(og).connect(into); o.start(t); o.stop(stop); }
    g.connect(c.into);
  }
  const noises = {};
  function hiss(t, dur, type, f, qv, vol) {
    const key = type + f;
    if (!noises[key]) { const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = qv; fl.connect(bus); noises[key] = fl; }
    const n = ctx.createBufferSource(), g = ctx.createGain();
    n.buffer = noiseOf(ctx);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    n.connect(g).connect(noises[key]);
    n.start(t, Math.random() * 0.8); n.stop(t + dur + 0.02);
  }
  function thump(t, from, to, dur, vol, type = 'sine') {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.7);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t); o.stop(t + dur + 0.02);
  }
  const DRUM = {
    k: (t, v) => { thump(t, 190, 48, 0.2, 0.24 * v); hiss(t, 0.02, 'bandpass', 2600, 0.8, 0.12 * v); },
    s: (t, v) => { hiss(t, 0.13, 'bandpass', 2100, 0.7, 0.2 * v); thump(t, 330, 190, 0.09, 0.09 * v, 'triangle'); },
    h: (t, v) => hiss(t, 0.035, 'highpass', 7000, 0.7, 0.07 * v),
    o: (t, v) => hiss(t, 0.16, 'highpass', 7000, 0.7, 0.05 * v),
    m: (t, v) => hiss(t, 0.05, 'bandpass', 6200, 1.4, 0.075 * v), // maracas
    r: (t, v) => { thump(t, 1720, 1660, 0.045, 0.09 * v, 'triangle'); hiss(t, 0.015, 'bandpass', 2600, 0.8, 0.07 * v); }, // kanten på tromma
    w: (t, v) => thump(t, 900, 820, 0.07, 0.1 * v), // treblokk
    t: (t, v) => { thump(t, 210, 92, 0.24, 0.22 * v, 'triangle'); hiss(t, 0.03, 'bandpass', 2100, 0.7, 0.06 * v); },
    c: (t, v) => hiss(t, 1.1, 'highpass', 7000, 0.7, 0.07 * v), // cymbal
  };
  const VEL = { X: 1.25, x: 1, o: 0.5 };
  // Legger alle notene i neste takt i kø
  function nextBar() {
    const b = seq[bar], p = b.p, len = beats * beat, q = [];
    const add = (at, fn) => q.push({ t: barAt + at * len, fn });
    // sving: andre åttedel i hvert slag kommer litt seinere
    const sw = (x) => { if (!song.swing) return x; const s = x * beats * 2, k = Math.floor(s + 1e-6); return k % 2 ? x + song.swing / (beats * 2) : x; };
    const lead = p.lead2 || song.lead, third = p.third ?? song.third;
    for (const n of b.lead) {
      const m = midiOf(song, n), d = n.len * len * 0.94, strong = n.at === 0 ? 1.08 : 1;
      add(sw(n.at), (t) => { voice(lead, m, t, d, strong); lastLead = m; });
      if (third) { const m3 = midiOf(song, { ...n, deg: n.deg + 2, acc: 0 }); add(sw(n.at), (t) => voice(lead, m3, t, d, third)); }
    }
    const comp = (pat, ins) => {
      const sy = symbols(pat), w = 1 / sy.length;
      for (let i = 0; i < sy.length; i++) {
        if (sy[i] === '.' || sy[i] === '_') continue;
        let k = 1;
        while (sy[i + k] === '_') k++;
        const d = k * w * len * 0.96, ks = sy[i] === 'x' ? b.v : [b.v[Number(sy[i]) % b.v.length] + 12 * Math.floor(Number(sy[i]) / b.v.length)];
        const vel = (i % (sy.length / beats) === 0 ? 1 : 0.8) * (0.94 + Math.random() * 0.1);
        for (const m of ks) add(sw(i * w), (t) => voice(ins, m, t, d, vel));
      }
    };
    if (p.arp) comp(p.arp, song.arpIns);
    if (p.comp) comp(p.comp, song.compIns);
    if (p.bs) {
      const sy = symbols(p.bs), w = 1 / sy.length, lo = 38;
      const fold = (m) => lo + ((((m - lo) % 12) + 12) % 12);
      const r = fold(b.c.root), five = r + b.c.tones[b.c.tones[2] === 12 ? 1 : 2];
      const map = { r, 5: five > lo + 12 ? five - 12 : five, 3: r + b.c.tones[1], o: r + 12, n: fold(b.next.root) - 1 };
      sy.forEach((x, i) => {
        if (map[x] === undefined) return;
        let k = 1;
        while (sy[i + k] === '_') k++;
        add(sw(i * w), (t) => voice(song.bass, map[x], t, k * w * len * 0.86, i === 0 ? 1.05 : 0.92));
      });
    }
    // siste takt i en del får et lite trommebrekk
    const dr = p.dr || {};
    for (const key in dr) { const sy = symbols(dr[key]), w = 1 / sy.length; sy.forEach((x, i) => { if (VEL[x]) add(sw(i * w), (t) => DRUM[key](t, VEL[x] * (0.92 + Math.random() * 0.16))); }); }
    if (b.last && dr.s && beats === 4) [0.8125, 0.875, 0.9375].forEach((x, i) => add(x, (t) => DRUM.s(t, 0.45 + i * 0.2)));
    q.sort((a, c) => a.t - c.t);
    queue = queue.concat(q);
    barAt += len;
    if (++bar >= seq.length) { bar = 0; loops++; }
  }
  return {
    id, bus, bars: seq.length, secs: seq.length * beats * beat,
    get bar() { return bar; }, get loops() { return loops; },
    schedule(until) {
      if (dead) return;
      while (barAt < until) nextBar();
      let i = 0;
      while (i < queue.length && queue[i].t < until) {
        const now = ctx.currentTime, n = queue[i++];
        if (n.t > now - 0.06) n.fn(Math.max(now, n.t)); // har siden hengt, hoppes det som er for seint over
      }
      if (i) queue = queue.slice(i);
    },
    // hopp fram hvis klokka har løpt fra oss (fanen har sovet)
    catchUp() { if (barAt < ctx.currentTime - 0.2) { queue = []; barAt = ctx.currentTime + 0.05; } },
    setTempo(k) { if (k === tempo) return; tempo = k; beat = 60 / (song.bpm * k); echo.delayTime.setTargetAtTime(Math.min(1.4, beat * 0.75), ctx.currentTime, 0.1); },
    fade(to, secs) { const n = ctx.currentTime; to *= song.vol || 1; bus.gain.cancelScheduledValues(n); bus.gain.setValueAtTime(bus.gain.value, n); bus.gain.linearRampToValueAtTime(to, n + secs); },
    kill() { dead = true; queue = []; try { lfo.stop(); bus.disconnect(); } catch { /* allerede koblet fra */ } },
  };
}

// ---------- spilleren i spillet ----------
export const LEVEL = 0.06; // lavt nok til at lydeffektene alltid høres godt over
let on = true, want = '', cur = null, timer = 0, muted = false, graph = null;
function loop() {
  const g = audioGraph();
  if (!g || g.ctx.state !== 'running' || !cur) return;
  cur.catchUp();
  cur.schedule(g.ctx.currentTime + 0.45);
}
function swap() {
  const g = audioGraph(), id = on && !muted ? want : '';
  if (graph && g && g.ctx !== graph) { cur = null; } // ny lydkontekst
  if (!g || (cur ? cur.id : '') === id) return;
  graph = g.ctx;
  if (cur) { const old = cur; old.fade(0, 0.7); setTimeout(() => old.kill(), 900); cur = null; }
  if (id) {
    cur = createPlayer(g.ctx, g.out, id, { level: 0, at: g.ctx.currentTime + 0.12 });
    cur.fade(LEVEL, 0.8);
    if (!timer) timer = setInterval(loop, 110);
    loop();
  } else if (timer) { clearInterval(timer); timer = 0; }
}
// Hvilken låt som skal spilles nå ('' = stille). Starter når lyden er låst opp av et trykk.
export function playMusic(id) { want = SONGS[id] ? id : ''; swap(); }
export function setMusic(x) { on = !!x; swap(); }
export function muteMusic(x) { muted = !!x; swap(); }
export function musicTempo(k) { if (cur) cur.setTempo(k); }
export const musicState = () => ({ on, want, playing: cur ? cur.id : '', bar: cur ? cur.bar : 0, bars: cur ? cur.bars : 0 });
