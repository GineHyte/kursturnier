#!/usr/bin/env bash
# Installs or updates the site. Run on the server as root: bash deploy/deploy.sh
# Safe to repeat: keeps .env, the database and an existing nginx site.
set -euo pipefail
cd "$(dirname "$0")/.."

DOMAIN=kursturnier.petrenko.site
SITE=/etc/nginx/sites-available/$DOMAIN
LINK=/etc/nginx/sites-enabled/$DOMAIN
fail() { echo "ОШИБКА: $*" >&2; exit 1; }

[ "$(id -u)" = 0 ] || fail "запустите от root (sudo bash deploy/deploy.sh)"
for tool in docker nginx certbot openssl curl; do
  command -v "$tool" >/dev/null || fail "не найден $tool"
done
docker compose version >/dev/null 2>&1 || fail "нет плагина docker compose"
certbot plugins 2>/dev/null | grep -q '^\* nginx' || fail "нет плагина: apt install python3-certbot-nginx"

if [ ! -f .env ]; then
  (umask 077; printf 'ADMIN_PASSWORD=%s\nSESSION_SECRET=%s\nAPP_PORT=3210\n' \
    "$(openssl rand -hex 12)" "$(openssl rand -hex 32)" > .env)
  echo "Создан .env. Пароль админки: grep ADMIN_PASSWORD $PWD/.env"
fi
if grep -q '^COOKIE_SECURE=false' .env; then fail "уберите COOKIE_SECURE=false из .env"; fi
PORT=$(sed -n 's/^APP_PORT=//p' .env | tr -d '\r' | tail -1)
PORT=${PORT:-3210}

if [ -n "$(docker compose ps -q --status running app)" ]; then
  echo "Копия базы перед обновлением"
  docker compose exec -T app node scripts/backup.mjs
fi

docker compose up -d --build --wait --wait-timeout 120 || {
  docker compose logs --tail 40 app
  fail "приложение не запустилось (если порт $PORT занят, смените APP_PORT в .env)"
}

if [ ! -f "$SITE" ]; then
  sed "s/__APP_PORT__/$PORT/" deploy/nginx.conf > "$SITE"
  ln -sfn "$SITE" "$LINK"
  if ! nginx -t; then
    rm -f "$LINK" "$SITE"
    fail "nginx отклонил конфигурацию, изменения отменены"
  fi
  systemctl reload nginx
fi

if ! grep -q ssl_certificate "$SITE"; then
  certbot --nginx -d "$DOMAIN" --redirect
fi

curl -fsS -o /dev/null --retry 3 --retry-delay 2 "https://$DOMAIN/api/health" || fail "https://$DOMAIN не отвечает"
echo "Готово: https://$DOMAIN"
