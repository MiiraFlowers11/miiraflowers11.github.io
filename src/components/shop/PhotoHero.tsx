import { useState } from 'react';
import { Link } from 'react-router-dom';
import { formatPrice } from '@/lib/pricing';

interface Photo {
  src: string;
  alt: string;
}

const PETALS = Array.from({ length: 10 }, (_, i) => ({
  left: (i * 41) % 100,
  delay: (i * 1.7) % 9,
  duration: 12 + ((i * 7) % 8),
  size: 10 + ((i * 5) % 12),
  hue: i % 3,
}));

/** Photo indisponible : on la masque, le fond rosé prend le relais. */
function hide(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.opacity = '0';
}

/** Hero de l'accueil : mosaïque des vraies créations Mira Flowers. */
export default function PhotoHero({ photos, minPrice, onOpen }: { photos: Photo[]; minPrice: number; onOpen: (index: number) => void }) {
  const [reduced] = useState(() => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [a, b, c, d] = photos;

  const Tile = ({ p, i, className }: { p?: Photo; i: number; className: string }) =>
    p ? (
      <button
        onClick={() => onOpen(i)}
        className={`group relative overflow-hidden rounded-[28px] bg-gradient-to-br from-brand-100 via-brand-50 to-brand-200 shadow-xl shadow-brand-500/15 cursor-zoom-in ${className}`}
        aria-label={`Agrandir : ${p.alt}`}
      >
        <i className="ri-flower-line absolute inset-0 m-auto w-fit h-fit text-4xl text-brand-300" aria-hidden="true" />
        <img src={p.src} alt={p.alt} onError={hide} className="relative w-full h-full object-cover transition-transform duration-700 group-hover:scale-105" />
        <span className="absolute left-3 bottom-3 px-3 py-1 rounded-full glass text-[11px] font-medium text-ink opacity-0 group-hover:opacity-100 transition-opacity">
          {p.alt}
        </span>
      </button>
    ) : null;

  return (
    <section id="accueil" className="relative overflow-hidden hero-bg">
      {!reduced && (
        <div className="absolute inset-0 pointer-events-none" aria-hidden="true">
          {PETALS.map((p, i) => (
            <span
              key={i}
              className="petal"
              style={{
                left: `${p.left}%`,
                width: p.size,
                height: p.size * 0.8,
                animationDelay: `${p.delay}s`,
                animationDuration: `${p.duration}s`,
                background: ['#F4C2C2', '#E8AAB1', '#FCE9EB'][p.hue],
              }}
            />
          ))}
        </div>
      )}
      <div className="absolute -top-40 -right-40 w-[38rem] h-[38rem] rounded-full bg-brand-200/40 blur-3xl" aria-hidden="true" />

      <div className="relative max-w-7xl mx-auto px-5 sm:px-6 py-10 lg:py-16 grid lg:grid-cols-[1fr_1.15fr] items-center gap-10 lg:gap-12">
        <div className="text-center lg:text-left reveal-in">
          <div className="inline-flex items-center gap-2 bg-white/70 backdrop-blur px-4 py-2 rounded-full mb-6 text-xs sm:text-sm text-ink shadow-sm ring-1 ring-brand-200/50">
            <span className="w-1.5 h-1.5 rounded-full bg-brand-400 animate-pulse" /> Fait main en France · Pièce unique
          </div>
          <h1 className="font-serif text-ink leading-[0.98] text-[3.2rem] sm:text-7xl xl:text-8xl mb-5">
            Bouquets
            <br />
            <span className="italic text-shimmer">Éternels</span>
          </h1>
          <p className="text-base sm:text-lg text-ink/70 max-w-md mx-auto lg:mx-0 mb-8">
            Des roses qui ne fanent jamais, composées une à une selon vos envies. Chaque bouquet est unique, comme le moment que vous voulez célébrer.
          </p>
          <div className="flex flex-wrap gap-3 justify-center lg:justify-start">
            <Link to="/bouquet-sur-mesure" className="btn-shine inline-flex items-center gap-2 bg-ink text-white px-7 py-4 rounded-full font-medium shadow-xl shadow-brand-500/20 hover:bg-black transition-colors">
              <i className="ri-palette-line text-brand-200" /> Créer mon bouquet
            </Link>
            <a href="#galerie" className="inline-flex items-center gap-2 bg-white/80 backdrop-blur text-ink px-7 py-4 rounded-full font-medium ring-1 ring-brand-200 hover:bg-white transition-colors">
              Voir mes créations
            </a>
          </div>
          <div className="mt-8 flex items-center gap-5 justify-center lg:justify-start text-xs text-ink/55 flex-wrap">
            <span className="flex items-center gap-1.5"><i className="ri-price-tag-3-line text-brand-400" /> Dès {formatPrice(minPrice)}</span>
            <span className="flex items-center gap-1.5"><i className="ri-truck-line text-brand-400" /> Toute la France</span>
            <span className="flex items-center gap-1.5"><i className="ri-time-line text-brand-400" /> Livré en ~2 semaines</span>
          </div>
        </div>

        {/* Mosaïque de créations */}
        <div className="relative grid grid-cols-2 grid-rows-[repeat(6,minmax(0,1fr))] gap-3 sm:gap-4 h-[440px] sm:h-[560px] lg:h-[620px]">
          <Tile p={a} i={0} className="row-span-4" />
          <Tile p={b} i={1} className="row-span-3" />
          <Tile p={c} i={2} className="row-span-3" />
          <Tile p={d} i={3} className="row-span-2" />
          <a
            href="https://www.instagram.com/miira_flowers/"
            target="_blank"
            rel="noopener noreferrer"
            className="absolute -bottom-4 left-1/2 -translate-x-1/2 lg:left-auto lg:translate-x-0 lg:-left-6 glass rounded-2xl px-4 py-3 shadow-xl flex items-center gap-3"
          >
            <span className="w-10 h-10 rounded-full bg-gradient-to-br from-[#833ab4] to-[#fcb045] text-white flex items-center justify-center">
              <i className="ri-instagram-line text-lg" />
            </span>
            <span className="text-left">
              <span className="block text-sm font-semibold text-ink">+30 créations</span>
              <span className="block text-[11px] text-ink/55">@miira_flowers</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  );
}
