import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ================================================================== */
/*  Géométries procédurales (générées une fois, partagées)             */
/* ================================================================== */

let roseCache: THREE.BufferGeometry | null = null;

/**
 * Pétale « coquille » lisse : morceau de sphère dont le haut est arrondi
 * et légèrement roulé vers l'extérieur. Aucune arête → rendu net.
 * cy : hauteur du centre de la sphère, R : rayon, a : direction (rad),
 * span : ouverture horizontale (rad), t0/t1 : angles polaires haut/bas.
 */
function shellPetal(R: number, cy: number, a: number, span: number, t0: number, t1: number, lip: number, tone: number) {
  const SU = 16;
  const SV = 12;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= SV; j++) {
    const v = j / SV; // 0 = bord du haut, 1 = base
    for (let i = 0; i <= SU; i++) {
      const u = (i / SU) * 2 - 1; // -1 .. 1
      const phi = a + (u * span) / 2;
      // bord supérieur arrondi : les côtés du pétale commencent plus bas
      const top = t0 + (1 - Math.sqrt(Math.max(0, 1 - u * u))) * 0.55;
      const theta = top + v * (t1 - top);
      const rr = R * (1 + lip * Math.pow(1 - v, 3));
      positions.push(Math.sin(theta) * Math.sin(phi) * rr, cy + Math.cos(theta) * rr, Math.sin(theta) * Math.cos(phi) * rr);
      const crease = 1 - 0.22 * Math.pow(Math.abs(u), 3);
      const shade = Math.min(1, tone * crease * (0.6 + 0.4 * Math.pow(1 - v, 0.8)));
      colors.push(shade, shade, shade);
    }
  }
  const row = SU + 1;
  for (let j = 0; j < SV; j++) {
    for (let i = 0; i < SU; i++) {
      const p = j * row + i;
      indices.push(p, p + row, p + 1, p + 1, p + row, p + row + 1);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.setIndex(indices);
  return g;
}

/**
 * Tête de rose « propre » : coquilles lisses emboîtées en spirale,
 * silhouette en dôme (cœur un peu plus haut), comme une rose éternelle.
 * Rayon ≈ 0.5, base vers y = 0.
 */
export function getRoseGeometry() {
  if (roseCache) return roseCache;
  const parts: THREE.BufferGeometry[] = [];
  const DEG = Math.PI / 180;
  // R : rayon de la coquille, n : pétales, top : hauteur du haut des pétales,
  // t0 : ouverture du haut, lip : bord roulé, tone : clarté, rot : décalage
  const RINGS = [
    { R: 0.07, n: 3, top: 0.33, t0: 8, lip: 0.0, tone: 0.78, rot: 0 },
    { R: 0.13, n: 3, top: 0.33, t0: 16, lip: 0.04, tone: 0.84, rot: 1.0 },
    { R: 0.2, n: 4, top: 0.32, t0: 24, lip: 0.06, tone: 0.9, rot: 0.3 },
    { R: 0.28, n: 5, top: 0.3, t0: 33, lip: 0.08, tone: 0.95, rot: 1.2 },
    { R: 0.37, n: 5, top: 0.27, t0: 42, lip: 0.1, tone: 1.0, rot: 0.55 },
    { R: 0.46, n: 6, top: 0.22, t0: 52, lip: 0.12, tone: 1.0, rot: 1.6 },
  ];
  for (const ring of RINGS) {
    const t0 = ring.t0 * DEG;
    const cy = ring.top - Math.cos(t0) * ring.R;
    const span = ((Math.PI * 2) / ring.n) * 1.45;
    for (let i = 0; i < ring.n; i++) {
      const a = ring.rot + (i / ring.n) * Math.PI * 2;
      parts.push(shellPetal(ring.R, cy, a, span, t0, 100 * DEG, ring.lip, ring.tone));
    }
  }
  // Petit bouton central
  const bud = new THREE.SphereGeometry(0.045, 12, 10);
  bud.scale(1, 1.3, 1);
  bud.translate(0, 0.27, 0);
  bud.deleteAttribute('uv');
  bud.deleteAttribute('normal');
  const budColors = new Float32Array(bud.attributes.position.count * 3).fill(0.45);
  bud.setAttribute('color', new THREE.BufferAttribute(budColors, 3));
  parts.forEach((p) => { if (p.getAttribute('uv')) p.deleteAttribute('uv'); });
  const merged = mergeGeometries([...parts, bud]);
  merged.computeVertexNormals();
  merged.computeBoundingSphere();
  parts.forEach((p) => p.dispose());
  bud.dispose();
  roseCache = merged;
  return merged;
}

/** Feuille d'emballage pointue (comme les pointes de l'aperçu 2D). */
export function wrapSheet(width: number, height: number, hugRadius: number, paperHex = '#ffffff', borderHex: string | null = null) {
  const g = new THREE.PlaneGeometry(1, 1, 18, 16);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const paper = new THREE.Color(paperHex);
  const border = borderHex ? new THREE.Color(borderHex) : paper;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getY(i) + 0.5;
    // liseré : colonne extérieure + pointe
    const edge = Math.abs(u) > 0.47 || v > 0.95;
    const c = edge ? border : paper;
    colors.push(c.r, c.g, c.b);
    const taper = (1 - Math.pow(v, 2.4) * 0.88) * (0.62 + 0.38 * Math.min(1, v * 2.5));
    const x = u * width * taper;
    const y = v * height;
    // épouse le bouquet, puis le haut se recourbe doucement vers l'extérieur
    const z = (x * x) / (2 * hugRadius) - 0.18 * Math.pow(v, 2.6) * height;
    pos.setXYZ(i, x, y, z);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  g.computeVertexNormals();
  return g;
}

/** Corps conique de l'emballage sous les fleurs. */
export function wrapCone(topRadius: number) {
  const pts = [
    new THREE.Vector2(0.16, -2.15),
    new THREE.Vector2(0.2, -1.85),
    new THREE.Vector2(0.24, -1.55),
    new THREE.Vector2(topRadius * 0.45, -1.0),
    new THREE.Vector2(topRadius * 0.8, -0.5),
    new THREE.Vector2(topRadius * 0.9, -0.38),
  ];
  return new THREE.LatheGeometry(pts, 48);
}

/** Feuille végétale simple. */
export function leafGeometry() {
  const g = new THREE.PlaneGeometry(1, 1, 4, 8);
  const pos = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i);
    const v = pos.getY(i) + 0.5;
    const w = Math.sin(Math.PI * v) * 0.45;
    pos.setXYZ(i, u * w, v, Math.abs(u) * 0.25 - 0.1 * v * v);
  }
  g.computeVertexNormals();
  return g;
}

/** Aile de papillon. */
export function wingGeometry() {
  const s = new THREE.Shape();
  s.moveTo(0, 0);
  s.bezierCurveTo(0.15, 0.25, 0.55, 0.35, 0.5, 0.05);
  s.bezierCurveTo(0.45, -0.15, 0.2, -0.25, 0, 0);
  return new THREE.ShapeGeometry(s, 12);
}

/** Bande de ruban qui épouse le dôme du bouquet (avec UV pour le texte). */
export function ribbonStrip(points: THREE.Vector3[], width: number) {
  const curve = new THREE.CatmullRomCurve3(points);
  const N = 80;
  const verts: number[] = [];
  const uvs: number[] = [];
  const idx: number[] = [];
  const up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    const p = curve.getPoint(t);
    const tan = curve.getTangent(t);
    const side = new THREE.Vector3().crossVectors(tan, up).normalize().multiplyScalar(width / 2);
    verts.push(p.x - side.x, p.y - side.y, p.z - side.z, p.x + side.x, p.y + side.y, p.z + side.z);
    uvs.push(1 - t, 0, 1 - t, 1);
    if (i < N) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/* ================================================================== */
/*  Textures dessinées sur canvas (aucun fichier à télécharger)        */
/* ================================================================== */

/** Points (x, y normalisés −0.5..0.5) formant une lettre, pour la dessiner en perles. */
export function letterPoints(letter: string, step = 3): [number, number][] {
  const size = 120;
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return [];
  ctx.fillStyle = '#000';
  ctx.font = `700 ${size * 0.95}px "Dancing Script", "Playfair Display", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(letter, size / 2, size / 2 + size * 0.04);
  const data = ctx.getImageData(0, 0, size, size).data;
  const pts: [number, number][] = [];
  for (let y = 0; y < size; y += step) {
    for (let x = 0; x < size; x += step) {
      if (data[(y * size + x) * 4 + 3] > 140) pts.push([x / size - 0.5, y / size - 0.5]);
    }
  }
  return pts;
}

export function textTexture(
  text: string,
  opts: { font: string; color: string | CanvasGradient | ((ctx: CanvasRenderingContext2D, w: number, h: number) => string | CanvasGradient); bg?: string; w?: number; h?: number; repeat?: number },
) {
  const w = opts.w ?? 1024;
  const h = opts.h ?? 256;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const draw = () => {
    ctx.clearRect(0, 0, w, h);
    if (opts.bg) {
      ctx.fillStyle = opts.bg;
      ctx.fillRect(0, 0, w, h);
      // reflets satinés
      const sheen = ctx.createLinearGradient(0, 0, 0, h);
      sheen.addColorStop(0, 'rgba(255,255,255,0.28)');
      sheen.addColorStop(0.45, 'rgba(255,255,255,0)');
      sheen.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = sheen;
      ctx.fillRect(0, 0, w, h);
    }
    ctx.font = opts.font;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = typeof opts.color === 'function' ? opts.color(ctx, w, h) : opts.color;
    ctx.shadowColor = 'rgba(0,0,0,0.25)';
    ctx.shadowBlur = 6;
    const n = opts.repeat ?? 1;
    for (let i = 0; i < n; i++) ctx.fillText(text, (w / n) * (i + 0.5), h / 2 + 4);
  };
  draw();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  // Redessine quand les polices web sont prêtes
  if (document.fonts?.ready) {
    document.fonts.ready.then(() => {
      draw();
      tex.needsUpdate = true;
    });
  }
  return tex;
}
