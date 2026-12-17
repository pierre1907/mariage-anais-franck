# Espace d'administration (`/admin`)

L'espace `/admin` sert à modifier l'invitation **sans toucher au code** : la musique, les photos et tous les textes. Il est pensé pour le téléphone.

## Accès
- Adresse : `https://<domaine>/admin` (en local : `http://localhost:3000/admin`).
- Code : le même que pour `/suivi`, c'est la valeur `ADMIN_CODE` du fichier `.env`.
- Les deux pages ont des liens l'une vers l'autre, et vers l'invitation.

> Ce code permet de tout modifier. Si les mariés ne doivent voir que les réponses, il n'existe pour l'instant qu'un seul code : ne le donne qu'aux personnes de confiance. Un code « suivi seul » peut être ajouté plus tard.

## Ce qu'on peut changer

| Section | Ce que ça fait |
|---|---|
| **Musique de fond** | Envoie un MP3 (20 Mo maximum, idéalement moins de 5 Mo). Il démarre en fondu à l'ouverture de l'enveloppe et tourne en boucle. Le lecteur permet d'écouter la musique avant d'enregistrer. « Revenir à la musique d'origine » remet `public/musique.mp3`. |
| **Photo d'accueil** | Photo affichée en fond, assombrie, derrière les prénoms. Elle est réduite automatiquement à 2000 px. |
| **Galerie** | Envoie plusieurs photos d'un coup, réduites automatiquement à 1600 px en JPEG léger. ← et → changent l'ordre, ✕ retire une photo (il faut toucher deux fois). |
| **Les mariés** | Prénoms (enveloppe, accueil, sceau, pied de page, titre de l'onglet), familles, texte d'annonce, citation. |
| **Date** | Date et heure du compte à rebours (heure d'Abidjan), date affichée, ville. |
| **Programme** | Pour chacun des deux moments : titre, heure, lieu, lien Google Maps. Les cartes du formulaire RSVP suivent automatiquement. |
| **Dress code, RSVP, contact** | Titre et texte du dress code, date limite de réponse, contact pour les questions. |

Touche **Enregistrer** (la barre en bas de l'écran) pour publier. L'invitation est à jour dès que la page de l'invité est rechargée. Si tu quittes la page sans enregistrer, le navigateur te prévient.

**Texte d'annonce** : écris `{mariee}` et `{marie}` à l'endroit où les prénoms doivent apparaître. Ils seront affichés en lettres calligraphiées dorées.

**Choisir une musique** : prends un morceau que tu as le droit d'utiliser, par exemple une musique libre de droits, une composition générée (ElevenLabs, Suno…) ou un titre fourni par les mariés. Coupe-le et compresse-le en MP3 128 kbps pour qu'il se charge vite sur mobile. Exemple avec ffmpeg :
```bash
ffmpeg -i morceau.wav -t 180 -b:a 128k -af "afade=t=in:d=2,afade=t=out:st=176:d=4" musique.mp3
```

## Où sont stockés les contenus
- `data/config.json` : les textes et les références aux fichiers.
- `data/media/` : les photos et la musique envoyées (noms aléatoires).
- Ce que tu enregistres remplace, champ par champ, les valeurs par défaut de `public/defaults.js`. Un champ vide reprend la valeur par défaut.
- Les fichiers envoyés puis retirés sont supprimés automatiquement après une heure.
- Tout cela est dans le volume `./data` sur le VPS, donc une reconstruction de l'image ne l'efface pas.

## API utilisée par /admin

| Méthode | Route | Accès | Effet |
|---|---|---|---|
| `GET` | `/api/config` | public | Renvoie les contenus enregistrés (l'invitation les lit au chargement). |
| `PUT` | `/api/config` | `x-admin-code` | Enregistre les contenus. Les champs sont vérifiés et tronqués. Les liens Maps doivent commencer par `https://`. |
| `POST` | `/api/upload` | `x-admin-code` | Envoie un fichier brut (`Content-Type` : `image/jpeg`, `image/png`, `image/webp` ou `audio/mpeg`). Renvoie `{ "url": "media/xxxx.jpg" }`. |
| `GET` | `/media/<fichier>` | public | Sert les fichiers envoyés (mis en cache un an). |

## Comptes et journal (remplace le code unique)
- Chaque personne a un **identifiant + mot de passe** (stockés hachés avec scrypt dans `data/users.json`). Rôles : `admin` (tout + gestion des comptes), `contenu` (textes, photos, musique), `suivi` (réponses des invités).
- Au premier démarrage, le compte `admin` est créé avec `ADMIN_CODE` comme mot de passe. Connectez-vous sur `/admin`, créez les comptes, puis changez le mot de passe de `admin`.
- Sessions de 12 h ; 20 tentatives de connexion par IP et par 10 min.
- **Journal d'audit** : chaque événement (connexion réussie ou ratée, accès refusé, modification du contenu avec l'avant/après, envoi de fichier, réponse RSVP reçue ou supprimée, création/suppression de compte, changement de mot de passe ou de rôle) est écrit dans les logs du serveur (`docker logs invitation-anais-franck | grep AUDIT`) et dans `data/audit.log`. Les 200 derniers sont visibles dans `/admin` (administrateurs).
