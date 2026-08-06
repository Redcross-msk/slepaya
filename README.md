# «Слепая»

Telegram-бот, Mini App и админ-панель для ТВ-проекта «Слепая». Бот знакомится с человеком, сохраняет профиль и открывает разделы приложения. Админка нужна команде для пользователей, premium, рассылок и контента.

## Локальный запуск за 5 шагов

1. Установите Node.js 20+ и Docker Desktop. Запустите Docker Desktop и дождитесь статуса «Running» — без него локальная база не запустится.
2. Откройте PowerShell в папке проекта и создайте личный файл настроек: `copy .env.example .env`. Для первого просмотра оставьте `MOCK_TELEGRAM=1`: токен бота тогда не нужен.
3. Запустите базу данных: `docker compose -f docker-compose.dev.yml up -d`.
4. Один раз установите зависимости и подготовьте базу: `npm install`, затем `npm run db:migrate` и `npm run db:seed` (seed кладёт 252 гороскопа фазы A, символы снов, интенты чата и админа `admin`).
5. Откройте четыре окна PowerShell и выполните по одной команде: `npm run dev:api`, `npm run dev:web`, `npm run dev:admin` и, если есть BOT_TOKEN, `npm run dev:bot`. Mini App: `http://localhost:5173`, админка: `http://localhost:5174` (логин `admin`).

В mock-режиме можно посмотреть Mini App в браузере без Telegram-бота. Для реального бота укажите `BOT_TOKEN`, переключите `MOCK_TELEGRAM=0`, запустите `npm run dev:bot`, затем откройте чат с ботом и отправьте `/start`.

## Структура

- `apps/bot` — Telegram-бот на grammY.
- `apps/api` — API для бота и админки (MVP-каркас).
- `apps/web` — Mini App, доступный пользователю Telegram.
- `apps/admin` — отдельная светлая админ-панель.
- `docker` — конфигурация nginx.
- `docs` — инструкция владельцу и описание решений.

Перед серверным запуском прочтите [RUNBOOK](docs/RUNBOOK.md). `BRIEF.md` — исходный документ продукта.
