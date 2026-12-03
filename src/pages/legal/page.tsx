import type { ReactNode } from 'react';
import SeoHead from '@/components/feature/SeoHead';
import { SiteFooter, SiteHeader } from '@/components/shop/SiteChrome';
import { useShopSettings } from '@/context/ShopContext';
import { formatPriceFixed } from '@/lib/pricing';

/**
 * ⚠️ Les éléments entre [crochets] sont à compléter avec vos informations
 * légales (statut, SIRET, adresse, hébergeur). Ils sont obligatoires pour
 * un site marchand en France.
 */
export default function LegalPage() {
  const { settings } = useShopSettings();
  return (
    <div className="min-h-screen bg-cream">
      <SeoHead title="Informations légales, CGV et livraison | Mira Flowers" />
      <SiteHeader />
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
        <h1 className="font-serif text-4xl text-ink mb-2">Informations légales</h1>
        <p className="text-ink/60 mb-10">Livraison, conditions de vente, mentions légales et données personnelles.</p>

        <nav className="flex flex-wrap gap-2 mb-12">
          {[
            ['livraison', 'Livraison'],
            ['cgv', 'CGV'],
            ['mentions', 'Mentions légales'],
            ['confidentialite', 'Confidentialité'],
          ].map(([id, label]) => (
            <a key={id} href={`#${id}`} className="px-4 py-2 rounded-full bg-white border border-brand-200 text-sm text-ink hover:border-brand-400">
              {label}
            </a>
          ))}
        </nav>

        <Section id="livraison" title="Livraison">
          <p>
            Chaque bouquet est confectionné à la main après votre commande : comptez environ {settings.leadDays} jours de confection,
            puis environ {settings.shippingDays} jours d’expédition, soit <strong>environ {Math.round((settings.leadDays + settings.shippingDays) / 7)} semaines</strong> au total
            {settings.expressEnabled ? ` (confection réduite à environ ${settings.expressLeadDays} jours avec l’option express à ${formatPriceFixed(settings.expressFee)})` : ''}.
          </p>
          <p>La date de livraison affichée lors de la commande est une estimation : nous ne garantissons pas de jour précis. Chaque bouquet étant entièrement fait main, la confection peut parfois prendre quelques jours de plus selon les périodes ; merci de votre indulgence.</p>
          <ul>
            {Object.values(settings.delivery)
              .filter((m) => m.enabled)
              .map((m) => (
                <li key={m.label}>
                  <strong>{m.label}</strong> — {m.description}, {m.days} : {m.price === 0 ? 'gratuit' : formatPriceFixed(m.price)}
                </li>
              ))}
          </ul>
          {settings.freeShippingThreshold > 0 && <p>Livraison offerte dès {formatPriceFixed(settings.freeShippingThreshold)} d’achat.</p>}
        </Section>

        <Section id="cgv" title="Conditions générales de vente">
          <p><strong>Objet.</strong> Les présentes conditions régissent les ventes de bouquets de fleurs éternelles personnalisés réalisées sur ce site par Mira Flowers.</p>
          <p><strong>Prix.</strong> Les prix sont indiqués en euros TTC. Les frais de livraison et options sont précisés avant le paiement.</p>
          <p><strong>Commande et paiement.</strong> La commande est ferme après paiement sécurisé par carte bancaire via Stripe. Une confirmation est envoyée par email.</p>
          <p><strong>Droit de rétractation.</strong> Conformément à l’article L221-28 3° du Code de la consommation, le droit de rétractation ne s’applique pas aux biens confectionnés selon les spécifications du consommateur ou nettement personnalisés.</p>
          <p><strong>Réclamations.</strong> Tout colis endommagé doit être signalé sous 48h avec photos à miiraflowers@gmail.com.</p>
          <p><strong>Médiation.</strong> En cas de litige, le client peut recourir gratuitement au médiateur de la consommation : [nom et coordonnées du médiateur].</p>
        </Section>

        <Section id="mentions" title="Mentions légales">
          <p><strong>Éditeur :</strong> Mira Flowers — [statut juridique, ex. micro-entreprise] — [Nom du responsable] — SIRET [à compléter] — [adresse].</p>
          <p><strong>Contact :</strong> miiraflowers@gmail.com</p>
          <p><strong>Hébergement :</strong> [nom de l’hébergeur, adresse].</p>
        </Section>

        <Section id="confidentialite" title="Données personnelles">
          <p>Les données collectées lors d’une commande (nom, coordonnées, adresse) servent uniquement à traiter et livrer votre commande. Le paiement est traité par Stripe ; nous n’avons jamais accès à vos données bancaires.</p>
          <p>Vous disposez d’un droit d’accès, de rectification et de suppression : écrivez à miiraflowers@gmail.com.</p>
          <p>Le site utilise le stockage local de votre navigateur pour mémoriser votre panier et vos créations en cours (aucun cookie publicitaire).</p>
        </Section>
      </main>
      <SiteFooter />
    </div>
  );
}

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="mb-12 scroll-mt-24">
      <h2 className="font-serif text-2xl text-ink mb-4 pb-2 border-b border-brand-200">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-ink/80 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1">{children}</div>
    </section>
  );
}
