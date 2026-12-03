import { Component, Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import * as THREE from 'three';
import { Canvas, useFrame, type ThreeEvent } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer, OrbitControls, Sparkles } from '@react-three/drei';
import { generateAllPositions, LEAF_TYPES } from '@/pages/bouquet-creator/components/bouquetData';
import { colorHex, type BouquetConfig } from '@/lib/pricing';
import { getRoseGeometry, leafGeometry, letterPoints, ribbonStrip, textTexture, wingGeometry, wrapCone, wrapSheet } from './geometry';

/* ================================================================== */
/*  API                                                                */
/* ================================================================== */

export interface Bouquet3DProps {
  config: Pick<BouquetConfig, 'bouquetSize' | 'flowerColors' | 'selectedLeaf'> & Partial<BouquetConfig>;
  /** Clic sur une rose (index identique au créateur 2D) */
  onFlowerClick?: (index: number) => void;
  interactive?: boolean;
  selectedIndex?: number | null;
  autoRotate?: boolean;
  /** Couleur du « pinceau » affichée au survol */
  paintHex?: string | null;
  className?: string;
  /** Hauteur de la caméra / cadrage plus serré pour les vignettes */
  compact?: boolean;
  /** Facteur de taille du bouquet dans le cadre (1 = défaut) */
  zoom?: number;
  /** Change de valeur → petite animation d’apparition (carrousel) */
  transitionKey?: string;
  /** false = pas de rotation à la souris/au doigt (rotation automatique seule, ne bloque pas le scroll mobile) */
  controls?: boolean;
}

const UNIT = 0.9 / 68; // 68 px (taille fleur 2D) → 0.9 unité 3D

/* ================================================================== */
/*  Calcul du placement des roses sur un dôme                          */
/* ================================================================== */

interface Placed {
  pos: THREE.Vector3;
  quat: THREE.Quaternion;
  top: THREE.Vector3; // point au sommet de la rose (pour poser un extra)
}

function useLayout(size: number) {
  return useMemo(() => {
    const flat = generateAllPositions(size);
    const dists = flat.map((p) => Math.hypot(p.x, p.y) * UNIT);
    const maxD = Math.max(0.0001, ...dists);
    const dome = size <= 2 ? 0.05 : Math.min(0.55, 0.18 + maxD * 0.2);
    const k = size <= 2 ? 0 : 0.55 / (maxD + 0.4);
    const up = new THREE.Vector3(0, 1, 0);
    const placed: Placed[] = flat.map((p, i) => {
      const x = p.x * UNIT;
      const z = p.y * UNIT;
      const d = dists[i] / maxD;
      const y = dome * (1 - d * d);
      const n = new THREE.Vector3(x * k, 1, z * k).normalize();
      const quat = new THREE.Quaternion().setFromUnitVectors(up, n);
      quat.multiply(new THREE.Quaternion().setFromAxisAngle(up, i * 2.399));
      const pos = new THREE.Vector3(x, y, z);
      const top = pos.clone().add(n.clone().multiplyScalar(0.3));
      return { pos, quat, top };
    });
    const radius = maxD + 0.48;
    return { placed, radius, dome };
  }, [size]);
}

/* ================================================================== */
/*  Roses (une seule InstancedMesh → index de clic = index de fleur)   */
/* ================================================================== */

const EMPTY_COLOR = new THREE.Color('#E9E2DF');

function Roses({
  placed,
  colors,
  interactive,
  onFlowerClick,
  selectedIndex,
  paintHex,
}: {
  placed: Placed[];
  colors: (string | null)[];
  interactive: boolean;
  onFlowerClick?: (i: number) => void;
  selectedIndex?: number | null;
  paintHex?: string | null;
}) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const [hovered, setHovered] = useState<number | null>(null);
  const geometry = useMemo(() => getRoseGeometry(), []);
  const material = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: 0.48,
        sheen: 0.3,
        sheenRoughness: 0.45,
        sheenColor: new THREE.Color('#ffe6ea'),
        clearcoat: 0.15,
        clearcoatRoughness: 0.6,
        side: THREE.DoubleSide,
      }),
    [],
  );
  useEffect(() => () => material.dispose(), [material]);

  const tmp = useMemo(() => new THREE.Object3D(), []);
  const col = useMemo(() => new THREE.Color(), []);
  const scales = useRef<number[]>([]);

  // Couleurs par instance
  useLayoutEffect(() => {
    const mesh = ref.current;
    if (!mesh) return;
    placed.forEach((_, i) => {
      const c = colors[i];
      if (hovered === i && paintHex && interactive) col.set(paintHex).lerp(new THREE.Color('#ffffff'), 0.15);
      else if (c) col.set(colorHex(c));
      else col.copy(EMPTY_COLOR);
      mesh.setColorAt(i, col);
    });
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  }, [placed, colors, hovered, paintHex, interactive, col]);

  // Matrices (avec petite animation d'échelle au survol / sélection)
  useFrame((_, dt) => {
    const mesh = ref.current;
    if (!mesh) return;
    let dirty = false;
    placed.forEach((p, i) => {
      const target = i === hovered && interactive ? 1.14 : i === selectedIndex ? 1.1 : 1;
      const cur = scales.current[i] ?? 0.001;
      const next = cur + (target - cur) * Math.min(1, dt * 10);
      if (Math.abs(next - cur) > 0.0005 || scales.current[i] === undefined) {
        scales.current[i] = next;
        tmp.position.copy(p.pos);
        tmp.quaternion.copy(p.quat);
        tmp.scale.setScalar(next * 1.32);
        tmp.updateMatrix();
        mesh.setMatrixAt(i, tmp.matrix);
        dirty = true;
      }
    });
    if (dirty) {
      mesh.instanceMatrix.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  });

  useEffect(() => {
    scales.current = [];
  }, [placed]);

  return (
    <instancedMesh
      key={placed.length}
      ref={ref}
      args={[geometry, material, placed.length]}
      castShadow
      onPointerMove={(e: ThreeEvent<PointerEvent>) => {
        if (!interactive) return;
        e.stopPropagation();
        if (e.instanceId !== undefined && e.instanceId !== hovered) setHovered(e.instanceId);
        document.body.style.cursor = 'pointer';
      }}
      onPointerOut={() => {
        setHovered(null);
        document.body.style.cursor = '';
      }}
      onClick={(e: ThreeEvent<MouseEvent>) => {
        if (!interactive || !onFlowerClick || e.instanceId === undefined) return;
        if (e.delta > 6) return; // c'était une rotation, pas un clic
        e.stopPropagation();
        onFlowerClick(e.instanceId);
      }}
    />
  );
}

/* ================================================================== */
/*  Emballage                                                          */
/* ================================================================== */

const RIBBON_FOR_LEAF: Record<string, string> = {
  'blanc-simple': '#E8A0A8',
  'blanc-dore': '#D4AF37',
  'noir-simple': '#C9A0A6',
  'noir-dore': '#D4AF37',
  'blanc-bordure-blanc': '#F4C2C2',
  'noir-bordure-noir': '#E8E8E8',
  'rose-bordure-rose': '#FFFFFF',
  'rose-mate': '#FFFFFF',
  'noir-mate': '#C9A0A6',
  'blanc-mate': '#E8A0A8',
  'rose-bordure-dore': '#D4AF37',
};

function Wrap({ leafId, radius, size }: { leafId: string; radius: number; size: number }) {
  const leaf = LEAF_TYPES.find((l) => l.id === leafId) ?? LEAF_TYPES[0];
  const spikes = size <= 1 ? 6 : size <= 5 ? 8 : size <= 10 ? 10 : size <= 15 ? 11 : size <= 20 ? 12 : size <= 25 ? 14 : 16;
  // « Noir bordure noir » = papier noir translucide fumé bordé de noir (signature Mira)
  const translucent = leafId === 'noir-bordure-noir';
  const paperHex = translucent ? '#3A3A3A' : leaf.color === '#FFFFFF' ? '#FBF8F6' : leaf.color;
  // Liseré visible : doré, ou blanc/noir/rose légèrement contrasté pour les « bordure » de même couleur
  const borderHex =
    leaf.border === 'none'
      ? null
      : leaf.border === '#D4AF37'
        ? '#E2BF55'
        : translucent
          ? '#050505'
          : leaf.border === leaf.color
          ? new THREE.Color(leaf.border).offsetHSL(0, 0, leaf.color === '#2C2C2C' ? 0.12 : -0.06).getStyle()
          : leaf.border;
  const ringR = radius * 0.86;

  const geo = useMemo(() => {
    const w = ((2 * Math.PI * ringR) / spikes) * 2.1;
    const h = 0.98 + radius * 0.22;
    return {
      sheet: wrapSheet(w, h, ringR, paperHex, borderHex),
      cone: wrapCone(ringR + 0.02),
    };
  }, [ringR, spikes, radius, paperHex, borderHex]);
  useEffect(
    () => () => {
      geo.sheet.dispose();
      geo.cone.dispose();
    },
    [geo],
  );

  const sheetMat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        vertexColors: true,
        roughness: leaf.matte ? 0.95 : leaf.color === '#2C2C2C' ? 0.4 : 0.6,
        sheen: leaf.matte ? 0 : 0.5,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
        transparent: translucent,
        opacity: translucent ? 0.62 : 1,
        depthWrite: !translucent,
      }),
    [leaf.color, leaf.matte, translucent],
  );
  const paper = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: paperHex,
        roughness: leaf.matte ? 0.95 : leaf.color === '#2C2C2C' ? 0.4 : 0.6,
        sheen: leaf.matte ? 0 : 0.5,
        sheenColor: new THREE.Color('#ffffff'),
        side: THREE.DoubleSide,
      }),
    [paperHex, leaf.color, leaf.matte],
  );
  useEffect(() => () => {
    paper.dispose();
    sheetMat.dispose();
  }, [paper, sheetMat]);

  const sheets = Array.from({ length: spikes }, (_, i) => (i / spikes) * Math.PI * 2);
  const ribbon = RIBBON_FOR_LEAF[leafId] ?? '#E8A0A8';

  return (
    <group>
      {sheets.map((theta, i) => {
        const open = 0.2 + (i % 2) * 0.07;
        const r = ringR * 0.92 + (i % 2) * 0.03;
        const t2 = theta + (i % 2) * (Math.PI / spikes) * 0.15;
        return (
          <group key={i} position={[Math.sin(t2) * r, -0.85, Math.cos(t2) * r]} rotation={[-open, t2 + Math.PI, 0, 'YXZ']}>
            <mesh geometry={geo.sheet} material={sheetMat} castShadow receiveShadow />
          </group>
        );
      })}
      <mesh geometry={geo.cone} material={paper} castShadow receiveShadow />
      {/* Nœud du bouquet */}
      <group position={[0, -1.62, 0]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.27, 0.045, 12, 40]} />
          <meshStandardMaterial color={ribbon} metalness={ribbon === '#D4AF37' ? 0.85 : 0.1} roughness={0.3} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.2, 0.02, 0.28]} rotation={[0.2, 0, s * 0.9]} scale={[1, 0.55, 0.35]}>
            <torusGeometry args={[0.15, 0.045, 10, 30]} />
            <meshStandardMaterial color={ribbon} metalness={ribbon === '#D4AF37' ? 0.85 : 0.1} roughness={0.3} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`t${s}`} position={[s * 0.1, -0.22, 0.29]} rotation={[0, 0, s * 0.25]}>
            <boxGeometry args={[0.07, 0.38, 0.012]} />
            <meshStandardMaterial color={ribbon} metalness={ribbon === '#D4AF37' ? 0.85 : 0.1} roughness={0.3} />
          </mesh>
        ))}
        <mesh position={[0, 0.02, 0.29]}>
          <sphereGeometry args={[0.06, 16, 12]} />
          <meshStandardMaterial color={ribbon} metalness={ribbon === '#D4AF37' ? 0.85 : 0.1} roughness={0.3} />
        </mesh>
      </group>
    </group>
  );
}

/* ================================================================== */
/*  Extras                                                             */
/* ================================================================== */

const pearlMat = () =>
  new THREE.MeshPhysicalMaterial({ color: '#FFF8F0', roughness: 0.18, metalness: 0.05, clearcoat: 1, clearcoatRoughness: 0.1, sheen: 1, sheenColor: new THREE.Color('#ffe9f0') });
const goldMat = () => new THREE.MeshStandardMaterial({ color: '#D9B44A', metalness: 0.95, roughness: 0.22 });

function PearlRing({ radius, y, count, size, dark = false }: { radius: number; y: number; count: number; size: number; dark?: boolean }) {
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(
    () => (dark ? new THREE.MeshPhysicalMaterial({ color: '#141414', roughness: 0.2, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.08 }) : pearlMat()),
    [dark],
  );
  useEffect(() => () => mat.dispose(), [mat]);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      o.position.set(Math.sin(a) * radius, y + Math.sin(a * 6) * 0.015, Math.cos(a) * radius);
      o.scale.setScalar(i % 3 === 0 ? 1.25 : 1);
      o.updateMatrix();
      ref.current?.setMatrixAt(i, o.matrix);
    }
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [radius, y, count]);
  return (
    <instancedMesh key={count} ref={ref} args={[undefined, mat, count]} castShadow>
      <sphereGeometry args={[size, 14, 10]} />
    </instancedMesh>
  );
}

function PearlLetter({ letter, position, scale }: { letter: string; position: THREE.Vector3; scale: number }) {
  const [pts, setPts] = useState(() => letterPoints(letter));
  // La lettre manuscrite (Dancing Script) peut ne pas être encore chargée : on redessine dès qu'elle l'est
  useEffect(() => {
    let alive = true;
    setPts(letterPoints(letter));
    document.fonts?.load('700 100px "Dancing Script"').then(() => alive && setPts(letterPoints(letter))).catch(() => {});
    return () => {
      alive = false;
    };
  }, [letter]);
  const ref = useRef<THREE.InstancedMesh>(null);
  const mat = useMemo(pearlMat, []);
  useLayoutEffect(() => {
    const o = new THREE.Object3D();
    pts.forEach(([x, y], i) => {
      o.position.set(x * scale, 0, y * scale);
      o.updateMatrix();
      ref.current?.setMatrixAt(i, o.matrix);
    });
    if (ref.current) ref.current.instanceMatrix.needsUpdate = true;
  }, [pts, scale]);
  if (!pts.length) return null;
  return (
    <group position={position} rotation={[0.45, 0, 0]}>
      <instancedMesh key={pts.length} ref={ref} args={[undefined, mat, pts.length]} castShadow>
        <sphereGeometry args={[scale * 0.02, 8, 6]} />
      </instancedMesh>
    </group>
  );
}

function LedRing({ radius, y }: { radius: number; y: number }) {
  const group = useRef<THREE.Group>(null);
  const count = Math.max(14, Math.round(radius * 18));
  useFrame(({ clock }) => {
    group.current?.children.forEach((c, i) => {
      const s = 0.75 + 0.35 * Math.sin(clock.elapsedTime * 3 + i * 1.7);
      c.scale.setScalar(s);
    });
  });
  return (
    <group>
      <group ref={group}>
        {Array.from({ length: count }, (_, i) => {
          const a = (i / count) * Math.PI * 2;
          const r = radius * (0.55 + 0.4 * ((i * 7) % 5) / 5);
          return (
            <mesh key={i} position={[Math.sin(a) * r, y + 0.12 + ((i * 3) % 4) * 0.05, Math.cos(a) * r]}>
              <sphereGeometry args={[0.03, 10, 8]} />
              <meshBasicMaterial color="#FFFFFF" toneMapped={false} />
            </mesh>
          );
        })}
      </group>
      <pointLight position={[0, y + 0.6, 0]} intensity={2.2} distance={4} color="#EEF4FF" />
    </group>
  );
}

function BirthdayPlaque({ position }: { position: THREE.Vector3 }) {
  const tex = useMemo(
    () =>
      textTexture('Happy Birthday', {
        font: '700 150px "Dancing Script", cursive',
        color: (ctx, w) => {
          const g = ctx.createLinearGradient(0, 0, w, 0);
          g.addColorStop(0, '#B8860B');
          g.addColorStop(0.5, '#FFE58A');
          g.addColorStop(1, '#C9952C');
          return g;
        },
      }),
    [],
  );
  useEffect(() => () => tex.dispose(), [tex]);
  return (
    <mesh position={position} rotation={[-0.5, 0, 0]}>
      <planeGeometry args={[2.1, 0.52]} />
      <meshStandardMaterial map={tex} transparent metalness={0.4} roughness={0.3} side={THREE.DoubleSide} depthWrite={false} />
    </mesh>
  );
}

function TextRibbon({ text, color, radius, dome }: { text: string; color: string; radius: number; dome: number }) {
  const geo = useMemo(() => {
    const pts: THREE.Vector3[] = [];
    const R = radius * 0.95;
    for (let i = 0; i <= 8; i++) {
      const t = i / 8;
      const x = -R + 2 * R * t;
      const z = -R * 0.35 + R * 0.8 * t;
      const d = Math.min(1, Math.hypot(x, z) / Math.max(radius - 0.4, 0.3));
      pts.push(new THREE.Vector3(x, dome * (1 - d * d) + 0.34, z));
    }
    return ribbonStrip(pts, 0.26);
  }, [radius, dome]);
  const tex = useMemo(() => {
    const dark = color.toUpperCase() === '#FFFFFF';
    const t = textTexture(text || ' ', {
      font: 'italic 600 120px "Playfair Display", Georgia, serif',
      color: dark ? '#2C2C2C' : '#E2BF55',
      bg: color,
      w: 2048,
      h: 200,
      repeat: 2,
    });
    return t;
  }, [text, color]);
  useEffect(() => () => {
    geo.dispose();
    tex.dispose();
  }, [geo, tex]);
  return (
    <mesh geometry={geo} castShadow>
      <meshStandardMaterial map={tex} roughness={0.3} metalness={0.15} side={THREE.DoubleSide} />
    </mesh>
  );
}

/** Emballage cadeau : voile transparent bombé sur le dessus + grand nœud satiné. */
function GiftWrap3D({ radius, dome }: { radius: number; dome: number }) {
  const R = radius * 0.98;
  const h = dome + 0.42;
  const satin = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#E48E9E', roughness: 0.35, sheen: 0.25, sheenColor: new THREE.Color('#ffd9e0'), clearcoat: 0.5 }), []);
  useEffect(() => () => satin.dispose(), [satin]);
  return (
    <group>
      {/* Voile : calotte transparente */}
      <mesh position={[0, -0.05, 0]} scale={[R, h, R]} renderOrder={10}>
        <sphereGeometry args={[1, 48, 24, 0, Math.PI * 2, 0, Math.PI / 2]} />
        <meshPhysicalMaterial color="#ffffff" transparent opacity={0.22} roughness={0.12} metalness={0} clearcoat={1} side={THREE.DoubleSide} depthWrite={false} />
      </mesh>
      {/* Nœud posé à l'avant du sommet */}
      <group position={[0, h - 0.05, R * 0.3]} rotation={[-0.35, 0, 0]} scale={0.8 + radius * 0.55}>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[s * 0.17, 0.02, 0]} rotation={[0, 0, s * 0.35]} scale={[1, 0.62, 0.42]} material={satin}>
            <torusGeometry args={[0.15, 0.05, 12, 32]} />
          </mesh>
        ))}
        {[-1, 1].map((s) => (
          <mesh key={`t${s}`} position={[s * 0.08, -0.2, 0.02]} rotation={[0.2, 0, s * 0.3]} material={satin}>
            <boxGeometry args={[0.075, 0.34, 0.014]} />
          </mesh>
        ))}
        <mesh material={satin} scale={[1, 0.85, 0.8]}>
          <sphereGeometry args={[0.065, 16, 12]} />
        </mesh>
      </group>
    </group>
  );
}

function Teddy({ position, scale = 1, rotation = 0 }: { position: THREE.Vector3 | [number, number, number]; scale?: number; rotation?: number }) {
  const fur = <meshPhysicalMaterial color="#C8A27A" roughness={0.9} sheen={1} sheenColor="#F3DCC0" />;
  const dark = <meshStandardMaterial color="#3B2A22" roughness={0.4} />;
  return (
    <group position={position} scale={scale} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0, 0]}>
        <sphereGeometry args={[0.32, 24, 18]} />
        {fur}
      </mesh>
      <mesh position={[0, 0.42, 0.02]}>
        <sphereGeometry args={[0.26, 24, 18]} />
        {fur}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.2, 0.62, 0]}>
          <sphereGeometry args={[0.09, 14, 10]} />
          {fur}
        </mesh>
      ))}
      <mesh position={[0, 0.36, 0.22]} scale={[1, 0.8, 0.8]}>
        <sphereGeometry args={[0.1, 14, 10]} />
        <meshPhysicalMaterial color="#EBD3B5" roughness={0.9} />
      </mesh>
      <mesh position={[0, 0.39, 0.3]}>
        <sphereGeometry args={[0.035, 10, 8]} />
        {dark}
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={`e${s}`} position={[s * 0.09, 0.5, 0.22]}>
          <sphereGeometry args={[0.03, 10, 8]} />
          {dark}
        </mesh>
      ))}
      <mesh position={[0, 0.2, 0.18]} rotation={[0.3, 0, 0]}>
        <torusGeometry args={[0.12, 0.02, 8, 24, Math.PI]} />
        <meshStandardMaterial color="#E8204A" />
      </mesh>
    </group>
  );
}

function Butterfly() {
  const l = useRef<THREE.Mesh>(null);
  const r = useRef<THREE.Mesh>(null);
  const geo = useMemo(() => wingGeometry(), []);
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#E6C35C', metalness: 0.85, roughness: 0.25, side: THREE.DoubleSide }), []);
  useEffect(() => () => {
    geo.dispose();
    mat.dispose();
  }, [geo, mat]);
  useFrame(({ clock }) => {
    const a = 0.35 + Math.sin(clock.elapsedTime * 6) * 0.35;
    if (l.current) l.current.rotation.y = a;
    if (r.current) r.current.rotation.y = -a;
  });
  return (
    <group scale={0.45} rotation={[-Math.PI / 2.4, 0, 0]}>
      <mesh ref={r} geometry={geo} material={mat} />
      <mesh ref={l} geometry={geo} material={mat} scale={[-1, 1, 1]} />
      <mesh>
        <capsuleGeometry args={[0.025, 0.25, 4, 8]} />
        <meshStandardMaterial color="#5A4630" />
      </mesh>
    </group>
  );
}

function PearlBow({ size, color }: { size: number; color?: string }) {
  const mat = useMemo(() => (color ? new THREE.MeshStandardMaterial({ color, roughness: 0.35 }) : pearlMat()), [color]);
  useEffect(() => () => mat.dispose(), [mat]);
  const pearls: [number, number][] = [];
  for (let i = 0; i < 12; i++) {
    const t = (i / 12) * Math.PI * 2;
    pearls.push([0.11 + Math.cos(t) * 0.1, Math.sin(t) * 0.06]);
    pearls.push([-0.11 - Math.cos(t) * 0.1, Math.sin(t) * 0.06]);
  }
  return (
    <group scale={size} rotation={[-Math.PI / 2.6, 0, 0]}>
      {pearls.map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0]} material={mat}>
          <sphereGeometry args={[0.022, 10, 8]} />
        </mesh>
      ))}
      <mesh material={mat}>
        <sphereGeometry args={[0.04, 12, 10]} />
      </mesh>
    </group>
  );
}

function Accessory({ id, ribbonBowColor }: { id: string; ribbonBowColor?: string }) {
  const pmat = useMemo(pearlMat, []);
  const gmat = useMemo(goldMat, []);
  useEffect(() => () => {
    pmat.dispose();
    gmat.dispose();
  }, [pmat, gmat]);
  const leaf = useMemo(() => leafGeometry(), []);
  switch (id) {
    case 'broche-diamant':
      // Petit brillant taille ronde (couronne + pavillon) sur monture argentée fine
      return (
        <group position={[0, 0.01, 0]}>
          <mesh position={[0, 0.012, 0]}>
            <cylinderGeometry args={[0.022, 0.042, 0.022, 8]} />
            <meshPhysicalMaterial color="#F4FAFF" roughness={0} metalness={0} clearcoat={1} clearcoatRoughness={0} ior={2.4} envMapIntensity={2.5} flatShading />
          </mesh>
          <mesh position={[0, -0.016, 0]} rotation={[Math.PI, 0, 0]}>
            <coneGeometry args={[0.042, 0.035, 8]} />
            <meshPhysicalMaterial color="#E3EEF8" roughness={0} metalness={0} clearcoat={1} envMapIntensity={2.5} flatShading />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.044, 0.006, 6, 24]} />
            <meshStandardMaterial color="#E4E7EA" metalness={0.95} roughness={0.2} />
          </mesh>
        </group>
      );
    case 'broche-perle':
      // Quelques petites perles blanches posées sur la rose
      return (
        <group position={[0, 0.005, 0]}>
          {[
            [0, 0.012, 0, 0.022],
            [0, 0, -0.075, 0.017],
            [0.071, 0, -0.023, 0.017],
            [0.044, 0, 0.061, 0.017],
            [-0.044, 0, 0.061, 0.017],
            [-0.071, 0, -0.023, 0.017],
          ].map(([x, y, z, r], i) => (
            <mesh key={i} position={[x, y, z]} material={pmat}>
              <sphereGeometry args={[r, 12, 10]} />
            </mesh>
          ))}
        </group>
      );
    case 'mini-noeud-perle':
      return <PearlBow size={0.8} />;
    case 'grand-noeud-perle':
      return <PearlBow size={1.5} />;
    case 'noeud-ruban':
      return <PearlBow size={1.2} color={ribbonBowColor ?? '#E8204A'} />;
    case 'papillon':
      return <Butterfly />;
    case 'couronne':
      return (
        <group position={[0, 0.03, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={gmat}>
            <torusGeometry args={[0.12, 0.018, 8, 32]} />
          </mesh>
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2;
            return (
              <group key={i} position={[Math.sin(a) * 0.12, 0.06, Math.cos(a) * 0.12]}>
                <mesh material={gmat}>
                  <coneGeometry args={[0.025, 0.1, 6]} />
                </mesh>
                <mesh position={[0, 0.06, 0]} material={pmat}>
                  <sphereGeometry args={[0.02, 10, 8]} />
                </mesh>
              </group>
            );
          })}
        </group>
      );
    case 'mini-peluche':
      return <Teddy position={[0, 0.05, 0]} scale={0.35} />;
    case 'feuillage':
      return (
        <group>
          {[0, 2.1, 4.2].map((a) => (
            <mesh key={a} geometry={leaf} rotation={[-1.1, a, 0]} scale={0.32}>
              <meshStandardMaterial color="#5E8C5A" roughness={0.6} side={THREE.DoubleSide} />
            </mesh>
          ))}
        </group>
      );
    default:
      return (
        <mesh material={pmat}>
          <sphereGeometry args={[0.05, 14, 10]} />
        </mesh>
      );
  }
}

/* ================================================================== */
/*  Scène                                                              */
/* ================================================================== */

function Scene(props: Bouquet3DProps) {
  const { config, interactive = false, onFlowerClick, selectedIndex, paintHex } = props;
  const size = config.bouquetSize;
  const { placed, radius, dome } = useLayout(size);
  const supps = config.selectedSupplements ?? [];
  const colors = useMemo(() => Array.from({ length: size }, (_, i) => config.flowerColors[i] ?? null), [config.flowerColors, size]);
  const centerTop = placed[0]?.top ?? new THREE.Vector3(0, 0.3, 0);
  const groupRef = useRef<THREE.Group>(null);
  const spinRef = useRef<THREE.Group>(null);

  useLayoutEffect(() => {
    groupRef.current?.scale.setScalar(0.7);
  }, [props.transitionKey]);

  // Entrée douce + rotation lente quand il n'y a pas de contrôles
  useFrame((_, dt) => {
    const g = groupRef.current;
    if (g && g.scale.x < 0.999) g.scale.setScalar(Math.min(1, g.scale.x + (1 - g.scale.x) * Math.min(1, dt * 5)));
    if (props.controls === false && spinRef.current) spinRef.current.rotation.y += dt * 0.28;
  });

  // Cadrage automatique : le bouquet entier tient toujours dans l'image
  const top = dome + 0.45;
  const bottom = -2.2;
  const fit = Math.min(2.55 / (top - bottom), 2.9 / (radius * 2.7)) * (props.zoom ?? 1);
  const offY = 0.15 - ((top + bottom) / 2) * fit;

  const placements = config.supplementPlacements ?? {};
  const placedExtras: { id: string; idx: number }[] = [];
  Object.entries(placements).forEach(([id, idxs]) => {
    if (id === 'broche-birthday' || !supps.includes(id)) return;
    idxs.forEach((idx) => idx < placed.length && placedExtras.push({ id, idx }));
  });

  return (
    <>
    <group position={[0, offY, 0]} scale={fit}>
     <group ref={spinRef}>
      <group ref={groupRef}>
        <Roses placed={placed} colors={colors} interactive={interactive} onFlowerClick={onFlowerClick} selectedIndex={selectedIndex} paintHex={paintHex} />
        <Wrap leafId={config.selectedLeaf} radius={radius} size={size} />

        {supps.includes('collerette') && <PearlRing radius={radius * 1.0} y={0.16} count={Math.round(radius * 36)} size={0.05} dark={config.colleretteColor === '#1A1A1A'} />}
        {supps.includes('led') && <LedRing radius={radius * 0.8} y={dome * 0.4} />}
        {supps.includes('initial') && config.selectedLetter && (
          <PearlLetter letter={config.selectedLetter} position={centerTop.clone().add(new THREE.Vector3(0, 0.08, 0))} scale={Math.min(2.1, 0.8 + radius * 0.5)} />
        )}
        {supps.includes('broche-birthday') && <BirthdayPlaque position={centerTop.clone().add(new THREE.Vector3(0, 0.12, 0.05))} />}
        {supps.includes('perso-ruban') && <TextRibbon text={config.ribbonText ?? ''} color={config.ribbonColor ?? '#E8204A'} radius={radius} dome={dome} />}
        {supps.includes('peluche-incruste') && <Teddy position={[0, dome + 0.1, -radius * 0.45]} scale={0.75 + radius * 0.1} />}
        {supps.includes('emballage-cadeau') && <GiftWrap3D radius={radius} dome={dome} />}
        {supps.includes('paillette') && (
          <Sparkles count={Math.round(30 + radius * 40)} scale={[radius * 2, 0.9, radius * 2]} position={[0, dome * 0.6 + 0.2, 0]} size={4} speed={0.35} color="#FFF4D6" opacity={0.9} />
        )}
        {placedExtras.map(({ id, idx }) => (
          <group key={`${id}-${idx}`} position={placed[idx].top} quaternion={placed[idx].quat}>
            <Accessory id={id} ribbonBowColor={config.ribbonBowColor} />
          </group>
        ))}
      </group>
     </group>
    </group>
    <ContactShadows position={[0, offY + bottom * fit - 0.01, 0]} opacity={0.35} scale={6} blur={2.6} far={2.5} color="#6b3b45" />
    </>
  );
}

/* ================================================================== */
/*  Canvas + repli si WebGL indisponible                               */
/* ================================================================== */

class GLBoundary extends Component<{ fallback: ReactNode; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? this.props.fallback : this.props.children;
  }
}

function webglAvailable() {
  try {
    const c = document.createElement('canvas');
    return !!(c.getContext('webgl2') || c.getContext('webgl'));
  } catch {
    return false;
  }
}

function CameraLookAt() {
  const done = useRef(false);
  useFrame(({ camera }) => {
    if (done.current) return;
    camera.lookAt(0, 0.15, 0);
    done.current = true;
  });
  return null;
}

export default function Bouquet3D(props: Bouquet3DProps) {
  const { autoRotate = true, className = '', interactive = false, compact = false, controls = true } = props;
  const [ok] = useState(webglAvailable);
  const [userRotating, setUserRotating] = useState(false);

  const fallback = (
    <div className={`flex items-center justify-center text-sm text-black/40 ${className}`}>
      La 3D n&apos;est pas disponible sur cet appareil.
    </div>
  );
  if (!ok) return fallback;

  return (
    <div className={`${/\b(absolute|fixed)\b/.test(className) ? '' : 'relative'} ${className}`} onPointerDown={() => setUserRotating(true)}>
      <GLBoundary fallback={fallback}>
        <Canvas
          shadows
          dpr={[1, 2]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
          camera={{ position: compact ? [0, 2.7, 2.9] : [0, 3.1, 3.3], fov: 35 }}
          onCreated={({ gl }) => {
            gl.toneMapping = THREE.ACESFilmicToneMapping;
            gl.toneMappingExposure = 1.05;
          }}
          style={{ touchAction: interactive ? 'none' : 'pan-y' }}
        >
          <Suspense fallback={null}>
            <ambientLight intensity={0.35} />
            <directionalLight position={[3, 6, 4]} intensity={1.6} castShadow shadow-mapSize={[1024, 1024]} />
            <directionalLight position={[-4, 3, -2]} intensity={0.5} color="#ffd9e2" />
            <Environment resolution={128}>
              <Lightformer form="rect" intensity={2.2} position={[0, 4, 3]} scale={[6, 3, 1]} color="#ffffff" />
              <Lightformer form="rect" intensity={1.2} position={[-4, 1, -2]} scale={[3, 4, 1]} color="#ffd6de" />
              <Lightformer form="ring" intensity={1.5} position={[4, 2, -3]} scale={2} color="#fff1d6" />
            </Environment>
            <Scene {...props} />
          </Suspense>
          {controls ? (
            <OrbitControls
              makeDefault
              enablePan={false}
              enableZoom={!compact}
              minDistance={2.6}
              maxDistance={7}
              minPolarAngle={0.15}
              maxPolarAngle={Math.PI / 1.95}
              autoRotate={autoRotate && !userRotating}
              autoRotateSpeed={0.8}
              enableDamping
              target={[0, 0.15, 0]}
            />
          ) : (
            <CameraLookAt />
          )}
        </Canvas>
      </GLBoundary>
    </div>
  );
}
