#!/usr/bin/env bash
# Выложить витрину сайта на GitHub Pages (ветка gh-pages):
#   bash scripts/publish-pages.sh
# Адрес: https://oxana-s.github.io/OOOWhite-Site/  (формы там не отправляются — им нужен сервер)
set -euo pipefail
cd "$(dirname "$0")/.."
PUBLIC_STATIC_DEMO=1 npm run build
TMP=$(mktemp -d)
cp -r dist/client/. "$TMP"
node scripts/pages-base.mjs "$TMP" /OOOWhite-Site
touch "$TMP/.nojekyll"
SHA=$(git rev-parse --short HEAD)
cd "$TMP"
git init -q -b gh-pages
git add -A
git -c user.name="ooowhite" -c user.email="noreply@ooowhite.ru" commit -qm "Витрина сайта из main $SHA"
git push -q -f "$(git -C "$OLDPWD" remote get-url origin)" gh-pages
echo "Выложено: https://oxana-s.github.io/OOOWhite-Site/"
