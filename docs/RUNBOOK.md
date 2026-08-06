# RUNBOOK «Слепая» — для владельца продукта

Простыми словами: что сделать, чтобы бот и приложение заработали у вас на компьютере и на сервере.

---

## 0. Что у нас есть

| Часть | Зачем | Где открывается |
|-------|--------|-----------------|
| Бот в Telegram | Знакомство, меню, пуши | Чат с ботом |
| Mini App | Гороскоп, сны, чат, игра, профиль | Кнопка «Открыть приложение» |
| API | Мозг и база данных | Обычно не открываете руками |
| Админка | Пользователи, premium, рассылки, контент | `admin.` + ваш домен |
| PostgreSQL | Хранит всех людей и тексты | Внутри Docker |

---

## 1. Создайте бота в BotFather

1. В Telegram найдите `@BotFather`, напишите `/newbot`.
2. Название: например `Слепая`. Username должен заканчиваться на `bot` (например `slepaya_tv_bot`).
3. BotFather пришлёт **token** — длинную строку. Это пароль бота. Никому не пересылайте.
4. `/mybots` → ваш бот → **Bot Settings** → **Menu Button** → Configure.
5. Текст кнопки: `Открыть приложение`.
6. URL кнопки: адрес Mini App по HTTPS, например `https://ваш-домен.ru` (не admin и не api).
7. Этот token вставьте в файл `.env` в строку `BOT_TOKEN=...`.

---

## 2. Локально на компьютере (проверка без сервера)

### Что поставить один раз

1. **Node.js 20+** — https://nodejs.org  
2. **Docker Desktop** — https://www.docker.com/products/docker-desktop/  
   После установки запустите Docker и дождитесь статуса Running (зелёный).

### Запуск

В PowerShell, папка проекта `slepaya-telegram-bot`:

```powershell
copy .env.example .env
docker compose -f docker-compose.dev.yml up -d
npm install
npm run db:migrate
npm run db:seed
```

Откройте **4 окна** PowerShell и в каждом:

```powershell
npm run dev:api
npm run dev:web
npm run dev:admin
npm run dev:bot
```

(`dev:bot` — только если в `.env` уже есть `BOT_TOKEN`.)

| Что | Адрес |
|-----|--------|
| Mini App (браузерный preview) | http://localhost:5173 |
| Админка | http://localhost:5174 |
| API health | http://localhost:3000/health |

### Вход в админку локально

- Логин: `admin`
- Пароль: значение `ADMIN_PASSWORD` из `.env` (по умолчанию в примере: `change-me-before-seeding`)

### Два режима локально

**A. Preview без Telegram**  
В `.env` стоит `MOCK_TELEGRAM=1`. Открываете Mini App в браузере — данные демо/мок, API принимает тестового пользователя.

**B. Настоящий бот**  
1. Впишите `BOT_TOKEN`.  
2. Поставьте `MOCK_TELEGRAM=0`.  
3. Запустите `npm run dev:bot`.  
4. В Telegram напишите боту `/start` и пройдите знакомство.

**Важно:** телефон Telegram не откроет `http://localhost`. Чтобы проверить Mini App **на телефоне**, нужен временный HTTPS-туннель (Cloudflare Tunnel / ngrok) и этот HTTPS-адрес в `WEBAPP_URL` + в Menu Button BotFather.

### Polling vs webhook (простыми словами)

- **Polling** (локально): бот сам спрашивает Telegram «есть ли новые сообщения?». Удобно на вашем ПК.  
- **Webhook** (сервер): Telegram сам стучится на ваш HTTPS-адрес. Нужен на проде.  
Не включайте оба сразу.

---

## 3. Деплой на REG.Cloud (тот же хостинг, что у Платформы)

### Правило безопасности

1. Сделайте **бэкап** живой Postgres Платформы (`gadalka`), если она ещё нужна.  
2. «Слепая» поднимает **отдельную** БД `slepaya` — **не** пишите поверх `gadalka`.  
3. Домен переключайте на новое приложение только после проверки.

### Шаги

1. Создайте / используйте VPS Ubuntu (лучше от 2 vCPU / 4 GB RAM).  
2. Разрешите порты **22, 80, 443**.  
3. В DNS (REG.RU) A-записи на IP сервера:
   - `@` (или ваш корневой домен)
   - `www` (по желанию)
   - `app`
   - `api`
   - `admin`
4. На сервере установите Docker:

```bash
curl -fsSL https://get.docker.com | sh
apt install -y docker-compose-plugin git
```

5. Клонируйте репозиторий в `/opt/slepaya`.  
6. Скопируйте `.env.example` → `.env` и заполните:

| Переменная | Что поставить |
|------------|----------------|
| `DOMAIN` | ваш домен без https |
| `CADDY_EMAIL` | ваш email для сертификата |
| `BOT_TOKEN` | токен BotFather |
| `INTERNAL_API_KEY` | длинная случайная строка |
| `POSTGRES_PASSWORD` | длинный пароль БД |
| `ADMIN_PASSWORD` | пароль админки |
| `ADMIN_JWT_SECRET` | ≥32 случайных символа |
| `WEBAPP_URL` | `https://DOMAIN` |
| `WEBHOOK_URL` | `https://api.DOMAIN/telegram/webhook` |
| `MOCK_TELEGRAM` | `0` |

7. Запуск:

```bash
cd /opt/slepaya
docker compose up -d --build
docker compose exec api npx prisma migrate deploy
docker compose exec api npx tsx prisma/seed.ts
```

8. Проверьте в браузере:
   - `https://DOMAIN` — Mini App  
   - `https://api.DOMAIN/health` — должно быть `{"ok":true...}`  
   - `https://admin.DOMAIN` — админка  

9. В BotFather обновите Menu Button URL на `https://DOMAIN`.

---

## 4. Админка: premium и рассылки

1. Откройте `https://admin.DOMAIN` (локально: `http://localhost:5174`).  
2. Логин `admin`, пароль из `ADMIN_PASSWORD`.  
3. **Пользователи** → поиск по имени / `@username` / Telegram ID → «Выдать» на N дней.  
4. Premium = дата `subscription_until` в будущем. После даты доступ сам станет free (воркер API).  
5. **Рассылки** → сегмент (все / free / premium) → текст → «Поставить в очередь». Сообщения уходят не мгновенным спамом, а через очередь.

---

## 5. Чеклист на телефоне (smoke-тест)

- [ ] `/start` → дисклеймер → имя → дата → знак → время или «Не знаю» → часовой пояс → сохранить  
- [ ] Меню открывает Mini App по HTTPS  
- [ ] Гороскоп: 3 раздела (общий / финансы / любовь)  
- [ ] Сон сохраняется, появляется разбор  
- [ ] Чат: 4-е сообщение free за сутки режется лимитом  
- [ ] Игра сохраняет прогресс после обновления  
- [ ] В админке виден пользователь, premium выдаётся  
- [ ] Тестовая рассылка уходит (лучше себе)

Логи при проблемах:

```bash
docker compose logs --tail=100 api bot
```

---

## 6. Бэкап БД «Слепая»

```bash
docker compose exec -T postgres pg_dump -U slepaya slepaya > slepaya-$(date +%F).sql
```

Скопируйте файл с сервера к себе и проверьте, что он не пустой.

Бэкап Платформы (если ещё жива) — **отдельной** командой к контейнеру/БД `gadalka`, не путайте имена.

---

## 7. Обновление кода на сервере

На ПК: `git push`.  
На сервере:

```bash
cd /opt/slepaya
git pull
docker compose up -d --build
docker compose exec api npx prisma migrate deploy
```

---

## Если что-то не ясно

Напишите агенту: что уже сделали (BotFather / Docker / DNS / деплой) и какой экран или ошибка. Не присылайте в чат полные пароли и `BOT_TOKEN`.
