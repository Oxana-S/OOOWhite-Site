#!/usr/bin/env bash
# Установка сайта ooowhite.ru на сервер (Ubuntu 24.04, nginx и сертификат уже есть).
# Запуск с компьютера, где лежит ключ:
#   ssh -i ~/.ssh/cloudru-ooowhite ubuntu@78.24.219.46 'curl -fsSL https://raw.githubusercontent.com/Oxana-S/OOOWhite-Site/main/deploy/install.sh | sudo bash'
# Повторный запуск безопасен: ничего не ломает, только обновляет.
set -euo pipefail
REPO=https://github.com/Oxana-S/OOOWhite-Site.git
echo "== 1. Пакеты"
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq git ca-certificates curl openssl >/dev/null
if ! command -v node >/dev/null || [ "$(node -v | cut -d. -f1)" != "v22" ]; then
  curl -fsSL https://deb.nodesource.com/setup_22.x | bash - >/dev/null
  apt-get install -y -qq nodejs >/dev/null
fi
node -v
echo "== 2. Пользователь и папки"
id ooowhite >/dev/null 2>&1 || useradd --system --create-home --home-dir /home/ooowhite --shell /bin/bash ooowhite
mkdir -p /opt/ooowhite /var/lib/ooowhite
chown ooowhite:ooowhite /opt/ooowhite /var/lib/ooowhite
echo "== 3. Код из GitHub"
if [ ! -d /opt/ooowhite/.git ]; then sudo -u ooowhite git clone -q "$REPO" /opt/ooowhite; fi
sudo -u ooowhite git -C /opt/ooowhite fetch -q origin main
sudo -u ooowhite git -C /opt/ooowhite reset -q --hard origin/main
echo "== 4. Настройки"
[ -f /etc/ooowhite.env ] || { cp /opt/ooowhite/deploy/ooowhite.env.example /etc/ooowhite.env; chmod 600 /etc/ooowhite.env; }
sed -i 's#^DATA_DIR=.*#DATA_DIR=/var/lib/ooowhite#' /etc/ooowhite.env
# токен для задач из разговоров с ИИ-администратором (Доброслов) — создаётся один раз
grep -q '^CALL_TASK_TOKEN=' /etc/ooowhite.env || echo 'CALL_TASK_TOKEN=' >> /etc/ooowhite.env
if grep -q '^CALL_TASK_TOKEN=$' /etc/ooowhite.env; then sed -i "s#^CALL_TASK_TOKEN=\$#CALL_TASK_TOKEN=$(openssl rand -hex 24)#" /etc/ooowhite.env; fi
echo "== 5. Служба сайта"
cp /opt/ooowhite/deploy/ooowhite.service /etc/systemd/system/ooowhite.service
chmod +x /opt/ooowhite/deploy/update.sh
systemctl daemon-reload
systemctl enable -q ooowhite
echo "== 6. Сборка и запуск"
/opt/ooowhite/deploy/update.sh
echo "== 6б. Входы в админку (создаются один раз)"
cd /opt/ooowhite
if ! sudo -u ooowhite DATA_DIR=/var/lib/ooowhite node -e "const d=JSON.parse(require('fs').readFileSync('/var/lib/ooowhite/admin.json','utf8'));process.exit(d.users&&d.users.length?0:1)" 2>/dev/null; then
  echo "---------------- ПАРОЛИ АДМИНКИ — СОХРАНИТЕ В ДОСТУПЫ.md ----------------"
  sudo -u ooowhite DATA_DIR=/var/lib/ooowhite node scripts/admin-user.mjs sergey "Сергей Ярков"
  sudo -u ooowhite DATA_DIR=/var/lib/ooowhite node scripts/admin-user.mjs konstantin "Константин Коробов"
  echo "--------------------------------------------------------------------------"
  systemctl restart ooowhite
fi
echo "== 7. nginx (строки сертификата сохраняются)"
mkdir -p /root/nginx-backup && cp -a /etc/nginx/sites-enabled /etc/nginx/sites-available /root/nginx-backup/ 2>/dev/null || true
cp /opt/ooowhite/deploy/nginx-ooowhite.conf /etc/nginx/sites-available/ooowhite
for f in /etc/nginx/sites-enabled/*; do [ "$(basename "$f")" = ooowhite ] || rm -f "$f"; done
ln -sf /etc/nginx/sites-available/ooowhite /etc/nginx/sites-enabled/ooowhite
if ! nginx -t; then
  echo "ОШИБКА в конфиге nginx — возвращаю прежние настройки"
  rm -rf /etc/nginx/sites-enabled && cp -a /root/nginx-backup/sites-enabled /etc/nginx/ && nginx -t && systemctl reload nginx
  exit 1
fi
systemctl reload nginx
echo "== 8. Автообновление из GitHub каждые 5 минут и копия заявок каждую ночь"
echo '*/5 * * * * root /opt/ooowhite/deploy/update.sh --if-changed >> /var/log/ooowhite-update.log 2>&1' > /etc/cron.d/ooowhite-update
echo '30 3 * * * root tar czf /var/backups/ooowhite-data-$(date +\%F).tgz -C /var/lib ooowhite && find /var/backups -name "ooowhite-data-*" -mtime +30 -delete' > /etc/cron.d/ooowhite-backup
echo "== 9. Проверка"
sleep 2
curl -fsS -o /dev/null -w "https://ooowhite.ru: %{http_code}\n" https://ooowhite.ru/
curl -sS -o /dev/null -w "http -> %{redirect_url}\n" http://ooowhite.ru/
curl -sS -o /dev/null -w "www  -> %{redirect_url}\n" https://www.ooowhite.ru/
certbot renew --dry-run -q && echo "продление сертификата: ок"
echo "ГОТОВО: сайт установлен. Админка: https://ooowhite.ru/admin/"
