#!/usr/bin/env bash
# Déploie l'invitation sur le VPS en sauvegardant d'abord les données.
# Usage : ./deploy.sh            (sauvegarde + déploiement)
#         ./deploy.sh backup     (sauvegarde seulement)
# Variables : VPS (alias ssh, défaut "vps"), REMOTE_DIR, DOMAIN
set -euo pipefail
cd "$(dirname "$0")"

VPS="${VPS:-vps}"
REMOTE_DIR="${REMOTE_DIR:-/home/deploy-spk/sites/invitation-anais-franck}"
DOMAIN="${DOMAIN:-anais-et-franck.yookafrica.com}"
STAMP="$(date +%F_%H%M%S)"
LOCAL_BK="./backups"

say() { printf '\n\033[1;32m==>\033[0m %s\n' "$*"; }
die() { printf '\n\033[1;31mErreur :\033[0m %s\n' "$*" >&2; exit 1; }

ssh -o ConnectTimeout=8 "$VPS" true 2>/dev/null || die "connexion ssh impossible à « $VPS »"

# 1. Sauvegarde des données (réponses, comptes, contenus, médias, journal)
say "Sauvegarde des données sur le VPS"
ssh "$VPS" "set -e; mkdir -p '$REMOTE_DIR/../backups-anais-franck'; \
  if [ -d '$REMOTE_DIR/data' ]; then tar czf '$REMOTE_DIR/../backups-anais-franck/data-$STAMP.tar.gz' -C '$REMOTE_DIR' data && echo 'ok : data-$STAMP.tar.gz'; else echo '(pas encore de dossier data)'; fi; \
  ls -1t '$REMOTE_DIR/../backups-anais-franck'/data-*.tar.gz 2>/dev/null | tail -n +31 | xargs -r rm --"

say "Copie de la sauvegarde sur ton Mac ($LOCAL_BK/)"
mkdir -p "$LOCAL_BK"
if scp -q "$VPS:$REMOTE_DIR/../backups-anais-franck/data-$STAMP.tar.gz" "$LOCAL_BK/" 2>/dev/null; then
  ls -1t "$LOCAL_BK"/data-*.tar.gz | tail -n +31 | xargs -I{} rm -- {} 2>/dev/null || true
  echo "ok : $LOCAL_BK/data-$STAMP.tar.gz"
else echo "(rien à copier)"; fi

[ "${1:-}" = "backup" ] && { say "Sauvegarde terminée."; exit 0; }

# 2. Envoi du code. data/ et .env ne sont JAMAIS touchés (pas de --delete sur eux).
say "Envoi du code vers $VPS:$REMOTE_DIR"
ssh "$VPS" "mkdir -p '$REMOTE_DIR'"
rsync -az --delete \
  --exclude 'data/' --exclude '.env' --exclude 'backups/' --exclude '.git' --exclude '.DS_Store' \
  --exclude '*.zip' --exclude '*.mp4' --exclude 'design/' --exclude 'node_modules/' \
  ./server.js ./package.json ./Dockerfile ./docker-compose.yml ./.dockerignore ./public ./docs "$VPS:$REMOTE_DIR/"
# (--delete ne s'applique qu'aux dossiers envoyés : public/ et docs/)

ssh "$VPS" "test -f '$REMOTE_DIR/.env'" || die "pas de .env sur le VPS : crée-le (cp .env.example .env) avec un ADMIN_CODE"

# 3. Reconstruction et redémarrage
say "Reconstruction du conteneur"
ssh "$VPS" "cd '$REMOTE_DIR' && docker compose up -d --build"

# 4. Vérification
say "Vérification"
sleep 3
ssh "$VPS" "docker logs --tail 5 invitation-anais-franck"
code=$(curl -s -o /dev/null -w '%{http_code}' "https://$DOMAIN/" || true)
echo "https://$DOMAIN → HTTP $code"
[ "$code" = "200" ] || die "le site ne répond pas 200 (voir docker logs invitation-anais-franck)"
say "Déployé. Sauvegarde : data-$STAMP.tar.gz"
