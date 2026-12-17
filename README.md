# Invitation de mariage · Anaïs & Franck

Invitation web haut de gamme pour le mariage d'**Anaïs Komena** et **Franck Konan** (familles KONAN et KOMENA), le **samedi 16 janvier 2027** à Abidjan. Réalisée par [Yook Africa](https://yookafrica.com).

- **Invitation** (`/`) : enveloppe scellée qui s'ouvre, musique de fond, pétales animés, compte à rebours, programme (mairie de Koumassi à 15 h, réception à la base aérienne de Port-Bouët à 18 h), dress code, galerie photos et formulaire RSVP.
- **Suivi des réponses** (`/suivi`) : page protégée par un code, pour toi et les mariés. Voir [docs/SUIVI.md](docs/SUIVI.md).
- **Administration** (`/admin`) : changer la musique, les photos et tous les textes depuis le téléphone, sans toucher au code. Voir [docs/ADMIN.md](docs/ADMIN.md).
- **Serveur** : `server.js`, Node 22 sans aucune dépendance. Il sert les pages et enregistre les réponses dans `data/rsvps.json`.

## Démarrer en local (VS Code)

```bash
cp .env.example .env      # puis change ADMIN_CODE si tu veux
npm run dev               # redémarre tout seul à chaque modification de server.js
```

Ensuite, ouvre :
- http://localhost:3000 pour l'invitation ;
- http://localhost:3000/?invite=Awa%20Kouassi pour une invitation personnalisée ;
- http://localhost:3000/suivi pour le suivi (avec le code de `.env`) ;
- http://localhost:3000/admin pour l'administration (même code).

Il n'y a pas de `npm install` à faire : aucune dépendance. Il faut seulement Node 22 ou plus récent (`node -v`).

> Le fichier `index.html` est rechargé à chaque visite, il suffit d'actualiser le navigateur après une modification. Pour tester sur ton téléphone, connecte-le au même Wi-Fi et ouvre `http://IP-de-ton-Mac:3000`.

## Structure

```
invitation-anais-franck/
├── server.js              Serveur HTTP + API RSVP (aucune dépendance)
├── package.json           Scripts npm run dev / npm start
├── .env.example           ADMIN_CODE, PORT, DATA_DIR
├── Dockerfile             Image node:22-alpine
├── docker-compose.yml     Service derrière Caddy (réseau externe "web")
├── public/
│   ├── index.html         L'invitation (HTML + CSS + JS dans un seul fichier)
│   ├── suivi.html         Tableau de suivi des réponses
│   ├── admin.html         Administration : musique, photos, textes
│   ├── defaults.js        Contenus par défaut (remplacés par ce qui est enregistré dans /admin)
│   ├── og.jpg             Image d'aperçu quand le lien est partagé (WhatsApp, Facebook)
│   ├── musique.mp3        Musique par défaut (facultatif si envoyée via /admin)
│   ├── photos/            Photos par défaut (facultatif si envoyées via /admin)
│   └── vendor/            GSAP 3.12.5 + ScrollTrigger (hébergés en local)
├── design/
│   ├── visuel-whatsapp.html            Source du visuel à envoyer sur WhatsApp
│   └── invitation-whatsapp-anais-franck.png
├── data/                  Créé automatiquement : rsvps.json, config.json, media/
└── docs/
    ├── SUIVI.md           Guide de la page /suivi et de l'API
    ├── ADMIN.md           Guide de l'espace /admin
    └── DEPLOIEMENT.md     Mise en ligne sur le VPS (Docker + Caddy)
```

## Ce qu'il reste à fournir

Le plus simple : tout se fait depuis **`/admin`**, y compris sur téléphone.
- **Musique** : un MP3 de ton choix. Une piste a déjà été générée sur ElevenLabs (piano, cordes, harpe, 2 min) si tu veux la reprendre.
- **Photos du couple** pour la galerie, avec la réduction automatique, et une photo d'accueil (facultative).
- **Date limite de réponse et contact** : la date du 2 janvier 2027 et « contact à venir » sont provisoires.

Tu peux aussi déposer des fichiers par défaut directement dans le code : `public/musique.mp3` et `public/photos/1.jpg` à `6.jpg` (avec `hero.jpg` pour l'accueil). Ils sont utilisés tant que rien n'est envoyé depuis `/admin`.

## Personnaliser

Les textes, la date, les lieux, la musique et les photos se changent depuis `/admin`. Leurs valeurs par défaut sont dans `public/defaults.js`.

Les couleurs sont dans les variables CSS `:root` (`--em` pour l'émeraude, `--rose`, `--gold`…). Les animations au défilement (GSAP) sont dans le dernier `<script>` du fichier.

**Liens personnalisés** : `?invite=Prénom Nom` affiche « Cher(e) Prénom Nom » sur l'enveloppe et remplit déjà le nom dans le formulaire. Le nom du lien apparaît aussi dans le suivi, ce qui permet de savoir quel lien a servi.

## Optimisations mobiles en place

- Pensée d'abord pour le téléphone : testée sur des écrans de 360, 375 et 412 px de large, sans débordement horizontal.
- Respect de l'encoche iPhone (`viewport-fit=cover` + `safe-area-inset`).
- Champs en 16 px, donc pas de zoom automatique sur iPhone. Toutes les zones à toucher font au moins 44 px.
- Pétales moins nombreux sur mobile, avec une résolution limitée à 2x. Le flou des lettres est désactivé sur mobile.
- La musique ne se télécharge qu'au toucher de l'enveloppe (`preload="none"`), en démarrant en fondu. Elle se met en pause quand on quitte l'onglet.
- Les photos se chargent au fur et à mesure (`loading="lazy"`).
- Si l'invité a activé « réduire les animations » sur son téléphone, les animations sont coupées.

## Mise en ligne

Voir [docs/DEPLOIEMENT.md](docs/DEPLOIEMENT.md).
