# Mira Flowers — Boutique v2 : guide de mise en production

## Ce qui a changé

### Côté clients
- **Panier + commande complète** (avant, le créateur n'avait aucun bouton pour commander) :
  panier latéral, page `/commande` (coordonnées, Mondial Relay / Colissimo / main propre,
  date souhaitée, option express, carte cadeau, code promo, CGV), paiement Stripe,
  page de remerciement `/commande/confirmation`.
- **Créateur de bouquet** : « Ajouter au panier » avec quantité, vérification avant ajout
  (roses sans couleur, lettre manquante…), **brouillon sauvegardé automatiquement**,
  **lien de partage** de la création, bouton **« Surprends-moi »**, **Inspirations**
  (modèles prêts à commander), modification d'un bouquet depuis le panier.
- **Accueil** : inspirations « Ajouter / Personnaliser », réassurance, « Comment ça marche »,
  FAQ (avec données SEO), tarifs à jour automatiquement, galerie plein écran.
- Pages **Informations légales** (livraison, CGV, mentions, confidentialité).
- Corrections : prix faux dans le récap ordinateur (taille × 2 €), boutons roses dont le
  texte devenait invisible au survol, emballage « noir » qui s'affichait blanc sur ordinateur.

### 3D & graphisme (v2.1)
- **Bouquet en 3D temps réel** (Three.js) : chaque rose est générée pétale par pétale,
  avec emballage et liseré doré, nœud, ombre au sol. On le fait tourner à la souris
  ou au doigt, on zoome.
- **Coloriage en 3D** : avec un pinceau actif, cliquer sur une rose du bouquet 3D la colorie.
  Bouton **2D / 3D** dans le créateur (le choix est mémorisé).
- Extras en 3D : initiale en perles, plaque dorée « Happy Birthday », ruban avec texte,
  LED scintillantes, paillettes, collerette de perles, peluche, papillon animé,
  couronne, broches, nœuds, feuillage.
- **Accueil** : nouveau hero avec le bouquet 3D qui tourne et fait défiler les inspirations,
  pétales qui tombent, titre doré scintillant, apparitions au défilement.
- La 3D est chargée à part (~270 Ko) uniquement quand elle s'affiche ; si l'appareil ne
  supporte pas la 3D, un message s'affiche et la vue 2D reste disponible.
  Les animations sont coupées pour les visiteurs ayant activé « réduire les animations ».

### v2.2 — ajustements demandés
- **Plus de date exacte** : le client voit une livraison **estimée** (fenêtre de ± 2 jours),
  avec une frise confection → expédition → réception. Champ facultatif « occasion ».
- **Délais par défaut : 7 jours de confection + 7 jours d'expédition ≈ 2 semaines**
  (express : 3 jours de confection). Réglables dans Admin → Paramètres.
- **LED** : toujours blanches, aucun choix de couleur (imposé aussi côté serveur).
- **Banderole personnalisée** : noir ou blanc uniquement (imposé aussi côté serveur).
- **Broches diamant / perle** : sur toutes les roses ou pas du tout, une seule sorte par bouquet.
  ⚠️ Le prix reste celui réglé dans Paramètres (3 € par défaut) : à ajuster si besoin.
- **Emballages** : ajout du **Rose mat** ; Rose bordure dorée et Rose bordure rose
  bien présents. Libellés harmonisés (« bordure dorée », « Initiale », « Peluche incrustée »…).
- Exécuter aussi `supabase/migrations/20261118_emballages_roses.sql` (après la première migration).

### v2.3
- Retirés : mini nœud papillon en perle, feuillage. « LED » (sans « blanches »).
- Nouveau : **Emballage cadeau** (+10 €) — voile transparent sur le dessus + grand nœud satiné (2D et 3D).
- Broche diamant redessinée (petit brillant fin) ; broches en perle = petites perles blanches sur chaque rose
  (l'ancien dessin 2D affichait par erreur un ourson).
- Emballages **Noir mat** et **Blanc mat** ajoutés.
- Message « tout est fait main, merci d'être indulgent sur la confection » : commande, panier, FAQ, CGV, email client.
- « Surprends-moi » : bouquets classiques d'une seule couleur (en priorité roses rouges + emballage noir + initiale).
- Accueil : la 3D est retirée, place aux photos de créations (mosaïque + galerie remontée juste après).
- Exécuter `supabase/migrations/20261119_emballages_mats_cadeau.sql`.

### Back-office `/admin`
- **Tableau de bord personnalisable** (14 blocs à afficher / masquer / réordonner /
  redimensionner, période 7 j → 12 mois) : CA, commandes, panier moyen, objectif du mois,
  couleurs et extras les plus vendus, livraisons à venir, alertes stock, paniers abandonnés
  à relancer, meilleurs clients…
- **Commandes** : liste filtrable, **vue Atelier** (glisser-déposer entre étapes),
  fiche détaillée avec le **rendu visuel du bouquet**, numéro de chaque fleur, carte cadeau,
  suivi colis, notes privées, **fiche atelier imprimable**, export CSV, notification sonore
  à chaque nouvelle commande payée.
- **Stock** : réassort rapide (+10 / +25 / +50), ventes sur 30 jours et autonomie estimée.
- **Clients** : segments VIP / fidèles / nouveaux / à réveiller, historique, export.
- **Promotions** : codes % ou €, minimum d'achat, date d'expiration, nombre max d'utilisations.
- **Paramètres** : prix des bouquets et extras, livraison, livraison offerte dès X €, express,
  délais, bandeau d'annonce, **fermeture de la boutique** (vacances).

### Sécurité (important)
| Avant | Maintenant |
|---|---|
| Identifiant et mot de passe admin écrits dans le code du site (lisibles par tous) | Connexion Supabase Auth, liste d'admins en base |
| N'importe quel visiteur pouvait modifier le stock | Seuls les admins (RLS) |
| Le navigateur envoyait le % de remise et les frais de port → paiement manipulable | Tous les montants sont recalculés côté serveur |
| La déduction de stock serveur ne marchait pas (mauvaises colonnes) | Corrigée, atomique, sans double déduction |
| « Renvoyer emails » envoyait « Merci pour votre commande » à des gens qui n'avaient pas payé | Seules les commandes payées (vérifiées sur Stripe) |
| Fonction d'email utilisable par n'importe qui pour envoyer des mails à votre nom | Réservée au serveur |
| Si le client fermait la page après paiement : ni stock, ni email | Webhook Stripe : chaque paiement est traité |

---

## Mise en production — à faire dans cet ordre

### 1. Base de données (5 min)
1. Supabase → **SQL Editor** → ouvrez `supabase/migrations/20261117_boutique_v2.sql`.
2. Remplacez `VOTRE_EMAIL_ADMIN@exemple.fr` par **votre** email.
3. Exécutez le script (il peut être relancé sans risque).

### 2. Compte administrateur
1. Supabase → **Authentication → Users → Add user** : même email + un mot de passe fort.
2. Supabase → **Authentication → Sign In / Providers** : **désactivez « Allow new users to sign up »**.
3. L'ancien identifiant `Miraflowers` n'existe plus.

### 3. Fonctions serveur
```bash
supabase functions deploy create-stripe-checkout get-stripe-session resend-pending-emails deduct-stock mark-email-sent send-order-email
supabase functions deploy stripe-webhook --no-verify-jwt
```

### 4. Webhook Stripe
1. Stripe → **Développeurs → Webhooks → Ajouter un endpoint** :
   `https://<votre-projet>.supabase.co/functions/v1/stripe-webhook`
2. Événements : `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.expired`.
3. Copiez le « secret de signature » (`whsec_…`) puis :
```bash
supabase secrets set STRIPE_WEBHOOK_SECRET=whsec_xxx
```

### 5. Vérifier les réglages
Admin → **Paramètres** : vérifiez les prix de livraison (valeurs par défaut **à confirmer** :
Mondial Relay 4,99 €, Colissimo 6,99 €, express 5 €, délai 5 jours / 2 jours en express),
puis cliquez sur « Enregistrer & publier ».

### 6. Mentions légales
Complétez les éléments entre `[crochets]` dans `src/pages/legal/page.tsx`
(statut, SIRET, adresse, hébergeur, médiateur) — obligatoires pour vendre en ligne en France.

### 7. Tester
Avec les clés Stripe **de test** : commande complète → vérifier email reçu, stock déduit,
commande visible dans l'admin. Puis repasser en clés live.

---

## Pour tester en local
```bash
npm install
npm run dev
```
En local uniquement, la page `/admin/login` propose un **mode démo** (données fictives)
pour explorer le back-office. Il est automatiquement retiré du site en production.

## Prochaines étapes pour scaler
- **Emails automatiques** : « commande expédiée » avec suivi, relance panier abandonné à J+1,
  demande d'avis à J+7.
- **Avis clients vérifiés** (n'affichez que de vrais avis) et photos clients Instagram.
- **Widget Mondial Relay officiel** pour choisir le point relais sur la carte.
- **Suivi publicitaire** (Meta Pixel / Google Analytics 4 avec bandeau cookies) pour mesurer
  le retour des pubs Instagram/TikTok.
- **Pages SEO par occasion** (Saint-Valentin, Fête des mères, anniversaire) basées sur les inspirations.
