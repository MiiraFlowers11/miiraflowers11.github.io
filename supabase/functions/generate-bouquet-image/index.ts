import { serve } from 'https://deno.land/std@0.168.0/http/server.ts';

const COLOR_HEX: Record<string, string> = {
  'rose': '#F4A0B0',
  'rouge': '#9E1A2E',
  'bleu': '#4169E1',
  'blanc': '#FFFFFF',
  'violet': '#9B59B6',
  'orange': '#FF8C00',
  'jaune': '#FFD700',
  'vert': '#2ECC71',
  'peche': '#FFCBA4',
  'bordeaux': '#800020',
  'lavande': '#E6E6FA',
  'corail': '#FF6B6B',
};

const COLOR_NAMES: Record<string, string> = {
  'rose': 'Rose',
  'rouge': 'Rouge',
  'bleu': 'Bleu',
  'blanc': 'Blanc',
  'violet': 'Violet',
  'orange': 'Orange',
  'jaune': 'Jaune',
  'vert': 'Vert',
  'peche': 'Pêche',
  'bordeaux': 'Bordeaux',
  'lavande': 'Lavande',
  'corail': 'Corail',
};

const LEAF_NAMES: Record<string, string> = {
  'blanc-simple': 'Blanc simple',
  'blanc-dore': 'Blanc doré',
  'noir-simple': 'Noir simple',
  'noir-dore': 'Noir doré',
  'blanc-bordure-blanc': 'Blanc bordure blanc',
  'noir-bordure-noir': 'Noir bordure noir',
  'rose-bordure-rose': 'Rose bordure rose',
  'rose-bordure-dore': 'Rose bordure doré',
};

const LEAF_COLORS: Record<string, { bg: string; border: string }> = {
  'blanc-simple':        { bg: '#FFFFFF', border: '#E5E5E5' },
  'blanc-dore':          { bg: '#FFFFFF', border: '#D4AF37' },
  'noir-simple':         { bg: '#2C2C2C', border: '#2C2C2C' },
  'noir-dore':           { bg: '#2C2C2C', border: '#D4AF37' },
  'blanc-bordure-blanc': { bg: '#FFFFFF', border: '#FFFFFF' },
  'noir-bordure-noir':   { bg: '#2C2C2C', border: '#1A1A1A' },
  'rose-bordure-rose':   { bg: '#F4C2C2', border: '#D4949C' },
  'rose-bordure-dore':   { bg: '#F4C2C2', border: '#D4AF37' },
};

function darkenColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const dr = Math.max(0, Math.round(r * (1 - amount)));
  const dg = Math.max(0, Math.round(g * (1 - amount)));
  const db = Math.max(0, Math.round(b * (1 - amount)));
  return `#${dr.toString(16).padStart(2, '0')}${dg.toString(16).padStart(2, '0')}${db.toString(16).padStart(2, '0')}`;
}

function lightenColor(hex: string, amount: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lr = Math.min(255, Math.round(r + (255 - r) * amount));
  const lg = Math.min(255, Math.round(g + (255 - g) * amount));
  const lb = Math.min(255, Math.round(b + (255 - b) * amount));
  return `#${lr.toString(16).padStart(2, '0')}${lg.toString(16).padStart(2, '0')}${lb.toString(16).padStart(2, '0')}`;
}

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

// ─── Génère le SVG du bouquet ─────────────────────────────────────────────────
function generateSVGString(params: {
  flowerColors: (string | null)[];
  selectedLeaf: string;
  bouquetSize: number;
  selectedLetter: string;
  showGlitter: boolean;
  showCollerette: boolean;
  showLed: boolean;
}): string {
  const { flowerColors, selectedLeaf, bouquetSize, selectedLetter, showGlitter, showCollerette, showLed } = params;

  const leafStyle = LEAF_COLORS[selectedLeaf] || { bg: '#FFFFFF', border: '#E5E5E5' };
  const isDark = leafStyle.bg === '#2C2C2C' || leafStyle.bg === '#1A1A1A';
  const bgColor = isDark ? '#1A1A1A' : '#FFF5F5';
  const textColor = isDark ? '#FFFFFF' : '#333333';

  const W = 500;
  const H = 560;
  const cx = W / 2;
  const cy = 220;

  const roses = flowerColors.slice(0, Math.min(flowerColors.length, 36));
  const n = roses.length;

  const positions: { x: number; y: number; color: string }[] = [];

  if (n <= 1) {
    positions.push({ x: cx, y: cy, color: roses[0] || 'rose' });
  } else if (n <= 7) {
    positions.push({ x: cx, y: cy, color: roses[0] || 'rose' });
    const r1 = 55;
    for (let i = 1; i < n; i++) {
      const angle = ((i - 1) / (n - 1)) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r1 * Math.cos(angle), y: cy + r1 * Math.sin(angle), color: roses[i] || 'rose' });
    }
  } else if (n <= 19) {
    positions.push({ x: cx, y: cy, color: roses[0] || 'rose' });
    const r1 = 55;
    for (let i = 1; i <= 6 && i < n; i++) {
      const angle = ((i - 1) / 6) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r1 * Math.cos(angle), y: cy + r1 * Math.sin(angle), color: roses[i] || 'rose' });
    }
    const r2 = 110;
    const ring2Count = Math.min(n - 7, 12);
    for (let i = 0; i < ring2Count; i++) {
      const angle = (i / 12) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r2 * Math.cos(angle), y: cy + r2 * Math.sin(angle), color: roses[7 + i] || 'rose' });
    }
  } else {
    positions.push({ x: cx, y: cy, color: roses[0] || 'rose' });
    const r1 = 46;
    for (let i = 1; i <= 6 && i < n; i++) {
      const angle = ((i - 1) / 6) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r1 * Math.cos(angle), y: cy + r1 * Math.sin(angle), color: roses[i] || 'rose' });
    }
    const r2 = 92;
    for (let i = 0; i < 12 && 7 + i < n; i++) {
      const angle = (i / 12) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r2 * Math.cos(angle), y: cy + r2 * Math.sin(angle), color: roses[7 + i] || 'rose' });
    }
    const r3 = 138;
    const ring3Count = Math.min(n - 19, 18);
    for (let i = 0; i < ring3Count; i++) {
      const angle = (i / 18) * 2 * Math.PI - Math.PI / 2;
      positions.push({ x: cx + r3 * Math.cos(angle), y: cy + r3 * Math.sin(angle), color: roses[19 + i] || 'rose' });
    }
  }

  const roseR = n <= 7 ? 24 : n <= 19 ? 21 : 18;

  // Générer les roses avec pétales détaillés
  let defs = '<defs>';
  let roseSVGs = '';

  for (let idx = 0; idx < positions.length; idx++) {
    const pos = positions[idx];
    const hex = COLOR_HEX[pos.color] ?? '#D4949C';
    const isWhite = hex === '#FFFFFF';
    const dark1 = darkenColor(hex, 0.20);
    const dark2 = darkenColor(hex, 0.40);
    const light1 = lightenColor(hex, 0.30);
    const light2 = lightenColor(hex, 0.55);
    const gOuter = `go${idx}`;
    const gMid = `gm${idx}`;
    const gInner = `gi${idx}`;
    const gCenter = `gc${idx}`;

    defs += `
      <radialGradient id="${gOuter}" cx="40%" cy="30%" r="70%">
        <stop offset="0%" stop-color="${light1}" stop-opacity="0.9"/>
        <stop offset="50%" stop-color="${hex}"/>
        <stop offset="100%" stop-color="${dark1}"/>
      </radialGradient>
      <radialGradient id="${gMid}" cx="35%" cy="25%" r="65%">
        <stop offset="0%" stop-color="${light2}" stop-opacity="0.85"/>
        <stop offset="45%" stop-color="${hex}"/>
        <stop offset="100%" stop-color="${dark2}"/>
      </radialGradient>
      <radialGradient id="${gInner}" cx="30%" cy="20%" r="60%">
        <stop offset="0%" stop-color="${light2}" stop-opacity="0.9"/>
        <stop offset="40%" stop-color="${light1}"/>
        <stop offset="100%" stop-color="${dark1}"/>
      </radialGradient>
      <radialGradient id="${gCenter}" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="${dark2}"/>
        <stop offset="60%" stop-color="${dark1}"/>
        <stop offset="100%" stop-color="${dark1}"/>
      </radialGradient>`;

    const px = pos.x;
    const py = pos.y;
    const r = roseR;
    const stroke = isWhite ? 'stroke="#DDDDDD" stroke-width="0.5"' : '';

    // Pétales extérieurs (5)
    roseSVGs += `<g transform="translate(${px},${py})">`;
    for (let p = 0; p < 5; p++) {
      const rot = p * 72;
      roseSVGs += `<ellipse cx="0" cy="${-r * 0.65}" rx="${r * 0.45}" ry="${r * 0.65}" fill="url(#${gOuter})" ${stroke} transform="rotate(${rot})" opacity="0.95"/>`;
    }
    // Pétales moyens (5)
    for (let p = 0; p < 5; p++) {
      const rot = p * 72 + 36;
      roseSVGs += `<ellipse cx="0" cy="${-r * 0.55}" rx="${r * 0.35}" ry="${r * 0.52}" fill="url(#${gMid})" ${stroke} transform="rotate(${rot})" opacity="0.97"/>`;
    }
    // Pétales intérieurs (4)
    for (let p = 0; p < 4; p++) {
      const rot = p * 90 + 20;
      roseSVGs += `<ellipse cx="0" cy="${-r * 0.42}" rx="${r * 0.25}" ry="${r * 0.40}" fill="url(#${gInner})" ${stroke} transform="rotate(${rot})"/>`;
    }
    // Spirale centrale (3)
    for (let p = 0; p < 3; p++) {
      const rot = p * 120 + 15;
      roseSVGs += `<ellipse cx="0" cy="${-r * 0.30}" rx="${r * 0.18}" ry="${r * 0.28}" fill="${p % 2 === 0 ? dark1 : hex}" ${stroke} transform="rotate(${rot})"/>`;
    }
    // Centre
    roseSVGs += `<ellipse cx="0" cy="0" rx="${r * 0.18}" ry="${r * 0.15}" fill="url(#${gCenter})"/>`;
    // Reflet
    roseSVGs += `<ellipse cx="${-r * 0.06}" cy="${-r * 0.06}" rx="${r * 0.08}" ry="${r * 0.05}" fill="${light2}" opacity="0.45"/>`;
    roseSVGs += `</g>`;
  }

  defs += '</defs>';

  // Emballage
  const wrapY = cy + (n <= 7 ? 85 : n <= 19 ? 115 : 160);
  const wrapW = 150;
  const wrapH = 75;
  const wrapX = cx - wrapW / 2;
  const wrapBg = leafStyle.bg;
  const wrapBorder = leafStyle.border;
  const wrapTextColor = isDark ? '#FFFFFF' : '#333333';
  const leafName = LEAF_NAMES[selectedLeaf] || selectedLeaf;

  // Collerette
  let colleretteEl = '';
  if (showCollerette) {
    const colR = n <= 7 ? 90 : n <= 19 ? 120 : 160;
    colleretteEl = `
      <circle cx="${cx}" cy="${cy}" r="${colR}" fill="none" stroke="#F9E4EC" stroke-width="16" stroke-dasharray="10,7" opacity="0.85"/>
      <circle cx="${cx}" cy="${cy}" r="${colR}" fill="none" stroke="#D4949C" stroke-width="2" stroke-dasharray="10,7" opacity="0.5"/>`;
  }

  // Paillettes
  let glitterEl = '';
  if (showGlitter) {
    const gps = [
      { x: cx - 35, y: cy - 150 }, { x: cx + 55, y: cy - 130 },
      { x: cx - 90, y: cy - 65 }, { x: cx + 95, y: cy - 55 },
      { x: cx - 110, y: cy + 25 }, { x: cx + 110, y: cy + 35 },
      { x: cx + 20, y: cy - 160 }, { x: cx - 60, y: cy + 80 },
    ];
    for (const gp of gps) {
      glitterEl += `
        <text x="${gp.x}" y="${gp.y}" font-size="16" text-anchor="middle" fill="#FFD700" opacity="0.95">✦</text>
        <circle cx="${gp.x + 8}" cy="${gp.y - 8}" r="2" fill="#FFD700" opacity="0.7"/>`;
    }
  }

  // LEDs
  let ledEl = '';
  if (showLed) {
    const ledR = n <= 7 ? 95 : n <= 19 ? 125 : 165;
    const ledCount = 24;
    for (let i = 0; i < ledCount; i++) {
      const angle = (i / ledCount) * 2 * Math.PI - Math.PI / 2;
      const lx = cx + ledR * Math.cos(angle);
      const ly = cy + ledR * Math.sin(angle);
      ledEl += `
        <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="5" fill="#FFFDE7" stroke="#FFD700" stroke-width="1.5" opacity="0.95"/>
        <circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="9" fill="#FFD700" opacity="0.18"/>`;
    }
  }

  // Lettre initiale
  let letterEl = '';
  if (selectedLetter) {
    letterEl = `
      <circle cx="${cx}" cy="${cy}" r="22" fill="#D4AF37" opacity="0.95"/>
      <circle cx="${cx}" cy="${cy}" r="18" fill="#B8860B" opacity="0.6"/>
      <text x="${cx}" y="${cy + 7}" font-size="22" font-weight="bold" text-anchor="middle" fill="#FFFFFF" font-family="Georgia, serif">${selectedLetter}</text>`;
  }

  // Légende couleurs
  const colorCount: Record<string, number> = {};
  for (const c of flowerColors) {
    if (c) colorCount[c] = (colorCount[c] || 0) + 1;
  }
  const legendEntries = Object.entries(colorCount);
  const legendY = H - 45;
  const itemW = Math.min(120, (W - 40) / Math.max(legendEntries.length, 1));
  const legendTotalW = legendEntries.length * itemW;
  const legendStartX = cx - legendTotalW / 2;
  let legendEl = '';
  legendEntries.forEach(([id, count], i) => {
    const hex = COLOR_HEX[id] || '#D4949C';
    const name = COLOR_NAMES[id] || id;
    const lx = legendStartX + i * itemW + 14;
    legendEl += `
      <circle cx="${lx}" cy="${legendY}" r="11" fill="${hex}" stroke="${hex === '#FFFFFF' ? '#CCCCCC' : darkenColor(hex, 0.2)}" stroke-width="1.5"/>
      <text x="${lx + 20}" y="${legendY + 5}" font-size="13" fill="${textColor}" font-family="Arial, sans-serif" font-weight="500">${name} ×${count}</text>`;
  });

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <!-- Fond -->
  <rect width="${W}" height="${H}" fill="${bgColor}" rx="16"/>
  <!-- Titre -->
  <text x="${cx}" y="36" font-size="14" font-weight="bold" text-anchor="middle" fill="#D4949C" font-family="Arial, sans-serif" letter-spacing="1">APERÇU DU BOUQUET — ${bouquetSize} ROSE${bouquetSize > 1 ? 'S' : ''}</text>
  <!-- Séparateur -->
  <line x1="60" y1="48" x2="${W - 60}" y2="48" stroke="#F4C2C2" stroke-width="1.5"/>
  ${defs}
  ${colleretteEl}
  ${glitterEl}
  ${ledEl}
  ${roseSVGs}
  ${letterEl}
  <!-- Emballage -->
  <rect x="${wrapX - 5}" y="${wrapY - 5}" width="${wrapW + 10}" height="${wrapH + 10}" fill="${wrapBg}" opacity="0.3" rx="12"/>
  <rect x="${wrapX}" y="${wrapY}" width="${wrapW}" height="${wrapH}" fill="${wrapBg}" stroke="${wrapBorder}" stroke-width="2.5" rx="10"/>
  <text x="${cx}" y="${wrapY + 28}" font-size="11" text-anchor="middle" fill="${wrapTextColor}" font-family="Arial, sans-serif" font-weight="bold" opacity="0.7">EMBALLAGE</text>
  <text x="${cx}" y="${wrapY + 50}" font-size="13" text-anchor="middle" fill="${wrapTextColor}" font-family="Arial, sans-serif" font-weight="600">${leafName}</text>
  <!-- Légende -->
  <rect x="10" y="${H - 72}" width="${W - 20}" height="52" fill="rgba(255,255,255,0.75)" rx="10"/>
  ${legendEl}
</svg>`;
}

// ─── Génère un PDF minimal contenant le SVG ───────────────────────────────────
function generatePDF(svgString: string, orderInfo: { bouquetSize: number; leafName: string; supplements: string[] }): Uint8Array {
  // On encode le SVG en base64 pour l'intégrer dans le PDF comme image XObject
  // Mais les PDF ne supportent pas SVG nativement — on va créer un PDF avec le SVG
  // rendu comme contenu de page via un stream PDF avec le SVG encodé en texte

  // Approche : PDF avec une page contenant le SVG comme annotation/image
  // En réalité on va créer un PDF simple avec les infos texte + le SVG encodé
  // La meilleure approche sans librairie : créer un PDF avec le SVG inline via un XObject Form

  const svgBase64 = btoa(unescape(encodeURIComponent(svgString)));
  const svgDataUri = `data:image/svg+xml;base64,${svgBase64}`;

  // Créer un HTML complet qui sera le "PDF" — on l'envoie comme pièce jointe HTML
  // car les PDF sans librairie sont très complexes. On va plutôt envoyer un HTML
  // bien formaté comme pièce jointe .html qui s'ouvre parfaitement dans tous les navigateurs.

  const html = `<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Aperçu Bouquet — Mira Flowers</title>
<style>
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Arial, sans-serif;
    background: #f9f0f2;
    display: flex;
    justify-content: center;
    align-items: flex-start;
    min-height: 100vh;
    padding: 32px 16px;
  }
  .card {
    background: #fff;
    border-radius: 20px;
    box-shadow: 0 8px 40px rgba(212,148,156,0.18);
    padding: 40px;
    max-width: 600px;
    width: 100%;
  }
  .header {
    text-align: center;
    margin-bottom: 28px;
  }
  .header h1 {
    font-size: 26px;
    color: #D4949C;
    font-family: Georgia, serif;
    margin-bottom: 6px;
  }
  .header p {
    font-size: 14px;
    color: #9ca3af;
  }
  .bouquet-preview {
    display: flex;
    justify-content: center;
    margin-bottom: 28px;
    background: #FFF5F5;
    border-radius: 16px;
    padding: 20px;
    border: 2px solid #F4C2C2;
  }
  .bouquet-preview img {
    max-width: 100%;
    height: auto;
  }
  .details {
    background: #FFF5F5;
    border-radius: 12px;
    padding: 20px;
    margin-bottom: 20px;
  }
  .details h2 {
    font-size: 15px;
    color: #D4949C;
    margin-bottom: 14px;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    font-weight: 700;
  }
  .detail-row {
    display: flex;
    justify-content: space-between;
    padding: 8px 0;
    border-bottom: 1px solid #F4C2C2;
    font-size: 14px;
  }
  .detail-row:last-child { border-bottom: none; }
  .detail-label { color: #9ca3af; font-weight: 600; }
  .detail-value { color: #374151; font-weight: 500; }
  .footer {
    text-align: center;
    margin-top: 24px;
    font-family: Georgia, serif;
    font-style: italic;
    color: #D4949C;
    font-size: 18px;
  }
</style>
</head>
<body>
  <div class="card">
    <div class="header">
      <h1>🌹 Mira Flowers</h1>
      <p>Aperçu de votre bouquet personnalisé</p>
    </div>
    <div class="bouquet-preview">
      <img src="${svgDataUri}" width="500" height="560" alt="Aperçu du bouquet" />
    </div>
    <div class="details">
      <h2>Détails du bouquet</h2>
      <div class="detail-row">
        <span class="detail-label">Nombre de roses</span>
        <span class="detail-value">${orderInfo.bouquetSize} rose${orderInfo.bouquetSize > 1 ? 's' : ''}</span>
      </div>
      <div class="detail-row">
        <span class="detail-label">Emballage</span>
        <span class="detail-value">${orderInfo.leafName}</span>
      </div>
      ${orderInfo.supplements.length > 0 ? `<div class="detail-row">
        <span class="detail-label">Extras</span>
        <span class="detail-value">${orderInfo.supplements.join(', ')}</span>
      </div>` : ''}
    </div>
    <div class="footer">Mira Flowers 🌹</div>
  </div>
</body>
</html>`;

  return new TextEncoder().encode(html);
}

serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    let params: any;
    if (req.method === 'GET') {
      const url = new URL(req.url);
      const data = url.searchParams.get('data');
      const format = url.searchParams.get('format') || 'svg';
      if (!data) throw new Error('Missing data param');
      params = JSON.parse(decodeURIComponent(data));
      params._format = format;
    } else {
      params = await req.json();
    }

    const svgString = generateSVGString({
      flowerColors: params.flowerColors || [],
      selectedLeaf: params.selectedLeaf || 'blanc-simple',
      bouquetSize: params.bouquetSize || 1,
      selectedLetter: params.selectedLetter || '',
      showGlitter: params.showGlitter || false,
      showCollerette: params.showCollerette || false,
      showLed: params.showLed || false,
    });

    const format = params._format || params.format || 'svg';

    if (format === 'html') {
      const SUPPLEMENT_NAMES: Record<string, string> = {
        'initial': 'Initiale', 'paillette': 'Paillettes', 'mini-noeud-perle': 'Mini nœud perle',
        'broche-diamant': 'Broche diamant', 'collerette': 'Collerette', 'perso-ruban': 'Ruban personnalisé',
        'broche-birthday': 'Broche Birthday', 'feuillage': 'Feuillage', 'broche-perle': 'Broche perle',
        'papillon': 'Papillon', 'led': 'LEDs', 'noeud-ruban': 'Nœud ruban',
        'peluche-incruste': 'Peluche incrusté', 'grand-noeud-perle': 'Grand nœud perle',
        'couronne': 'Couronne', 'mini-peluche': 'Mini peluche',
      };
      const supplements = (params.selectedSupplements || []).map((s: string) => SUPPLEMENT_NAMES[s] || s);
      const leafName = LEAF_NAMES[params.selectedLeaf] || params.selectedLeaf || 'Blanc simple';
      const htmlBytes = generatePDF(svgString, {
        bouquetSize: params.bouquetSize || 1,
        leafName,
        supplements,
      });
      return new Response(htmlBytes, {
        headers: {
          ...corsHeaders,
          'Content-Type': 'text/html; charset=utf-8',
          'Cache-Control': 'no-cache',
        },
      });
    }

    // Par défaut : SVG
    return new Response(svgString, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'image/svg+xml',
        'Cache-Control': 'public, max-age=3600',
      },
    });
  } catch (error) {
    console.error('Error generating bouquet image:', error);
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
