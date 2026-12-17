# Mise en ligne sur le VPS (Docker + Caddy)

Le VPS Contabo tourne déjà avec Docker et un Caddy partagé sur le réseau Docker externe `web`. L'invitation devient simplement un conteneur de plus derrière ce Caddy.

## 1. Envoyer le projet

```bash
scp -r invitation-anais-franck/ vps:/opt/sites/
ssh vps
cd /home/deploy-spk/sites/invitation-anais-franck
cp .env.example .env && nano .env      # définir un ADMIN_CODE
```

## 2. Démarrer le conteneur

```bash
docker compose up -d --build
docker logs invitation-anais-franck     # doit afficher « Invitation en ligne sur le port 3000 »
```

## 3. Ajouter le domaine dans Caddy

DNS : ajoute un enregistrement **A** `anais-franck` → IP du VPS, dans la zone de `yookafrica.com`.

Caddyfile :
```
anais-et-franck.yookafrica.com {
    encode gzip zstd
    reverse_proxy invitation-anais-franck:3000
}
```
Ensuite, recharge Caddy (adapte le nom du conteneur) :
```bash
docker exec caddy caddy reload --config /etc/caddy/Caddyfile
```
Caddy obtient automatiquement le certificat HTTPS.

## 4. Vérifier

- `https://anais-et-franck.yookafrica.com` : l'enveloppe s'affiche et la musique démarre à l'ouverture.
- Envoie une réponse de test, puis vérifie qu'elle apparaît dans `https://anais-et-franck.yookafrica.com/suivi`. Supprime-la ensuite.
- Colle le lien dans WhatsApp : l'aperçu doit montrer l'image `og.jpg`. Si l'ancien aperçu reste affiché, ajoute `?v=2` au lien.

## Mettre à jour les photos, les textes et la musique

Le plus simple est de passer par `https://anais-et-franck.yookafrica.com/admin`, sans redéployer : voir [ADMIN.md](ADMIN.md).

## Mettre à jour le code

```bash
# en local : modifier public/… puis
scp -r public/ vps:/home/deploy-spk/sites/invitation-anais-franck/
ssh vps "cd /home/deploy-spk/sites/invitation-anais-franck && docker compose up -d --build"
```
Les réponses et les contenus de l'admin (`./data`) ne sont pas touchés.

## Après le mariage

Fais une dernière sauvegarde du dossier `data/` (réponses, photos), puis `docker compose down`. Retire ensuite le bloc du Caddyfile.
