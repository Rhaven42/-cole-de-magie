/**
 * Effets visuels légers (web) : étincelles au point touché, Éclats qui volent vers le
 * compteur, célébration aux paliers. Dessinés dans une couche à part, au-dessus de tout
 * (y compris des fenêtres ouvertes), sans toucher au rendu du jeu.
 */
type Doc = Document;

const doc = (globalThis as { document?: Doc }).document;
let layer: HTMLDivElement | null = null;
let last = { x: -1, y: -1, at: 0 };
const lastFx: Record<string, number> = {};

function reduced(): boolean {
  return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function getLayer(): HTMLDivElement | null {
  if (!doc) return null;
  if (layer && layer.isConnected) return layer;
  layer = doc.createElement('div');
  Object.assign(layer.style, {
    position: 'fixed',
    inset: '0',
    pointerEvents: 'none',
    zIndex: '2147483000',
    overflow: 'hidden',
  });
  doc.body.appendChild(layer);
  return layer;
}

/** Retient le dernier point touché (pour placer l'effet là où le joueur a appuyé). */
export function initFx(): void {
  if (!doc) return;
  doc.addEventListener(
    'pointerdown',
    (e) => {
      last = { x: e.clientX, y: e.clientY, at: Date.now() };
    },
    true,
  );
  doc.addEventListener(
    'pointermove',
    (e) => {
      if (e.buttons) last = { x: e.clientX, y: e.clientY, at: Date.now() };
    },
    true,
  );
}

function point(): { x: number; y: number } | null {
  if (last.x < 0 || Date.now() - last.at > 4000) return null;
  return last;
}

function el(text: string, x: number, y: number, size: number, color?: string): HTMLDivElement {
  const d = doc!.createElement('div');
  d.textContent = text;
  Object.assign(d.style, {
    position: 'absolute',
    left: `${x}px`,
    top: `${y}px`,
    fontSize: `${size}px`,
    lineHeight: '1',
    transform: 'translate(-50%,-50%)',
    color: color ?? '#FFD86B',
    textShadow: '0 0 2px #7A4A12, 0 0 2px #7A4A12, 0 1px 0 #5A3208, 0 0 10px rgba(255,200,80,0.95)',
    fontWeight: '900',
    willChange: 'transform, opacity',
    fontFamily: 'system-ui, sans-serif',
  });
  getLayer()!.appendChild(d);
  return d;
}

function animate(d: HTMLElement, frames: Keyframe[], ms: number, delay = 0): void {
  const a = d.animate(frames, {
    duration: ms,
    delay,
    easing: 'cubic-bezier(.2,.7,.3,1)',
    fill: 'both',
  });
  a.onfinish = () => d.remove();
}

const GLYPHS = ['✦', '✧', '★', '✨'];
const COLORS = ['#FFD86B', '#FFF3C4', '#FFB84D', '#C9B6FF', '#8FE3FF'];

export type BurstKind = 'buy' | 'level' | 'tier' | 'reward';

/** Gerbe d'étincelles au dernier point touché (ou au point donné). */
export function burst(kind: BurstKind, at?: { x: number; y: number }): void {
  if (!doc || reduced()) return;
  const p = at ?? point();
  if (!p) return;
  const now = Date.now();
  if (kind === 'buy' && now - (lastFx.buy ?? 0) < 90) return;
  lastFx[kind] = now;
  const n = kind === 'buy' ? 7 : kind === 'level' ? 14 : kind === 'reward' ? 16 : 26;
  const reach = kind === 'buy' ? 38 : kind === 'tier' ? 120 : 75;
  for (let i = 0; i < n; i++) {
    const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
    const r = reach * (0.6 + Math.random() * 0.5);
    const color = kind === 'buy' ? COLORS[i % 2] : COLORS[i % COLORS.length];
    const d = el(
      GLYPHS[i % GLYPHS.length],
      p.x,
      p.y,
      (kind === 'buy' ? 14 : 16) + Math.random() * (kind === 'buy' ? 6 : 14),
      color,
    );
    const dx = Math.cos(ang) * r;
    const dy = Math.sin(ang) * r - (kind === 'buy' ? 10 : 20);
    animate(
      d,
      [
        { transform: 'translate(-50%,-50%) scale(0.4) rotate(0deg)', opacity: 1 },
        {
          transform: `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px)) scale(1) rotate(${Math.round(Math.random() * 180)}deg)`,
          opacity: 1,
          offset: 0.6,
        },
        {
          transform: `translate(calc(-50% + ${dx * 1.1}px), calc(-50% + ${dy + 25}px)) scale(0.6)`,
          opacity: 0,
        },
      ],
      kind === 'buy' ? 520 : 900,
    );
  }
  if (kind !== 'buy') {
    // Anneau lumineux.
    const ring = el('', p.x, p.y, 10);
    Object.assign(ring.style, {
      width: '20px',
      height: '20px',
      borderRadius: '50%',
      border: `3px solid ${kind === 'tier' ? '#C9B6FF' : '#FFD86B'}`,
      boxShadow: '0 0 14px rgba(255,216,107,0.9)',
    });
    animate(
      ring,
      [
        { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 1 },
        { transform: `translate(-50%,-50%) scale(${kind === 'tier' ? 9 : 5})`, opacity: 0 },
      ],
      700,
    );
  }
}

/** Gros texte de célébration (palier de poste, niveau de salle…). */
export function banner(text: string, at?: { x: number; y: number }): void {
  if (!doc || reduced()) return;
  const p = at ?? point() ?? { x: globalThis.innerWidth / 2, y: globalThis.innerHeight / 2 };
  const d = el(text, p.x, p.y - 40, 22, '#FFF3C4');
  Object.assign(d.style, {
    whiteSpace: 'nowrap',
    padding: '4px 12px',
    borderRadius: '14px',
    background: 'linear-gradient(180deg, rgba(122,74,18,0.92), rgba(70,40,10,0.92))',
    border: '2px solid #FFD86B',
    textShadow: '0 2px 0 #7A4A12, 0 0 12px rgba(255,200,80,0.95)',
  });
  // Reste dans l'écran.
  const w = d.getBoundingClientRect().width;
  const vw = globalThis.innerWidth;
  d.style.left = `${Math.min(Math.max(p.x, w / 2 + 8), vw - w / 2 - 8)}px`;
  animate(
    d,
    [
      { transform: 'translate(-50%,-50%) scale(0.3)', opacity: 0 },
      { transform: 'translate(-50%,-90%) scale(1.15)', opacity: 1, offset: 0.25 },
      { transform: 'translate(-50%,-110%) scale(1)', opacity: 1, offset: 0.75 },
      { transform: 'translate(-50%,-160%) scale(0.95)', opacity: 0 },
    ],
    1600,
  );
}

/** Éclats qui s'envolent du point touché jusqu'au compteur en haut de l'écran. */
export function coinsToCounter(
  targetLabel: string,
  count = 6,
  from?: { x: number; y: number },
): void {
  if (!doc || reduced()) return;
  const p = from ?? point();
  if (!p) return;
  const now = Date.now();
  if (now - (lastFx.coins ?? 0) < 250) return;
  lastFx.coins = now;
  const target = doc.querySelector(`[aria-label="${targetLabel}"]`)?.getBoundingClientRect();
  const tx = target ? target.left + 12 : 30;
  const ty = target ? target.top + target.height / 2 : 20;
  for (let i = 0; i < count; i++) {
    const sx = p.x + (Math.random() - 0.5) * 40;
    const sy = p.y + (Math.random() - 0.5) * 30;
    const d = el('💰', sx, sy, 16);
    const mx = (sx + tx) / 2 + (Math.random() - 0.5) * 80;
    const my = Math.min(sy, ty) - 40 - Math.random() * 40;
    animate(
      d,
      [
        { transform: 'translate(-50%,-50%) scale(0.5)', opacity: 0 },
        { transform: 'translate(-50%,-50%) scale(1.1)', opacity: 1, offset: 0.12 },
        {
          transform: `translate(calc(-50% + ${mx - sx}px), calc(-50% + ${my - sy}px)) scale(1)`,
          opacity: 1,
          offset: 0.5,
        },
        {
          transform: `translate(calc(-50% + ${tx - sx}px), calc(-50% + ${ty - sy}px)) scale(0.6)`,
          opacity: 0.3,
        },
      ],
      750,
      i * 55,
    );
  }
  // Le compteur « pulse » à l'arrivée.
  const t = doc.querySelector(`[aria-label="${targetLabel}"]`) as HTMLElement | null;
  t?.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.25)' }, { transform: 'scale(1)' }], {
    duration: 300,
    delay: 700 + count * 40,
  });
}
