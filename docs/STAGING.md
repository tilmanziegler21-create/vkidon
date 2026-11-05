# Staging

Локальная проверка этапов 0–7. Это не публичный выпуск и не включение продаж.

Проверено в этом репозитории:

- оболочка, четыре языка и две темы на тестовых карточках;
- каталог, корзина и оформление без записи заказа, пока `VITE_API_URL` пустой;
- PostgreSQL: номера с 1001, резерв, списание, идемпотентность, чужой заказ недоступен;
- подпись `initData` и сессия; без токена бота вход не создаёт пользователя;
- сотрудник действует только в назначенном городе; `admin` и `superadmin` видят все города;
- очередь уведомлений не отменяет заказ, если отправка падает;
- админка не показывает данные без сессии Telegram и не открывает склад роли `customer`.

Не выпускается:

- оплата, возрастное подтверждение, реальные товары и фотографии;
- акция «3 шайбы в подарок» и баллы;
- боевой хостинг и проверенный Telegram WebView.

Запуск рядом с уже работающим PostgreSQL:

```bash
pnpm install
DATABASE_URL=postgres://localhost/vkidon pnpm --filter @vkidon/api migrate
DATABASE_URL=postgres://localhost/vkidon pnpm --filter @vkidon/api seed
DATABASE_URL=postgres://localhost/vkidon pnpm --filter @vkidon/api dev
pnpm dev
pnpm --filter @vkidon/admin dev
```

Бот:

```bash
DATABASE_URL=postgres://localhost/vkidon TELEGRAM_BOT_TOKEN=... WEBAPP_URL=https://example.invalid pnpm --filter @vkidon/bot dev
```

Пустой токен завершает бот без опроса. Mini App остаётся на тестовых карточках, пока его `VITE_API_URL` пустой. Админка на `http://127.0.0.1:5174` с пустым `VITE_API_URL` не загружает заказы.

Отдельный PostgreSQL, если локальный кластер не используется:

```bash
docker compose up -d
```

Тогда `DATABASE_URL=postgres://vkidon:vkidon@127.0.0.1:5433/vkidon`.

Проверка: `VKIDON_TEST_DATABASE_URL=postgres://localhost/vkidon_test pnpm test` и `pnpm typecheck`.
