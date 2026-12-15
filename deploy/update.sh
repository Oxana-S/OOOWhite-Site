#!/usr/bin/env bash
# Обновить сайт с GitHub: sudo /opt/ooowhite/deploy/update.sh
# С ключом --if-changed ничего не делает, если в GitHub нет нового (для cron)
set -euo pipefail
cd /opt/ooowhite
sudo -u ooowhite git fetch --quiet origin main
if [ "${1:-}" = "--if-changed" ] && [ "$(git rev-parse HEAD)" = "$(git rev-parse origin/main)" ]; then exit 0; fi
sudo -u ooowhite git reset --hard origin/main
sudo -u ooowhite npm ci --no-audit --no-fund
sudo -u ooowhite env $(grep "^PUBLIC_" /etc/ooowhite.env | xargs) npm run build
systemctl restart ooowhite
sleep 2
systemctl is-active --quiet ooowhite && curl -fsS -o /dev/null http://127.0.0.1:4321/llms.txt
echo "Готово: $(git log -1 --format='%h %s')"
