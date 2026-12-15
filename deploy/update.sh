#!/usr/bin/env bash
# Обновить сайт с GitHub: sudo /opt/ooowhite/deploy/update.sh
# С ключом --if-changed ничего не делает, если в GitHub нет нового (для cron).
# Новая версия собирается рядом (.dist-new) и подменяет старую целиком за секунду —
# посетители не видят «наполовину обновлённый» сайт. Два обновления сразу не запускаются.
set -euo pipefail
# работаем с копией скрипта: git reset ниже может поменять этот файл
if [ "${UAIT_COPY:-}" != 1 ]; then
  cp "$0" /tmp/ooowhite-update.sh
  UAIT_COPY=1 exec flock -n /tmp/ooowhite-update.lock bash /tmp/ooowhite-update.sh "$@"
fi
cd /opt/ooowhite
sudo -u ooowhite git fetch --quiet origin main
if [ "${1:-}" = "--if-changed" ] && [ "$(sudo -u ooowhite git rev-parse HEAD)" = "$(sudo -u ooowhite git rev-parse origin/main)" ]; then exit 0; fi
sudo -u ooowhite git reset --hard origin/main
sudo -u ooowhite -H npm ci --no-audit --no-fund
rm -rf .dist-new
sudo -u ooowhite -H env $(grep "^PUBLIC_" /etc/ooowhite.env | xargs) npx astro build --outDir .dist-new
# подмена готовой сборки
rm -rf dist-old
if [ -d dist ]; then mv dist dist-old; fi
mv .dist-new dist
systemctl restart ooowhite
sleep 2
systemctl is-active --quiet ooowhite && curl -fsS -o /dev/null http://127.0.0.1:4321/llms.txt
sudo -u ooowhite -H node scripts/indexnow.mjs || true   # сообщить Яндексу об обновлении
echo "Готово: $(sudo -u ooowhite git log -1 --format='%h %s')"
