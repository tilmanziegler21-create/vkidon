# API

Базовый адрес задаётся `API_PORT` (по умолчанию `127.0.0.1:8787`).

Цены и остаток считает сервер. Тело заказа с ценой клиента не принимается: цены в запросе нет.

| Метод | Путь | Доступ |
| --- | --- | --- |
| GET | `/health` | открыт |
| POST | `/v1/auth/telegram` | `initData`, подпись бота |
| GET | `/v1/catalog?city=muc` | открыт |
| GET | `/v1/catalog/:variantId?city=muc` | открыт |
| POST | `/v1/orders` | сессия, заголовок `Idempotency-Key` |
| GET | `/v1/orders` | свои заказы |
| GET | `/v1/orders/:number` | только свой |
| POST | `/v1/orders/:number/cancel` | владелец, только из `CREATED` |
| POST | `/v1/orders/:number/transition` | сотрудник своего города; `admin` и `superadmin` — все города |
| GET | `/v1/cities` | открыт, место и часы самовывоза |
| GET | `/v1/me` | сессия, роль и города |
| GET | `/v1/admin/orders?city=` | `admin`, `superadmin` |
| GET | `/v1/admin/stock?city=` | `admin`, `superadmin` |
| POST | `/v1/admin/stock` | правка `on_hand`, не ниже резерва |
| GET | `/v1/admin/audit` | журнал, без внутреннего uuid |
| GET | `/v1/admin/staff` | список сотрудников |
| POST | `/v1/admin/staff` | только `superadmin` |

Чужой номер заказа отвечает `404`. Покупатель не подтверждает заказ. Курьер переводит только `READY → COMPLETED`. `EXPIRED` через этот маршрут не ставится.

Способа оплаты нет. Маршрута оплаты нет.

Курьер и менеджер города проходят переход только при строке в `staff_cities`. Без неё заказ не меняется.

Сессия — случайный токен, в базе хранится его хеш. Срок `SESSION_TTL_SECONDS`, по умолчанию 7 суток. `initData` старше `INIT_DATA_MAX_AGE_SECONDS` (по умолчанию сутки) отклоняется. Без `TELEGRAM_BOT_TOKEN` вход отвечает `auth_not_configured`.

Ошибки: `{ "error": "код" }`. Коды: `invalid`, `unauthorized`, `forbidden`, `not_found`, `conflict`, `insufficient_stock`, `idempotency_conflict`, `invalid_transition`, `auth_not_configured`, `internal`.
