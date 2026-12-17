# CLAUDE.md · Invitation Anaïs & Franck

Contexte pour Claude Code. Projet client de **Yook Africa** (yookafrica.com) : une invitation de mariage web avec RSVP. Tout le contenu visible est en **français**.

## Les faits (ne pas modifier sans demande)
- Mariés : **Anaïs** (Komena) et **Franck** (Konan). Afficher « Anaïs & Franck », jamais un autre prénom. Familles KONAN et KOMENA.
- Samedi 16 janvier 2027. Mariage civil à 15 h à la mairie de Koumassi. Réception à 18 h à la base aérienne de Port-Bouët (Abidjan, UTC+0).
- Thème : chic et élégant. Palette : émeraude `#0a3328`, `#1f7a5c`, rose poudré `#f3d6cc`, `#e7b7a6`, cuivre doré `#c9965f`, `#e8c39a`, blanc et ivoire.
- Valeurs **provisoires** : date limite RSVP (2 janvier 2027) et contact (« contact à venir »).
- La mention « Invitation réalisée par Yook Africa » renvoie vers https://yookafrica.com.

## Stack
- `server.js` : Node 22 **sans dépendance** (http, fs, crypto). Sert `public/`, `/media/`, l'API `/api/config`, `/api/upload` et `/api/rsvp` (POST public, GET et DELETE avec l'en-tête `x-admin-code`). Stockage dans `DATA_DIR/rsvps.json`, en écriture atomique (fichier temporaire puis renommage) avec une sauvegarde.
- `public/index.html` : un seul fichier (CSS, HTML, JS). GSAP 3.12.5 + ScrollTrigger sont hébergés dans `public/vendor/` (pas de CDN). Pétales en `<canvas>`. 
- Contenus : `public/defaults.js` (valeurs par défaut) fusionnés avec `GET /api/config` (`data/config.json`, édité depuis `public/admin.html`). Les éléments de l'invitation portent `data-c="clé"` (texte) ou `data-h="clé"` (lien) et sont remplis par `applyContent()`. Les animations GSAP démarrent ensuite (`window.initFx`). Les fichiers envoyés vont dans `data/media/` (`POST /api/upload`, octets bruts, réduction des images côté navigateur).
- `public/suivi.html` : tableau de suivi. Dédoublonnage par nom + téléphone, seule la dernière réponse compte.
- Lancement : `npm run dev`. Déploiement : Docker + Caddy, voir `docs/DEPLOIEMENT.md`.

## Règles
- **Mobile d'abord.** Tester à 360, 375 et 412 px de large. Aucun débordement horizontal : vérifier que `document.documentElement.scrollWidth === clientWidth`. Zones à toucher d'au moins 44 px, champs en 16 px, `safe-area-inset` pour les éléments fixes.
- Toute animation doit être désactivée sous `prefers-reduced-motion`.
- Les valeurs venant des invités (nom, message) sont du texte : `textContent` ou `esc()`, jamais du HTML brut.
- Pas de `alert`, `confirm` ou `prompt` : utiliser des confirmations intégrées à la page (voir le bouton Supprimer du suivi).
- Ne jamais committer `.env` ni `data/`.
- Ne pas brancher le RSVP sur le Supabase « Yook Africa » : la RLS y est désactivée sur les tables publiques, exposer sa clé anon ouvrirait toute la base.

## Tests rapides
```bash
npm run dev
curl -X POST localhost:3000/api/rsvp -H 'content-type: application/json' \
  -d '{"nom":"Test","presence":"oui","nombre":2,"mairie":true,"reception":true}'
curl -H "x-admin-code: $ADMIN_CODE" localhost:3000/api/rsvp
```
