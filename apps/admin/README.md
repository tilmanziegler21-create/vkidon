# @vkidon/admin

Панель на `http://127.0.0.1:5174`. Заказы, склад, сотрудники и журнал читаются только с сессией Telegram и ролью `admin` или `superadmin`.

```bash
VITE_API_URL=http://127.0.0.1:8787 pnpm --filter @vkidon/admin dev
```

Пустой `VITE_API_URL` не подставляет данные. Оплаты в панели нет.
