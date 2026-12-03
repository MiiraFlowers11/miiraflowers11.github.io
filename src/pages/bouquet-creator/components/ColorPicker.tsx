
import React from 'react';
import RoseSVG from './RoseSVG';
import { FlowerColor, FLOWER_COLORS } from './bouquetData';

interface ColorPickerProps {
  selectedColors: FlowerColor[];
  onSelectFirstColor: (color: FlowerColor) => void;
  onSelectFlowerColor: (color: FlowerColor) => void;
  onClearFlowerColor: () => void;
  mode: 'choose-first' | 'place-flowers';
  selectedFlowerIndex: number | null;
  currentFlowerColor: FlowerColor;
}

export default function ColorPicker({
  selectedColors,
  onSelectFirstColor,
  onSelectFlowerColor,
  onClearFlowerColor,
  mode,
  selectedFlowerIndex,
  currentFlowerColor,
}: ColorPickerProps) {
  // Ensure we only work with valid colors
  const uniqueColors = React.useMemo(
    () => [...new Set(selectedColors.filter((c): c is FlowerColor => c != null))],
    [selectedColors]
  );

  // Mode 1 : Choisir la première couleur (remplit tout le bouquet)
  if (mode === 'choose-first') {
    return (
      <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-lg">
        <h3 className="text-base sm:text-2xl font-serif mb-3 sm:mb-6 text-[#4A4A4A] flex items-center gap-2 sm:gap-3">
          <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#F4C2C2] rounded-full flex items-center justify-center shrink-0">
            <i className="ri-palette-line text-white text-sm sm:text-base" />
          </div>
          Couleur du bouquet
        </h3>
        <p className="text-xs sm:text-sm text-[#4A4A4A]/70 mb-3 sm:mb-5">
          Choisissez une couleur pour remplir tout le bouquet
        </p>
        <div className="grid grid-cols-3 gap-2 sm:gap-4">
          {FLOWER_COLORS.map(c => {
            const isActive = uniqueColors.length === 1 && uniqueColors[0] === c.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelectFirstColor(c.id)}
                className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-1.5 sm:gap-3 ${
                  isActive
                    ? 'shadow-lg ring-2 ring-offset-2'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
                style={{
                  borderColor: isActive ? c.hex : undefined,
                  backgroundColor: isActive ? `${c.hex}15` : undefined,
                  '--tw-ring-color': isActive ? c.hex : undefined,
                } as React.CSSProperties}
              >
                <div className="w-10 h-10 sm:w-14 sm:h-14">
                  <RoseSVG color={c.hex} size={56} />
                </div>
                <span className="text-xs sm:text-sm font-medium text-[#4A4A4A] whitespace-nowrap">
                  {c.name}
                </span>
                {isActive && (
                  <i className="ri-checkbox-circle-fill text-sm sm:text-xl" style={{ color: c.hex }} />
                )}
              </button>
            );
          })}
        </div>

        {uniqueColors.length === 1 && (
          <div className="mt-4 sm:mt-6 p-3 sm:p-4 bg-[#FFF5F5] rounded-xl border border-[#F4C2C2]/50">
            <p className="text-xs sm:text-sm text-[#4A4A4A] text-center">
              <i className="ri-information-line mr-1" />
              Vous voulez ajouter une 2e couleur ? Cliquez sur une autre couleur ci-dessus, puis placez vos fleurs une par une dans l&apos;aperçu.
            </p>
          </div>
        )}
      </div>
    );
  }

  // Mode 2 : Placer les fleurs individuellement (2+ couleurs)
  return (
    <div className="bg-white rounded-2xl sm:rounded-3xl p-4 sm:p-8 shadow-lg border-2 border-[#D4949C]">
      <h3 className="text-base sm:text-2xl font-serif mb-2 text-[#4A4A4A] flex items-center gap-2 sm:gap-3">
        <div className="w-8 h-8 sm:w-10 sm:h-10 bg-[#D4949C] rounded-full flex items-center justify-center shrink-0">
          <i className="ri-palette-line text-white text-sm sm:text-base" />
        </div>
        {selectedFlowerIndex !== null ? `Fleur n\u00B0${selectedFlowerIndex + 1}` : 'Placez vos couleurs'}
      </h3>

      {selectedFlowerIndex === null ? (
        <div className="text-center py-4 sm:py-6">
          <div className="w-12 h-12 sm:w-16 sm:h-16 mx-auto mb-3 bg-[#F4C2C2]/20 rounded-full flex items-center justify-center">
            <i className="ri-cursor-line text-xl sm:text-3xl text-[#D4949C]" />
          </div>
          <p className="text-[#4A4A4A]/60 text-xs sm:text-sm">
            Cliquez sur une fleur dans l&apos;aperçu pour choisir sa couleur
          </p>
        </div>
      ) : (
        <>
          <p className="text-xs sm:text-sm text-[#4A4A4A]/70 mb-3 sm:mb-5">
            Choisissez la couleur de cette fleur
          </p>
          <div className="grid grid-cols-3 gap-2 sm:gap-4">
            {FLOWER_COLORS.map(c => {
              const isActive = currentFlowerColor === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelectFlowerColor(c.id)}
                  className={`p-3 sm:p-5 rounded-xl sm:rounded-2xl border-2 transition-all cursor-pointer flex flex-col items-center gap-1.5 sm:gap-3 ${
                    isActive
                      ? 'shadow-lg ring-2 ring-offset-2'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                  style={{
                    borderColor: isActive ? c.hex : undefined,
                    backgroundColor: isActive ? `${c.hex}15` : undefined,
                    '--tw-ring-color': isActive ? c.hex : undefined,
                  } as React.CSSProperties}
                >
                  <div className="w-10 h-10 sm:w-14 sm:h-14">
                    <RoseSVG color={c.hex} size={56} />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-[#4A4A4A] whitespace-nowrap">
                    {c.name}
                  </span>
                  {isActive && (
                    <i className="ri-checkbox-circle-fill text-sm sm:text-xl" style={{ color: c.hex }} />
                  )}
                </button>
              );
            })}
          </div>

          {currentFlowerColor && (
            <button
              type="button"
              onClick={onClearFlowerColor}
              className="mt-3 sm:mt-4 w-full py-2 sm:py-3 rounded-xl border-2 border-gray-200 text-[#4A4A4A]/60 hover:border-red-300 hover:text-red-400 transition-all cursor-pointer flex items-center justify-center gap-2 text-xs sm:text-sm"
            >
              <i className="ri-close-circle-line" />
              Retirer la couleur
            </button>
          )}
        </>
      )}
    </div>
  );
}
