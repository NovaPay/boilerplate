# Архітектура проєкту

Цей документ фіксує архітектурні рішення, прийняті в проєкті. Під час змін коду слід зберігати описані межі відповідальності, напрямки залежностей і підходи до тестування.

## 1. Загальна структура

Проєкт є приватним ESM monorepo на `pnpm`:

```text
boilerplate/
├── backend/
│   ├── bin/
│   ├── migrations/
│   ├── src/
│   │   ├── apps/
│   │   ├── modules/
│   │   ├── providers/
│   │   └── services/
│   └── tests/
├── frontend/
│   └── src/
├── package.json
└── pnpm-workspace.yaml
```

Основні рішення:

- workspace містить два пакети: `@boilerplate/backend` і `@boilerplate/frontend`;
- обидва пакети використовують ESM через `"type": "module"`;
- кореневі scripts лише делегують команди відповідним workspace-пакетам;
- frontend залежить від backend через `workspace:*`, але імпортує з нього лише тип RPC-контракту;
- runtime-код backend не повинен потрапляти до browser bundle.

## 2. Backend: шари та напрямок залежностей

Backend поділений на чотири основні категорії:

```text
apps       — точки входу та transport composition
modules    — предметні модулі
providers  — доступ до зовнішньої інфраструктури
services   — спільні прикладні та transport-сервіси
```

Поточний напрямок залежностей:

```text
apps/main-api
  ├── modules/tasks
  ├── providers/db
  ├── providers/logger
  └── services/orpc

modules/tasks/index.ts
  └── modules/tasks/dal.ts
        └── providers/db
```

Правила:

- HTTP та oRPC routes фізично знаходяться в `apps/main-api`, а не в доменному модулі;
- routes імпортують validation-схеми та use cases із модуля;
- business logic не повинна знати про Express або oRPC;
- DAL жорстко імпортується модулем; dependency injection для DAL не використовується;
- SQL та Drizzle queries мають залишатися в DAL;
- providers не повинні містити бізнес-правила;
- services можуть залежати від providers, але не повинні переносити transport-деталі в доменні помилки.

## 3. Main API

Головний backend-застосунок розташований у `backend/src/apps/main-api`.

### Request ID

Для кожного HTTP-запиту:

- використовується вхідний `x-request-id`, якщо він наданий;
- інакше генерується UUID;
- значення повертається у response header;
- request ID зберігається через `AsyncLocalStorage` і автоматично додається до логів.

## 4. oRPC

Спільна oRPC-інфраструктура розташована в `backend/src/services/orpc`.

Основні рішення:

- API є RPC API, а не набором REST controllers;
- Express передає `/rpc` запити до `RPCHandler`;
- структура `appRouter` визначає структуру frontend client;
- Zod-схеми виконують runtime validation;
- TypeScript-контракт виводиться без ручного дублювання DTO;
- `AppRouter` експортується через єдиний публічний package export `@boilerplate/backend/router`;
- frontend використовує `import type`, тому server implementation не включається в browser bundle.

## 5. Помилки та cardinality helpers

Спільний тип `ProcessingError` розташований у `backend/src/services/errors.ts`.

Доменна/прикладна помилка містить лише transport-neutral поля:

- `code`;
- `message`;
- `description`;
- `hint`;
- `params`.

Вона не містить oRPC або HTTP status. Mapping у transport error виконується в `services/orpc`:

- `NOT_FOUND` → oRPC `NOT_FOUND`, HTTP 404;
- інші `ProcessingError` → `INTERNAL_SERVER_ERROR`, HTTP 500;
- `DrizzleQueryError` → безпечне generic DB message;
- невідомі помилки → generic internal error;
- validation errors → `BAD_REQUEST` із field issues.


## 6. Frontend

Frontend — невеликий Vue 3 SPA без Vue Router, Pinia/Vuex або query/cache бібліотеки.

### RPC client

`frontend/src/providers/orpc.ts`:

- імпортує `AppRouter` лише як тип;
- створює `RPCLink` на `/rpc`;
- у браузері використовує `window.location.origin`;
- поза браузером використовує `http://127.0.0.1:3000`.

Vite development server проксуює `/rpc` на `http://127.0.0.1:3000`. Production deployment передбачає same-origin `/rpc` або зовнішній reverse proxy. Окремий CORS/base URL механізм не реалізований.

## 7. Тестова інфраструктура

Тести backend повторюють підхід із Node.js built-in test runner:

- `node:test`;
- `node:assert/strict`;
- `tsx` loader для TypeScript;
- preload `tests/mocks/index.ts`;
- окремі `tests/unit` і `tests/integration`;
- test typecheck через `tsconfig.test.json`.

Antfu test preset вимкнений через `test: false`, щоб ESLint не замінював `node:test` на Vitest. Vitest у проєкті не використовується.

### Test DB provider

`backend/tests/mocks/db.ts`:

- дозволяє роботу лише при `NODE_ENV=testing`;
- вимагає `DATABASE_URL=:memory:`;
- використовує production Drizzle connection;
- застосовує реальні міграції у `before`;
- закриває client у `after`;
- експортує `testDb`;
- кожен test worker отримує окрему in-memory БД.

DAL не підміняється через dependency injection. Module tests працюють із реальним DAL і тестовою БД.
