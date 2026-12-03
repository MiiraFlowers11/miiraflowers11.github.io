import { memo } from 'react';
import BouquetPreview from '@/pages/bouquet-creator/components/BouquetPreview';
import type { BouquetConfig } from '@/lib/pricing';

interface MiniBouquetProps {
  config: Partial<BouquetConfig> & { bouquetSize: number; flowerColors: BouquetConfig['flowerColors'] };
  size: number;
  className?: string;
}

const noop = () => {};

/** Rendu miniature non interactif d'une configuration de bouquet. */
function MiniBouquet({ config, size, className = '' }: MiniBouquetProps) {
  const supps = config.selectedSupplements ?? [];
  return (
    <div
      className={`relative isolate overflow-hidden flex items-center justify-center pointer-events-none select-none ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <BouquetPreview
        bouquetSize={config.bouquetSize}
        flowerColors={config.flowerColors}
        selectedLeaf={config.selectedLeaf ?? 'blanc-simple'}
        selectedFlowerIndex={null}
        onFlowerClick={noop}
        containerWidth={size + 32}
        isClickable={false}
        showGlitter={false}
        selectedLetter={supps.includes('initial') ? config.selectedLetter ?? '' : ''}
        supplementPlacements={config.supplementPlacements ?? {}}
        ribbonText={config.ribbonText}
        ribbonColor={config.ribbonColor}
        ribbonBowColor={config.ribbonBowColor}
        showCollerette={supps.includes('collerette')}
        colleretteColor={config.colleretteColor}
        showLed={supps.includes('led')}
        showPeluche={supps.includes('peluche-incruste')}
        showRibbon={supps.includes('perso-ruban')}
        showGiftWrap={supps.includes('emballage-cadeau')}
      />
    </div>
  );
}

export default memo(MiniBouquet);
