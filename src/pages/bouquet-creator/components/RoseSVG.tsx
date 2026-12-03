import { useId, useMemo } from 'react';

interface RoseSVGProps {
  color: string;
  size: number;
}

const shift = (hex: string, amount: number): string => {
  if (!/^#?[0-9A-Fa-f]{6}$/.test(hex)) return amount < 0 ? 'rgb(0,0,0)' : 'rgb(255,255,255)';
  const num = parseInt(hex.replace('#', ''), 16);
  const clamp = (v: number) => Math.max(0, Math.min(255, v));
  const r = clamp((num >> 16) + amount);
  const g = clamp(((num >> 8) & 0xff) + amount);
  const b = clamp((num & 0xff) + amount);
  return `rgb(${r},${g},${b})`;
};

/* ------------------------------------------------------------------ */
/*  Géométrie : rose vue de dessus, pétales en coquilles arrondies     */
/*  enroulés en spirale (de l'extérieur vers le cœur).                */
/* ------------------------------------------------------------------ */

type Shell = { R: number; n: number; rot: number; k: number };

// R : rayon extérieur de l'anneau, n : nombre de pétales, k : taille relative du pétale
const SHELLS: Shell[] = [
  { R: 47, n: 5, rot: 0, k: 0.6 },
  { R: 40, n: 5, rot: 36, k: 0.6 },
  { R: 33, n: 5, rot: 12, k: 0.6 },
  { R: 26, n: 4, rot: 58, k: 0.68 },
  { R: 19.5, n: 4, rot: 20, k: 0.7 },
  { R: 13.5, n: 3, rot: 80, k: 0.8 },
  { R: 8, n: 3, rot: 35, k: 0.85 },
];

const P = (cx: number, cy: number, r: number, deg: number): [number, number] => {
  const a = (deg * Math.PI) / 180;
  return [cx + Math.cos(a) * r, cy + Math.sin(a) * r];
};
const pt = ([x, y]: [number, number]) => `${x.toFixed(2)} ${y.toFixed(2)}`;

type Petal = { body: string; lip: string };

function buildPetals(): Petal[] {
  const petals: Petal[] = [];
  const SPAN = 78; // demi-ouverture du bord arrondi du pétale (degrés)
  for (const sh of SHELLS) {
    const rp = sh.R * sh.k;
    const d = sh.R - rp;
    for (let i = 0; i < sh.n; i++) {
      const a = sh.rot + (i * 360) / sh.n - 90;
      const [cx, cy] = P(50, 50, d, a);
      const p0 = P(cx, cy, rp, a - SPAN);
      const p1 = P(cx, cy, rp, a + SPAN);
      const back = (rp * 1.9).toFixed(2);
      petals.push({
        body: `M ${pt(p0)} A ${rp.toFixed(2)} ${rp.toFixed(2)} 0 0 1 ${pt(p1)} A ${back} ${back} 0 0 0 ${pt(p0)} Z`,
        lip: `M ${pt(p0)} A ${rp.toFixed(2)} ${rp.toFixed(2)} 0 0 1 ${pt(p1)}`,
      });
    }
  }
  return petals;
}

const PETALS = buildPetals();

const css = (c: number[]) => `rgb(${c.map((v) => Math.round(v)).join(',')})`;
const rgb = (hex: string): [number, number, number] => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};

export default function RoseSVG({ color, size }: RoseSVGProps) {
  const rawId = useId();
  const id = `rose-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const isWhite = /^#?f{3}(f{3})?$/i.test(color);
  const hex = /^#?[0-9A-Fa-f]{6}$/.test(color) ? color : '#D3D3D3';

  const t = useMemo(() => {
    if (isWhite) {
      return { outer: rgb('#FBF9F8'), core: rgb('#CFC8C6'), gap: '#BDB5B3', lip: '#FFFFFF', edge: '#D9D2D0' };
    }
    const base = rgb(hex);
    const core = base.map((v) => Math.max(0, v - 95)) as [number, number, number];
    return { outer: base, core, gap: shift(hex, -105), lip: shift(hex, 55), edge: shift(hex, -70) };
  }, [hex, isWhite]);

  return (
    <svg width={size} height={size} viewBox="5 5 90 90" overflow="visible" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Rose">
      <defs>
        <radialGradient id={`${id}-petal`} gradientUnits="userSpaceOnUse" cx="50" cy="50" r="48">
          <stop offset="0%" stopColor={css(t.core)} />
          <stop offset="55%" stopColor={css(t.outer.map((v, i) => Math.round(v * 0.82 + t.core[i] * 0.18)))} />
          <stop offset="100%" stopColor={css(t.outer.map((v) => Math.min(255, v + 18)))} />
        </radialGradient>
        <radialGradient id={`${id}-sheen`} gradientUnits="userSpaceOnUse" cx="38" cy="32" r="44">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Fond : creux sombres entre les pétales */}
      <circle cx="50" cy="50" r="38" fill={t.gap} />

      {PETALS.map((p, i) => (
        <g key={i}>
          <path d={p.body} fill={`url(#${id}-petal)`} stroke={t.edge} strokeWidth="0.5" strokeLinejoin="round" />
          <path d={p.lip} fill="none" stroke={t.lip} strokeWidth="1" strokeLinecap="round" opacity="0.42" />
        </g>
      ))}

      <circle cx="50" cy="50" r="46.5" fill={`url(#${id}-sheen)`} />
    </svg>
  );
}

export function GreyRoseSVG({ size }: { size: number }) {
  return (
    <span style={{ display: 'inline-block', opacity: 0.7, lineHeight: 0 }}>
      <RoseSVG color="#D3D3D3" size={size} />
    </span>
  );
}
