#!/usr/bin/env bash
# Обновить сайт с GitHub: sudo /opt/ooowhite/deploy/update.sh
# С ключом --if-changed ничего не делает, если в GitHub нет нового (для cron)
set -euo pipefail
cd /opt/ooowhite
sudo -u ooowhite git fetch --quiet origin main
if [ "${1:-}" = "--if-changed" ] && [ "$(sudo -u ooowhite git rev-parse HEAD)" = "$(sudo -u ooowhite git rev-parse origin/main)" ]; then exit 0; fi
sudo -u ooowhite git reset --hard origin/main
sudo -u ooowhite -H npm ci --no-audit --no-fund
sudo -u ooowhite -H env $(grep "^PUBLIC_" /etc/ooowhite.env | xargs) npm run build
systemctl restart ooowhite
sleep 2
systemctl is-active --quiet ooowhite && curl -fsS -o /dev/null http://127.0.0.1:4321/llms.txt
sudo -u ooowhite -H node scripts/indexnow.mjs || true   # сообщить Яндексу об обновлении
echo "Готово: $(sudo -u ooowhite git log -1 --format='%h %s')"
