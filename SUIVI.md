# Page de suivi des réponses (`/suivi`)

La page `/suivi` permet de suivre les confirmations de présence en direct. Elle s'adresse à toi (Yook Africa) et aux mariés.

## Accès

1. Ouvre `https://<domaine-de-l-invitation>/suivi`. En local, c'est `http://localhost:3000/suivi`.
2. Entre le **code de suivi**, c'est la valeur `ADMIN_CODE` du fichier `.env`.
3. Le code reste mémorisé tant que l'onglet est ouvert (sessionStorage). En fermant l'onglet, il faut le saisir à nouveau.

Tu peux donner le lien et le code directement aux mariés. Pour changer le code, modifie `ADMIN_CODE` dans `.env`, puis redémarre le serveur (`docker compose up -d`). L'ancien code ne fonctionne plus dès le redémarrage.

> La page n'est pas référencée par Google (`noindex`) et l'API refuse toute lecture sans le bon code (réponse 401). Choisis un code long et ne le publie pas.

## Ce qu'on y voit

**Les chiffres clés, en haut :**
| Chiffre | Ce qu'il compte |
|---|---|
| Personnes attendues | La somme du « nombre de personnes » de toutes les réponses « Oui » |
| Réponses reçues | Le nombre d'invités qui ont répondu (un invité = une ligne) |
| Présents (foyers) | Le nombre de réponses « Oui » |
| Absents | Le nombre de réponses « Je ne pourrai pas venir » |
| À la mairie | Le nombre de personnes qui ont coché le mariage civil (15 h) |
| À la réception | Le nombre de personnes qui ont coché la réception (18 h) |

**Le tableau des réponses :** nom, réponse (Présent ou Absent), nombre de personnes, mairie, réception, téléphone WhatsApp, message pour les mariés, date et heure de réception. Les réponses les plus récentes sont en haut.

**Les outils :**
- **Rechercher** : par nom, téléphone ou mot du message.
- **Filtre** : toutes les réponses, seulement les présents ou seulement les absents.
- **Copier en CSV** : copie la liste, séparée par des points-virgules. Tu la colles dans Excel ou Google Sheets pour le plan de table ou le traiteur.
- **Actualiser** : recharge les dernières réponses.
- **Supprimer** : retire une réponse, par exemple un test ou un doublon. Il faut toucher deux fois (« Supprimer » puis « Confirmer ? ») pour éviter les erreurs.

## Doublons et modifications

Un invité peut renvoyer le formulaire avec le bouton « Modifier ma réponse ». Le serveur garde alors **tous** les envois, mais le suivi ne compte que la **dernière réponse** de chaque invité. Deux envois sont considérés comme venant du même invité quand le nom et le téléphone sont identiques, sans tenir compte des majuscules. Le bas du tableau indique le nombre total d'envois bruts.

Quand une ligne porte la mention « lien : … », c'est que l'invité a utilisé un lien personnalisé (`?invite=…`) mais a saisi un autre nom dans le formulaire.

## Où sont stockées les données

- Fichier : `data/rsvps.json`. Sur le VPS, c'est le dossier `./data` à côté du `docker-compose.yml`, monté dans le conteneur.
- Une copie `data/rsvps.backup.json` est réécrite à chaque nouvelle réponse.
- Une reconstruction de l'image (`docker compose up -d --build`) **n'efface pas** les réponses.
- Pour garder une sauvegarde chez toi : `scp vps:/opt/sites/invitation-anais-franck/data/rsvps.json .`

Format d'une réponse :
```json
{
  "id": "c692d80b-…",
  "date": "2026-12-11T21:06:25.301Z",
  "nom": "Awa Kouassi",
  "tel": "+225 07 07 07 07 07",
  "presence": "oui",
  "nombre": 3,
  "mairie": false,
  "reception": true,
  "message": "Félicitations !",
  "invite": "Awa Kouassi"
}
```

## API (pour aller plus loin)

| Méthode | Route | Accès | Effet |
|---|---|---|---|
| `POST` | `/api/rsvp` | public | Enregistre une réponse (JSON ci-dessus, sans `id` ni `date`). Limite : 20 envois par IP toutes les 10 minutes. |
| `GET` | `/api/rsvp` | en-tête `x-admin-code` | Renvoie toutes les réponses (JSON). |
| `DELETE` | `/api/rsvp?id=…` | en-tête `x-admin-code` | Supprime une réponse. |

Exemple :
```bash
curl -H "x-admin-code: VOTRE_CODE_ADMIN" https://<domaine>/api/rsvp
```

## Idées pour la suite

- Une notification WhatsApp ou e-mail aux mariés à chaque nouvelle réponse.
- Une liste d'invités préchargée, pour voir qui n'a pas encore répondu et le relancer.
- Un export Excel direct (.xlsx) et un plan de table.
- Faire de ce projet un modèle réutilisable « Invitations Yook » pour d'autres clients.
