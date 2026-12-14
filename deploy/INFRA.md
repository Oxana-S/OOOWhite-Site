# Задание агенту инфраструктуры: сервер для ooowhite.ru

Сайт ООО «УАЙТ». Код — в GitHub-репозитории `Oxana-S/OOOWhite-Site` (ветка `main`). Сервер разворачивает сайт только из репозитория.

## 1. Сервер в Cloud.ru

- Организация **ООО «УАЙТ»**, **отдельный проект** `ooowhite`.
- Виртуальная машина: 2 vCPU, 2 ГБ RAM, диск 20 ГБ, **Ubuntu 24.04**, публичный IP. GPU не нужен.
- Входящие порты: 22 (SSH), 80, 443. Остальное закрыть.
- SSH-ключ назвать `cloudru-ooowhite`. Вход: `ssh -i ~/.ssh/cloudru-ooowhite ubuntu@<IP>` — записать IP и ключ в ДОСТУПЫ.md.

## 2. Домен ooowhite.ru

Проверить, зарегистрирован ли домен за ООО «УАЙТ». Если нет — зарегистрировать на ООО «УАЙТ» (Рег.ру).
DNS-записи:

| Имя | Тип | Значение |
|---|---|---|
| `@` | A | `<IP сервера>` |
| `www` | A | `<IP сервера>` |

## 3. Установка (под root)

```bash
apt update && apt -y upgrade
apt -y install nginx git certbot python3-certbot-nginx ufw
curl -fsSL https://deb.nodesource.com/setup_22.x | bash - && apt -y install nodejs
ufw allow OpenSSH && ufw allow 'Nginx Full' && ufw --force enable

useradd --system --create-home --home-dir /home/ooowhite --shell /bin/bash ooowhite
mkdir -p /opt/ooowhite /var/lib/ooowhite && chown ooowhite:ooowhite /opt/ooowhite /var/lib/ooowhite
```

## 4. Доступ сервера к GitHub (только чтение)

```bash
sudo -u ooowhite ssh-keygen -t ed25519 -N '' -C 'ooowhite-deploy' -f /home/ooowhite/.ssh/id_ed25519
cat /home/ooowhite/.ssh/id_ed25519.pub
```

Этот публичный ключ добавить в GitHub: репозиторий `Oxana-S/OOOWhite-Site` → Settings → Deploy keys → Add deploy key, название `cloudru-ooowhite`, **без** права записи.

```bash
sudo -u ooowhite bash -c 'ssh-keyscan github.com >> ~/.ssh/known_hosts'
sudo -u ooowhite git clone git@github.com:Oxana-S/OOOWhite-Site.git /opt/ooowhite
```

## 5. Настройки и запуск

```bash
cp /opt/ooowhite/deploy/ooowhite.env.example /etc/ooowhite.env
chmod 600 /etc/ooowhite.env
```

В `/etc/ooowhite.env` заполнить `SMTP_USER`, `SMTP_PASS` (пароль приложения ящика в Яндекс 360 организации «ООО Уайт», например `hello@golosar.tech`) и `MAIL_TO`. Пароль — в ДОСТУПЫ.md, в репозиторий не класть.

```bash
cp /opt/ooowhite/deploy/ooowhite.service /etc/systemd/system/ooowhite.service
cp /opt/ooowhite/deploy/nginx-ooowhite.conf /etc/nginx/sites-available/ooowhite
ln -sf /etc/nginx/sites-available/ooowhite /etc/nginx/sites-enabled/ooowhite
rm -f /etc/nginx/sites-enabled/default
chmod +x /opt/ooowhite/deploy/update.sh
systemctl daemon-reload && systemctl enable ooowhite
/opt/ooowhite/deploy/update.sh
nginx -t && systemctl reload nginx
certbot --nginx -d ooowhite.ru -d www.ooowhite.ru --redirect -m hello@golosar.tech --agree-tos -n
```

## 6. Автообновление из GitHub

Сайт сам подтягивает изменения из `main` каждые 5 минут:

```bash
echo '*/5 * * * * root /opt/ooowhite/deploy/update.sh --if-changed >> /var/log/ooowhite-update.log 2>&1' > /etc/cron.d/ooowhite-update
```

## 7. Резервная копия заявок

```bash
echo '30 3 * * * root tar czf /var/backups/ooowhite-data-$(date +\%F).tgz -C /var/lib ooowhite && find /var/backups -name "ooowhite-data-*" -mtime +30 -delete' > /etc/cron.d/ooowhite-backup
```

## 8. Проверка

```bash
curl -I https://ooowhite.ru/                 # 200
curl -I https://www.ooowhite.ru/             # 301 на https://ooowhite.ru/
curl -s https://ooowhite.ru/llms.txt | head  # текст «# ООО «УАЙТ»»
systemctl status ooowhite --no-pager
```

Отправить тестовую заявку с главной страницы и убедиться, что письмо пришло на `MAIL_TO`, а строка появилась в `/var/lib/ooowhite/requests.jsonl`.

## Итог для ДОСТУПЫ.md

- IP сервера, команда входа `ssh -i ~/.ssh/cloudru-ooowhite ubuntu@<IP>`
- проект Cloud.ru `ooowhite`
- deploy key `cloudru-ooowhite` в GitHub
- SMTP-ящик и пароль приложения
