# Страница оплаты S10 Premium · React

Страница `/pay/`: оплата Premium в рублях (Т-Банк) или в евро (Stripe), месяц по подписке или год одним платежом,
отмена подписки, история платежей. Сама ничего не списывает: кнопки ведут на существующие `/money2` и `/money_stripe`.

Стек как в требованиях: React 17.0.1, TypeScript 4.9 (`es5`, `strict`), webpack 5 с `ts-loader`, `style-loader`,
`css-loader`. Новых пакетов нет. Стили только внутри `.s10pay`, шрифт сайта Roboto, своих шрифтов нет.

## Файлы

| Файл | Что |
|---|---|
| `App.tsx` | Корневой компонент `App` (и `export default`). `ReactDOM.render` в нём нет |
| `model.ts` | Цены, адреса оплаты и отмены, тексты под кнопкой, даты. Без React |
| `api.ts` | Все запросы: статус с `/apiweb/pay.php`, отмена, сохранение почты, переходы |
| `pay.css` | Все стили, под `.s10pay` |
| `img/` | Восемь снимков экранов S10.run. Отдавать по адресу `/pay/img/` (или передать свой адрес в `img`) |

Серверная часть: `apiweb/pay.php` (PHP 7, mysqli, без библиотек), кладётся в `/apiweb/` сайта.

## Подключение

```tsx
import { App as PayPage } from './pay/App';
{path === '/pay/' && <PayPage />}
// <PayPage img="/static/pay/" api="/apiweb/pay.php" /> — если снимки или скрипт лежат в другом месте
```

Если в проекте ещё нет `declare module '*.css';`, его нужно добавить (страница импортирует `./pay.css`).

## Что страница делает

- Сначала оплата, потом описание Premium, снимки, вопросы.
- Читает `GET /apiweb/pay.php?action=status` (куки сессии, `credentials: 'include'`). Не вошёл (401) → `/login?back=<полный адрес>`.
- Месяц: `/money2?paysite=1&recur=1&email=…` или `/money_stripe?en=1&siterecur=1`.
- Год: `/money2?paysite=1&paymonth12=1&email=…` или `/money_stripe?en=1&paysite12=1`. Год предлагается, только если
  `prices.*.year > 0` (сервер даёт его при месяце 750 ₽ / 9 €).
- Отмена подписки: `/money2?paysiterecur=off` или `/money_stripe?en=1&siterecuroff=off`, потом статус перечитывается.
- Тренер: Premium нет, ссылка на платежи учеников. Клуб: `/clubPayment`.
- Евро без почты в профиле: сначала `/money2?email=…`, потом Stripe.

## Ответ `/apiweb/pay.php?action=status`

```json
{"ok":true,"coach":false,"club":false,"email":"a@example.com","today":"2026-12-18","paidUntil":"2027-01-03",
 "prices":{"rub":{"month":750,"year":8000},"eur":{"month":9,"year":90}},
 "sub":{"cur":"rub","amount":750},
 "history":[{"at":"2026-11-03 10:12","cur":"rub","amount":750,"what":"Premium, подписка, 1 месяц","kind":"pay"}]}
```

Тренер: `{"ok":true,"coach":true,"today":"…"}`. Не вошёл: 401 `{"ok":false,"login":true}`.
