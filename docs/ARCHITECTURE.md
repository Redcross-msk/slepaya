# Архитектура

```text
Пользователь Telegram
 ├─ Bot: знакомство, меню, уведомления
 └─ Mini App (https://DOMAIN) ─┐
                                ├─ API (https://api.DOMAIN) ─ PostgreSQL «slepaya»
Админка (https://admin.DOMAIN) ─┘                         └─ Redis / очередь
```

Один Mini App обслуживает все экраны: гороскоп, сны, чат, игра и профиль. Бот открывает нужный экран ссылкой `?screen=horoscope` (или другой экран).

В production Caddy выдаёт HTTPS и направляет запросы:

- `DOMAIN` и `app.DOMAIN` → Mini App;
- `api.DOMAIN` → API;
- `admin.DOMAIN` → админка.

Бот обращается к внутренним API только с секретом `INTERNAL_API_KEY`. Mini App в следующем этапе обязан передавать `initData`, а API — проверять подпись Telegram до выдачи пользовательских данных.

PostgreSQL для «Слепой» всегда отдельный: `slepaya`. Нельзя записывать в БД `gadalka`.
