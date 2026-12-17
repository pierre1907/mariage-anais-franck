# Invitation de mariage · Anaïs & Franck

Une invitation de mariage **web complète** : de l'enveloppe animée que l'on ouvre sur son téléphone jusqu'à l'accueil des invités par QR code le jour J. Projet réalisé pour un client de [Yook Africa](https://yookafrica.com), en production sur [anais-et-franck.yookafrica.com](https://anais-et-franck.yookafrica.com).

> Mariage civil à la mairie de Koumassi puis réception à la base aérienne de Port-Bouët (Abidjan), le samedi 16 janvier 2027. Thème chic et élégant : émeraude, rose poudré, cuivre doré.

**Points forts :** serveur Node 22 **sans aucune dépendance** (aucun `npm install`), une seule page d'invitation légère, pensée d'abord pour le mobile, gestion des invités de A à Z (réponses, plan de table, accueil, livre d'or, liste de cadeaux).

> Les captures ci-dessous utilisent de **fausses données** (noms et numéros inventés).

---

## Aperçu

### Ce que voit l'invité (mobile)

| Enveloppe scellée | Page d'accueil | Programme |
|:--:|:--:|:--:|
| <img src="docs/captures/01-invitation-enveloppe.png" width="220"> | <img src="docs/captures/02-invitation-accueil.png" width="220"> | <img src="docs/captures/03-programme.png" width="220"> |
| L'enveloppe s'ouvre au toucher, la musique démarre en fondu. | Pétales animés, compte à rebours, noms en dégradé cuivré. | Mairie et réception, avec un lien « Itinéraire » vers la carte. |

| Dress code | Cadeaux | Confirmer sa présence |
|:--:|:--:|:--:|
| <img src="docs/captures/04-dress-code.png" width="220"> | <img src="docs/captures/05-cadeaux.png" width="220"> | <img src="docs/captures/06-rsvp.png" width="220"> |
| Bloc affichable ou masquable depuis l'administration. | Texte libre et bouton vers la liste de cadeaux. | Formulaire RSVP : présence, côté, lien, message. |

| Livre d'or | Liste de cadeaux | Billet personnel |
|:--:|:--:|:--:|
| <img src="docs/captures/08-livre-d-or.png" width="220"> | <img src="docs/captures/09-liste-cadeaux.png" width="220"> | <img src="docs/captures/10-billet.png" width="220"> |
| Mur public de messages, photos et vidéos. | Cadeaux classés par magasin, réservation sans doublon. | Page du QR code : nom et table de l'invité. |

### Ce que voient les mariés (ordinateur)

**Tableau de suivi** : réponses, filtres par côté et par lien, exports PDF / Excel / CSV.

<img src="docs/captures/12-suivi-synthese.png" width="760">

**Plan de table dynamique** : tables nommées et réglables, verrou par invité, glisser-déposer.

<img src="docs/captures/13-plan-de-table.png" width="760">

**Import d'une liste d'invités** (collée depuis Excel ou en CSV), avec aperçu avant validation.

<img src="docs/captures/14-import-invites.png" width="760">

**Gestion de la liste de cadeaux** : magasins, cadeaux, réservations et statuts.

<img src="docs/captures/15-cadeaux-gestion.png" width="760">

**Administration** : textes, photos, musique, blocs à afficher, comptes et journal d'audit.

<img src="docs/captures/16-administration.png" width="760">

### Ce que voit l'équipe d'accueil (jour J, mobile, sans connexion)

<img src="docs/captures/11-accueil-equipe.png" width="260">

Liste des invités avec « Arrivé » en un geste, recherche par nom, et scan des QR codes avec la caméra du téléphone.

---

## Fonctionnalités

### Pour les invités
- **Enveloppe d'accueil** : l'invitation est verrouillée tant que l'enveloppe n'est pas ouverte, puis la musique démarre en fondu. Un lien `?invite=Prénom Nom` personnalise l'enveloppe et préremplit le formulaire.
- **Invitation animée** (GSAP + ScrollTrigger) : pétales en `<canvas>`, compte à rebours, programme, dress code, galerie. Les animations se rejouent dans les deux sens du défilement et sont coupées si l'appareil demande de réduire les animations.
- **RSVP** : présence, côté (Anaïs ou Franck), lien (famille, ami, collègue, autre), mot pour les mariés. Un seul numéro de téléphone par invité, quel que soit son format (`+225 07…`, `0707…`, `00225 07…`).
- **Billet à enregistrer** : après la réponse, une carte PNG avec un **code QR personnel**, à garder sur le téléphone.
- **Livre d'or** : message publié automatiquement, plus jusqu'à 4 photos ou une vidéo (40 Mo). Trois vues : le mur (`/livre-d-or`), l'album photo et vidéo (`/album`) et un **livre numérique** feuilletable avec génération d'un **PDF** côté navigateur (`/livre-numerique`).
- **Liste de cadeaux** (`/cadeaux`) : les cadeaux sont rangés par magasin. L'invité en réserve un, reçoit un code, et personne d'autre ne peut le prendre. Chaque magasin a sa page `/cadeaux/nom-du-magasin` avec uniquement les cadeaux encore disponibles.

### Pour les mariés (`/suivi` et `/admin`)
- **Suivi des réponses** : synthèse (personnes attendues, présents, absents, côté, lien), recherche, filtres, exports PDF, Excel (.xlsx) et CSV. Un invité qui répond deux fois : seule la dernière réponse compte.
- **Plan de table** : voir la section dédiée plus bas.
- **Import d'invités** : colonnes `nom, téléphone, personnes, côté, lien, table`, séparateur détecté automatiquement (tabulation, `;` ou `,`), en-tête facultatif. Un invité importé qui répond ensuite garde sa table et son QR code.
- **Modération du livre d'or** : masquer, réafficher ou supprimer un message.
- **Gestion de la liste de cadeaux** : magasins, cadeaux (avec quantité), réservations, statut disponible / réservé / acheté.
- **Administration** : tous les textes, les photos (réduites automatiquement dans le navigateur), la musique, et des **blocs affichables ou masquables** (compte à rebours, programme, cadeaux, galerie, RSVP…).
- **Comptes et rôles** : un super-administrateur crée des comptes avec des droits séparés (réponses, contenu, utilisateurs, audit), et un **journal d'audit** garde la trace des actions.

### Pour l'équipe d'accueil (`/accueil?k=…`)
- Lien secret, **sans connexion** : à ne partager qu'avec l'équipe.
- Liste avec recherche et filtres (à accueillir, arrivés, tous), bouton **Arrivé**.
- **Scan en continu** des QR codes avec la caméra : le nom et la **grande table** s'affichent, puis « Arrivé ». Option de validation automatique. Fonctionne sur iPhone et Android (API `BarcodeDetector` quand elle existe, bibliothèque jsQR sinon).

### Plan de table dynamique et assise par affinité
- **Attribution dynamique** : chaque nouvelle réponse « oui » reçoit une table seule. Une réponse « non » libère la place.
- **Affinité** : on remplit d'abord les tables déjà entamées par le **même groupe** (côté + lien), puis par le même côté, puis une table vide, sinon une nouvelle. Un foyer n'est **jamais séparé**.
- **Tables réglables** : nom libre (« Table d'honneur », « Famille Konan »), capacité propre à chaque table, option « Réservée (manuel) » pour les exclure de l'automatique.
- **Verrou 🔒** : un invité déplacé à la main n'est plus touché par l'automatique.
- **Glisser-déposer** entre les tables, et menu « Déplacer… » pour le téléphone. Une table qui déborde est signalée.

---

## Architecture et choix techniques

```
Navigateur ──► server.js (Node 22, http / fs / crypto, 0 dépendance)
                 ├── public/         pages statiques (HTML + CSS + JS dans un seul fichier par page)
                 ├── /api/*          API JSON
                 └── DATA_DIR/       stockage en fichiers JSON (écriture atomique + sauvegarde)
```

- **Aucune dépendance** : `http`, `fs` et `crypto` de Node suffisent. Rien à installer, rien à mettre à jour, très peu de surface d'attaque.
- **Stockage en fichiers JSON** (`rsvps.json`, `config.json`, `livre.json`, `cadeaux.json`, `tables.json`, `users.json`, `audit.log`). Écriture atomique (fichier temporaire puis renommage) avec sauvegarde. Adapté à quelques centaines d'invités.
- **Une page = un fichier** : l'invitation, le suivi, l'administration, l'accueil… sont chacune un fichier HTML autonome. GSAP, ScrollTrigger, jsQR et un générateur de QR sont **hébergés dans `public/vendor/`** (pas de CDN).
- **Générateurs côté navigateur** : PDF, Excel, carte du billet (canvas) et livre numérique sont produits sans bibliothèque ni serveur.
- **Contenus modifiables** : `public/defaults.js` donne les valeurs par défaut, fusionnées avec `GET /api/config`. Les éléments portent `data-c` (texte), `data-h` (lien) ou `data-block` (bloc affichable).
- **Déploiement** : Docker + Caddy (HTTPS automatique) sur un VPS, script `deploy.sh` avec sauvegarde des données avant chaque mise en ligne.

### Sécurité
- Les textes saisis par les invités sont toujours traités comme du **texte** (`textContent` ou échappement), jamais comme du HTML.
- **Limitation de débit** sur les envois publics (réponses, livre d'or, réservations).
- Comptes avec **sessions à jeton** et **droits par rôle** ; journal d'audit.
- Fichiers du livre d'or servis avec `nosniff` et une politique CSP restrictive ; types et tailles contrôlés côté serveur.
- Aucune confirmation par `alert` / `confirm` : des confirmations intégrées à la page.
- `data/` et `.env` ne sont jamais versionnés.

### Mobile d'abord
Testé à 360, 375 et 412 px de large sans défilement horizontal, zones tactiles d'au moins 44 px, champs en 16 px (pas de zoom sur iPhone), `safe-area-inset` pour l'encoche, animations coupées sous `prefers-reduced-motion`, musique chargée seulement au toucher de l'enveloppe, photos en chargement différé.

---

## API

| Route | Accès | Rôle |
|---|---|---|
| `POST /api/rsvp` | public | Enregistrer une réponse (409 si le téléphone est déjà pris par un autre nom) |
| `GET / PATCH / DELETE /api/rsvp` | suivi | Lire, modifier (table, verrou, arrivée), supprimer |
| `GET /api/billet?id=` | public | Nom et table d'un invité (page du QR code) |
| `GET /api/config`, `PUT /api/config` | public / contenu | Contenus de l'invitation |
| `POST /api/upload` | contenu | Envoi de photos et de musique |
| `GET / PUT /api/tables`, `POST /api/tables/auto` | suivi | Réglages des tables, attribution automatique |
| `POST /api/guests/import` | suivi | Import d'une liste d'invités |
| `GET /api/cadeaux`, `POST /api/cadeaux/reserver`, `POST /api/cadeaux/annuler` | public | Liste, réservation et annulation d'un cadeau |
| `GET / POST /api/cadeaux/admin` | suivi | Magasins, cadeaux, statuts |
| `GET / POST /api/livre`, `POST /api/livre/media` | public | Livre d'or et ses médias |
| `/api/accueil/*` | clé d'accueil | Liste, recherche et arrivées pour l'équipe |
| `/api/login`, `/api/logout`, `/api/me`, `/api/users`, `/api/audit` | comptes | Connexion, comptes, journal |

---

## Démarrer en local

```bash
cp .env.example .env      # puis changez ADMIN_CODE
npm run dev               # redémarre à chaque modification de server.js
```

Il faut seulement **Node 22 ou plus récent** (`node -v`). Ensuite :

- <http://localhost:3000> : l'invitation (`/?invite=Awa%20Kouassi` pour une invitation personnalisée) ;
- <http://localhost:3000/suivi> : le suivi, avec le code de `.env` ;
- <http://localhost:3000/admin> : l'administration.

Test rapide de l'API :

```bash
curl -X POST localhost:3000/api/rsvp -H 'content-type: application/json' \
  -d '{"nom":"Test","presence":"oui","cote":"anais","lien":"ami"}'
```

Pour tester sur téléphone, connectez-le au même Wi-Fi et ouvrez `http://IP-de-votre-Mac:3000`.

## Structure

```
├── server.js            Serveur HTTP et API (aucune dépendance)
├── Dockerfile, docker-compose.yml, deploy.sh
├── public/
│   ├── index.html       L'invitation
│   ├── suivi.html       Suivi, plan de table, import, cadeaux, livre d'or
│   ├── admin.html       Textes, photos, musique, blocs, comptes
│   ├── accueil.html     Accueil du jour J (liste + scan QR)
│   ├── billet.html      Page du QR code
│   ├── livre.html, album.html, livre-numerique.html
│   ├── cadeaux.html     Liste de cadeaux par magasin
│   ├── defaults.js      Contenus par défaut
│   └── vendor/          GSAP, ScrollTrigger, jsQR, générateur de QR
├── design/              Modèle de la carte d'invitation verte
├── docs/                Guides (suivi, administration, déploiement) et captures
└── data/                Créé automatiquement, jamais versionné
```

## Documentation

- [docs/SUIVI.md](docs/SUIVI.md) : la page de suivi et l'API
- [docs/ADMIN.md](docs/ADMIN.md) : l'espace d'administration
- [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md) : mise en ligne (Docker + Caddy)

## Crédits

Conception et développement : [Yook Africa](https://yookafrica.com), pour Anaïs & Franck. Animations : [GSAP](https://gsap.com) (licence standard). Lecture de QR : [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0).
