# @vkidon/api

Сервер этапа 3. PostgreSQL, проверка `initData`, сессии, каталог по городам, заказы и остатки.

Оплата не подключена. Возрастное подтверждение не включено. Карточки в базе — те же тестовые `SAMPLE`, это не продажа.

```bash
createdb vkidon
DATABASE_URL=postgres://localhost/vkidon pnpm --filter @vkidon/api dev
```

`pnpm dev` в корне по-прежнему поднимает только Mini App. Пока `VITE_API_URL` пустой, интерфейс остаётся на локальных тестовых карточках и не пишет заказ. Бот и админка описаны в `docs/STAGING.md`.

Проверка подписи и склада: `VKIDON_TEST_DATABASE_URL=postgres://localhost/vkidon_test pnpm test`.
