/**
 * Sons et musique synthétisés (Web Audio) : aucun fichier, aucun service externe.
 * Sur mobile natif (pas d'AudioContext), tout est silencieux.
 * Le navigateur n'autorise le son qu'après un premier geste : on démarre au premier toucher.
 */
export type Sfx =
  'coin' | 'buy' | 'nope' | 'levelUp' | 'graduate' | 'sparkle' | 'chest' | 'pop' | 'tier';

type Ctx = AudioContext;
const KEY = 'arcanum.audio';

interface AudioPrefs {
  sfx: boolean;
  music: boolean;
}

function loadPrefs(): AudioPrefs {
  try {
    const raw = globalThis.localStorage?.getItem(KEY);
    if (raw) return { sfx: true, music: true, ...JSON.parse(raw) };
  } catch {
    // stockage indisponible
  }
  return { sfx: true, music: true };
}

let prefs = loadPrefs();
let ctx: Ctx | null = null;
let master: GainNode | null = null;
let musicBus: GainNode | null = null;
const lastPlayed: Partial<Record<Sfx, number>> = {};
let buyStreak = 0;
let lastBuy = 0;

export function audioPrefs(): AudioPrefs {
  return prefs;
}

export function setAudioPrefs(p: Partial<AudioPrefs>): void {
  prefs = { ...prefs, ...p };
  try {
    globalThis.localStorage?.setItem(KEY, JSON.stringify(prefs));
  } catch {
    // ignoré
  }
  if (prefs.music) startMusic();
  else stopMusic();
}

function ensure(): Ctx | null {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  const AC =
    (globalThis as { AudioContext?: typeof AudioContext }).AudioContext ??
    (globalThis as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  ctx = new AC();
  master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);
  musicBus = ctx.createGain();
  musicBus.gain.value = 0;
  musicBus.connect(master);
  return ctx;
}

/** Note simple avec enveloppe. */
function tone(
  freq: number,
  at: number,
  dur: number,
  vol: number,
  type: OscillatorType = 'triangle',
  dest?: AudioNode,
  slideTo?: number,
): void {
  if (!ctx || !master) return;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(freq, at);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, at + dur);
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(vol, at + 0.01);
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
  o.connect(g).connect(dest ?? master);
  o.start(at);
  o.stop(at + dur + 0.05);
}

const midi = (n: number) => 440 * Math.pow(2, (n - 69) / 12);

const MIN_GAP: Partial<Record<Sfx, number>> = {
  coin: 70,
  buy: 55,
  graduate: 1500,
  sparkle: 300,
  pop: 120,
};

export function play(s: Sfx): void {
  if (!prefs.sfx) return;
  const c = ensure();
  if (!c) return;
  const nowMs = Date.now();
  if (nowMs - (lastPlayed[s] ?? 0) < (MIN_GAP[s] ?? 40)) return;
  lastPlayed[s] = nowMs;
  const t = c.currentTime + 0.01;
  switch (s) {
    case 'coin':
      tone(midi(88), t, 0.08, 0.18, 'square');
      tone(midi(93), t + 0.06, 0.22, 0.16, 'square');
      break;
    case 'buy': {
      // Achats en rafale (appui long) : la note monte doucement.
      buyStreak = nowMs - lastBuy < 400 ? Math.min(buyStreak + 1, 12) : 0;
      lastBuy = nowMs;
      const base = 76 + buyStreak;
      tone(midi(base), t, 0.12, 0.2, 'triangle');
      tone(midi(base + 7), t + 0.05, 0.16, 0.14, 'sine');
      break;
    }
    case 'nope':
      tone(180, t, 0.18, 0.18, 'sawtooth', undefined, 110);
      break;
    case 'levelUp':
      [72, 76, 79, 84].forEach((n, i) => tone(midi(n), t + i * 0.07, 0.25, 0.2, 'triangle'));
      break;
    case 'tier':
      [72, 76, 79, 84, 88, 91].forEach((n, i) => tone(midi(n), t + i * 0.06, 0.35, 0.2, 'square'));
      tone(midi(96), t + 0.4, 0.8, 0.12, 'sine');
      break;
    case 'graduate':
      // Petite fanfare.
      [
        [67, 0, 0.15],
        [72, 0.15, 0.15],
        [76, 0.3, 0.15],
        [79, 0.45, 0.5],
      ].forEach(([n, d, l]) => {
        tone(midi(n), t + d, l, 0.18, 'square');
        tone(midi(n - 12), t + d, l, 0.1, 'triangle');
      });
      break;
    case 'sparkle':
      for (let i = 0; i < 6; i++) tone(midi(90 + ((i * 5) % 12)), t + i * 0.04, 0.2, 0.08, 'sine');
      break;
    case 'chest':
      tone(midi(60), t, 0.12, 0.2, 'triangle');
      [79, 84, 88, 91, 96].forEach((n, i) => tone(midi(n), t + 0.1 + i * 0.05, 0.3, 0.12, 'sine'));
      break;
    case 'pop':
      tone(900, t, 0.09, 0.2, 'sine', undefined, 300);
      break;
  }
}

/* ---------------- Musique d'ambiance ---------------- */

let musicTimer: ReturnType<typeof setInterval> | null = null;
let nextBar = 0;
let bar = 0;
const BAR = 3.2; // secondes par mesure
// Progression modale douce (ré dorien) : accords en notes MIDI.
const CHORDS = [
  [50, 57, 62, 65],
  [48, 55, 60, 64],
  [46, 53, 58, 62],
  [48, 55, 60, 67],
  [50, 57, 62, 69],
  [53, 60, 65, 69],
  [45, 52, 57, 64],
  [48, 55, 59, 62],
];
// Mélodie de boîte à musique (degrés pris dans l'accord, -1 = silence).
const ARP = [3, 2, 1, 2, 3, -1, 2, 1];

function scheduleBar(at: number): void {
  if (!ctx || !musicBus) return;
  const ch = CHORDS[bar % CHORDS.length];
  // Nappe : accord tenu, très doux.
  ch.forEach((n) => {
    const o = ctx!.createOscillator();
    const g = ctx!.createGain();
    o.type = 'sine';
    o.frequency.value = midi(n);
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(0.035, at + 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, at + BAR + 0.6);
    o.connect(g).connect(musicBus!);
    o.start(at);
    o.stop(at + BAR + 0.7);
  });
  // Boîte à musique, une octave au-dessus ; varie un peu selon la mesure.
  const step = BAR / ARP.length;
  ARP.forEach((d, i) => {
    if (d < 0 || (bar % 4 === 3 && i > 4)) return;
    const n = ch[(d + bar) % ch.length] + 24;
    tone(midi(n), at + i * step, 0.9, 0.05, 'triangle', musicBus!);
  });
  bar++;
}

function startMusic(): void {
  if (!prefs.music || musicTimer) return;
  const c = ensure();
  if (!c || !musicBus) return;
  musicBus.gain.cancelScheduledValues(c.currentTime);
  musicBus.gain.setValueAtTime(musicBus.gain.value, c.currentTime);
  musicBus.gain.linearRampToValueAtTime(0.7, c.currentTime + 2);
  nextBar = Math.max(nextBar, c.currentTime + 0.1);
  musicTimer = setInterval(() => {
    if (!ctx) return;
    while (nextBar < ctx.currentTime + 1.5) {
      scheduleBar(nextBar);
      nextBar += BAR;
    }
  }, 400);
}

function stopMusic(): void {
  if (musicTimer) clearInterval(musicTimer);
  musicTimer = null;
  if (ctx && musicBus) {
    musicBus.gain.cancelScheduledValues(ctx.currentTime);
    musicBus.gain.setValueAtTime(musicBus.gain.value, ctx.currentTime);
    musicBus.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.5);
  }
}

/** À appeler une fois au démarrage : le son s'active au premier geste du joueur. */
export function initAudio(): void {
  const doc = (globalThis as { document?: Document }).document;
  if (!doc) return;
  const unlock = () => {
    ensure();
    if (prefs.music) startMusic();
    doc.removeEventListener('pointerdown', unlock);
    doc.removeEventListener('keydown', unlock);
  };
  doc.addEventListener('pointerdown', unlock);
  doc.addEventListener('keydown', unlock);
  // Onglet caché : on coupe la musique, elle reprend au retour.
  doc.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (doc.hidden) ctx.suspend().catch(() => {});
    else ctx.resume().catch(() => {});
  });
}
