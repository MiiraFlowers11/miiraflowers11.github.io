import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/* ================================================================== */
/*  Géométries procédurales (générées une fois, partagées)             */
/* ================================================================== */

/**
 * Un pétale : plan subdivisé, galbé (creusé vers le cœur) et
 * légèrement recourbé vers l'extérieur au sommet.
 * Repère local : base en (0,0,0), hauteur sur +Y, côté concave vers +Z.
 */
function petal(width: number, height: number, cup: number, curl: number, seg = 7) {
  const g = new THREE.PlaneGeometry(1, 1, seg, seg + 3);
  const pos = g.attributes.position as THREE.BufferAttribute;
  const colors: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i); // -0.5 .. 0.5
    const v = pos.getY(i) + 0.5; // 0 .. 1
    // Pétale large et arrondi au sommet (ellipse), étroit à la base
    const ev = (v - 0.56) / 0.62;
    const profile = Math.sqrt(Math.max(0, 1 - ev * ev)) * (0.25 + 0.75 * Math.min(1, v * 2.2)) + 0.04;
    const x = u * width * profile;
    // bord supérieur légèrement ondulé
    const y = v * height * (1 + 0.04 * Math.cos(u * Math.PI * 2) * v * v);
    const z = (cup * x * x) / Math.max(width, 0.01) - curl * Math.pow(v, 3) * height;
    pos.setXYZ(i, x, y, z);
    // Dégradé : cœur du pétale plus sombre, bords plus clairs
    const shade = Math.min(1, 0.42 + 0.58 * Math.pow(v, 0.55) + 0.1 * Math.abs(u) * v);
    colors.push(shade, shade, shade);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  return g;
}

let roseCache: THREE.BufferGeometry | null = null;

/** Tête de rose complète (~22 pétales en spirale d'or). Rayon ≈ 0.5. */
export function getRoseGeometry() {
  if (roseCache) return roseCache;
  const parts: THREE.BufferGeometry[] = [];
  const N = 22;
  const golden = (137.5 * Math.PI) / 180;
  const m = new THREE.Matrix4();
  const e = new THREE.Euler(0, 0, 0, 'YXZ');
  const q = new THREE.Quaternion();
  for (let i = 0; i < N; i++) {
    const t = i / (N - 1);
    const theta = i * golden;
    const r = 0.01 + 0.12 * t;
    const g = petal(0.24 + 0.3 * t, 0.24 + 0.2 * t, 2.6 - 1.4 * t, 0.03 + 0.32 * t * t);
    e.set(-(0.08 + 0.95 * Math.pow(t, 1.4)), theta + Math.PI, 0);
    q.setFromEuler(e);
    m.compose(new THREE.Vector3(Math.sin(theta) * r, -0.06 * t, Math.cos(theta) * r), q, new THREE.Vector3(1, 1, 1));
    g.applyMatrix4(m);
    parts.push(g);
  }
  // Petit bouton central
  const bud = new THREE.SphereGeometry(0.05, 10, 8);
  bud.scale(1, 1.6, 1);
  bud.translate(0, 0.12, 0);
  bud.deleteAttribute('uv');
  const budColors = new Float32Array(bud.attributes.position.count * 3).fill(0.45);
  bud.setAttribute('color', new THREE.BufferAttribute(budColors, 3));
  parts.forEach((p) => p.deleteAttribute('uv'));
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
