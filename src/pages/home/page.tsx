import { useState, useEffect, useCallback, useRef } from 'react';
import { Link } from 'react-router-dom';
import JsonLd from '../../components/feature/JsonLd';
import { AnnouncementBar, SiteFooter, SiteHeader } from '@/components/shop/SiteChrome';
import MiniBouquet from '@/components/shop/MiniBouquet';
import { INSPIRATIONS } from '@/data/inspirations';
import { useCart, useShopSettings } from '@/context/ShopContext';
import { computeUnitPrice, encodeConfig, formatPrice, getSizeOptions } from '@/lib/pricing';
import { SUPPLEMENTS } from '../bouquet-creator/components/bouquetData';
import PhotoHero from '@/components/shop/PhotoHero';
import { GALLERY } from '@/data/creations';
import { useReveal } from '@/hooks/useReveal';

function useCountUp(end: number, duration = 2000, suffix = '') {
  const [count, setCount] = useState(0);
  const [hasAnimated, setHasAnimated] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !hasAnimated) {
          setHasAnimated(true);
          const startTime = performance.now();
          const animate = (t: number) => {
            const p = Math.min((t - startTime) / duration, 1);
            setCount(Math.floor((1 - Math.pow(1 - p, 3)) * end));
            if (p < 1) requestAnimationFrame(animate);
            else setCount(end);
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.3 },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [end, duration, hasAnimated]);
  return { ref, display: `${count}${suffix}` };
}

const SITE_URL = import.meta.env.VITE_SITE_URL || 'https://miiraflowers11.github.io';

const FAQ = [
  {
    q: 'Qu’est-ce qu’une fleur éternelle ?',
    a: 'Une fleur qui ne fane pas : elle ne demande ni eau ni entretien et garde son éclat très longtemps. Gardez simplement votre bouquet à l’abri de l’humidité et du soleil direct.',
  },
  {
    q: 'Puis-je mélanger plusieurs couleurs ?',
    a: 'Oui ! Dans le créateur, chaque rose peut avoir sa propre couleur. Vous pouvez aussi appliquer des dispositions automatiques (alternées, spirale, moitié…).',
  },
  {
    q: 'Quels sont les délais ?',
    a: 'Chaque bouquet est fait à la main après votre commande : environ 1 semaine de confection, puis environ 1 semaine d’expédition, soit environ 2 semaines au total. Comme tout est fait main, merci d’être indulgent : la confection peut parfois prendre quelques jours de plus. Une option express réduit le temps de confection.',
  },
  {
    q: 'Comment se passe la livraison ?',
    a: 'Nous livrons partout en France en point relais ou à domicile, et proposons la remise en main propre : pour celle-ci, venez en DM sur Instagram (@miira_flowers) pour qu’on puisse discuter de la date. Les tarifs exacts sont affichés avant le paiement.',
  },
  {
    q: 'Puis-je ajouter un message ?',
    a: 'Bien sûr : un message pour la carte cadeau à l’étape de commande, et même un texte imprimé sur ruban avec l’extra « Personnalisation sur ruban ».',
  },
  {
    q: 'Le paiement est-il sécurisé ?',
    a: 'Le paiement est géré par Stripe (carte bancaire, Apple Pay, Google Pay). Nous n’avons jamais accès à vos données bancaires.',
  },
];

const homeJsonLd: Record<string, unknown> = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      url: `${SITE_URL}/`,
      name: 'Mira Flowers',
      description: 'Bouquets de fleurs éternelles sur-mesure. Créations florales uniques qui durent pour toujours.',
      inLanguage: 'fr-FR',
    },
    {
      '@type': 'LocalBusiness',
      '@id': `${SITE_URL}/#business`,
      name: 'Mira Flowers',
      description: 'Créations florales éternelles faites avec amour pour vos moments précieux. Bouquets de fleurs éternelles sur-mesure livrés partout en France.',
      url: `${SITE_URL}/`,
      email: 'miiraflowers@gmail.com',
      priceRange: '€€',
      sameAs: ['https://www.instagram.com/miira_flowers/'],
    },
    {
      '@type': 'FAQPage',
      mainEntity: FAQ.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
    },
  ],
};

/** Photo indisponible (ex. aperçu hors ligne) : on la masque, le fond rosé prend le relais */
function hideBroken(e: React.SyntheticEvent<HTMLImageElement>) {
  e.currentTarget.style.opacity = "0";
}

const galleryImages = GALLERY;

export default function HomePage() {
  const { settings } = useShopSettings();
  const cart = useCart();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [lightbox, setLightbox] = useState<number | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const touchStartX = useRef<number | null>(null);
  const [contactForm, setContactForm] = useState({ nom: '', email: '', message: '' });
  const [contactState, setContactState] = useState<'idle' | 'sending' | 'ok' | 'error'>('idle');

  const totalSlides = galleryImages.length;
  const nextSlide = useCallback(() => setCurrentSlide((p) => (p + 1) % totalSlides), [totalSlides]);
  const prevSlide = () => setCurrentSlide((p) => (p - 1 + totalSlides) % totalSlides);

  useEffect(() => {
    if (lightbox === null) return;
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightbox(null);
      if (e.key === 'ArrowRight') setLightbox((i) => ((i ?? 0) + 1) % totalSlides);
      if (e.key === 'ArrowLeft') setLightbox((i) => ((i ?? 0) - 1 + totalSlides) % totalSlides);
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, [lightbox, totalSlides]);

  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactState('sending');
    const formData = new URLSearchParams();
    Object.entries(contactForm).forEach(([k, v]) => formData.append(k, v));
    try {
      const response = await fetch('https://readdy.ai/api/form/d6f2soitehdqnvnpjp3g', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: formData.toString(),
      });
      if (!response.ok) throw new Error();
      setContactState('ok');
      setContactForm({ nom: '', email: '', message: '' });
      setTimeout(() => setContactState('idle'), 6000);
    } catch {
      setContactState('error');
    }
  };

  const counter100 = useCountUp(100, 2000, '%');
  const counter30 = useCountUp(30, 1500, '+');
  const sizeOptions = getSizeOptions(settings);
  const minPrice = sizeOptions[0]?.price ?? 3;
  useReveal();

  return (
    <div className="min-h-screen bg-cream font-sans overflow-x-hidden">
      <JsonLd data={homeJsonLd} id="json-ld-home" />
      <AnnouncementBar />
      <SiteHeader transparentOnTop />

      {/* ============ HERO ============ */}
      <PhotoHero photos={[galleryImages[0], galleryImages[1], galleryImages[2], galleryImages[3]]} minPrice={minPrice} onOpen={(i) => setLightbox(i)} />

      {/* ============ RÉASSURANCE ============ */}
      <section className="bg-white border-b border-brand-100">
        <div className="max-w-7xl mx-auto px-6 py-6 grid grid-cols-2 md:grid-cols-4 gap-6">
          {[
            ['ri-hand-heart-line', 'Fait main', 'Chaque bouquet est unique'],
            ['ri-infinity-line', 'Ne fane jamais', 'Sans eau ni entretien'],
            ['ri-truck-line', 'Livraison France', 'Relais, domicile ou main propre'],
            ['ri-secure-payment-line', 'Paiement sécurisé', 'CB, Apple Pay, Google Pay'],
          ].map(([icon, t, s]) => (
            <div key={t} className="flex items-center gap-3">
              <span className="w-11 h-11 rounded-full bg-brand-50 flex items-center justify-center shrink-0">
                <i className={`${icon} text-xl text-brand-400`} />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">{t}</p>
                <p className="text-xs text-ink/50">{s}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ============ GALERIE ============ */}
      <section id="galerie" className="py-20 sm:py-24 bg-white overflow-hidden scroll-mt-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14 reveal">
            <p className="text-brand-400 font-medium mb-2 flex items-center justify-center gap-2">
              <i className="ri-flower-line text-xl" /> Nos créations
            </p>
            <h2 className="text-4xl sm:text-5xl font-serif">
              Nos <span className="italic text-brand-400">réalisations</span>
            </h2>
          </div>

          <div className="hidden md:block columns-3 gap-5 [&>*]:mb-5">
            {galleryImages.map((image, index) => (
              <button key={image.src} onClick={() => setLightbox(index)} className="block w-full break-inside-avoid overflow-hidden rounded-2xl shadow-md hover:shadow-xl transition-shadow group cursor-zoom-in bg-gradient-to-br from-brand-50 via-brand-100 to-brand-200 lift">
                <img src={image.src} alt={image.alt} loading="lazy" onError={hideBroken} className="w-full h-auto min-h-[220px] object-cover transition-transform duration-500 group-hover:scale-105" />
              </button>
            ))}
          </div>

          <div className="relative md:hidden">
            <div
              className="overflow-hidden rounded-2xl"
              onTouchStart={(e) => (touchStartX.current = e.touches[0].clientX)}
              onTouchEnd={(e) => {
                if (touchStartX.current === null) return;
                const diff = touchStartX.current - e.changedTouches[0].clientX;
                if (Math.abs(diff) > 50) {
                  if (diff > 0) nextSlide();
                  else prevSlide();
                }
                touchStartX.current = null;
              }}
            >
              <div className="flex transition-transform duration-500 ease-in-out" style={{ transform: `translateX(-${currentSlide * 100}%)` }}>
                {galleryImages.map((image) => (
                  <div key={image.src} className="w-full flex-shrink-0">
                    <img src={image.src} alt={image.alt} loading="lazy" onError={hideBroken} className="w-full h-auto min-h-[280px] rounded-2xl" />
                  </div>
                ))}
              </div>
            </div>
            <button onClick={prevSlide} className="absolute left-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 rounded-full flex items-center justify-center shadow-lg cursor-pointer" aria-label="Précédent">
              <i className="ri-arrow-left-s-line text-2xl text-brand-400" />
            </button>
            <button onClick={nextSlide} className="absolute right-3 top-1/2 -translate-y-1/2 w-11 h-11 bg-white/90 rounded-full flex items-center justify-center shadow-lg cursor-pointer" aria-label="Suivant">
              <i className="ri-arrow-right-s-line text-2xl text-brand-400" />
            </button>
            <div className="flex justify-center gap-2 mt-6">
              {galleryImages.map((_, index) => (
                <button key={index} onClick={() => setCurrentSlide(index)} className={`h-2.5 rounded-full transition-all cursor-pointer ${currentSlide === index ? 'bg-brand-400 w-7' : 'bg-brand-200 w-2.5'}`} aria-label={`Photo ${index + 1}`} />
              ))}
            </div>
          </div>

          <div className="flex justify-center mt-14">
            <a
              href="https://www.instagram.com/miira_flowers/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 border-2 border-brand-300 text-brand-500 px-7 py-3.5 rounded-full font-medium hover:bg-brand-50 transition-all"
            >
              <i className="ri-instagram-line text-xl" /> Plus de créations sur Instagram
            </a>
          </div>
        </div>
      </section>

      {/* ============ INSPIRATIONS ============ */}
      <section id="inspirations" className="py-20 sm:py-24 scroll-mt-16">
        <div className="max-w-7xl mx-auto px-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-12 reveal">
            <div>
              <p className="text-brand-400 font-serif italic text-lg mb-2">Prêts à offrir</p>
              <h2 className="text-4xl sm:text-5xl font-serif">
                Nos <span className="italic text-brand-400">inspirations</span>
              </h2>
              <p className="text-ink/60 mt-3 max-w-xl">Commandez un modèle tel quel en un clic, ou ouvrez-le dans le créateur pour le personnaliser.</p>
            </div>
            <Link to="/bouquet-sur-mesure" className="text-sm font-medium text-brand-500 hover:underline whitespace-nowrap">
              Partir d&apos;une page blanche →
            </Link>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {INSPIRATIONS.map((insp) => {
              const price = computeUnitPrice(insp.config, settings);
              return (
                <article key={insp.id} className="group bg-white rounded-3xl border border-brand-100 overflow-hidden lift reveal">
                  <Link to={`/bouquet-sur-mesure?design=${encodeConfig(insp.config)}`} className="block relative aspect-[4/5] overflow-hidden bg-gradient-to-br from-brand-50 via-white to-brand-50">
                    {insp.photo ? (
                      <img src={insp.photo} alt={insp.name} loading="lazy" className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-700" />
                    ) : (
                      <div className="absolute inset-0 flex items-center justify-center group-hover:scale-105 transition-transform duration-500">
                        <MiniBouquet config={insp.config} size={240} className="max-w-[85%] max-h-[85%]" />
                      </div>
                    )}
                    <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white/90 text-[10px] sm:text-xs font-medium text-brand-500">{insp.occasion}</span>
                  </Link>
                  <div className="p-4 sm:p-5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="font-serif text-lg sm:text-xl text-ink">{insp.name}</h3>
                        <p className="text-xs sm:text-sm text-ink/50 truncate">{insp.tagline}</p>
                      </div>
                      <span className="font-semibold text-brand-500 whitespace-nowrap">{formatPrice(price)}</span>
                    </div>
                    <div className="mt-4 flex flex-col sm:flex-row gap-2">
                      <button
                        onClick={() => cart.add({ ...insp.config, quantity: 1 })}
                        disabled={!settings.shopOpen}
                        className="flex-1 py-2.5 rounded-full bg-ink text-white text-xs sm:text-sm font-medium hover:bg-black transition-colors cursor-pointer disabled:opacity-50"
                      >
                        <i className="ri-shopping-bag-3-line mr-1" /> Ajouter
                      </button>
                      <Link
                        to={`/bouquet-sur-mesure?design=${encodeConfig(insp.config)}`}
                        className="flex-1 py-2.5 rounded-full border border-brand-200 text-brand-500 text-xs sm:text-sm font-medium hover:bg-brand-50 transition-colors text-center"
                      >
                        Personnaliser
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ COMMENT ÇA MARCHE ============ */}
      <section id="etapes" className="py-20 sm:py-24 bg-white scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 reveal">
            <p className="text-brand-400 font-serif italic text-lg mb-2">Simple comme bonjour</p>
            <h2 className="text-4xl sm:text-5xl font-serif">Comment ça marche ?</h2>
          </div>
          <div className="grid md:grid-cols-4 gap-6">
            {[
              ['ri-flower-line', 'Choisissez la taille', 'De 1 à 30 roses selon l’occasion.'],
              ['ri-brush-line', 'Peignez vos roses', 'Une couleur par rose : mélangez à volonté.'],
              ['ri-gift-2-line', 'Ajoutez des extras', 'Initiale, LED, paillettes, peluche…'],
              ['ri-truck-line', 'On s’occupe du reste', '1 semaine de confection à la main, 1 semaine d’expédition.'],
            ].map(([icon, t, d], i) => (
              <div key={t} className="relative text-center p-6 rounded-3xl bg-cream lift reveal" data-reveal-delay={i * 120}>
                <span className="absolute top-4 left-5 font-serif italic text-4xl text-brand-200">{i + 1}</span>
                <div className="w-16 h-16 mx-auto rounded-full bg-white shadow-sm flex items-center justify-center mb-4">
                  <i className={`${icon} text-2xl text-brand-400`} />
                </div>
                <h3 className="font-semibold text-ink mb-1">{t}</h3>
                <p className="text-sm text-ink/60">{d}</p>
              </div>
            ))}
          </div>
          <div className="text-center mt-12">
            <Link to="/bouquet-sur-mesure" className="inline-flex items-center gap-2 bg-brand-400 text-white px-8 py-4 rounded-full font-medium hover:bg-brand-500 transition-all shadow-lg shadow-brand-200/50">
              <i className="ri-palette-line" /> Je crée mon bouquet
            </Link>
          </div>
        </div>
      </section>

      {/* ============ À PROPOS ============ */}
      <section id="apropos" className="py-20 sm:py-24">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-14 reveal">
            <p className="text-brand-400 font-serif italic text-lg mb-3">Notre histoire</p>
            <h2 className="text-4xl sm:text-5xl font-serif mb-4">
              Des fleurs <span className="italic text-brand-400">éternelles</span> pour vos moments
            </h2>
            <p className="text-ink max-w-2xl mx-auto mt-5">
              Chez Mira Flowers, nous créons des bouquets de fleurs éternelles qui capturent la beauté intemporelle de vos moments précieux. Chaque création est unique et faite avec amour.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6 max-w-5xl mx-auto">
            <div className="bg-gradient-to-br from-brand-200 to-brand-400 rounded-3xl p-10 sm:p-12 text-white">
              <div ref={counter100.ref} className="text-7xl sm:text-8xl font-serif mb-4">{counter100.display}</div>
              <div className="text-2xl font-medium">Fait main, avec amour</div>
              <p className="italic text-white/90 mt-2">« Chaque bouquet est unique »</p>
            </div>
            <div className="bg-gradient-to-br from-[#F5F0EE] to-[#EDE8E5] rounded-3xl p-10 sm:p-12">
              <div ref={counter30.ref} className="text-7xl sm:text-8xl font-serif mb-4 text-ink">{counter30.display}</div>
              <div className="text-2xl font-medium text-ink">Créations réalisées</div>
              <p className="text-ink/70 mt-2">Des souvenirs éternels déjà offerts depuis notre ouverture.</p>
            </div>
          </div>
        </div>
      </section>

      {lightbox !== null && (
        <div className="fixed inset-0 z-[500] bg-black/90 flex items-center justify-center p-4" onClick={() => setLightbox(null)} role="dialog" aria-label="Photo agrandie">
          <img src={galleryImages[lightbox].src} alt={galleryImages[lightbox].alt} className="max-w-full max-h-[90vh] rounded-xl" onClick={(e) => e.stopPropagation()} />
          <button className="absolute top-4 right-4 w-11 h-11 rounded-full bg-white/10 text-white text-2xl cursor-pointer" aria-label="Fermer">
            <i className="ri-close-line" />
          </button>
        </div>
      )}

      {/* ============ TARIFS ============ */}
      <section id="tarifs" className="py-20 sm:py-24 bg-gradient-to-b from-white to-brand-50 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-14 reveal">
            <h2 className="text-4xl sm:text-5xl font-serif mb-5">Grille tarifaire</h2>
            <div className="w-32 h-1 bg-gradient-to-r from-transparent via-brand-400 to-transparent mx-auto mb-5" />
            <p className="text-ink max-w-2xl mx-auto">Le prix s&apos;affiche en direct dans le créateur, au fil de vos choix.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-8">
            <div className="bg-white border-2 border-brand-200 rounded-3xl p-8">
              <h3 className="text-3xl font-serif text-center mb-8 text-ink flex items-center justify-center gap-3">
                <i className="ri-flower-line text-brand-300" /> Bouquets
              </h3>
              <ul className="space-y-1">
                {sizeOptions.filter((o) => o.value <= 30).concat(sizeOptions.filter((o) => o.value > 30).slice(0, 1)).map((o) => (
                  <li key={o.value}>
                    <Link
                      to={`/bouquet-sur-mesure?design=${encodeConfig({ ...INSPIRATIONS[0].config, bouquetSize: o.value, flowerColors: new Array(o.value).fill(null), selectedSupplements: [], selectedLeaf: 'blanc-simple' })}`}
                      className="flex items-center justify-between py-3 px-3 -mx-3 rounded-xl hover:bg-brand-50 transition-colors border-b border-brand-100 last:border-0"
                    >
                      <span className="text-ink">{o.value === 1 ? '1 rose simple' : o.value > 30 ? `Plus de 30 roses (jusqu'à ${sizeOptions[sizeOptions.length - 1].value})` : `Bouquet de ${o.value} roses`}</span>
                      <span className="text-2xl font-bold text-brand-400 whitespace-nowrap">{o.value > 30 && <span className="text-sm font-normal text-ink/60 mr-1">dès</span>}{formatPrice(o.price)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <div className="bg-white border-2 border-brand-200 rounded-3xl p-8">
              <h3 className="text-3xl font-serif text-center mb-8 text-ink flex items-center justify-center gap-3">
                <i className="ri-sparkling-line text-brand-400" /> Suppléments
              </h3>
              <ul className="grid sm:grid-cols-2 gap-x-6">
                {SUPPLEMENTS.map((s) => (
                  <li key={s.id} className="flex items-center justify-between py-2 border-b border-brand-100">
                    <span className="text-ink text-sm">{s.name}</span>
                    <span className="font-bold text-brand-400 whitespace-nowrap ml-2">{formatPrice(settings.supplementPrices[s.id] ?? s.price)}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* ============ FAQ ============ */}
      <section id="faq" className="py-20 sm:py-24 scroll-mt-16">
        <div className="max-w-3xl mx-auto px-6">
          <div className="text-center mb-12 reveal">
            <h2 className="text-4xl sm:text-5xl font-serif">Questions fréquentes</h2>
          </div>
          <div className="space-y-3">
            {FAQ.map((f, i) => {
              const open = openFaq === i;
              return (
                <div key={f.q} className={`rounded-2xl border transition-colors ${open ? 'bg-white border-brand-200' : 'bg-white/60 border-brand-100'}`}>
                  <button onClick={() => setOpenFaq(open ? null : i)} className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left cursor-pointer" aria-expanded={open}>
                    <span className="font-medium text-ink">{f.q}</span>
                    <i className={`ri-add-line text-xl text-brand-400 transition-transform ${open ? 'rotate-45' : ''}`} />
                  </button>
                  {open && <p className="px-6 pb-5 -mt-1 text-sm text-ink/70 leading-relaxed animate-fadeUp">{f.a}</p>}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ============ CTA ============ */}
      <section className="relative py-28 overflow-hidden">
        <div className="absolute inset-0">
          <img src={galleryImages[6]?.src ?? galleryImages[0].src} alt="" loading="lazy" onError={hideBroken} className="w-full h-full object-cover object-center" />
          <div className="absolute inset-0 bg-brand-500/60" />
        </div>
        <div className="relative z-10 max-w-7xl mx-auto px-6">
          <h2 className="text-5xl md:text-7xl font-serif text-white mb-4">
            Créez votre<br />
            <span className="italic">bouquet unique</span>
          </h2>
          <Link to="/bouquet-sur-mesure" className="inline-flex items-center gap-4 bg-white text-brand-500 pl-8 pr-2 py-2 rounded-full font-medium hover:bg-brand-50 transition-all mt-6">
            <span>Commencer ma création</span>
            <span className="w-11 h-11 bg-ink rounded-full flex items-center justify-center">
              <i className="ri-arrow-right-line text-white" />
            </span>
          </Link>
        </div>
      </section>

      {/* ============ CONTACT ============ */}
      <section id="contact" className="py-20 sm:py-24 bg-brand-50 scroll-mt-16">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center mb-12 reveal">
            <h2 className="text-4xl sm:text-5xl font-serif mb-3">Contactez-nous</h2>
            <p className="text-ink">Une question, une commande spéciale (mariage, événement) ? Écrivez-nous.</p>
          </div>
          <div className="grid md:grid-cols-2 gap-10">
            <form onSubmit={handleContactSubmit} className="space-y-5 bg-white p-6 sm:p-8 rounded-3xl shadow-sm" data-readdy-form id="contact-form">
              {contactState === 'ok' && <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-emerald-700 text-sm">Message envoyé ! Nous vous répondons très vite 💌</div>}
              {contactState === 'error' && <div className="bg-red-50 border border-red-200 rounded-2xl p-4 text-red-700 text-sm">Envoi impossible. Écrivez-nous directement à miiraflowers@gmail.com.</div>}
              <label className="block">
                <span className="block text-ink font-medium mb-2 text-sm">Nom *</span>
                <input type="text" name="nom" required value={contactForm.nom} onChange={(e) => setContactForm({ ...contactForm, nom: e.target.value })} className="w-full px-4 py-3 border-2 border-brand-200 rounded-xl focus:outline-none focus:border-brand-400 text-sm" />
              </label>
              <label className="block">
                <span className="block text-ink font-medium mb-2 text-sm">Email *</span>
                <input type="email" name="email" required value={contactForm.email} onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })} className="w-full px-4 py-3 border-2 border-brand-200 rounded-xl focus:outline-none focus:border-brand-400 text-sm" />
              </label>
              <label className="block">
                <span className="block text-ink font-medium mb-2 text-sm">Message *</span>
                <textarea name="message" required maxLength={500} rows={5} value={contactForm.message} onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })} className="w-full px-4 py-3 border-2 border-brand-200 rounded-xl focus:outline-none focus:border-brand-400 resize-none text-sm" />
                <span className="text-xs text-ink/50">{contactForm.message.length}/500</span>
              </label>
              <button type="submit" disabled={contactState === 'sending'} className="w-full bg-brand-400 text-white py-4 rounded-full font-medium hover:bg-brand-500 transition-all cursor-pointer disabled:opacity-60">
                {contactState === 'sending' ? 'Envoi…' : 'Envoyer le message'}
              </button>
            </form>
            <div className="space-y-5">
              {[
                ['ri-mail-line', 'Email', <a key="m" href="mailto:miiraflowers@gmail.com" className="hover:text-brand-400">miiraflowers@gmail.com</a>, 'bg-brand-200 text-white'],
                ['ri-time-line', 'Disponibilité', <span key="t" className="font-semibold">24h/24 — 7j/7</span>, 'bg-[#E8D5E8] text-brand-400'],
                ['ri-instagram-line', 'Instagram', <a key="i" href="https://www.instagram.com/miira_flowers/" target="_blank" rel="noopener noreferrer" className="text-brand-400 font-medium hover:underline">@miira_flowers</a>, 'bg-gradient-to-br from-[#833ab4] to-[#fcb045] text-white'],
              ].map(([icon, t, content, cls]) => (
                <div key={t as string} className="bg-white rounded-2xl p-6 shadow-sm flex items-center gap-4">
                  <div className={`w-14 h-14 rounded-full flex items-center justify-center shrink-0 ${cls}`}>
                    <i className={`${icon} text-2xl`} />
                  </div>
                  <div>
                    <h3 className="font-serif text-lg text-ink">{t}</h3>
                    <div className="text-ink">{content}</div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
