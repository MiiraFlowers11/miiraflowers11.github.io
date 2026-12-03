import { useMemo } from 'react';

interface RoseSVGProps {
  color: string;
  size: number;
}

const darken = (hex: string, amount: number): string => {
  if (!/^#?[0-9A-Fa-f]{6}$/.test(hex)) return 'rgb(0,0,0)';
  const cleanHex = hex.replace('#', '');
  const num = parseInt(cleanHex, 16);
  const r = Math.max(0, (num >> 16) - amount);
  const g = Math.max(0, ((num >> 8) & 0x00ff) - amount);
  const b = Math.max(0, (num & 0x0000ff) - amount);
  return `rgb(${r},${g},${b})`;
};

const lighten = (hex: string, amount: number): string => {
  if (!/^#?[0-9A-Fa-f]{6}$/.test(hex)) return 'rgb(255,255,255)';
  const cleanHex = hex.replace('#', '');
  const num = parseInt(cleanHex, 16);
  const r = Math.min(255, (num >> 16) + amount);
  const g = Math.min(255, ((num >> 8) & 0x00ff) + amount);
  const b = Math.min(255, (num & 0x0000ff) + amount);
  return `rgb(${r},${g},${b})`;
};

export default function RoseSVG({ color, size }: RoseSVGProps) {
  const id = useMemo(() => `rose-${Math.random().toString(36).slice(2, 8)}`, []);

  const c0 = color;
  const c1 = darken(color, 25);
  const c2 = darken(color, 45);
  const c3 = darken(color, 65);
  const cL = lighten(color, 30);
  const cLL = lighten(color, 50);

  // Détection de la couleur blanche pour ajouter un contour
  const isWhite = color.toLowerCase() === '#ffffff' || color.toLowerCase() === '#fff';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Rose illustration"
      style={isWhite ? { filter: 'drop-shadow(0 0 1px rgba(0,0,0,0.15))' } : undefined}
    >
      <defs>
        {/* Gradient radial pour le centre sombre */}
        <radialGradient id={`${id}-center`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={c3} />
          <stop offset="60%" stopColor={c2} />
          <stop offset="100%" stopColor={c1} />
        </radialGradient>
        {/* Gradient pour pétales extérieurs */}
        <radialGradient id={`${id}-outer`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor={cL} stopOpacity="0.9" />
          <stop offset="50%" stopColor={c0} stopOpacity="1" />
          <stop offset="100%" stopColor={c1} stopOpacity="1" />
        </radialGradient>
        {/* Gradient pour pétales moyens */}
        <radialGradient id={`${id}-mid`} cx="35%" cy="25%" r="65%">
          <stop offset="0%" stopColor={cLL} stopOpacity="0.85" />
          <stop offset="45%" stopColor={c0} stopOpacity="1" />
          <stop offset="100%" stopColor={c2} stopOpacity="1" />
        </radialGradient>
        {/* Gradient pour pétales intérieurs */}
        <radialGradient id={`${id}-inner`} cx="30%" cy="20%" r="60%">
          <stop offset="0%" stopColor={cLL} stopOpacity="0.9" />
          <stop offset="40%" stopColor={cL} stopOpacity="1" />
          <stop offset="100%" stopColor={c1} stopOpacity="1" />
        </radialGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor={c3} floodOpacity="0.5" />
        </filter>
      </defs>

      {/* ── Couche 1 : grands pétales extérieurs (5 pétales en spirale) ── */}
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="18" rx="18" ry="26"
          fill={`url(#${id}-outer)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(0 50 50)" opacity="0.95" />
        <ellipse cx="50" cy="18" rx="18" ry="26"
          fill={`url(#${id}-outer)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(72 50 50)" opacity="0.95" />
        <ellipse cx="50" cy="18" rx="18" ry="26"
          fill={`url(#${id}-outer)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(144 50 50)" opacity="0.95" />
        <ellipse cx="50" cy="18" rx="18" ry="26"
          fill={`url(#${id}-outer)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(216 50 50)" opacity="0.95" />
        <ellipse cx="50" cy="18" rx="18" ry="26"
          fill={`url(#${id}-outer)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(288 50 50)" opacity="0.95" />
      </g>

      {/* ── Couche 2 : pétales moyens (5 pétales décalés) ── */}
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="22" rx="14" ry="21"
          fill={`url(#${id}-mid)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(36 50 50)" opacity="0.97" />
        <ellipse cx="50" cy="22" rx="14" ry="21"
          fill={`url(#${id}-mid)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(108 50 50)" opacity="0.97" />
        <ellipse cx="50" cy="22" rx="14" ry="21"
          fill={`url(#${id}-mid)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(180 50 50)" opacity="0.97" />
        <ellipse cx="50" cy="22" rx="14" ry="21"
          fill={`url(#${id}-mid)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(252 50 50)" opacity="0.97" />
        <ellipse cx="50" cy="22" rx="14" ry="21"
          fill={`url(#${id}-mid)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(324 50 50)" opacity="0.97" />
      </g>

      {/* ── Couche 3 : pétales intérieurs (4 pétales en spirale serrée) ── */}
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="28" rx="10" ry="16"
          fill={`url(#${id}-inner)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(20 50 50)" opacity="1" />
        <ellipse cx="50" cy="28" rx="10" ry="16"
          fill={`url(#${id}-inner)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(110 50 50)" opacity="1" />
        <ellipse cx="50" cy="28" rx="10" ry="16"
          fill={`url(#${id}-inner)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(200 50 50)" opacity="1" />
        <ellipse cx="50" cy="28" rx="10" ry="16"
          fill={`url(#${id}-inner)`}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(290 50 50)" opacity="1" />
      </g>

      {/* ── Couche 4 : spirale centrale (3 pétales très serrés) ── */}
      <g>
        <ellipse cx="50" cy="33" rx="7" ry="11"
          fill={c1}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(15 50 50)" opacity="1" />
        <ellipse cx="50" cy="33" rx="7" ry="11"
          fill={c0}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(135 50 50)" opacity="1" />
        <ellipse cx="50" cy="33" rx="7" ry="11"
          fill={c1}
          stroke={isWhite ? '#E0E0E0' : 'none'}
          strokeWidth={isWhite ? '0.5' : '0'}
          transform="rotate(255 50 50)" opacity="1" />
      </g>

      {/* ── Centre : bouton de la rose ── */}
      <ellipse cx="50" cy="50" rx="7" ry="6"
        fill={`url(#${id}-center)`}
        stroke={isWhite ? '#E0E0E0' : 'none'}
        strokeWidth={isWhite ? '0.5' : '0'}
        opacity="1" />
      {/* Reflet lumineux sur le centre */}
      <ellipse cx="48" cy="48" rx="3" ry="2"
        fill={cLL} opacity="0.45" />
    </svg>
  );
}

export function GreyRoseSVG({ size }: { size: number }) {
  const id = useMemo(() => `grey-rose-${Math.random().toString(36).slice(2, 8)}`, []);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-label="Grey rose illustration"
    >
      <defs>
        <radialGradient id={`${id}-center`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#888" />
          <stop offset="60%" stopColor="#AAAAAA" />
          <stop offset="100%" stopColor="#C0C0C0" />
        </radialGradient>
        <radialGradient id={`${id}-outer`} cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#E8E8E8" stopOpacity="0.9" />
          <stop offset="50%" stopColor="#D1D1D1" stopOpacity="1" />
          <stop offset="100%" stopColor="#B8B8B8" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`${id}-mid`} cx="35%" cy="25%" r="65%">
          <stop offset="0%" stopColor="#EFEFEF" stopOpacity="0.85" />
          <stop offset="45%" stopColor="#D8D8D8" stopOpacity="1" />
          <stop offset="100%" stopColor="#AAAAAA" stopOpacity="1" />
        </radialGradient>
        <radialGradient id={`${id}-inner`} cx="30%" cy="20%" r="60%">
          <stop offset="0%" stopColor="#F5F5F5" stopOpacity="0.9" />
          <stop offset="40%" stopColor="#E0E0E0" stopOpacity="1" />
          <stop offset="100%" stopColor="#BBBBBB" stopOpacity="1" />
        </radialGradient>
        <filter id={`${id}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="1.5" floodColor="#888" floodOpacity="0.4" />
        </filter>
      </defs>

      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="18" rx="18" ry="26" fill={`url(#${id}-outer)`} transform="rotate(0 50 50)" opacity="0.7" />
        <ellipse cx="50" cy="18" rx="18" ry="26" fill={`url(#${id}-outer)`} transform="rotate(72 50 50)" opacity="0.7" />
        <ellipse cx="50" cy="18" rx="18" ry="26" fill={`url(#${id}-outer)`} transform="rotate(144 50 50)" opacity="0.7" />
        <ellipse cx="50" cy="18" rx="18" ry="26" fill={`url(#${id}-outer)`} transform="rotate(216 50 50)" opacity="0.7" />
        <ellipse cx="50" cy="18" rx="18" ry="26" fill={`url(#${id}-outer)`} transform="rotate(288 50 50)" opacity="0.7" />
      </g>
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="22" rx="14" ry="21" fill={`url(#${id}-mid)`} transform="rotate(36 50 50)" opacity="0.75" />
        <ellipse cx="50" cy="22" rx="14" ry="21" fill={`url(#${id}-mid)`} transform="rotate(108 50 50)" opacity="0.75" />
        <ellipse cx="50" cy="22" rx="14" ry="21" fill={`url(#${id}-mid)`} transform="rotate(180 50 50)" opacity="0.75" />
        <ellipse cx="50" cy="22" rx="14" ry="21" fill={`url(#${id}-mid)`} transform="rotate(252 50 50)" opacity="0.75" />
        <ellipse cx="50" cy="22" rx="14" ry="21" fill={`url(#${id}-mid)`} transform="rotate(324 50 50)" opacity="0.75" />
      </g>
      <g filter={`url(#${id}-shadow)`}>
        <ellipse cx="50" cy="28" rx="10" ry="16" fill={`url(#${id}-inner)`} transform="rotate(20 50 50)" opacity="0.8" />
        <ellipse cx="50" cy="28" rx="10" ry="16" fill={`url(#${id}-inner)`} transform="rotate(110 50 50)" opacity="0.8" />
        <ellipse cx="50" cy="28" rx="10" ry="16" fill={`url(#${id}-inner)`} transform="rotate(200 50 50)" opacity="0.8" />
        <ellipse cx="50" cy="28" rx="10" ry="16" fill={`url(#${id}-inner)`} transform="rotate(290 50 50)" opacity="0.8" />
      </g>
      <g>
        <ellipse cx="50" cy="33" rx="7" ry="11" fill="#BBBBBB" transform="rotate(15 50 50)" opacity="0.85" />
        <ellipse cx="50" cy="33" rx="7" ry="11" fill="#D1D1D1" transform="rotate(135 50 50)" opacity="0.85" />
        <ellipse cx="50" cy="33" rx="7" ry="11" fill="#BBBBBB" transform="rotate(255 50 50)" opacity="0.85" />
      </g>
      <ellipse cx="50" cy="50" rx="7" ry="6" fill={`url(#${id}-center)`} opacity="0.9" />
      <ellipse cx="48" cy="48" rx="3" ry="2" fill="#F5F5F5" opacity="0.4" />
    </svg>
  );
}
