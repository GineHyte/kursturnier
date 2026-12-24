# Kursturnier

Сайт турнира между курсами Studienkolleg: таблица баллов (`/`), голосование за следующие игры (`/abstimmung`), админка (`/admin`). Интерфейс на немецком.

Стек: Next.js 16 (App Router), TypeScript, SQLite (better-sqlite3), zod, vitest, обычный CSS.

## Локальный запуск

Нужен Node.js 22.12+ (проверено на 24).

```bash
npm install
```

Создайте `.env` по образцу `.env.example` (обязательны `ADMIN_PASSWORD` и `SESSION_SECRET`, не короче 32 символов). Секрет можно сгенерировать так:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
```

Разработка:

```bash
npm run dev          # http://localhost:3000
```

Production-сборка локально (без HTTPS нужен `COOKIE_SECURE=false` в `.env`):

```bash
npm run build
npm start            # http://localhost:3000, порт меняется через PORT
```

Демо-данные (только в пустую базу и не при `NODE_ENV=production`):

```bash
npm run seed:demo
```

Чтобы убрать демо-данные, остановите сервер и удалите `data/kursturnier.db` вместе с файлами `-wal` и `-shm`.

Проверки: `npm run typecheck`, `npm test`, `npm run build`.

## Развёртывание на VPS

Адрес: https://kursturnier.petrenko.site. DNS уже указывает на VPS. На сервере работает nginx с другими сайтами, поэтому приложение слушает только `127.0.0.1:3210`, а наружу его отдаёт nginx.

На сервере нужны Docker с Compose, nginx, certbot и `python3-certbot-nginx`.

1. На своём компьютере, в папке проекта (замените `root`, если вход под другим пользователем):

   ```bash
   tar --exclude=./node_modules --exclude=./.next --exclude=./data --exclude=./backups --exclude=./.env --exclude=./.claude --exclude=./.git -czf ../kursturnier.tar.gz .
   scp ../kursturnier.tar.gz root@kursturnier.petrenko.site:/tmp/
   ```

2. На сервере:

   ```bash
   mkdir -p /srv/kursturnier
   tar -xzf /tmp/kursturnier.tar.gz -C /srv/kursturnier
   cd /srv/kursturnier
   bash deploy/deploy.sh
   ```

Скрипт создаёт `.env` со случайными паролями, собирает и запускает контейнер, добавляет отдельный сайт в nginx и получает сертификат (certbot может спросить e-mail и согласие с условиями). Другие сайты он не меняет. Пароль админки: `grep ADMIN_PASSWORD /srv/kursturnier/.env`.

Если порт 3210 занят, поменяйте `APP_PORT` в `.env` и запустите скрипт снова. Если сайт в nginx уже создан, поправьте порт и в `/etc/nginx/sites-available/kursturnier.petrenko.site`.

База лежит в Docker-томе `kursturnier_data`, миграции применяются при старте.

## Резервные копии

Копия делается на работающем сайте через online backup SQLite. Не копируйте просто файл `.db`: часть данных может лежать в `-wal`.

```bash
# на сервере (Docker)
docker compose exec app node scripts/backup.mjs
docker compose cp app:/data/backups ./backups

# локально
npm run backup
```

Пример для cron (каждую ночь в 3:00):

```
0 3 * * * cd /srv/kursturnier && docker compose exec -T app node scripts/backup.mjs && docker compose cp app:/data/backups/. ./backups
```

Старые копии сами не удаляются. Храните копии и вне сервера.

## Восстановление

Замените `ИМЯ.db` на файл из `./backups`:

```bash
docker compose stop app
docker compose run --rm --no-deps -v "$PWD/backups:/restore:ro" app \
  sh -c "cp /restore/ИМЯ.db /data/kursturnier.db && rm -f /data/kursturnier.db-wal /data/kursturnier.db-shm"
docker compose start app
```

Локально: остановите сервер, скопируйте копию в `data/kursturnier.db`, удалите `kursturnier.db-wal` и `kursturnier.db-shm`.

## Обновление

Повторите оба шага из раздела «Развёртывание». Скрипт сам сделает копию базы, а `.env`, данные и настройки nginx сохранит.

Не выполняйте `docker compose down -v`: это удалит базу.

## Как пользоваться админкой

- **Kurse:** название (до 40 знаков, без повторов), цвет. Курс с записями баллов удалить нельзя.
- **Punkte:** баллы только добавляются записями (могут быть отрицательными). Ошибочную запись удалите.
- **Spiele:** каталог игр; можно вставить список, по одной игре на строку.
- **Abstimmungen:** черновик → открыть → закрыть. Открыто может быть только одно. Победителей отмечает администратор вручную. Удалить можно любое голосование вместе с бюллетенями (необратимо); игры остаются.
- Промежуточный итог открытого голосования и результаты прошлых видны всем, даже без голоса (`/abstimmung/ID`). Черновики не видны.

## Безопасность и ограничения

- Один пароль администратора; сессия на 7 дней. Смена `SESSION_SECRET` завершает все сессии (и сбрасывает cookie голосующих). Смена только пароля действующие сессии не завершает.
- Один голос на браузер. Это можно обойти (другой браузер, удаление cookie) — сознательный компромисс.
- Имена, e-mail и IP-адреса в базе не хранятся.
- Рассчитано на один экземпляр приложения.

## Структура

```
src/app/            страницы, server actions, /api/health
src/components/     общие компоненты
src/lib/            база, миграции, правила (баллы, раунды), авторизация
src/lib/nav.ts      список разделов навигации
scripts/            start, backup, seed-demo
deploy/             nginx и скрипт установки
tests/              vitest
```
