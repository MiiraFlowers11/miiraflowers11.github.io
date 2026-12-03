import { useId, useMemo } from 'react';
import RoseSVG, { GreyRoseSVG } from './RoseSVG';
import {
  FlowerColor,
  LeafType,
  LEAF_TYPES,
  SUPPLEMENTS,
  generateAllPositions,
  getColorHex,
} from './bouquetData';

interface BouquetPreviewProps {
  bouquetSize: number;
  flowerColors: (FlowerColor | null)[];
  selectedLeaf: LeafType;
  selectedFlowerIndex: number | null;
  onFlowerClick: (index: number) => void;
  containerWidth: number;
  isClickable?: boolean;
  showGlitter?: boolean;
  selectedLetter?: string;
  showBow?: boolean;
  bowFlowerIndices?: number[];
  bowPlacementMode?: boolean;
  supplementPlacements?: Record<string, number[]>;
  placementMode?: { supplementId: string } | null;
  ribbonText?: string;
  ribbonColor?: string;
  ribbonBowColor?: string;
  showCollerette?: boolean;
  colleretteColor?: string;
  showLed?: boolean;
  ledColor?: string;
  showPeluche?: boolean;
  showRibbon?: boolean;
  showGiftWrap?: boolean;
}

export default function BouquetPreview({
  bouquetSize,
  flowerColors,
  selectedLeaf,
  selectedFlowerIndex,
  onFlowerClick,
  containerWidth,
  isClickable = true,
  showGlitter = false,
  selectedLetter = '',
  showBow = false,
  bowFlowerIndices = [],
  bowPlacementMode = false,
  supplementPlacements = {},
  placementMode = null,
  ribbonText = '',
  ribbonColor = '#E8204A',
  ribbonBowColor = '#E8204A',
  showCollerette = false,
  colleretteColor = '#FFFFFF',
  showLed = false,
  ledColor = '#FFFFFF',
  showPeluche = false,
  showRibbon = false,
  showGiftWrap = false,
}: BouquetPreviewProps) {
  const sid = `star${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const allPositions = useMemo(
    () => generateAllPositions(bouquetSize),
    [bouquetSize],
  );

  const circleRadius = useMemo(() => {
    if (allPositions.length === 0) return 80;
    return allPositions[0].totalRadius;
  }, [allPositions]);

  const naturalSize = Math.max(300, circleRadius * 2 + 60);
  const scale = containerWidth > 0 ? Math.min(1, (containerWidth - 32) / naturalSize) : 1;
  const displaySize = naturalSize * scale;

  const leafStyle = LEAF_TYPES.find((l) => l.id === selectedLeaf);

  // Glitter particles
  const glitterParticles = useMemo(() => {
    if (!showGlitter) return [];
    const particles: { x: number; y: number; size: number; delay: number; opacity: number; color: string }[] = [];
    const count = Math.min(bouquetSize * 10, 120);
    const colors = [
      'rgba(255,255,255,1)',
      'rgba(255,220,80,1)',
      'rgba(255,180,220,1)',
      'rgba(180,255,255,1)',
      'rgba(220,180,255,1)',
      'rgba(255,255,180,1)',
    ];
    for (let i = 0; i < count; i++) {
      const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
      const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
      const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
      const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
      const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
      const dist = (seed2 - Math.floor(seed2)) * circleRadius * 0.92;
      const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * colors.length);
      particles.push({
        x: Math.cos(angle) * dist,
        y: Math.sin(angle) * dist,
        size: 3 + (seed3 - Math.floor(seed3)) * 7,
        delay: (seed1 - Math.floor(seed1)) * 4,
        opacity: 0.7 + (seed2 - Math.floor(seed2)) * 0.3,
        color: colors[colorIndex],
      });
    }
    return particles;
  }, [showGlitter, bouquetSize, circleRadius]);

  // Build bow pearls
  const buildBowPearls = (flowerIndex: number) => {
    if (!allPositions[flowerIndex]) return null;
    const fSize = allPositions[flowerIndex]?.size ?? 68;
    const bowScale = (fSize * scale) / 68;
    const baseSize = 52 * bowScale;
    const pearlSize = 3.5 * bowScale;

    const leftWing: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const t = (i / 13) * Math.PI * 2;
      leftWing.push({
        x: -baseSize * 0.24 + Math.cos(t) * baseSize * 0.22,
        y: Math.sin(t) * baseSize * 0.14,
        s: pearlSize * (0.7 + Math.sin(t * 2) * 0.3),
      });
    }
    for (let i = 0; i < 4; i++) {
      const t = (i / 3) * Math.PI * 2;
      leftWing.push({
        x: -baseSize * 0.24 + Math.cos(t) * baseSize * 0.1,
        y: Math.sin(t) * baseSize * 0.06,
        s: pearlSize * 0.6,
      });
    }

    const rightWing: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 14; i++) {
      const t = (i / 13) * Math.PI * 2;
      rightWing.push({
        x: baseSize * 0.24 + Math.cos(t) * baseSize * 0.22,
        y: Math.sin(t) * baseSize * 0.14,
        s: pearlSize * (0.7 + Math.sin(t * 2) * 0.3),
      });
    }
    for (let i = 0; i < 4; i++) {
      const t = (i / 3) * Math.PI * 2;
      rightWing.push({
        x: baseSize * 0.24 + Math.cos(t) * baseSize * 0.1,
        y: Math.sin(t) * baseSize * 0.06,
        s: pearlSize * 0.6,
      });
    }

    const center: { x: number; y: number; s: number }[] = [];
    for (let i = 0; i < 6; i++) {
      const t = (i / 5) * Math.PI * 2;
      center.push({
        x: Math.cos(t) * pearlSize * 1.2,
        y: Math.sin(t) * pearlSize * 1.2,
        s: pearlSize * 0.8,
      });
    }
    center.push({ x: 0, y: 0, s: pearlSize * 1.4 });

    return { leftWing, rightWing, center };
  };

  const getBowPosition = (flowerIndex: number) => {
    if (!allPositions[flowerIndex]) return null;
    const pos = allPositions[flowerIndex];
    return {
      x: circleRadius * scale + pos.x * scale,
      y: circleRadius * scale + pos.y * scale,
    };
  };

  // Get supplements for a specific flower
  const getFlowerSupplementss = (flowerIndex: number) => {
    const supplements: string[] = [];
    Object.entries(supplementPlacements).forEach(([suppId, indices]) => {
      if (indices.includes(flowerIndex)) {
        supplements.push(suppId);
      }
    });
    return supplements;
  };

  // Check if peluche-incruste is active — maintenant basé sur la prop showPeluche
  const hasPelucheIncruste = showPeluche;

  // Get broche-birthday placements with size calculation
  const getBirthdayBroches = () => {
    const birthdayIndices = supplementPlacements['broche-birthday'] || [];
    return birthdayIndices.map((flowerIndex) => {
      if (!allPositions[flowerIndex]) return null;
      const pos = allPositions[flowerIndex];
      const fSize = pos.size * scale;
      const birthdayWidth = fSize * 3;
      const birthdayHeight = fSize * 1.2;
      return {
        flowerIndex,
        x: circleRadius * scale + pos.x * scale,
        y: circleRadius * scale + pos.y * scale,
        width: birthdayWidth,
        height: birthdayHeight,
      };
    }).filter(Boolean);
  };

  // ── Calcul des données communes pour les deux couches ──
  const buildStarData = () => {
    const cx = displaySize / 2;
    const cy = displaySize / 2;
    const innerR = circleRadius * scale;

    const numSpikes =
      bouquetSize === 1 ? 3
        : bouquetSize === 5 ? 5
          : bouquetSize === 10 ? 8
            : bouquetSize === 14 ? 10
              : bouquetSize === 20 ? 12
                : bouquetSize === 25 ? 14
                  : 16;

    const angleStep = (Math.PI * 2) / numSpikes;
    const maxOuter = (displaySize / 2) * 0.97;
    const spikeRatio = 1.55;
    const outerR = Math.min(innerR * spikeRatio, maxOuter);

    const leafColor = leafStyle?.color ?? '#1a1a1a';
    const leafBorder = leafStyle?.border !== 'none' ? leafStyle?.border : undefined;
    const isDark = leafColor === '#1a1a1a' || leafColor === '#000000' || leafColor === '#2d2d2d' || leafColor === '#2C2C2C' || leafColor === '#2c2c2c' || leafColor.toLowerCase() === '#2c2c2c';

    const highlightColor = isDark ? 'rgba(255,255,255,0.08)' : 'rgba(255,255,255,0.30)';
    const shadowColor = isDark ? 'rgba(0,0,0,0.8)' : 'rgba(0,0,0,0.25)';

    const baseHalfAngle = angleStep / 2;
    const ctrlFactor = 0.78;

    const points: {
      left: [number, number];
      tip: [number, number];
      right: [number, number];
      leftBaseAngle: number;
      rightBaseAngle: number;
    }[] = [];

    for (let i = 0; i < numSpikes; i++) {
      const tipAngle = i * angleStep - Math.PI / 2;
      const leftBaseAngle = tipAngle - baseHalfAngle;
      const rightBaseAngle = tipAngle + baseHalfAngle;

      const tipX = cx + Math.cos(tipAngle) * outerR;
      const tipY = cy + Math.sin(tipAngle) * outerR;
      const leftX = cx + Math.cos(leftBaseAngle) * innerR;
      const leftY = cy + Math.sin(leftBaseAngle) * innerR;
      const rightX = cx + Math.cos(rightBaseAngle) * innerR;
      const rightY = cy + Math.sin(rightBaseAngle) * innerR;

      points.push({
        left: [leftX, leftY],
        tip: [tipX, tipY],
        right: [rightX, rightY],
        leftBaseAngle,
        rightBaseAngle,
      });
    }

    let d = `M ${points[0].left[0]} ${points[0].left[1]} `;
    for (let i = 0; i < numSpikes; i++) {
      const { left, tip, right, leftBaseAngle, rightBaseAngle } = points[i];
      const ctrlLeftX = cx + Math.cos(leftBaseAngle) * outerR * ctrlFactor;
      const ctrlLeftY = cy + Math.sin(leftBaseAngle) * outerR * ctrlFactor;
      const ctrlRightX = cx + Math.cos(rightBaseAngle) * outerR * ctrlFactor;
      const ctrlRightY = cy + Math.sin(rightBaseAngle) * outerR * ctrlFactor;
      d += `Q ${ctrlLeftX} ${ctrlLeftY} ${tip[0]} ${tip[1]} `;
      d += `Q ${ctrlRightX} ${ctrlRightY} ${right[0]} ${right[1]} `;
      const nextIndex = (i + 1) % numSpikes;
      const nextLeft = points[nextIndex].left;
      if (i < numSpikes - 1) {
        d += `L ${nextLeft[0]} ${nextLeft[1]} `;
      }
    }
    d += 'Z';

    return { cx, cy, innerR, d, leafColor, leafBorder, isDark, highlightColor, shadowColor };
  };

  // ── Couche 1 : cercle de fond uniquement (en dessous des fleurs) ──
  const renderCircleBackground = () => {
    // Cercle supprimé — on ne rend rien
    return null;
  };

  // ── Couche 2 : piques uniquement (EN DESSOUS des fleurs) ──
  const renderSpikesOverlay = () => {
    const { cx, cy, d, leafColor, leafBorder, isDark, highlightColor, shadowColor } = buildStarData();

    return (
      <svg
        className="absolute pointer-events-none"
        style={{ left: 0, top: 0, zIndex: 2 }}
        width={displaySize}
        height={displaySize}
        viewBox={`0 0 ${displaySize} ${displaySize}`}
      >
        <defs>
          <radialGradient id={`${sid}-grad`} cx="50%" cy="40%" r="60%">
            <stop offset="0%" stopColor={isDark ? '#555555' : leafColor} stopOpacity="1" />
            <stop offset="60%" stopColor={isDark ? '#2C2C2C' : leafColor} stopOpacity="1" />
            <stop offset="100%" stopColor={isDark ? '#111111' : leafColor} stopOpacity="1" />
          </radialGradient>
          <filter id={`${sid}-shadow`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="6" floodColor={shadowColor} />
          </filter>
          <radialGradient id={`${sid}-hl`} cx="40%" cy="30%" r="50%">
            <stop offset="0%" stopColor={highlightColor} />
            <stop offset="100%" stopColor="rgba(255,255,255,0)" />
          </radialGradient>
        </defs>

        {/* Ombre portée des piques */}
        <path
          d={d}
          fill={isDark ? '#2C2C2C' : leafColor}
          opacity={0.2}
          transform="translate(0, 4)"
          filter={`url(#${sid}-shadow)`}
        />

        {/* Forme complète remplie */}
        <path
          d={d}
          fill={isDark ? `url(#${sid}-grad)` : leafColor}
          stroke={leafBorder ?? (isDark ? '#1a1a1a' : leafColor)}
          strokeWidth={leafBorder ? 4 : 0}
          strokeOpacity={0.9}
        />
        <path
          d={d}
          fill={`url(#${sid}-hl)`}
          opacity={0.5}
        />
      </svg>
    );
  };

  return (
    <div
      className="relative mx-auto"
      style={{ width: displaySize, height: displaySize }}
    >
      {showGlitter && (
        <style>{`
          @keyframes glitterWhite {
            0%, 100% { opacity: 0.1; transform: scale(0.3); filter: blur(0px); }
            40% { opacity: 1; transform: scale(1.4); filter: blur(0px); }
            50% { opacity: 1; transform: scale(1.6); filter: blur(1px); }
            60% { opacity: 0.9; transform: scale(1.3); filter: blur(0px); }
          }
          @keyframes glitterWhiteStar {
            0%, 100% { opacity: 0.1; transform: scale(0.2) rotate(0deg); filter: blur(0px); }
            45% { opacity: 1; transform: scale(1.5) rotate(180deg); filter: blur(0.5px); }
            55% { opacity: 1; transform: scale(1.7) rotate(200deg); filter: blur(1px); }
          }
          @keyframes glitterSparkle {
            0%, 100% { opacity: 0; transform: scale(0.1) rotate(0deg); }
            30% { opacity: 1; transform: scale(1.8) rotate(90deg); }
            70% { opacity: 0.8; transform: scale(1.5) rotate(180deg); }
          }
          @keyframes ledPulse {
            0%, 100% { opacity: 0.6; transform: scale(0.85); }
            50% { opacity: 1; transform: scale(1.15); }
          }
        `}</style>
      )}
      {!showGlitter && (
        <style>{`
          @keyframes ledPulse {
            0%, 100% { opacity: 0.6; transform: scale(0.85); }
            50% { opacity: 1; transform: scale(1.15); }
          }
        `}</style>
      )}

      {/* COUCHE 1 : Piques EN DESSOUS des fleurs */}
      {renderSpikesOverlay()}

      {/* COUCHE 2 : Fleurs par-dessus les piques */}
      <div
        className="absolute"
        style={{
          left: '50%',
          top: '50%',
          transform: 'translate(-50%, -50%)',
          width: circleRadius * 2 * scale,
          height: circleRadius * 2 * scale,
          zIndex: 20,
        }}
      >
        {allPositions.map((pos, index) => {
          const color = flowerColors[index] ?? null;
          const hex = color ? getColorHex(color) : null;
          const fSize = pos.size * scale;
          const isSelected = selectedFlowerIndex === index;
          const isBowTarget = bowPlacementMode && showBow;
          const isSupplementTarget = placementMode !== null;
          const hasBow = bowFlowerIndices.includes(index) && showBow;
          const flowerSupplements = getFlowerSupplementss(index);
          // Filtrer la broche-birthday, collerette, led des badges normaux
          const regularSupplements = flowerSupplements.filter(s => s !== 'broche-birthday' && s !== 'collerette' && s !== 'led');

          const hitboxRatio = 0.65;
          const hitboxSize = fSize * hitboxRatio;
          const hitboxOffset = (fSize - hitboxSize) / 2;

          return (
            <div key={`flower-wrapper-${index}-${bouquetSize}`} className="relative">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if (isClickable || bowPlacementMode || placementMode) onFlowerClick(index);
                }}
                className={`absolute transition-all duration-200 outline-none border-none bg-transparent p-0 overflow-visible ${
                  isClickable || isBowTarget || isSupplementTarget ? 'cursor-pointer hover:scale-110' : 'cursor-default'
                }`}
                style={{
                  left: circleRadius * scale + pos.x * scale - fSize / 2 + hitboxOffset,
                  top: circleRadius * scale + pos.y * scale - fSize / 2 + hitboxOffset,
                  width: hitboxSize,
                  height: hitboxSize,
                  zIndex: isSelected ? 100 : index + 1,
                  filter: isSelected
                    ? 'drop-shadow(0 0 10px rgba(212,148,156,1))'
                    : hasBow
                      ? 'drop-shadow(0 0 6px rgba(255,255,255,0.8))'
                      : isClickable || isBowTarget || isSupplementTarget
                        ? 'drop-shadow(0 2px 4px rgba(0,0,0,0.15))'
                        : 'none',
                  transform: isSelected ? 'scale(1.18)' : 'scale(1)',
                }}
                title={
                  isBowTarget 
                    ? `Placer le nœud sur la fleur ${index + 1}` 
                    : isSupplementTarget 
                      ? `Placer le supplément sur la fleur ${index + 1}`
                      : `Fleur ${index + 1}`
                }
              >
                <div
                  className="pointer-events-none"
                  style={{
                    width: fSize,
                    height: fSize,
                    marginLeft: -hitboxOffset,
                    marginTop: -hitboxOffset,
                  }}
                >
                  {hex ? (
                    <RoseSVG color={hex} size={fSize} />
                  ) : (
                    <GreyRoseSVG size={fSize} />
                  )}
                </div>
                {isSelected && !bowPlacementMode && !placementMode && (
                  <div
                    className="absolute rounded-full pointer-events-none"
                    style={{
                      left: -hitboxOffset - 4,
                      top: -hitboxOffset - 4,
                      right: -hitboxOffset - 4,
                      bottom: -hitboxOffset - 4,
                      border: '2.5px solid #D4949C',
                      boxShadow: '0 0 0 2px rgba(212,148,156,0.3)',
                      animation: 'pulse 1.5s infinite',
                    }}
                  />
                )}
                {(isBowTarget || isSupplementTarget) && (
                  <div
                    className="absolute rounded-full pointer-events-none"
                    style={{
                      left: -hitboxOffset - 3,
                      top: -hitboxOffset - 3,
                      right: -hitboxOffset - 3,
                      bottom: -hitboxOffset - 3,
                      border: '2px dashed rgba(212,148,156,0.5)',
                    }}
                  />
                )}
              </button>

              {/* Badges des suppléments placés sur cette fleur */}
              {regularSupplements.length > 0 && (
                <div
                  className="absolute pointer-events-none"
                  style={{
                    left: circleRadius * scale + pos.x * scale,
                    top: circleRadius * scale + pos.y * scale,
                    zIndex: 600,
                    transform: 'translate(-50%, -50%)',
                  }}
                >
                  {regularSupplements.map((suppId) => {
                    const suppSize = fSize * 1.1;
                    switch (suppId) {
                      case 'broche-diamant':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <BrocheDiamantRenderSVG size={suppSize} />
                          </div>
                        );
                      case 'broche-perle':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <BrochePerleSVG size={suppSize} />
                          </div>
                        );
                      case 'couronne':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <CouronnePerleSVG size={suppSize} />
                          </div>
                        );
                      case 'mini-noeud-perle':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <MiniNoeudPerleSVG size={suppSize} />
                          </div>
                        );
                      case 'grand-noeud-perle':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <GrandNoeudPerleSVG size={suppSize} />
                          </div>
                        );
                      case 'noeud-ruban':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <RibbonBowSVG size={suppSize} color={ribbonBowColor} />
                          </div>
                        );
                      case 'papillon':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <ButterflyFiligraneSVG size={suppSize} />
                          </div>
                        );
                      case 'mini-peluche':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <MiniPlusheSVG size={suppSize} />
                          </div>
                        );
                      case 'peluche-incruste':
                        // Rendu géré séparément en overlay global — on ne rend rien ici
                        return null;
                      case 'feuillage':
                        return (
                          <div key={suppId} style={{ width: suppSize, height: suppSize, position: 'absolute', left: -suppSize/2, top: -suppSize/2 }}>
                            <SingleLeafSVG size={suppSize} />
                          </div>
                        );
                      default: {
                        const supp = SUPPLEMENTS.find((s) => s.id === suppId);
                        if (!supp?.icon) return null;
                        return (
                          <div
                            key={`badge-${index}-${suppId}`}
                            className="absolute rounded-full flex items-center justify-center"
                            style={{
                              width: Math.max(14, 18 * scale),
                              height: Math.max(14, 18 * scale),
                              backgroundColor: '#D4949C',
                              boxShadow: '0 1px 3px rgba(0,0,0,0.3)',
                              left: -Math.max(7, 9 * scale),
                              top: -Math.max(7, 9 * scale),
                            }}
                          >
                            <i
                              className={`${supp.icon} text-white`}
                              style={{ fontSize: Math.max(8, 10 * scale) }}
                            />
                          </div>
                        );
                      }
                    }
                  })}
                </div>
              )}
            </div>
          );
        })}

        {/* Glitter overlay */}
        {showGlitter &&
          glitterParticles.map((p, i) => {
            const animName = i % 3 === 0 ? 'glitterWhite' : i % 3 === 1 ? 'glitterWhiteStar' : 'glitterSparkle';
            const isStar = i % 2 === 0;
            return (
              <div
                key={`glitter-${i}`}
                className="absolute pointer-events-none"
                style={{
                  left: circleRadius * scale + p.x * scale - (p.size * scale) / 2,
                  top: circleRadius * scale + p.y * scale - (p.size * scale) / 2,
                  width: p.size * scale,
                  height: p.size * scale,
                  background: isStar
                    ? `radial-gradient(circle, ${p.color} 0%, ${p.color.replace('1)', '0.6)')} 40%, transparent 80%)`
                    : `radial-gradient(circle, white 0%, ${p.color} 30%, ${p.color.replace('1)', '0.4)')} 65%, transparent 100%)`,
                  borderRadius: i % 3 === 0 ? '0' : '50%',
                  transform: i % 3 === 0 ? 'rotate(45deg)' : undefined,
                  animation: `${animName} ${1.2 + p.delay * 0.4}s ease-in-out ${p.delay * 0.25}s infinite`,
                  zIndex: 200,
                  boxShadow: `0 0 ${Math.max(4, 8 * scale)}px ${p.color.replace('1)', '0.9)')}, 0 0 ${Math.max(8, 16 * scale)}px ${p.color.replace('1)', '0.5)')}, 0 0 ${Math.max(2, 4 * scale)}px white`,
                }}
              />
            );
          })}
      </div>

      {/* Initiale : grande lettre manuscrite blanche, texture « mousse » (comme les créations Mira) */}
      {selectedLetter && (() => {
        const fs = Math.max(48, circleRadius * scale * (bouquetSize <= 5 ? 1.0 : 1.15));
        return (
          <div
            className="absolute pointer-events-none flex items-center justify-center"
            style={{ left: '50%', top: '50%', transform: 'translate(-50%, -52%)', zIndex: 300 }}
          >
            <svg width={fs * 1.3} height={fs * 1.3} viewBox="0 0 130 130" style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 3px rgba(0,0,0,0.45))' }}>
              <defs>
                <filter id="init-fluff" x="-20%" y="-20%" width="140%" height="140%">
                  <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="3" result="n" />
                  <feDisplacementMap in="SourceGraphic" in2="n" scale="3.2" />
                </filter>
              </defs>
              <text
                x="65"
                y="70"
                textAnchor="middle"
                dominantBaseline="middle"
                fontFamily="'Dancing Script', cursive"
                fontWeight={700}
                fontSize="104"
                fill="#FBF8F4"
                stroke="#FFFFFF"
                strokeWidth="5"
                strokeLinejoin="round"
                filter="url(#init-fluff)"
              >
                {selectedLetter}
              </text>
              <text x="65" y="70" textAnchor="middle" dominantBaseline="middle" fontFamily="'Dancing Script', cursive" fontWeight={700} fontSize="104" fill="none" stroke="#E9E1D8" strokeWidth="0.8" strokeDasharray="1.2 2.4">
                {selectedLetter}
              </text>
            </svg>
          </div>
        );
      })()}

      {/* Broche "Happy Birthday" - Grande taille (3 fleurs) */}
      {getBirthdayBroches().map((broche) => {
        if (!broche) return null;
        return (
          <div
            key={`birthday-${broche.flowerIndex}`}
            className="absolute pointer-events-none flex items-center justify-center"
            style={{
              left: broche.x,
              top: broche.y,
              transform: 'translate(-50%, -50%)',
              width: broche.width,
              height: broche.height,
              zIndex: 550,
            }}
          >
            <HappyBirthdaySVG width={broche.width} height={broche.height} />
          </div>
        );
      })}

      {/* Pearl Bows */}
      {showBow &&
        bowFlowerIndices.map((flowerIndex) => {
          const pos = allPositions[flowerIndex];
          if (!pos) return null;
          const fSize = pos.size * scale;
          const bowSize = fSize * 1.4;
          const cx = displaySize / 2 + pos.x * scale;
          const cy = displaySize / 2 + pos.y * scale;
          return (
            <div
              key={`bow-${flowerIndex}`}
              className="absolute pointer-events-none"
              style={{
                left: cx - bowSize / 2,
                top: cy - bowSize / 2,
                width: bowSize,
                height: bowSize,
                zIndex: 500,
              }}
            >
              <div className="relative" style={{ width: 1, height: 1 }}>
                {buildBowPearls(flowerIndex).leftWing.map((pearl, i) => (
                  <div
                    key={`bow-l-${i}`}
                    className="absolute rounded-full"
                    style={{
                      left: pearl.x - pearl.s / 2,
                      top: pearl.y - pearl.s / 2,
                      width: pearl.s,
                      height: pearl.s,
                      background: 'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #FAFAFA 50%, #F0F0F0 80%, #E8E8E8 100%)',
                      boxShadow: '0 0 0 1px #333333, inset -1px -1px 2px rgba(0,0,0,0.05), inset 1px 1px 2px rgba(255,255,255,1), 0 1px 4px rgba(0,0,0,0.15)',
                    }}
                  />
                ))}
                {buildBowPearls(flowerIndex).rightWing.map((pearl, i) => (
                  <div
                    key={`bow-r-${i}`}
                    className="absolute rounded-full"
                    style={{
                      left: pearl.x - pearl.s / 2,
                      top: pearl.y - pearl.s / 2,
                      width: pearl.s,
                      height: pearl.s,
                      background: 'radial-gradient(circle at 35% 35%, #FFFFFF 0%, #FAFAFA 50%, #F0F0F0 80%, #E8E8E8 100%)',
                      boxShadow: '0 0 0 1px #333333, inset -1px -1px 2px rgba(0,0,0,0.05), inset 1px 1px 2px rgba(255,255,255,1), 0 1px 4px rgba(0,0,0,0.15)',
                    }}
                  />
                ))}
                {buildBowPearls(flowerIndex).center.map((pearl, i) => (
                  <div
                    key={`bow-c-${i}`}
                    className="absolute rounded-full"
                    style={{
                      left: pearl.x - pearl.s / 2,
                      top: pearl.y - pearl.s / 2,
                      width: pearl.s,
                      height: pearl.s,
                      background: 'radial-gradient(circle at 30% 30%, #FFFFFF 0%, #FCFCFC 40%, #F5F5F5 70%, #EBEBEB 100%)',
                      boxShadow: '0 0 0 1.5px #333333, inset -1px -1px 3px rgba(0,0,0,0.06), inset 2px 2px 3px rgba(255,255,255,1), 0 1px 5px rgba(0,0,0,0.18)',
                      zIndex: 10,
                    }}
                  />
                ))}
              </div>
            </div>
          );
        })}

      {/* ── COLLERETTE — cercle de perles autour du bouquet ── */}
      {showCollerette && (
        <div
          className="absolute pointer-events-none"
          style={{ left: 0, top: 0, width: displaySize, height: displaySize, zIndex: 530 }}
        >
          <BouquetColleretteSVG size={displaySize} innerRadius={circleRadius * scale} dark={colleretteColor !== '#FFFFFF'} />
        </div>
      )}

      {/* ── LED RING — anneau lumineux autour du bouquet ── */}
      {showLed && (
        <div
          className="absolute pointer-events-none"
          style={{ left: 0, top: 0, width: displaySize, height: displaySize, zIndex: 525 }}
        >
          <BouquetLedRingSVG size={displaySize} innerRadius={circleRadius * scale} color={ledColor} />
        </div>
      )}

      {/* ── RUBAN PERSONALISÉ — en diagonale entre deux fleurs ── */}
      {showRibbon && (
        <div
          className="absolute pointer-events-none"
          style={{
            left: 0,
            top: 0,
            width: displaySize,
            height: displaySize,
            zIndex: 540,
          }}
        >
          <DiagonalFlowerRibbonSVG
            size={displaySize}
            text={ribbonText}
            centerX={displaySize / 2}
            centerY={displaySize / 2}
            flowerSize={allPositions[0]?.size ?? 68}
            scale={scale}
            ribbonColor={ribbonColor}
            allPositions={allPositions}
            bouquetSize={bouquetSize}
            circleRadius={circleRadius}
          />
        </div>
      )}

      {/* ── EMBALLAGE CADEAU — voile d'organza sur le dessus + grand nœud ── */}
      {showGiftWrap && (
        <div className="absolute pointer-events-none" style={{ left: 0, top: 0, width: displaySize, height: displaySize, zIndex: 640 }}>
          <GiftWrapSVG size={displaySize} radius={circleRadius * scale} />
        </div>
      )}

      {/* ── PELUCHE INCRUSTÉ — haut du corps émergeant du sommet du bouquet ── */}
      {hasPelucheIncruste && (() => {
        if (allPositions.length === 0) return null;

        // Trouver la fleur la plus haute (y minimal)
        const topFlower = allPositions.reduce((best, pos) =>
          pos.y < best.y ? pos : best, allPositions[0]);

        if (!topFlower) return null;

        // Centre horizontal du bouquet (toujours centré)
        const bouquetCX = displaySize / 2;
        // Y du sommet de la fleur la plus haute
        const topFlowerTopY = displaySize / 2 + topFlower.y * scale - (topFlower.size * scale) / 2;

        // Taille de la peluche : environ 2x la taille de la fleur du haut
        const topFlowerSize = topFlower.size * scale;
        const plushSize = topFlowerSize * 2.0;

        // La peluche est centrée horizontalement sur le bouquet
        const plushX = bouquetCX - plushSize / 2;

        // On positionne la peluche de façon à ce que ~38% du bas soit "enfoui"
        // dans les fleurs. La tête + le haut du corps (62%) dépassent au-dessus.
        const visibleFraction = 0.62; // fraction visible au-dessus des fleurs
        const plushY = topFlowerTopY - plushSize * visibleFraction;

        return (
          <>
            {/* Corps de la peluche — DERRIÈRE les fleurs (zIndex bas) */}
            <div
              className="absolute pointer-events-none"
              style={{
                left: plushX,
                top: plushY,
                width: plushSize,
                height: plushSize,
                zIndex: 15, // derrière les fleurs (zIndex 20+)
              }}
            >
              <PelucheIncrusteSVG size={plushSize} />
            </div>

            {/* Tête de la peluche — AU-DESSUS des fleurs, seulement la partie haute */}
            <div
              className="absolute pointer-events-none"
              style={{
                left: plushX,
                top: plushY,
                width: plushSize,
                height: plushSize * visibleFraction, // seulement la partie visible
                zIndex: 650, // au-dessus de tout
                overflow: 'hidden',
              }}
            >
              <PelucheIncrusteSVG size={plushSize} />
            </div>
          </>
        );
      })()}
    </div>
  );
}

// ── Composant SVG du nœud papillon en perle ──
function MiniNoeudPerleSVG({ size }: { size: number }) {
  const uid = 'mnp1';
  const pearlR = 4;

  const leftPearls: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    leftPearls.push({ cx, cy });
  }

  const rightPearls: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    rightPearls.push({ cx, cy });
  }

  const tailPearls = [
    { cx: 44, cy: 62 }, { cx: 42, cy: 68 }, { cx: 39, cy: 75 },
    { cx: 56, cy: 62 }, { cx: 58, cy: 68 }, { cx: 61, cy: 75 },
  ];

  const center: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    const cx = size / 2 + Math.cos(angle) * dist;
    const cy = size / 2 + Math.sin(angle) * dist;
    center.push({ cx, cy });
  }
  center.push({ cx: size / 2, cy: size / 2 });

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))' }}>
      <defs>
        <radialGradient id={`${uid}-p`} cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="25%" stopColor="#FDF5FF" />
          <stop offset="60%" stopColor="#EDD8F5" />
          <stop offset="100%" stopColor="#C8A8DC" />
        </radialGradient>
      </defs>
      {[...leftPearls, ...rightPearls, ...tailPearls, ...center].map((p, i) => (
        <g key={i}>
          <circle cx={p.cx} cy={p.cy} r={pearlR} fill={`url(#${uid}-p)`}
            stroke="rgba(100,100,100,0.3)" strokeWidth="0.5" />
          <circle cx={p.cx - pearlR * 0.3} cy={p.cy - pearlR * 0.3} r={pearlR * 0.28}
            fill="rgba(255,255,255,0.7)" />
        </g>
      ))}
    </svg>
  );
}

// ── SVG Broche Diamant (placeholder – remplissez avec votre design) ──
function BrocheDiamantSVG({ size }: { size: number }) {
  // Implémentez le SVG du broche diamant selon votre design
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {/* Exemple simple – à remplacer */}
      <polygon points="50,0 60,30 90,35 65,55 75,85 50,70 25,85 35,55" fill="#b0c4de" stroke="#555" strokeWidth="2" />
    </svg>
  );
}

// ── SVG Broche Diamant (rendu sur la fleur) : petit brillant taille ronde, vu de dessus ──
function BrocheDiamantRenderSVG({ size }: { size: number }) {
  // 8 facettes autour d'une table octogonale, monture argentée fine
  const R = 13; // rayon du diamant (≈ 26 % de la fleur)
  const r = 6.5; // rayon de la table
  const pts = (rad: number, off = 0) =>
    Array.from({ length: 8 }, (_, i) => {
      const a = (i / 8) * Math.PI * 2 + off - Math.PI / 2;
      return [50 + Math.cos(a) * rad, 50 + Math.sin(a) * rad] as const;
    });
  const outer = pts(R, Math.PI / 8);
  const inner = pts(r);
  const facetFill = ['#FFFFFF', '#E6F1FA', '#C9DDEE', '#F4F9FD', '#DCEAF6', '#B9D1E6', '#EEF5FB', '#D3E4F2'];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 1px 2px rgba(60,90,120,0.45))', overflow: 'visible' }}>
      {/* Monture */}
      <circle cx="50" cy="50" r={R + 1.6} fill="none" stroke="#D9DEE3" strokeWidth="1.8" />
      <circle cx="50" cy="50" r={R + 1.6} fill="none" stroke="#FFFFFF" strokeWidth="0.6" strokeOpacity="0.8" />
      {/* Facettes de la couronne */}
      {outer.map((o, i) => {
        const o2 = outer[(i + 1) % 8];
        const n = inner[(i + 1) % 8];
        return <polygon key={i} points={`${o[0]},${o[1]} ${o2[0]},${o2[1]} ${n[0]},${n[1]}`} fill={facetFill[i]} stroke="#A9C3D9" strokeWidth="0.35" />;
      })}
      {outer.map((o, i) => {
        const n1 = inner[i];
        const n2 = inner[(i + 1) % 8];
        return <polygon key={`b${i}`} points={`${o[0]},${o[1]} ${n1[0]},${n1[1]} ${n2[0]},${n2[1]}`} fill={facetFill[(i + 3) % 8]} stroke="#A9C3D9" strokeWidth="0.35" />;
      })}
      {/* Table */}
      <polygon points={inner.map((p) => `${p[0]},${p[1]}`).join(' ')} fill="#F7FBFF" stroke="#B7CDE0" strokeWidth="0.4" />
      {/* Éclat en étoile */}
      <path d="M44 41 L45.2 44.8 L49 46 L45.2 47.2 L44 51 L42.8 47.2 L39 46 L42.8 44.8 Z" fill="#FFFFFF" opacity="0.95" />
      <circle cx="56" cy="55" r="1" fill="#FFFFFF" opacity="0.9" />
    </svg>
  );
}

// ── SVG Happy Birthday ──
function HappyBirthdaySVG({ width, height }: { width: number; height: number }) {
  const uid = `hb-${Math.round(width)}`;
  return (
    <svg
      width={width}
      height={height}
      viewBox="0 0 320 120"
      xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 8px rgba(180,140,0,0.7))' }}
    >
      <defs>
        {/* Dégradé or pailleté */}
        <linearGradient id={`${uid}-gold`} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#FFF5A0" />
          <stop offset="25%" stopColor="#FFE033" />
          <stop offset="55%" stopColor="#D4AF37" />
          <stop offset="80%" stopColor="#B8860B" />
          <stop offset="100%" stopColor="#FFD700" />
        </linearGradient>
        {/* Contour sombre pour lisibilité */}
        <filter id={`${uid}-glow`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1" stdDeviation="2" floodColor="#7A5500" floodOpacity="0.9" />
          <feDropShadow dx="0" dy="0" stdDeviation="4" floodColor="#FFD700" floodOpacity="0.5" />
        </filter>
        {/* Paillettes scintillantes */}
        <radialGradient id={`${uid}-sparkle`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="60%" stopColor="#FFE033" stopOpacity="0.8" />
          <stop offset="100%" stopColor="#FFD700" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* "Happy" en cursif — tracé épais doré */}
      <text
        x="160"
        y="46"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive"
        fontSize="42"
        fontWeight="700"
        fill={`url(#${uid}-gold)`}
        stroke="#7A5500"
        strokeWidth="1.2"
        style={{ paintOrder: 'stroke fill' }}
        filter={`url(#${uid}-glow)`}
        letterSpacing="2"
      >
        Happy
      </text>

      {/* "Birthday" en cursif — plus grand */}
      <text
        x="160"
        y="90"
        textAnchor="middle"
        dominantBaseline="middle"
        fontFamily="'Dancing Script', 'Brush Script MT', 'Segoe Script', cursive"
        fontSize="52"
        fontWeight="700"
        fill={`url(#${uid}-gold)`}
        stroke="#7A5500"
        strokeWidth="1.4"
        style={{ paintOrder: 'stroke fill' }}
        filter={`url(#${uid}-glow)`}
        letterSpacing="1"
      >
        Birthday
      </text>

      {/* Paillettes dorées autour du texte */}
      {[
        [18, 20], [295, 18], [10, 75], [308, 80], [55, 8], [260, 10],
        [30, 105], [285, 108], [155, 5], [165, 115],
      ].map(([sx, sy], i) => (
        <g key={i}>
          {/* Étoile à 4 branches */}
          <line x1={sx - 5} y1={sy} x2={sx + 5} y2={sy} stroke="#FFE033" strokeWidth="1.5" opacity="0.9" />
          <line x1={sx} y1={sy - 5} x2={sx} y2={sy + 5} stroke="#FFE033" strokeWidth="1.5" opacity="0.9" />
          <line x1={sx - 3} y1={sy - 3} x2={sx + 3} y2={sy + 3} stroke="#FFD700" strokeWidth="1" opacity="0.7" />
          <line x1={sx + 3} y1={sy - 3} x2={sx - 3} y2={sy + 3} stroke="#FFD700" strokeWidth="1" opacity="0.7" />
          <circle cx={sx} cy={sy} r="2.5" fill="white" opacity="0.95" />
        </g>
      ))}

      {/* Petits points pailletés */}
      {[
        [80, 15], [240, 12], [45, 60], [275, 55], [130, 110], [195, 108],
        [70, 100], [250, 98], [160, 118],
      ].map(([px, py], i) => (
        <circle key={`dot-${i}`} cx={px} cy={py} r="2.5" fill={`url(#${uid}-sparkle)`} opacity="0.85" />
      ))}
    </svg>
  );
}

// ── SVG Nœud Ruban ──
function RibbonBowSVG({ size, color = '#E8204A' }: { size: number; color?: string }) {
  // Calculer une couleur plus foncée pour les ombres
  const uid = `rb-${Math.round(size)}-${color.replace('#', '')}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.3))' }}>
      <defs>
        <radialGradient id={`${uid}-left`} cx="60%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.6)" stopOpacity="1" />
          <stop offset="40%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id={`${uid}-right`} cx="40%" cy="40%" r="60%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.6)" stopOpacity="1" />
          <stop offset="40%" stopColor={color} stopOpacity="1" />
          <stop offset="100%" stopColor={color} stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id={`${uid}-center`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.8)" />
          <stop offset="50%" stopColor={color} />
          <stop offset="100%" stopColor={color} stopOpacity="0.8" />
        </radialGradient>
      </defs>
      {/* Ombre portée */}
      <ellipse cx="50" cy="72" rx="22" ry="5" fill="rgba(0,0,0,0.15)" />
      {/* Queues du ruban */}
      <path d="M44 56 Q36 72 28 78 Q38 70 50 60Z" fill={color} opacity="0.85" />
      <path d="M56 56 Q64 72 72 78 Q62 70 50 60Z" fill={color} opacity="0.85" />
      {/* Reflets queues */}
      <path d="M44 56 Q38 66 32 72" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M56 56 Q62 66 68 72" stroke="rgba(255,255,255,0.3)" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Aile gauche */}
      <ellipse cx="32" cy="44" rx="22" ry="14" fill={`url(#${uid}-left)`} transform="rotate(-20 32 44)" />
      <ellipse cx="32" cy="44" rx="10" ry="6" fill="rgba(255,255,255,0.18)" transform="rotate(-20 32 44)" />
      {/* Aile droite */}
      <ellipse cx="68" cy="44" rx="22" ry="14" fill={`url(#${uid}-right)`} transform="rotate(20 68 44)" />
      <ellipse cx="68" cy="44" rx="10" ry="6" fill="rgba(255,255,255,0.18)" transform="rotate(20 68 44)" />
      {/* Plis du tissu aile gauche */}
      <path d="M18 40 Q26 44 22 52" stroke="rgba(0,0,0,0.12)" strokeWidth="1" fill="none" />
      <path d="M22 36 Q28 42 26 50" stroke="rgba(0,0,0,0.10)" strokeWidth="0.8" fill="none" />
      {/* Plis du tissu aile droite */}
      <path d="M82 40 Q74 44 78 52" stroke="rgba(0,0,0,0.12)" strokeWidth="1" fill="none" />
      <path d="M78 36 Q72 42 64 46" stroke="rgba(0,0,0,0.10)" strokeWidth="0.8" fill="none" />
      {/* Nœud central */}
      <circle cx="50" cy="50" r="9" fill={`url(#${uid}-center)`} />
      <circle cx="50" cy="50" r="5.5" fill={color} />
      <circle cx="47" cy="47" r="2.5" fill="rgba(255,255,255,0.55)" />
      {/* Petit reflet brillant */}
      <circle cx="46" cy="46" r="1.2" fill="rgba(255,255,255,0.9)" />
    </svg>
  );
}

// ── SVG Mini Peluche ──
function MiniPlusheSVG({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 2px 5px rgba(0,0,0,0.3))' }}>
      <defs>
        <radialGradient id="mp-body" cx="40%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#F5D5A0" />
          <stop offset="50%" stopColor="#D4A055" />
          <stop offset="100%" stopColor="#A07030" />
        </radialGradient>
      </defs>
      {/* Oreilles */}
      <circle cx="32" cy="28" r="12" fill="url(#mp-body)" />
      <circle cx="32" cy="28" r="7" fill="#E8B870" opacity="0.7" />
      <circle cx="68" cy="28" r="12" fill="url(#mp-body)" />
      <circle cx="68" cy="28" r="7" fill="#E8B870" opacity="0.7" />
      {/* Corps/Tête */}
      <circle cx="50" cy="55" r="28" fill="url(#mp-body)" />
      {/* Museau */}
      <ellipse cx="50" cy="62" rx="10" ry="7" fill="#E8B870" opacity="0.8" />
      {/* Yeux */}
      <circle cx="42" cy="50" r="4" fill="#2C1A0A" />
      <circle cx="58" cy="50" r="4" fill="#2C1A0A" />
      <circle cx="43" cy="49" r="1.5" fill="white" />
      <circle cx="59" cy="49" r="1.5" fill="white" />
      {/* Nez */}
      <ellipse cx="50" cy="60" rx="3" ry="2" fill="#2C1A0A" />
      {/* Ruban */}
      <path d="M38 76 Q50 80 62 76" stroke="#E8607A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="76" r="3" fill="#E8607A" />
    </svg>
  );
}

// ── SVG Papillon Filigrane ──
function ButterflyFiligraneSVG({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 2px 6px rgba(180,0,60,0.5))' }}>
      <defs>
        <radialGradient id="bf-wing-tl" cx="60%" cy="60%" r="65%">
          <stop offset="0%" stopColor="#FFF0A0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#A07820" stopOpacity="0.7" />
        </radialGradient>
        <radialGradient id="bf-wing-tr" cx="40%" cy="60%" r="65%">
          <stop offset="0%" stopColor="#FFF0A0" stopOpacity="0.95" />
          <stop offset="50%" stopColor="#D4AF37" stopOpacity="0.85" />
          <stop offset="100%" stopColor="#A07820" stopOpacity="0.7" />
        </radialGradient>
      </defs>
      {/* Aile supérieure gauche */}
      <path d="M50 50 Q20 15 28 35 Q5 50 30 55 Z"
        fill="url(#bf-wing-tl)" stroke="#D4AF37" strokeWidth="1" />
      {/* Aile supérieure droite */}
      <path d="M50 50 Q80 15 90 35 Q95 50 70 55 Z"
        fill="url(#bf-wing-tr)" stroke="#D4AF37" strokeWidth="1" />
      {/* Aile inférieure gauche */}
      <path d="M50 52 Q22 60 18 75 Q28 80 45 65 Z"
        fill="url(#bf-wing-tl)" stroke="#D4AF37" strokeWidth="1" opacity="0.85" />
      {/* Aile inférieure droite */}
      <path d="M50 52 Q78 60 82 75 Q72 80 55 65 Z"
        fill="url(#bf-wing-tr)" stroke="#D4AF37" strokeWidth="1" opacity="0.85" />
      {/* Motifs filigrane ailes sup */}
      <path d="M50 50 Q30 30 18 38" stroke="#FFE066" strokeWidth="0.8" fill="none" opacity="0.7" />
      <path d="M50 50 Q35 25 22 28" stroke="#FFE066" strokeWidth="0.6" fill="none" opacity="0.5" />
      <path d="M50 50 Q70 30 82 38" stroke="#FFE066" strokeWidth="0.8" fill="none" opacity="0.7" />
      <path d="M50 50 Q65 25 78 28" stroke="#FFE066" strokeWidth="0.6" fill="none" opacity="0.5" />
      {/* Corps */}
      <ellipse cx="50" cy="54" rx="3" ry="12" fill="#A07820" />
      <circle cx="50" cy="42" r="3.5" fill="#D4AF37" />
      {/* Antennes */}
      <path d="M50 42 Q42 30 38 24" stroke="#A07820" strokeWidth="1" fill="none" />
      <circle cx="38" cy="24" r="2" fill="#D4AF37" />
      <path d="M50 42 Q58 30 62 24" stroke="#A07820" strokeWidth="1" fill="none" />
      <circle cx="62" cy="24" r="2" fill="#D4AF37" />
      {/* Éclats dorés */}
      {[
        [25, 30], [75, 30], [20, 55], [80, 55], [35, 70], [65, 70]
      ].map(([x, y], i) => (
        <circle key={i} cx={x} cy={y} r="1.5" fill="#FFE066" opacity="0.8" />
      ))}
    </svg>
  );
}

// ── SVG Collerette cercle de perles autour du bouquet ──
function BouquetColleretteSVG({ size, innerRadius, dark = false }: { size: number; innerRadius: number; dark?: boolean }) {
  const g1 = dark ? 'col-pearl-noir' : 'col-pearl-grad';
  const g2 = dark ? 'col-pearl-noir2' : 'col-pearl-grad2';
  const cx = size / 2;
  const cy = size / 2;

  // Perles collées directement sur les fleurs
  const pearlRingRadius = innerRadius * 0.92;
  // Billes petites
  const pearlR = Math.max(1.2, size * 0.007);
  // Nombre de billes pour couvrir tout le cercle sans se chevaucher
  const pearlCount = Math.max(36, Math.floor((2 * Math.PI * pearlRingRadius) / (pearlR * 2.4)));

  const pearls: { cx: number; cy: number }[] = [];
  for (let i = 0; i < pearlCount; i++) {
    const angle = (i / pearlCount) * Math.PI * 2 - Math.PI / 2;
    pearls.push({
      cx: cx + Math.cos(angle) * pearlRingRadius,
      cy: cy + Math.sin(angle) * pearlRingRadius,
    });
  }

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 1px 4px rgba(212,148,156,0.4))' }}
    >
      <defs>
        <radialGradient id="col-pearl-grad" cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="25%" stopColor="#FDF5FF" />
          <stop offset="60%" stopColor="#EDD8F5" />
          <stop offset="100%" stopColor="#C8A8DC" />
        </radialGradient>
        <radialGradient id="col-pearl-grad2" cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="25%" stopColor="#FFF0F5" />
          <stop offset="60%" stopColor="#F5C8D8" />
          <stop offset="100%" stopColor="#D4949C" />
        </radialGradient>
        <radialGradient id="col-pearl-noir" cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#9A9A9A" />
          <stop offset="30%" stopColor="#4A4A4A" />
          <stop offset="70%" stopColor="#1E1E1E" />
          <stop offset="100%" stopColor="#0A0A0A" />
        </radialGradient>
        <radialGradient id="col-pearl-noir2" cx="32%" cy="28%" r="65%">
          <stop offset="0%" stopColor="#B0B0B0" />
          <stop offset="30%" stopColor="#555555" />
          <stop offset="70%" stopColor="#222222" />
          <stop offset="100%" stopColor="#0A0A0A" />
        </radialGradient>
      </defs>

      {/* Fil/anneau de base très fin */}
      <circle
        cx={cx}
        cy={cy}
        r={pearlRingRadius}
        fill="none"
        stroke="#D4949C"
        strokeWidth={pearlR * 0.3}
        strokeOpacity="0.25"
      />

      {/* Billes */}
      {pearls.map((p, i) => (
        <g key={i}>
          {/* Ombre douce */}
          <circle
            cx={p.cx + pearlR * 0.12}
            cy={p.cy + pearlR * 0.15}
            r={pearlR}
            fill="rgba(0,0,0,0.10)"
          />
          {/* Corps de la bille */}
          <circle
            cx={p.cx}
            cy={p.cy}
            r={pearlR}
            fill={i % 3 === 0 ? `url(#${g2})` : `url(#${g1})`}
            stroke={dark ? 'rgba(0,0,0,0.5)' : 'rgba(180,160,200,0.35)'}
            strokeWidth="0.4"
          />
          {/* Reflet brillant */}
          <circle
            cx={p.cx - pearlR * 0.28}
            cy={p.cy - pearlR * 0.28}
            r={pearlR * 0.30}
            fill="rgba(255,255,255,0.85)"
          />
        </g>
      ))}
    </svg>
  );
}

// ── SVG Emballage cadeau : voile transparent sur le dessus du bouquet + nœud satiné ──
function GiftWrapSVG({ size, radius }: { size: number; radius: number }) {
  const c = size / 2;
  const r = radius * 1.04;
  const bow = Math.max(18, r * 0.42); // largeur d'une boucle
  const by = c - r * 0.9; // nœud posé en haut du bouquet
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} xmlns="http://www.w3.org/2000/svg" style={{ overflow: 'visible' }}>
      <defs>
        <radialGradient id="gw-veil" cx="45%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="75%" stopColor="#FFFFFF" stopOpacity="0.08" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.22" />
        </radialGradient>
        <pattern id="gw-tulle" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#FFFFFF" strokeWidth="0.5" strokeOpacity="0.18" />
        </pattern>
        <linearGradient id="gw-satin" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FBE3E7" />
          <stop offset="45%" stopColor="#F2B9C2" />
          <stop offset="100%" stopColor="#D98F9C" />
        </linearGradient>
      </defs>
      {/* Voile */}
      <circle cx={c} cy={c} r={r} fill="url(#gw-veil)" />
      <circle cx={c} cy={c} r={r} fill="url(#gw-tulle)" />
      <circle cx={c} cy={c} r={r} fill="none" stroke="#FFFFFF" strokeOpacity="0.75" strokeWidth={Math.max(1, r * 0.012)} strokeDasharray={`${r * 0.05} ${r * 0.035}`} />
      {/* Reflet */}
      <path d={`M ${c - r * 0.62} ${c - r * 0.42} Q ${c - r * 0.2} ${c - r * 0.85} ${c + r * 0.35} ${c - r * 0.72}`} stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth={Math.max(1.5, r * 0.03)} fill="none" strokeLinecap="round" />
      {/* Nœud */}
      <g transform={`translate(${c} ${by})`} style={{ filter: 'drop-shadow(0 2px 3px rgba(120,50,60,0.35))' }}>
        <path d={`M 0 0 C ${-bow * 0.4} ${bow * 0.55}, ${-bow * 0.55} ${bow * 1.0}, ${-bow * 0.75} ${bow * 1.25} L ${-bow * 0.5} ${bow * 1.18} L ${-bow * 0.42} ${bow * 1.4} C ${-bow * 0.3} ${bow * 0.9}, ${-bow * 0.15} ${bow * 0.5}, 0 0 Z`} fill="url(#gw-satin)" />
        <path d={`M 0 0 C ${bow * 0.4} ${bow * 0.55}, ${bow * 0.55} ${bow * 1.0}, ${bow * 0.75} ${bow * 1.25} L ${bow * 0.5} ${bow * 1.18} L ${bow * 0.42} ${bow * 1.4} C ${bow * 0.3} ${bow * 0.9}, ${bow * 0.15} ${bow * 0.5}, 0 0 Z`} fill="url(#gw-satin)" />
        <path d={`M 0 0 C ${-bow * 0.9} ${-bow * 0.75}, ${-bow * 1.25} ${bow * 0.1}, ${-bow * 0.85} ${bow * 0.32} C ${-bow * 0.55} ${bow * 0.45}, ${-bow * 0.25} ${bow * 0.15}, 0 0 Z`} fill="url(#gw-satin)" stroke="#C97B88" strokeWidth="0.6" />
        <path d={`M 0 0 C ${bow * 0.9} ${-bow * 0.75}, ${bow * 1.25} ${bow * 0.1}, ${bow * 0.85} ${bow * 0.32} C ${bow * 0.55} ${bow * 0.45}, ${bow * 0.25} ${bow * 0.15}, 0 0 Z`} fill="url(#gw-satin)" stroke="#C97B88" strokeWidth="0.6" />
        <path d={`M ${-bow * 0.62} ${-bow * 0.18} Q ${-bow * 0.42} ${-bow * 0.32} ${-bow * 0.25} ${-bow * 0.05}`} stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth={bow * 0.05} fill="none" strokeLinecap="round" />
        <ellipse cx="0" cy={bow * 0.02} rx={bow * 0.17} ry={bow * 0.14} fill="#E3A2AE" stroke="#C97B88" strokeWidth="0.6" />
      </g>
    </svg>
  );
}

// ── SVG Broche Perle : petites perles blanches discrètes posées sur la rose ──
function BrochePerleSVG({ size }: { size: number }) {
  // Une perle au cœur + quelques perles autour, petites (≈ 7 % de la fleur)
  const pearls = [
    { cx: 50, cy: 50, r: 3.6 },
    { cx: 50, cy: 37, r: 2.8 },
    { cx: 62, cy: 46, r: 2.8 },
    { cx: 58, cy: 61, r: 2.8 },
    { cx: 42, cy: 61, r: 2.8 },
    { cx: 38, cy: 46, r: 2.8 },
  ];
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 0.6px 0.8px rgba(0,0,0,0.35))' }}>
      <defs>
        <radialGradient id="bp-pearl" cx="35%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="60%" stopColor="#F6F1EC" />
          <stop offset="100%" stopColor="#D9CFC6" />
        </radialGradient>
      </defs>
      {pearls.map((p, i) => (
        <g key={i}>
          <circle cx={p.cx} cy={p.cy} r={p.r} fill="url(#bp-pearl)" />
          <circle cx={p.cx - p.r * 0.35} cy={p.cy - p.r * 0.35} r={p.r * 0.3} fill="#FFFFFF" opacity="0.9" />
        </g>
      ))}
    </svg>
  );
}

// ── SVG LED Ring autour du bouquet ──
function BouquetLedRingSVG({ size, innerRadius, color = '#FFD700' }: { size: number; innerRadius: number; color?: string }) {
  const cx = size / 2;
  const cy = size / 2;

  const ledRingRadius = innerRadius * 0.92;
  const ledCount = 60;
  const dotR = Math.max(1.2, size * 0.006);

  // ID unique basé sur la couleur pour éviter les conflits entre instances
  const safeColor = color.replace('#', '');
  const gradId = `led-dot-grad-${safeColor}-${Math.round(size)}`;

  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} xmlns="http://www.w3.org/2000/svg">
      <defs>
        <radialGradient id={gradId} cx="35%" cy="30%" r="65%">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="1" />
          <stop offset="40%" stopColor={color} stopOpacity="0.9" />
          <stop offset="100%" stopColor={color} stopOpacity="1" />
        </radialGradient>
      </defs>
      {Array.from({ length: ledCount }).map((_, i) => {
        const angle = (i / ledCount) * Math.PI * 2 - Math.PI / 2;
        const lx = cx + Math.cos(angle) * ledRingRadius;
        const ly = cy + Math.sin(angle) * ledRingRadius;
        return (
          <g key={i}>
            {/* Halo doux */}
            <circle cx={lx} cy={ly} r={dotR * 2.5} fill={color} opacity="0.20" />
            {/* Halo intermédiaire */}
            <circle cx={lx} cy={ly} r={dotR * 1.6} fill={color} opacity="0.35" />
            {/* Point lumineux */}
            <circle cx={lx} cy={ly} r={dotR} fill={`url(#${gradId})`} />
            {/* Reflet blanc */}
            <circle
              cx={lx - dotR * 0.28}
              cy={ly - dotR * 0.28}
              r={dotR * 0.35}
              fill="white"
              opacity="0.95"
            />
          </g>
        );
      })}
    </svg>
  );
}

// ── SVG Peluche Incrustée ──
function PelucheIncrusteSVG({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.35))' }}>
      <defs>
        <radialGradient id="pi-body" cx="38%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#E8C080" />
          <stop offset="55%" stopColor="#C08840" />
          <stop offset="100%" stopColor="#8A5820" />
        </radialGradient>
        <radialGradient id="pi-belly" cx="50%" cy="40%" r="60%">
          <stop offset="0%" stopColor="#F5DCA0" />
          <stop offset="100%" stopColor="#D4A860" />
        </radialGradient>
      </defs>
      {/* Oreilles */}
      <circle cx="30" cy="25" r="14" fill="url(#pi-body)" />
      <circle cx="30" cy="25" r="8" fill="#D4A860" opacity="0.6" />
      <circle cx="70" cy="25" r="14" fill="url(#pi-body)" />
      <circle cx="70" cy="25" r="8" fill="#D4A860" opacity="0.6" />
      {/* Corps */}
      <ellipse cx="50" cy="60" rx="26" ry="30" fill="url(#pi-body)" />
      {/* Ventre */}
      <ellipse cx="50" cy="65" rx="14" ry="16" fill="url(#pi-belly)" opacity="0.8" />
      {/* Tête */}
      <circle cx="50" cy="38" r="22" fill="url(#pi-body)" />
      {/* Museau */}
      <ellipse cx="50" cy="44" rx="10" ry="7" fill="#D4A860" opacity="0.75" />
      {/* Yeux */}
      <circle cx="42" cy="34" r="4.5" fill="#1A0A00" />
      <circle cx="58" cy="34" r="4.5" fill="#1A0A00" />
      <circle cx="43" cy="33" r="1.8" fill="white" />
      <circle cx="59" cy="33" r="1.8" fill="white" />
      {/* Nez */}
      <ellipse cx="50" cy="41" rx="3" ry="2" fill="#1A0A00" />
      {/* Sourire */}
      <path d="M44 46 Q50 51 56 46" stroke="#1A0A00" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {/* Ruban rouge */}
      <path d="M36 58 Q50 62 64 58" stroke="#CC2244" strokeWidth="4" fill="none" strokeLinecap="round" />
      <circle cx="50" cy="59" r="4" fill="#CC2244" />
      <circle cx="50" cy="59" r="2.5" fill="#FF4466" />
    </svg>
  );
}

// ── SVG Grand Nœud Perle ──
function GrandNoeudPerleSVG({ size }: { size: number }) {
  const uid = 'gnp1';
  const pearlR = 5;

  const leftWing: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    leftWing.push({ cx: size / 2 + Math.cos(angle) * dist, cy: size / 2 + Math.sin(angle) * dist });
  }
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    leftWing.push({ cx: size / 2 + Math.cos(angle) * dist, cy: size / 2 + Math.sin(angle) * dist });
  }

  const rightWing: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 16; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    rightWing.push({ cx: size / 2 + Math.cos(angle) * dist, cy: size / 2 + Math.sin(angle) * dist });
  }
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    rightWing.push({ cx: size / 2 + Math.cos(angle) * dist, cy: size / 2 + Math.sin(angle) * dist });
  }

  const tails = [
    { cx: 44, cy: 62 }, { cx: 42, cy: 68 }, { cx: 39, cy: 75 },
    { cx: 56, cy: 62 }, { cx: 58, cy: 68 }, { cx: 61, cy: 75 },
  ];

  const center: { cx: number; cy: number }[] = [];
  for (let i = 0; i < 8; i++) {
    const seed1 = Math.sin(i * 127.1 + 311.7) * 43758.5453;
    const seed2 = Math.sin(i * 269.5 + 183.3) * 43758.5453;
    const seed3 = Math.sin(i * 419.2 + 371.9) * 43758.5453;
    const seed4 = Math.sin(i * 531.7 + 421.1) * 43758.5453;
    const angle = (seed1 - Math.floor(seed1)) * Math.PI * 2;
    const dist = (seed2 - Math.floor(seed2)) * (size / 2) * 0.92;
    const colorIndex = Math.floor((seed4 - Math.floor(seed4)) * 3);
    center.push({ cx: size / 2 + Math.cos(angle) * dist, cy: size / 2 + Math.sin(angle) * dist });
  }
  center.push({ cx: size / 2, cy: size / 2 });

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ overflow: 'visible', filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))' }}>
      <defs>
        <radialGradient id={`${uid}-p`} cx="35%" cy="30%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="30%" stopColor="#F0F0F0" />
          <stop offset="75%" stopColor="#D0D0D0" />
          <stop offset="100%" stopColor="#A8A8A8" />
        </radialGradient>
      </defs>
      {[...leftWing, ...rightWing, ...tails, ...center].map((p, i) => (
        <g key={i}>
          <circle cx={p.cx} cy={p.cy} r={pearlR} fill={`url(#${uid}-p)`}
            stroke="rgba(100,100,100,0.3)" strokeWidth="0.5" />
          <circle cx={p.cx - pearlR * 0.3} cy={p.cy - pearlR * 0.3} r={pearlR * 0.28}
            fill="rgba(255,255,255,0.7)" />
        </g>
      ))}
    </svg>
  );
}

// ── SVG Couronne en Perle ──
function CouronnePerleSVG({ size }: { size: number }) {
  const uid = 'cp1';
  const pearlR = 4.5;
  const baseY = 72;
  const crownW = 70;
  const startX = 15;

  // Base de la couronne (rangée du bas)
  const basePearls: { cx: number; cy: number; r: number }[] = [];
  const baseCount = 10;
  for (let i = 0; i < baseCount; i++) {
    basePearls.push({ cx: startX + (i / (baseCount - 1)) * crownW, cy: baseY, r: pearlR });
  }

  // Pointes de la couronne (3 pointes)
  const spikes: { cx: number; cy: number; r: number }[][] = [];
  const spikePositions = [0.15, 0.5, 0.85];
  const spikeHeights = [3, 5, 3]; // nombre de perles par pointe

  spikePositions.forEach((xRatio, si) => {
    const spike: { cx: number; cy: number; r: number }[] = [];
    const baseX = startX + xRatio * crownW;
    const totalH = spikeHeights[si];
    for (let j = 0; j < totalH; j++) {
      spike.push({
        cx: baseX,
        cy: baseY - (j + 1) * (pearlR * 2.1),
        r: pearlR * (1 - j * 0.08),
      });
    }
    spikes.push(spike);
  });

  // Remplissage entre les pointes
  const fillPearls: { cx: number; cy: number; r: number }[] = [];
  // Entre pointe 1 et 2
  for (let i = 1; i <= 2; i++) {
    fillPearls.push({ cx: startX + 0.3 * crownW + (i - 1) * (crownW * 0.08), cy: baseY - pearlR * 2.1, r: pearlR * 0.9 });
  }
  // Entre pointe 2 et 3
  for (let i = 1; i <= 2; i++) {
    fillPearls.push({ cx: startX + 0.6 * crownW + (i - 1) * (crownW * 0.08), cy: baseY - pearlR * 2.1, r: pearlR * 0.9 });
  }

  const allPearls = [...basePearls, ...spikes.flat(), ...fillPearls];

  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.3))' }}>
      <defs>
        <radialGradient id={`${uid}-p`} cx="35%" cy="30%" r="62%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="25%" stopColor="#F8F0FF" />
          <stop offset="65%" stopColor="#DDD0EE" />
          <stop offset="100%" stopColor="#B8A8D0" />
        </radialGradient>
        <radialGradient id={`${uid}-gold`} cx="35%" cy="30%" r="62%">
          <stop offset="0%" stopColor="#FFF8D0" />
          <stop offset="40%" stopColor="#E8D060" />
          <stop offset="100%" stopColor="#B09020" />
        </radialGradient>
      </defs>
      {allPearls.map((p, i) => (
        <g key={i}>
          <circle cx={p.cx} cy={p.cy} r={p.r}
            fill={i < baseCount ? `url(#${uid}-gold)` : `url(#${uid}-p)`}
            stroke="rgba(150,130,180,0.4)" strokeWidth="0.5" />
          <circle cx={p.cx - p.r * 0.3} cy={p.cy - p.r * 0.3} r={p.r * 0.28}
            fill="rgba(255,255,255,0.75)" />
        </g>
      ))}
    </svg>
  );
}

// ── SVG Feuille unique — version réaliste ──
function SingleLeafSVG({ size }: { size: number }) {
  const uid = `leaf-${Math.round(size)}`;
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 3px 6px rgba(0,60,0,0.35))' }}>
      <defs>
        {/* Dégradé principal feuille — vert naturel */}
        <linearGradient id={`${uid}-main`} x1="20%" y1="10%" x2="80%" y2="90%">
          <stop offset="0%" stopColor="#8BC34A" />
          <stop offset="35%" stopColor="#558B2F" />
          <stop offset="70%" stopColor="#33691E" />
          <stop offset="100%" stopColor="#1B5E20" />
        </linearGradient>
        {/* Dégradé reflet lumineux */}
        <linearGradient id={`${uid}-shine`} x1="0%" y1="0%" x2="60%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.35)" />
          <stop offset="50%" stopColor="rgba(255,255,255,0.08)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        {/* Dégradé feuille secondaire */}
        <linearGradient id={`${uid}-sec`} x1="20%" y1="0%" x2="80%" y2="100%">
          <stop offset="0%" stopColor="#9CCC65" />
          <stop offset="50%" stopColor="#558B2F" />
          <stop offset="100%" stopColor="#2E7D32" />
        </linearGradient>
        {/* Dégradé petite feuille */}
        <linearGradient id={`${uid}-sm`} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#AED581" />
          <stop offset="100%" stopColor="#388E3C" />
        </linearGradient>
        <filter id={`${uid}-shadow`} x="-10%" y="-10%" width="120%" height="120%">
          <feDropShadow dx="1" dy="2" stdDeviation="2" floodColor="rgba(0,50,0,0.3)" />
        </filter>
      </defs>

      {/* ── Feuille de fond (légèrement décalée) ── */}
      <g transform="rotate(-25, 50, 75)" filter={`url(#${uid}-shadow)`}>
        <path d="M50 88 Q22 65 28 38 Q38 18 55 22 Q72 26 72 48 Q72 68 50 88 Z"
          fill={`url(#${uid}-sec)`} opacity="0.85" />
        {/* Nervure centrale */}
        <path d="M50 88 Q51 60 54 28" stroke="#1B5E20" strokeWidth="1.2" fill="none" opacity="0.7" />
        {/* Nervures latérales */}
        <path d="M51 72 Q42 62 36 58" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.6" />
        <path d="M52 60 Q44 50 40 46" stroke="#2E7D32" strokeWidth="0.7" fill="none" opacity="0.5" />
        <path d="M53 48 Q46 40 44 36" stroke="#2E7D32" strokeWidth="0.6" fill="none" opacity="0.4" />
        <path d="M51 72 Q60 62 70 60" stroke="#2E7D32" strokeWidth="0.8" fill="none" />
        <path d="M52 60 Q60 50 62 46" stroke="#2E7D32" strokeWidth="0.7" fill="none" />
      </g>

      {/* ── Feuille principale ── */}
      <g filter={`url(#${uid}-shadow)`}>
        <path d="M50 90 Q18 64 22 34 Q32 10 50 12 Q68 10 78 34 Q82 64 50 90 Z"
          fill={`url(#${uid}-main)`} />
        {/* Reflet lumineux sur la surface */}
        <path d="M50 90 Q18 64 22 34 Q32 10 50 12 Q68 10 78 34 Q82 64 50 90 Z"
          fill={`url(#${uid}-shine)`} />
        {/* Nervure centrale principale */}
        <path d="M50 90 Q50 55 50 14"
          stroke="#1B5E20" strokeWidth="1.8" fill="none" opacity="0.75" strokeLinecap="round" />
        {/* Nervures secondaires gauche */}
        <path d="M50 74 Q38 62 30 60" stroke="#2E7D32" strokeWidth="1.1" fill="none" opacity="0.65" strokeLinecap="round" />
        <path d="M50 62 Q37 52 30 48" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.60" strokeLinecap="round" />
        <path d="M50 50 Q38 40 32 36" stroke="#2E7D32" strokeWidth="0.9" fill="none" opacity="0.55" strokeLinecap="round" />
        <path d="M50 38 Q40 30 36 26" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.45" strokeLinecap="round" />
        <path d="M50 28 Q43 22 40 18" stroke="#2E7D32" strokeWidth="0.6" fill="none" opacity="0.35" strokeLinecap="round" />
        {/* Nervures secondaires droite */}
        <path d="M50 74 Q62 62 70 60" stroke="#2E7D32" strokeWidth="1.1" fill="none" opacity="0.65" strokeLinecap="round" />
        <path d="M50 62 Q63 52 70 48" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.60" strokeLinecap="round" />
        <path d="M50 50 Q62 40 68 36" stroke="#2E7D32" strokeWidth="0.9" fill="none" opacity="0.55" strokeLinecap="round" />
        <path d="M50 38 Q60 30 64 26" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.45" strokeLinecap="round" />
        <path d="M50 28 Q57 22 60 18" stroke="#2E7D32" strokeWidth="0.6" fill="none" opacity="0.35" strokeLinecap="round" />
        {/* Nervures tertiaires (détail fin) */}
        <path d="M34 62 Q32 66 30 68" stroke="#388E3C" strokeWidth="0.5" fill="none" opacity="0.4" />
        <path d="M33 50 Q30 54 28 56" stroke="#388E3C" strokeWidth="0.5" fill="none" opacity="0.35" />
        <path d="M66 62 Q68 66 70 68" stroke="#388E3C" strokeWidth="0.5" fill="none" opacity="0.4" />
        <path d="M67 50 Q70 54 72 56" stroke="#388E3C" strokeWidth="0.5" fill="none" opacity="0.35" />
        {/* Contour légèrement plus foncé */}
        <path d="M50 90 Q18 64 22 34 Q32 10 50 12 Q68 10 78 34 Q82 64 50 90 Z"
          fill="none" stroke="#1B5E20" strokeWidth="0.8" opacity="0.5" />
        {/* Tige */}
        <path d="M50 90 Q50 95 50 100" stroke="#33691E" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      </g>

      {/* ── Petite feuille bourgeon (haut) ── */}
      <g transform="rotate(15, 50, 20)">
        <path d="M50 20 Q42 10 44 4 Q50 0 56 4 Q58 10 50 20 Z"
          fill={`url(#${uid}-sm)`} opacity="0.9" />
        <path d="M50 20 Q50 12 50 4" stroke="#2E7D32" strokeWidth="0.8" fill="none" opacity="0.6" />
      </g>
    </svg>
  );
}

// ── SVG Ruban diagonal passant entre deux fleurs spécifiques selon la taille ──
function DiagonalFlowerRibbonSVG({
  size,
  text,
  centerX,
  centerY,
  flowerSize,
  scale,
  ribbonColor = '#E8204A',
  allPositions,
  bouquetSize,
  circleRadius,
}: {
  size: number;
  text: string;
  centerX: number;
  centerY: number;
  flowerSize: number;
  scale: number;
  ribbonColor?: string;
  allPositions: { x: number; y: number; size: number; totalRadius: number }[];
  bouquetSize: number;
  circleRadius: number;
}) {
  if (!text) return null;

  const innerR = circleRadius * scale;

  const fSize = flowerSize * scale;
  const ribbonH = Math.max(24, fSize * 0.34);

  // Angle miroir : diagonale haut-droite → bas-gauche
  const angleDeg = 38;
  const angleRad = (angleDeg * Math.PI) / 180;

  const ux = Math.cos(angleRad);
  const uy = Math.sin(angleRad);
  const nx = -uy;
  const ny = ux;

  // Décalage vers le bas pour passer JUSTI EN DESSOUS de la fleur centrale
  const offsetY = fSize * 1.0;

  // Point de passage du ruban (décalé vers le bas du centre)
  const passX = centerX;
  const passY = centerY + offsetY;

  // Calcul de starOuterR (identique à celui utilisé pour le clip)
  const numSpikes =
    bouquetSize === 1 ? 3
      : bouquetSize === 5 ? 5
        : bouquetSize === 10 ? 8
          : bouquetSize === 14 ? 10
            : bouquetSize === 20 ? 12
              : bouquetSize === 25 ? 14
                : 16;

  const spikeRatio = 1.55;
  const maxOuter = (size / 2) * 0.97;
  const starOuterR = Math.min(innerR * spikeRatio, maxOuter);

  // Le ruban doit dépasser les pointes de l'étoile pour ne pas être coupé
  const extend = starOuterR * 1.15;

  const startX = passX - ux * extend;
  const startY = passY - uy * extend;
  const endX = passX + ux * extend;
  const endY = passY + uy * extend;

  const hw = ribbonH / 2;

  // Corps principal du ruban (rectangle)
  const p1 = { x: startX + nx * hw, y: startY + ny * hw };
  const p2 = { x: endX + nx * hw, y: endY + ny * hw };
  const p3 = { x: endX - nx * hw, y: endY - ny * hw };
  const p4 = { x: startX - nx * hw, y: startY - ny * hw };

  const ribbonPath = `M ${p1.x} ${p1.y} L ${p2.x} ${p2.y} L ${p3.x} ${p3.y} L ${p4.x} ${p4.y} Z`;

  // Pointes décoratives aux extrémités (queue de ruban en V)
  const tailDepth = ribbonH * 0.55;
  const tailLeft = `M ${p1.x} ${p1.y} L ${startX - ux * tailDepth} ${startY - uy * tailDepth} L ${p4.x} ${p4.y} Z`;
  const tailRight = `M ${p2.x} ${p2.y} L ${endX + ux * tailDepth} ${endY + uy * tailDepth} L ${p3.x} ${p3.y} Z`;

  // ── Centre RÉEL du ruban visible ──
  // On projette le centre du bouquet (centerX, centerY) sur l'axe du ruban
  // pour trouver le point médian de la partie visible (clippée par l'étoile)
  const dx = centerX - passX;
  const dy = centerY - passY;
  const projT = dx * ux + dy * uy; // projection scalaire sur l'axe du ruban
  const midX = passX + ux * projT;
  const midY = passY + uy * projT;

  // Banderole noire → texte doré (comme les créations Mira), blanche → texte noir
  const textColor = ribbonColor === '#FFFFFF' ? '#2C2C2C' : '#E2BF55';
  const fontSize = Math.max(11, ribbonH * 0.46);

  // Clip sur la forme étoile du packaging
  const angleStep = (Math.PI * 2) / numSpikes;
  const baseHalfAngle = angleStep / 2;
  const ctrlFactor = 0.78;

  const starPoints: {
    left: [number, number];
    tip: [number, number];
    right: [number, number];
    leftBaseAngle: number;
    rightBaseAngle: number;
  }[] = [];

  for (let i = 0; i < numSpikes; i++) {
    const tipAngle = i * angleStep - Math.PI / 2;
    const leftBaseAngle = tipAngle - baseHalfAngle;
    const rightBaseAngle = tipAngle + baseHalfAngle;
    starPoints.push({
      left: [centerX + Math.cos(leftBaseAngle) * innerR, centerY + Math.sin(leftBaseAngle) * innerR],
      tip: [centerX + Math.cos(tipAngle) * starOuterR, centerY + Math.sin(tipAngle) * starOuterR],
      right: [centerX + Math.cos(rightBaseAngle) * innerR, centerY + Math.sin(rightBaseAngle) * innerR],
      leftBaseAngle,
      rightBaseAngle,
    });
  }

  let starPath = `M ${starPoints[0].left[0]} ${starPoints[0].left[1]} `;
  for (let i = 0; i < numSpikes; i++) {
    const { left, tip, right, leftBaseAngle, rightBaseAngle } = starPoints[i];
    const ctrlLeftX = centerX + Math.cos(leftBaseAngle) * starOuterR * ctrlFactor;
    const ctrlLeftY = centerY + Math.sin(leftBaseAngle) * starOuterR * ctrlFactor;
    const ctrlRightX = centerX + Math.cos(rightBaseAngle) * starOuterR * ctrlFactor;
    const ctrlRightY = centerY + Math.sin(rightBaseAngle) * starOuterR * ctrlFactor;
    starPath += `Q ${ctrlLeftX} ${ctrlLeftY} ${tip[0]} ${tip[1]} `;
    starPath += `Q ${ctrlRightX} ${ctrlRightY} ${right[0]} ${right[1]} `;
    const nextIndex = (i + 1) % numSpikes;
    if (i < numSpikes - 1) {
      starPath += `L ${starPoints[nextIndex].left[0]} ${starPoints[nextIndex].left[1]} `;
    }
  }
  starPath += 'Z';

  const clipId = `diag-ribbon-clip-${bouquetSize}-${Math.round(size)}`;
  const gradId = `diag-grad-${bouquetSize}`;
  const shineId = `diag-shine-${bouquetSize}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0 3px 10px rgba(0,0,0,0.38))' }}
    >
      <defs>
        <linearGradient id={gradId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor={ribbonColor} stopOpacity="0.90" />
          <stop offset="40%" stopColor={ribbonColor} stopOpacity="1" />
          <stop offset="100%" stopColor={ribbonColor} stopOpacity="0.88" />
        </linearGradient>
        <linearGradient id={shineId} x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="rgba(255,255,255,0)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>
        <clipPath id={clipId}>
          <path d={starPath} />
        </clipPath>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* Ombre portée */}
        <path d={ribbonPath} fill="rgba(0,0,0,0.22)" transform="translate(2,4)" />
        <path d={tailLeft}  fill="rgba(0,0,0,0.22)" transform="translate(2,4)" />
        <path d={tailRight} fill="rgba(0,0,0,0.22)" transform="translate(2,4)" />

        {/* Corps du ruban */}
        <path d={ribbonPath} fill={`url(#${gradId})`} />
        {/* Pointes aux extrémités */}
        <path d={tailLeft}  fill={`url(#${gradId})`} />
        <path d={tailRight} fill={`url(#${gradId})`} />

        {/* Texte ombre — centré sur le milieu réel du ruban visible */}
        <text
          x={midX + 1}
          y={midY + 1}
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(${angleDeg}, ${midX + 1}, ${midY + 1})`}
          fontSize={fontSize}
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="bold"
          fill="rgba(0,0,0,0.42)"
          letterSpacing="2"
        >
          {text}
        </text>

        {/* Texte principal — centré sur le milieu réel du ruban visible */}
        <text
          x={midX}
          y={midY}
          textAnchor="middle"
          dominantBaseline="middle"
          transform={`rotate(${angleDeg}, ${midX}, ${midY})`}
          fontSize={fontSize}
          fontFamily="Georgia, 'Times New Roman', serif"
          fontWeight="bold"
          fill={textColor}
          letterSpacing="2"
          style={{ paintOrder: 'stroke fill' }}
          stroke="rgba(0,0,0,0.18)"
          strokeWidth="0.7"
        >
          {text}
        </text>
      </g>
    </svg>
  );
}