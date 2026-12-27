# S10 «Моя неделя» — context for Claude Code

A standalone page for s10.run (a running-coaching site) where an athlete fills their S10 calendar up to the main race in a
few minutes: take a master plan (a version the coach saved, or a new one from a prompt), check the first-week volume and
which weekday holds which workout, press «Заполнить календарь». The same page shows the week (plan vs fact), a small
calendar to the race, the paces, and the one-week planner from calc3.

The owner talks Russian; the UI is Russian. Code comments and docs are English.

## Who does what

- Nothing new has gone to the developer since release `4a45d50219` (owner, 10.11.2026). The next delivery is ONE package
  with the payment page and the achievements: `sh ~/CLAUDE CODE/инструменты/собрать-пакет.sh` →
  `~/CLAUDE CODE/релизы/не отправлено/deploy_ach_pay.zip` (`www/` for the web root, `beside-www/`, `docs/`, one README; owner's name, 23.11.2026; no Solo in it since then: Solo goes as React sources, V4).
- The S10 developer only embeds the page into the site once: `solo.html` served at `/solo/plan` the way `/calc3` is
  served, `solo.js` at `/t5/solo/solo.js`, a menu item. We hand him the `release/` folder as a zip (`npm run zip`): the
  production `t5/solo/solo.js` with the demo cut out, `solo.html` with a fresh `?v=`, `solo-start.html`, and the brief.
  For each release he replaces the files the brief marks as changed (overwriting all three is also safe). Everything
  else (logic, texts, design, checks) is ours. Brief for him: `deploy/ЗАДАНИЕ.md`. Owner's choice 06.11.2026: a zip by
  hand, no auto-update from GitHub; keep each release as little work for the developer as possible.
- Installed on s10.run 06.11.2026 (release `4a45d50219`): all three served as static files by Angie, byte for byte
  `release/`. `/t5/solo/solo.js` has `max-age=3600`; `/solo/plan` and `/solo/start` had no `Cache-Control` (the brief
  asks once for `no-cache`).

## Releasing

1. `npm run zip`: every check, the build, then `dist/solo_release_<id>.zip` (refuses when nothing differs from the live
   site). The README inside opens with a table of the three files, «изменился» / «без изменений» against
   `deploy/live.json`.
2. The owner sends the zip to the developer.
3. When he says it is up: `npm run live` (three read-only GETs of s10.run). If the site serves `release/` exactly, it
   records that in `deploy/live.json` and rebuilds; commit both. Otherwise it says which file is not there yet.
- No backend changes: the page uses only the site's existing endpoints with the session cookie, like calc3/calc4/calc5.

## Files

| Path | What |
|---|---|
| `solo.js` | The whole page: one file, no build, no dependencies. Live on s10.run (by hostname), demo anywhere else. At `/solo/kazan` (demo: `?kazan`) the Kazan marathon mode (see «Kazan mode»). |
| `plans/kazan-2027.md` | The owner's 24-week Kazan plan (calc4 export format), embedded byte for byte in `solo.js` as `KAZAN_PLAN_MD`. |
| `docs/superpowers/specs/2026-11-17-kazan-design.md` | The Kazan design (Russian): owner's answers and builder's decisions of 17.11.2026. |
| `demo/index.html`, `demo/fixtures.js` | Demo on an anonymised snapshot (31.10.2026). Published on GitHub Pages: https://strofilov-a.github.io/s10-week/demo/ (`?newbie`: as a just-signed-up athlete, afresh each visit; `&free`: no premium; `?free` alone: the usual athlete without premium; `?open=replan`: the plan tab with a rule-based re-plan proposal open) |
| `index.html` | GitHub Pages root: redirects to `demo/` outside s10.run. |
| `landing/` | Promo page for S10 Solo (traffic from Instagram/Threads): one `index.html` + `scenes/` (taste-skill scroll stage, GSAP/Lenis from jsdelivr). No photos (owner, 03.11.2026). Every button goes to `/login?back=…/solo/plan`. Three palettes (`?p=1`, `3`, `4`; the blue №2 removed by the owner 03.11.2026; picker until he chooses). https://strofilov-a.github.io/s10-week/landing/ |
| `landing-v2/` | Second take on the same page after a taste review (direction «one motif»: the race-day circle flies from the hero into the race day; colour fields, «Что умеет Solo» as a held scene of six features, the paces slider, two plan fields). Jost + Golos Text. One palette: 1t, taste's correction of the owner's pacific · tomato · mustard (stone ground, deep teal ink; owner's choice 03.11.2026). Built into `release/solo-start.html` for `/solo/start`. On touch screens (owner, 09.11.2026: the flight shook on the phone, twice) nothing follows the scroll by script: the circle stays in the hero and goes up with the page, the race day pops in on a timer when the calendar comes into view (IntersectionObserver, `.cal-sec.pop`), and the showcase/footer drifts are off; with a mouse the orb still flies, screen-fixed under Lenis. On phones the circle is whole (56vw) at the right under the hero text, the day in its middle (Golos Text's figures sit .03em low). The hero clips its sides so a circle past the edge never widens a touch screen's page. The pinned calendar fits a phone screen under the top bar (heading on one line, shorter rows; on a short phone the week figures go). The closing «Начать» arch keeps its text a third of the radius in from the corners. The example race follows today (owner, 11.12.2026: «валенсия закончилась», no new calendar for each race): week 1 is this week by the Moscow date, the race the Sunday of week 12; the circle's figure, the calendar, «12 недель до старта мечты», the «Сегодня» card (today's workout of week 1, km done before today, days to go), «Неделя», the two-week fill, «Запланировать неделю» (week 8) and «Сохранить старт» are filled in by the script (`.ex-race`, `#ex-…`). A two-figure day is set at .44 of the circle and moved left in the hero (`.orb.two`, `--nx`), a one-figure day a little left too (a 4 would touch the edge), both back to the cell's proportion on the way in (`--fx`, `--k`). Spacing and phone scenes as on the Kazan promo (owner, 18.12.2026: «сделай лендинг для соло таким же»): the same `--section`, the calendar held one screen, the showcase 76svh, the phone scenes filling the screen, the hero only as tall as its content, the hero's height kept while the circle flies, the drift on `--ds`/`--dy` (see landing-kazan's row); the circle lands at `calTop - 1` (fractional in a narrow window). Ported by hand to react-src/solo-start/start.ts. https://strofilov-a.github.io/s10-week/landing-v2/ |
| `landing-kazan/` | The Kazan marathon promo page for `/solo/kazan/start` (owner, 20.11.2026: «то же самое, что Solo landing, для Казани», after a ChatGPT mock-up he found weak). A copy of landing-v2 retold for one race, sharing its stage (`../landing-v2/scenes/`) and look: the circle with «2» flies into 2 May; the pinned calendar holds the plan's last 12 weeks (8 Feb – 2 May 2027) with only the three key workouts a week (Wed, Fri work, Sun long: Solo's default days) and each week's long run for 3:30 in the right column (the easy runs depend on the athlete's volume, so none are drawn); «План» = the four stages (База 7, Порог 8, Марафонская работа 6, Подводка 3); «Что умеет Solo» = fill, paces from the goal, plan and fact, chance, late start, re-plan; the paces slider became the goal picker 3:00 / 3:30 / 4:00 (T42, T10, T21, easy, the longest long run 32 km × KAZAN.scale, the half that goes with the goal by Riegel); the author band: «План написал Юрий Строфилов», «Тренер и основатель S10.run, двукратный чемпион мира по марафону в возрастных группах 55+ и 60+» (owner kept it); days to go in the hero by the Moscow date. Every button → `/login?back=…/solo/kazan`. Numbers mirror solo.js's KAZAN and plans/kazan-2027.md by hand: a change of the date, scale or plan needs this page too. On top (owner, 20.11.2026: «вытащить и залепить сверху буквально»): the first four blocks of the owner's own landing github.com/Stro-812/kazan-marathon-landing (Astro): the hero with the drawing of Kazan and the page's only h1 (ours became `h2.h1`), «Что входит в план подготовки», the curator «Личный рекорд на марафоне — 2:36 в 59 лет» with the portrait. They are copied as they are by `deploy/kazan-intro.cjs` into a declarative shadow root between `<!--kml-->` and `<!--/kml-->` (`intro/intro.css`: their CSS, html/:root/body/main mapped onto `.kml-root/.kml-body/.kml-main`, rules for their other blocks left out; `intro/img/`), Roboto self-hosted; their scripts not taken (static, as their page without JS). Changed from theirs: the button goes to our login. Their hero keeps «План сейчас стоит 2 000 ₽»: fixed since 22.11.2026 (owner: «соло казань фикс 2000 рублей»; their price ladder and our script for it removed); our script sets their countdown. Owner, 22.11.2026: the S10 Kazan logo (his picture, 160 px PNG inlined as a data: URL, `landing-kazan/img/logo-160.png` its source) is the top bar's mark instead of «S10 Solo»; the «Регистрация 0 ₽ / Premium 750 ₽» cards (#price, copied from the Solo promo) and their «Цена» link are gone, «Сколько это стоит?» says 2 000 ₽ once, Premium to 3 May 2027; buttons say «Начать подготовку», no «3 дня бесплатно». Their fourth block «Результаты учеников» is the owner's own since 23.11.2026 (s10-student-results.zip, replacing the made-up cards of 20.11): three real students, Михаил Хомич 3:07 → 2:59, Сергей Коченихин 3:28 → 2:57, Виталий Станкевич 3:16 → 2:54, each with a photo (`intro/students/`, 192 px), a link to his S10 profile and to a video, new tab; markup `intro/cases.html` (the generator takes it as it is), styles `intro/cases.css` (all under #cases, linked after intro.css; one line added: intro.css's gradient underline of paragraph links off for «Профиль на S10.run»), the count-down in the page's script (and react-src start.ts): when the block's top is a fifth of the screen up (his 35%-in-view never comes for three cards in a column on a landscape phone), the cards rise one by one, «Стало» counts from the old time to the new, turns green, the gain pops up, the video link shows; without JS or with reduced motion the block stands as written. The blocks sit above the orb (`.kml` z-index 2); the flight starts at our hero, not the page top. Colours (owner, 20.11.2026: «из файла со стилем возьми только цвета», S10_visual_style.md): the page's own part is on `--s10-*` tokens with the values measured on the live s10.run (the style file says measured values win), the same as the blocks on top: blue #004AAD acts, coral #FF6259 is the race circle and highlights, green #64C504 progress and done days, soft blue/coral/green/grey fields; type and shapes unchanged. Focus rings in ink (blue did not show on blue buttons). taste-skill consistency run 20.11.2026: fixed focus on rising parts, 44px taps (showcase list, stage buttons on phones, heading clear of the stage bar down to 320x568); left as designed: the held scenes, rises and cut letters of landing-v2, its button and heading scales, and the shadow-root blocks the checker cannot see into. Built into `release/kazan-start.html` (~870 KB: the two pictures inlined, one size each, and the three students' photos). SEO (owner's brief, 23.11.2026): the h1 «План подготовки к Казанскому марафону 2027» is a child of `#kml` (a shadow root's h1 is not in the document), shown in their hero through `<slot name="h1">`, styled by `.kml > h1` with their values (their rules cannot reach a slotted element); their lead opens «Старт 2 мая 2027.». Head: canonical and og:url `https://s10.run/solo/kazan/start` (owner's word), description ≤155, Open Graph, Twitter, s10.run's own icons, og:image `landing-kazan/og.png` from GitHub Pages (`node deploy/kazan-og.cjs` draws it), one JSON-LD `@graph` (WebPage, Person without sameAs: no channels of his on the page or s10.run, Product with one Offer 2 000 RUB, FAQPage word for word from #faq; no event markup, the race is not ours). Under our hero one plain paragraph with the plan's figures (24 weeks 16 Nov 2026 – 2 May 2027, two works and a long run a week, longest long run 32/27/22 km for the 3:00/3:30/4:00 plans, last on 11 April); the calendar grid is `aria-hidden`, `#cal-sum` says what it shows. A change of the plan, date or price needs that paragraph, the JSON-LD and og.png too. Spacing (owner, 16.12.2026: «слишком большие пробелы», «сильно ускорить пролистывание календаря»): `--section` 56–104 px (was 120–200), the calendar held one screen (was three), the showcase 76svh; on a phone (<768 px) the scenes stay animated (owner, same day: «на телефоне анимации не работают» after I had made them static there) but fill the screen: the calendar's rows share the height under its text (`grid-auto-rows: 1fr`, cells centred), «Как это работает» has the card under the top bar (the four stacked in one grid cell, a shorter one centred in the tallest one's room, so nothing jumps) and its coloured panel takes the rest, each feature's coloured field grows down to its text; the hero is only as tall as its content. A check scans the phone page for a white band over a third of the screen. In a phone-width window with a mouse the circle still flies: the hero keeps its height while it does (it is out of the flow, fixed) and the flying circle has no margin, else the text slid under it and it landed below the calendar (owner, «анимации сломались», 16.12.2026; a check covers a 454 px mouse window). The showcase drift (disc scale, card rise, mouse only) runs on CSS variables `--ds`/`--dy`, not GSAP's scale/yPercent: GSAP folded the centring CSS `translate` into an inline transform at start, so a page opened wide and then narrowed kept the card half off the screen (owner's screenshot, 16.12.2026; checked: opened at 1280, narrowed to 454). landing-v2 (`/solo/start`) got all of this on 18.12.2026 (owner: «сделай лендинг для соло таким же»). |
| `landing-v2-colors/` | Temporary: landing-v2 with the six-palette picker (owner's 1, 3, 4 and taste's 1t, 3t, 4t), to play with; not part of the release. Delete when done. https://strofilov-a.github.io/s10-week/landing-v2-colors/ |
| `landing-v2-violet/` | Temporary: landing-v2 in the owner's violet #C03EE0 · pink #E03EAF · raspberry #E03E5E on white (deep plum ink derived from the violet; inspector needs `--allow palette-purple`), to compare; not part of the release. https://strofilov-a.github.io/s10-week/landing-v2-violet/ |
| `pay/` | The new Premium payment page for `/pay/`, beside the old `/money_stripe` and `/money2` (owner, 09.11.2026: «дорого красиво, как у Stripe»; 10.11.2026: rebuilt with taste-skill 2.5.1 so that «Оплатить» is pressed, then recoloured in S10's colours with the site's blue header and logo, skeleton kept). One `index.html` + `assets/` (only the taste kit files the page loads, unchanged, MIT; never edit them, page CSS overrides instead) + `fonts/` (IBM Plex Sans variable and Mono 400/500, Cyrillic + Latin, from @fontsource 5.3.0: no Google Fonts) + `share.jpg`, `favicon.svg`. Kind software, accent and action #004aad, pill buttons; the nav «Оплатить Premium» is white on the blue bar. Sections (owner's edits, 18.12.2026: «правки на этой странице, не перекорячивать»; a React rewrite of the same day was reverted on his word): `#pay` first (what is in Premium + the form: ₽ Т-Банк / € Stripe, month = subscription or a year in one payment, email; under it «Как устроена оплата» and a closed «История платежей») → hero → `#analysis` → `#charts` → `#daily` (bot and coach) → founder quote → FAQ → closing; a fixed action bar on phones. No Solo and no «план до старта» anywhere on it (owner). The interface demos are drawn to look like the real S10 (owner: «красивые похожие по стилю графики», not screenshots, not a redesign): S10 blue #1e4aa6 headers, lavender rows, Roboto, the site's chart colours (`.s10*` classes; the SVGs are generated by a throwaway script, made-up data): the workout chart, laps table, Быстро/Медленно, «Расстояние в боевых режимах», «Загрузка, форма и баланс», «Зависимость пульсовой стоимости от темпа», «Дистанции в боевом темпе», «Распределение объемов бега по темпу». Telegram: https://t.me/lost_manual; the T-Bank agreement: https://strofilov-a.github.io/tilda/85144/offer_tinkoff. Live data: paid-until from `/apiapp/me` `subscriptionExpiredAt` (JSON, any language; PHP notices before it are skipped); prices, autopay and whether a form is there from the markup of `/money2` and `/money_stripe?en=1` (`en=1` skips the redirect of Russian users to /money2), never from their wording; opening those pages writes a trial `paysite` when it is empty, so for such an account only `/money_stripe` (as the site routes) is opened, once. «Оформить подписку» (month): `/money2?paysite=1&recur=1&email=…`, `/money_stripe?paysite=1&siterecur=1&en=1`; «Оплатить год»: 8 000 ₽ `/money2?paysite=1&paymonth12=1&email=…` or 90 € `/money_stripe?paysite12=1&en=1` (the developer changes the server for these sums, see the package brief; the year only at 750 ₽ / 9 € a month); the small print follows the currency and period. Subscription on: «Подписка оформлена» + «Отменить подписку» (asks first, then the site's `/money2?paysiterecur=off` or `/money_stripe?en=1&siterecuroff=off`, then reads the state again). Coaches: «У тренеров нет Premium» (owner). The payment log comes from our `server/apiweb/pay.php` (PHP 7, mysqli, no libraries; its MySQL test lives in the workspace, not in git) and stays hidden without it; with no email in the profile € first saves it through `/money2?email=` (Stripe takes the profile's). 12 months are offered only when the month is 750 ₽ (owner's rule). Coaches, clubs, a subscription, or nothing payable: the form gives way to a card (`#payalt`; the page's «Оплатить Premium» buttons take its label). Demo elsewhere (`?free`, `?cur=rub|eur`, `?state=coach|club|sub|sub-eur|elsewhere`, `?nomail`). Built into `release/pay/` with the demo cut. taste gate: PASS with three waivers (`.taste-skill/waivers.json`, git-ignored). https://strofilov-a.github.io/s10-week/pay/ |
| `deploy/kazan-og.cjs` | `node deploy/kazan-og.cjs`: draws `landing-kazan/og.png` (1200×630 link preview) from HTML with Playwright, fonts inlined, the hero drawing; checks no line runs over. |
| `deploy/kazan-intro.cjs`, `deploy/kazan-intro-inline.cjs` | `node deploy/kazan-intro.cjs <kazan-marathon-landing/dist>`: copies the three blocks into landing-kazan (see its row); run again when the owner changes them there. `kazan-intro-inline.cjs`: their stylesheet and pictures inlined, for build.cjs and react-src.cjs. |
| `deploy/solo.html` | The page shell for s10.run (copied from the `/calc3` template: `/t5` Roboto fonts, icons, cookie consent). |
| `deploy/ЗАДАНИЕ.md` | The one-page brief for the S10 developer (copied into `release/` as `README.md`). |
| `deploy/build.cjs` | `npm run build`: cuts every demo-marked block (`/*<demo>*/…/*</demo>*/`) out of `solo.js` into `release/`, stamps `?v=` with a hash of the code, checks no demo is left and that it parses. Mark any new demo-only code so. Also builds `release/solo-start.html` from `landing-v2/` with its stage, GSAP and Lenis inlined from node_modules (no CDN: jsDelivr is unreliable from Russia) and Jost + Golos Text inlined as data: URLs from @fontsource (no Google Fonts either), and `release/pay/` from `pay/` with the demo cut. `release/kazan-start.html` from `landing-kazan/` the same way (`promo(dir, out)`). |
| `release/` | What goes to the S10 developer, committed; CI fails if it differs from a fresh build. |
| `deploy/live.json`, `deploy/live.cjs` | What s10.run serves (hash of each file, release id); `npm run live` checks the site and records a new release once it is up. |
| `deploy/zip.cjs`, `deploy/files.cjs` | `npm run zip` → `dist/solo_release_<id>.zip` (git-ignored); the file list, hashes and release id shared by build, live and zip. |
| `tests/release.cjs` | Runs the release build at `/solo/plan` against a stand-in of the site's API (the demo snapshot), writes recorded. |
| `tests/landing.cjs` | Runs `release/solo-start.html` at `/solo/start` with every outside request blocked: scenes live, the circle lands, actions go to the login, paces follow the goal. `node tests/landing.cjs kazan`: `release/kazan-start.html` at `/solo/kazan/start` (days to go, the calendar 8 Feb – 2 May, the four stages, back to `/solo/kazan`, the goal picker). |
| `tests/check.cjs` | Browser checks against the demo (see Testing). |
| `tests/kazan.cjs` | The Kazan mode: the plan and its parser, goal, volume, long runs and race week on the demo; the soft entry, the main-race question, versions, browser keys and logged out on the release build at `/solo/kazan` (a stand-in of the API that keeps what is written). `REACT=1`: the release part on `<SoloKazan />`, plus unmount/remount. |
| `tests/journey.cjs` | One person's whole way on the release build, Solo and Kazan, computer and phone: promo page → login (stand-in) → plan without Premium → `/money` → `/pay/` → bank (stand-in) → plan with Premium → «Заполнить календарь» → a later visit. No host name resolves. |
| `tests/pay.cjs` | `release/pay` at http://s10.run:<port>/pay/ (Chromium maps s10.run to a local stand-in, so LIVE is on and the site's redirects are real): markup after the site's money2/money_stripe templates, ru and en, subscription and year in both currencies, cancelling (₽, €), the small print, the payment log, locked, zero and 500 ₽ prices, no email, coach, club, no paysite yet, no Solo, Telegram links. |
| `.github/workflows/check.yml` | Runs `tests/check.cjs` on every push and pull request. |
| `react-src/` | The two pages as React 17 + TypeScript 4.9 sources for the developers' own app (their spec, 11.11.2026, variant «Б»: a wrapper, not a rewrite): `solo-plan/` (`SoloPlan.tsx` → `mountSoloPlan(host, opts)` in `engine.ts`, with `api.ts`, `storage.ts`, `urlState.ts`, `plan.css`; `SoloKazan.tsx` = `<SoloPlan mode="kazan" />` for `/solo/kazan`) and `solo-start/` (`SoloStart.tsx`, `markup.ts`, hand-ported `start.ts` + `stage.ts` with full cleanup, `start.css` scoped to `.s10-solo-start`, `fonts.css`) and `kazan-start/` (`KazanStart.tsx` for `/solo/kazan/start`, `markup.ts` with the three Kazan blocks' template inlined, `start.css` scoped to `.s10-kazan-start`, `fonts.css` = Roboto, `start.ts` hand-ported from landing-kazan's script, attaching the blocks' shadow root itself since innerHTML ignores `shadowrootmode`; solo-start's `stage.ts` and `fonts.css`). First built from b82aba6586 (2f8cf31, `--rev=2f8cf31`); since 11.11.2026 (owner's choice) from the current code with every fix, `&id=` included; the README lists the differences from b82aba6586. `README.md` (Russian) is their brief, `CHANGES.md` what changed since the last version sent, `CLAUDE.md` the brief for the Claude on the developer's machine. Sent: V3 (11.11.2026, `~/CLAUDE CODE/релизы/отправлено/2026-11-11 Solo V3/`); V4 with Kazan and its promo page sent 23.11.2026 (`~/CLAUDE CODE/релизы/отправлено/2026-11-23 Solo V4 Казань/`, built from a0869bf); the developer still has to add `kazan=1` to /money2 and the promo page's head tags in his shell. 18.12.2026 the owner wanted the Kazan promo alone («отдельно новая страница, больше ничего»): `kazan-start/` with the 16.12 fixes, 3 files changed against V4, built from 0500f74, not sent (`~/CLAUDE CODE/релизы/не отправлено/2026-12-18 Казань промо/`); the V5 zip with both promo pages went to the archive, and the Solo promo's date-following example (11.12) has not gone to the developer. |
| `deploy/react-src.cjs` | Generates `react-src/solo-plan/engine.ts`, `plan.css` and `react-src/solo-start/markup.ts`, `start.css`, `fonts.css` and `react-src/kazan-start/markup.ts`, `start.css` (`--rev=<commit>` to build from an older release; since the Kazan mode it expects the `MODE` line and two login links, so it can no longer build releases older than the Kazan mode, nor b82aba6586): the release script wrapped in a mount function (`MODE` from `opts.mode`, not the address; the store from `storeFor()` with the mode's prefix), requests/storage/address moved to modules, strict-TS marks only (`any`, `!`, `as any`), checked with the TS 4.9 compiler API until clean. `deploy/fonts.cjs`: the promo fonts, shared with build.cjs. |
| `tests/react/` | The developers' stack in miniature: `harness.tsx` (ReactDOM.render, `window.__s10` unmount/mount), `webpack.config.cjs` (ts-loader, style-loader, css-loader), their `tsconfig.json`. `npm run react`: generate, webpack, then `REACT=1` runs tests/release.cjs (+3 unmount/remount checks), tests/landing.cjs (+6), the same for Kazan (+6) and tests/kazan.cjs (its release part, +1 unmount/remount) on the bundle; `/solo/kazan` mounts `<SoloKazan />`, `/solo/kazan/start` `<KazanStart />`. |
| `README.md` | Feature and API overview (English). |

## How the page works

- `LIVE = /(^|\.)s10\.run$/.test(location.hostname)`. In demo mode `get`/`post` answer from `window.S10_FIXTURES` and
  imitate the server (the diary even pages like the real API). Nothing leaves the browser in demo mode.
- «Today» is the Moscow date of `student/self/info.nowmsk`, which is plain unix time: the page
  adds 3 h before taking the date.
- Rendering is plain template strings into one root (`#s10-week`); state lives in closures; `render()` redraws.

## Endpoints (all existing; `ID` = profile id, or `?id=` when a coach opens an athlete)

Reads:
- `GET /apiweb/student/self/info/` — profile, `isPremium`, `nowmsk`. Answers `null` when logged out → page shows «войдите в S10» (/login).
- `GET /apiweb/task.php?action=main&id=ID` — main race `{d, location, prekm, prediction}`.
- `GET /student?user_id=ID&last_date=TS&limit=60` — the diary, NEWEST FIRST, up to `limit` days with date <= last_date
  (Moscow day); `diaryTasksisMoreExist` = the `last_date` for the next page, 0 at the end. A long plan needs several pages:
  `loadRange(from, to)` follows the cursor; `loadedWeeks` caches covered weeks.
  Day: `{date, type, comment, target, main6, location, prediction, tracks:[{type:'run', km, …}]}`.
- `GET /apiweb/userparam.php?action=get&id=ID&param[]=studentMainStart` + `GET /apiweb/planresults.php?action=list&id=ID&limit=31` — S10 pace forecast.
- `GET /apiweb/userparam.php?action=get&id=ID&param[]=studentPlans<ID>` — saved plan versions (the list calc5 keeps). The
  `&id=` matters: without it userparam reads the LOGGED-IN user's row, so a coach opening an athlete read his own row
  while the write (with `id`) went to the athlete's (fixed 10.11.2026).
- `GET /apiweb/userparam.php?action=get&param[]=planTemplates` — the logged-in user's OWN calc4 library (empty for most athletes; tab hidden when empty).
- `GET /apiweb/calc.php?id=ID` — limits, phase, `dselect` = `{1: this week's Wednesday, 2: next week's}` for everyone
  (`dselect=N` in a request takes only 1 or 2).
- `GET /apiweb/tasktemplates.php`; `GET /apiweb/calc.php?id=ID&dselect=N&step=2&…` — templates and the one-week schedule (calc3).

Writes (only on a button, the diary ones after a confirmation):
- `POST /apiweb/task.php?id=ID&action=update`, FormData `tasks` = JSON `[{d, task, prekm, typtrain, main6, location, prediction}]`
  (calc3's payload). Accepted 32 days in one request on the live site; we still send one Mon–Sun week per request.
  Every written or deleted day sends the athlete a Telegram message from the site: a 32-day fill = 32 messages.
  An empty `task` DELETEs the row; `main6: 0` changes nothing (only 1 is acted on).
  `main6` = 1 only for the main race day; the main race day is never rewritten by a fill. Ordinary days sent with
  `main6: 0` (as calc3 does) left the main race intact on the live site; what `main6: 0` would do to the race day itself
  is untested, which is why that day is never sent.
- `POST /apiweb/userparam.php` FormData `action=set`, `id`, `param[studentPlans<ID>]` = the whole JSON list. Re-read the
  list right before writing so a version the coach saved meanwhile survives.
- `POST https://s10.run/t7/plan-templates/public/api/generate.php` JSON `{distance, weeks, prompt}` — calc4's generator,
  streamed text, no auth (cost risk if opened to everyone).

typtrain: 0 none · 1 recovery · 2 development · 3 interval · 4 repeat · 5 long · 6 race.

## Rules the code keeps

- The plan is laid over the dates: week −1 is the race week, week −n starts n−1 weeks before. `T21+8` style paces are
  turned into numbers before writing.
- Fill = «2 беговые недели» (default; from the next S10 running-week start in `dselect`; after a fill it offers the next
  pair) or «До старта». Past days and today are never written; days with a task stay unless the athlete unticks
  «Не трогать…»; a day that already says exactly the same is not sent again.
- The plan used for a fill is stored in the profile as the `active` version in `studentPlans<ID>`, with
  `student.layout` (Mon..Sun roles), `student.volume`, paces `t5…t42`, `filled {at, from, to}` and `undo`.
  On load the active version wins over browser storage, so every device opens the same plan and settings.
- Undo («Вернуть как было»): `undo = {at, prevFilled, days: [[date, beforeType|null, beforeKm, beforeText, place, forecast,
  afterType, afterKm, afterTextHash]]}` (also mirrored in localStorage). A day changed after the fill is skipped; an
  empty-before day is cleared with `{typtrain:0, task:'', prekm:0}`.
- Without premium the write buttons are disabled with a note (calc3's rule).
- Chance, newcomer (owner, 22.11.2026: do not scare with «не от чего считать… 12 недель», give a figure after the
  first week): with nothing to start from (no race in 12 weeks, no S10 forecast, no own paces) the form comes from the
  plan: who runs it all at its paces reaches the goal with 70% (`CH.planZ`), `training(1)` from the first planned run
  day; before that «Появится после первой недели тренировок», no figure; the card drops «Форма сейчас» then, and the
  re-plan says nothing about a low chance.
- Chance to reach the goal («Вероятность достижения цели», owner 06.11.2026: not the plan's completion, S10 shows that on its tasks page,
  but whether the goal time is reachable on race day; moves with every workout; meant to be indicative, not precise).
  `chance()` with the numbers in `CH`: form now at the race distance = the latest race result of the last 12 weeks
  (`planresults` realhms, by Riegel k = 1.06), else the S10 forecast for this race, else the paces; pace-only key
  workouts move it by half their median difference from the task (at most 3%). `training()` scores the last 6 weeks of
  the diary (`READY`, the last 2 count twice): key workouts (typtrain 2–4) 35%, volume 25%, long runs 25%, regularity
  15%, done = 80% of the km. Race-day form = form now × (1 − rate × weeks left × (T − 30%)/70%), rate 0.5%/week for a
  4:00+ marathon level to 0.25% at 3:00, in all at most 10%…6% (under 30% the form drops). Spread 2% + 0.2%/week; chance
  = Φ((goal − race-day form)/(race-day form × spread)), 1…99%. Shown beside «До старта» and as a card on «План до
  старта»: form now (and from what), race-day form, the times with 50% and 80%, the training parts. Without a race or
  goal: no figure. Nothing is stored or written. Coefficients are guesses until calibrated on S10's prehms/realhms.
- Re-plan (stages 2 and 3, owner 06.11.2026), at the bottom of the readiness card, for the weeks from next Monday:
  «Перестроить по правилам» (`replanByRules`, numbers in `RP`): under 80% of the planned km run in the last 2 weeks,
  each next week = the 2-week average +10%, growing 10% a week, never under 40% of the plan nor over it, a lower plan
  week (taper) kept lower, long runs shortened with the volume (to 75% at least), key workouts unchanged; over 110%, up
  to 5% above the plan within `maxweek`; the race week stays as planned. A key workout missed in the last 3 days of this
  week goes to the first free or easy day left in it with no hard day either side. Three or more pace-only key workouts
  in 6 weeks, two thirds faster (slower) than the task by over 5 s/km: all paces shift by their median, 3–10 s/km. A
  forecast slower than the goal is only said. «Перестроить с ИИ» (`replanByAI`): calc4's generator rewrites the same
  weeks from a prompt with the race, paces, readiness parts, the last 2 weeks and the limits (its km are divided by the
  first-week scale). Either way the proposal shows week totals was → now with the key workouts and what will be written;
  options can be unticked. Writing (`applyReplan`) rewrites only days still exactly as the current plan laid them,
  plus moves; empty days are left to «Заполнить календарь», changed days stay. The plan is stored as a new active version
  «… · перестроен <date>»; the undo record carries `prevActive` and `prevPace`, so «Вернуть как было» restores the days,
  the previous version and the paces. Review fixes 09.11.2026: the first-week volume follows a re-planned first week so
  every week keeps its scale; running over 110% never lowers a week; a move only for a key workout not run at all, not
  one already copied later in the week, one per day, checked again against the diary when written; writing reloads the
  diary first; a re-plan always leaves an undo record (`replan`, `prevSel`, `prevActive`, `prevPace`, days possibly
  none) and undo restores the selection, the active version and the paces; a changed plan, volume, day role or pace drops
  an open proposal. Paces filled in the start window and not edited (`paceGuess`) are no form for the probability.
- Start window (new athletes only, own page only, never for a coach with `?id=`): shown when the site has no main race
  and the athlete has not chosen «Отсутствует», and/or when there are no complete paces. «Сохранить старт» writes the
  main race through `writeTasks` (`typtrain 6`, `main6: 1`, like calc3), asking once if that day already has a task;
  the goal reads as h:mm for a half/marathon and mm:ss for 10 km and shorter. «Отсутствует» (`noRace`, in localStorage
  and as `student.noRace` on the stored version): `race` stays null and `raceMon/raceEnd` anchor the plan to its own
  end, week −n in the week of the next S10 running week; the race slot is not laid, «До старта» reads «Весь план»,
  and «2 беговые недели» count from the plan's start. A new plan's length («Недель») is the weeks to the race, or 2
  without one (owner's call 01.11.2026). Distances offered: marathon, half, 10 km, 5 km (no parkrun).
- Paces: easy runs are T42 + 55…75 s unless the paces carry an explicit `easy` range. Without any paces the window
  offers a new athlete's defaults (owner's choice 01.11.2026: someone running 3×/week 5–7 km without a plan; 5 km in
  30:00, Riegel k = 1.06, rounded): T5 6:00, T10 6:15, T21 6:30, T42 6:50, easy 7:00–7:30 (the formula would give
  7:45–8:05). With a goal (typed in the window, or the site race's forecast) the paces follow it instead
  (`pacesFromGoal`): the goal's pace on its distance, the others by Riegel k = 1.06 (S10's forecast for 3:20 is
  4:11/4:20/4:33/4:44, ours 4:10/4:21/4:33/4:44), easy from T42 + 55…75 s at marathon pace 4:45 to T42 + 10…40 s at
  6:50, linear in between; a pace edited by hand stops the following. Saved as the athlete's own (`easy` too, also in
  `student.easy`). «Заполнить календарь» needs all four paces, so the diary never gets «T5+5» instead of minutes per km.

## Kazan mode (owner, 17.11.2026)

`/solo/kazan` is a page the owner gives a link to: the Kazan marathon, 2 May 2027, with the owner's fixed 24-week plan.
It is Solo in a mode, not a copy: `MODE` is read once from the address (`/solo/kazan`, demo `?kazan`), every Solo
feature and fix applies, both modes share the tests. Design: `docs/superpowers/specs/2026-11-17-kazan-design.md`.

- Newcomer's way (owner, 22.11.2026: «конвейер», we were losing people who saw everything at once; design
  `docs/superpowers/specs/2026-11-22-kazan-flow-design.md`): own page, logged in, until a Kazan version with `filled` is
  in the profile, the page is one card at a time instead of the summary and tabs — goal («За сколько хотите пробежать
  марафон?», any time, the plan and marathon pace said live) → days (the roles) → the first week laid → «Весь план до
  старта — 2 000 ₽» (`/money2?paysite=1&kazan=1`; owner's choice: 2 000 ₽ = Premium to the day after the race, the
  developer adds `kazan=1` to /money2) → «Заполнить календарь» (the usual confirm and main-race question). The step is
  `s10week.kazan.flow.<ID>`, 'done' after the first fill. Paid = trainer, or Premium paid (`/apiapp/me`
  `subscriptionExpiredAt`, read from its first brace: PHP notices come first) to `KAZAN.d` or later: then the payment
  step is skipped; a monthly Premium or the 3 trial days are not the Kazan payment. Demo: «Оплатить» marks it paid.
  Never for a coach with `?id=`. Tests open the usual page by setting that key to "done".
  Design (owner, 22.11.2026: «переделаем красиво»): the step on a white sheet beside a race bib in S10 blue (`bibHTML`:
  the goal large in its white box, pace, plan, work days, long run, first week, days to go; four pin holes; sticky),
  a five-part progress track (no numbers; «Шаг 3 из 5: …» on a phone), quick goals 3:00…5:00 under the 48 px goal field
  (they and typing update the bib live, no redraw), the day roles as coloured tiles (a native select over each),
  «Что входит» with ticks on the payment, the two fill spans as cards. ≤900 px the bib is a strip above the step.
  Earlier look (owner, 22.11.2026, «почему не по центру, слова съезжают»): one centred column of 720 px (h1, card, footer), the
  first week as rows (day · workout · km, rest days quiet, no 4-across cards: they squeezed the words), the day roles
  four a row (two on a phone) so «Длительная» is never cut.
- Any goal (owner, 22.11.2026): a field instead of the three buttons (`[data-p=kgoal]`, read on change/Enter like the
  start window's goal, 2:00–7:00); the volume from the 3:00 plan below 3:15 (`KAZAN.band`), the 3:30 plan below 3:45,
  else the 4:00 one (a boundary goes to the slower plan); the paces from the goal itself.
- `KAZAN = { name, location, d: '2027-05-02', km: 42.2, goals: 3:00/3:30/4:00, scale: 1 / 0.85 / 0.7 }`, one line of
  `solo.js`; every date the page shows or checks (the h1, the countdown, the question, the «already Kazan» window)
  comes from `d`. The date is provisional (the organiser has not announced it; a new date = a new release of that line;
  a test keeps any other 2027 date out of the code).
- The race is fixed; the goal field replaces the plan choice and the generator. It opens at the Kazan version's goal,
  else this browser's, else the diary's Kazan goal, else 3:30. A new goal is stored only in the
  browser as `kazan.goal.<ID> = {g, at}` (Solo writes only on buttons) and wins over the version's goal while newer than
  its `savedAt`; another device opens the version's goal until a fill or a save. Paces follow the goal until the athlete
  sets his own; own paces stored with the Kazan version (not its goal's) are taken as own in a browser that never chose
  a pace source, so another device shows them and a fill there keeps them. The goal scales easy runs and long runs
  (the long run's «N км» in its text too, the parts summing to the new length; an unnamed «остаток» keeps at least
  1 km, taken from the first part); key workouts and the marathon stay. The race week has no easy runs (owner).
- Late entry (owner: soft): starting after week −21, the first two weeks ×0.75 and ×0.9 (easy + long); the week of
  the first fill is kept as `student.kazanStart` so it does not move.
- Main race (owner): before a fill, unless the diary's main race is already Kazan (a marathon dated `KAZAN.d` or the two
  days before, now 30.04–02.05.2027, whose goal then follows the page: the confirm box says «Цель на старт 2 мая
  сменится: 3:20 → 3:30.», and with nothing else to write the button still writes the goal, «Цель на старт обновлена»),
  «Казанский марафон 2 мая станет главным стартом вместо …»; «Да» writes the Kazan day as the main race (`typtrain 6`,
  `main6 1`), the old race day stays as an ordinary race, never written over by a fill (no day of type 6 is, even with
  «Не трогать…» unticked). «Вернуть как было» does not undo the main race and says so («Главным стартом останется
  Казанский марафон.»). Without Kazan as the main race nothing is filled.
- Versions: `kind: 'kazan'`, `student.kazanGoal`, `student.kazanStart`, one per athlete, active only while Kazan is the
  main race; Solo lays a Kazan version by its kind. Browser keys `s10week.kazan.…`, Solo's untouched (React too:
  `storeFor('kazan.')`). The AI limit is shared with Solo.
- Logged out: a Kazan block («Подготовка к Казанскому марафону», countdown, «Войти и начать» with the full `back`).
- Builder's decisions the owner may change: the scale 1 / 0.85 / 0.7, the soft entry ×0.75 / ×0.9 after week −21,
  «already Kazan» = `KAZAN.d` and the two days before, one active plan per athlete for both pages, default goal 3:30.
- Delivery: static, `/solo/kazan` serves the same `solo.html` (`deploy/ЗАДАНИЕ.md`); React, `<SoloKazan />` (Solo V4).
- Promo page (owner, 20.11.2026): `/solo/kazan/start` = `landing-kazan/` → `release/kazan-start.html`, React `<KazanStart />`.
  The route must come before `/solo/kazan` (the brief says so); `MODE` never matches it.

## Design decisions (from the owner; keep them)

- Header as on the site (owner, 06.11.2026): the menu button on the left opens the site's own menu over the page (the
  same links as the site's header: trainer, «Задачи», «Премиум» without premium, challenges, answers, payments, profile,
  logout; `role`, `currentTrainerId`, `isPremium` from `student/self/info`), the avatar on the right links to
  `/profile?ID` (`avatarUrl`; initials when there is none or it does not load).
- Every grid that holds text or a select has `grid-template-columns:minmax(0,1fr)`: an implicit `auto` column grows to
  a select's longest option (Safari sizes selects that way), which pushed the planner's work cards off the phone
  screen on s10.run (the site's template names are far longer than the demo's).
- taste-skill review (06.11.2026; taste 2.5 has no app mode, so its marketing-page checks were left out): muted text
  #595959 (7:1 on white; was #6b6b6b), past days in the plan in muted ink instead of a faded row, h1 32/24 px as the
  largest type with the «сегодня» figure 32/24, h2 17 everywhere, planner step titles 13 px caps, hover on every
  control, no line ending on one short word, and on screens ≥1200 px the open week of the plan as day cards (four in a
  row, Sunday across two). Judged false for an app screen and left: KPI figures larger than h2, the calendar's month
  column («stagger»), the calendar as the right column («off-grid»), day cards without pictures («card-visual»), and
  the findings behind the start window's backdrop.
- Summary card (owner, 09.11.2026): the race and its goal under today's workout, at the bottom of that column, 19 px
  medium («Valencia, 6 дек, 42 км, цель 3:19:59», each part kept whole on a line), «До старта 36 дней» small above it;
  on the right «Объём недели» and «Вероятность достижения цели», each across the column.
- Layout «A»: site header (blue #004aad, 48 px, the S10.run logo in the middle — simplified SVG in `LOGO`), h1
  «Моя неделя, dates», the summary card (today + «Объём недели» + «До старта») and the small calendar beside it, one
  height; tabs Неделя / План до старта / Мои темпа under them.
- Calendar: rows = weeks from last week to the race week (8 shown, «Все недели» for more), day numbers with a dot
  (grey planned, blue done), today ringed blue, race = red filled circle with a white number. Click opens that week.
- Palette №3 «Лист, синяя и красная ручка» (`?colors` shows the picker). Light theme only.
- Write «темпа», never «темпы». No ↑↓ arrows. Workout text must not be cramped.
- NOTHING may jump on click: the calendar, the week switch, the fill buttons when switching «2 беговые недели» /
  «До старта». `tests/check.cjs` measures positions — keep it green.
- Fill buttons sit at the bottom of their box; the hint under the count is two lines. «Сохранить версию» stands at the top
  right beside the «2 беговые недели / До старта» switch (on a phone above it), «Заполнить календарь» at the bottom
  (owner, 09.11.2026). «Заполнить календарь» saves the plan to the profile itself.
- Paywall (owner, 09.11.2026; changed 11.11.2026): without premium «Заполнить календарь» is replaced by «Оформить Premium»
  to `/money`, with «750 ₽ в месяц или 9 €»; NOTHING is stored in the profile without premium (11.11: the plan used to be
  saved first): «Оформить Premium» is a plain link, «Сохранить версию» goes to `/money`, and `storePlan` returns null. The
  other write buttons stay disabled with an «Оформить Premium» link. A generated plan is kept in the browser (`fresh.<ID>`, with `plan.<ID>` = `{src:'new'}`) until it
  is saved to the profile, so it survives the trip to the payment page (22.11.2026: before, the athlete came back from
  paying to «План ещё не выбран» and had to generate again). No free promise in Solo: the site gives Premium for the
  first 3 days, so the paywall is only seen once it is over (owner: no card binding, a paywall after 3 days).
- A saved version is named by the race and its goal, «Valencia 3:20» (`planName()`; the distance when the race has no
  name; a re-plan adds «· перестроен <date>»); a coach's version keeps its name.
- A goal field asks for digits with a separator (`inputmode="decimal"`, owner 22.11.2026: «любой знак препинания»): any
  non-digit separates (`goalOf`: «3:40», «3.40», «3,40», «3 40», «3-40», «3ч40м»); the easy-run range keeps `inputmode="text"` (it needs «-»);
  a goal typed as digits reads «130» → 1:30 for a half/marathon, «2230» → 22:30 for 10 km and shorter, 5–6 digits h:mm:ss.
- No free trial anywhere (owner, 22.11.2026: «никаких пробных 3 дня нигде»): the promo buttons say «Начать подготовку»,
  no «3 дня бесплатно» in the Premium card, the price answer or the payment page's FAQ; `tests/links.cjs` keeps it so.
  The promo example has no fixed race any more: it follows today (owner, 11.12.2026, replacing «Valencia stays», 09.11.2026).
- Footer: a link to the Telegram chat for questions and feedback, https://t.me/+wP4aOZ4910I2MTk6 (owner, 01.11.2026); the payment page links https://t.me/lost_manual instead (owner, 18.12.2026).
- Plan generator: the «Расскажите о себе и цели» box comes first, 16/500 label in ink, 2px accent border and an accent
  hint under it (`aria-describedby`); it takes the focus with its text selected. Prefilled: «заполни как есть, там
  посмотрим» without a race, «Марафон 6 дек, Valencia, цель 3:20:00.» with one; typing makes it the athlete's
  (owner, 01.11.2026: the first time he pressed «Сгенерировать» without noticing the box).

- Main race (owner, 11.11.2026): beside it «Добавить цель» (or «Изменить цель» when it has one) opens the start window
  with the race filled in; saving only a new goal keeps the race day's own task, place and distance. «Сбросить» asks
  («Убрать главный старт … из дневника?») and deletes the race day (an empty task: on S10 the main race IS that day's
  task); the plan stays, without a race date (`noRace`). Own page only, as the start window.
- AI generations (owner, 11.11.2026): 5 a Moscow day per logged-in user, «Сгенерировать план» and «Перестроить с ИИ»
  together; the count is `userparam soloGen = {d, n}` in that user's own row; «Осталось N из 5 на сегодня», buttons off
  at 0. Client-side only: generate.php itself has no limit.
- Paces are used only as a full set of four readable paces (`fourPaces`): a forecast the site could not count
  (`planresults.t = {err}`) or a version with one pace is not a pace source; a workout never shows NaN (11.11.2026 bug).
  Readable: «4:30», «04:30», «0:04:30», «4.30», «430».
- Every way to the login carries the full address back (`/login?back=<location.href>`): the site's login returns only
  to `https://s10.run/…`. `tests/links.cjs` keeps every link of the three pages on paths the site serves.

## Testing

```
npm ci && npx playwright install chromium    # once
npm test                                     # demo (104), release (29), promo page (48), Kazan promo page (72), payment page (43), links (11), kazan (98), journey (36)
npm run react                                # react-src: generate, webpack, release (32), promo (54), Kazan promo (74) and kazan (43) on the React bundle
```

GitHub Actions (`.github/workflows/check.yml`) runs the same on every push and pull request, and fails if the committed
`release/` is not the build of the current source.

Live checks on s10.run (how to inject read-only, what has been verified on the owner's account): the `s10-live-check`
skill.

Never write to the owner's real diary or profile without his explicit yes in the chat.

## Open items

- Race week: with the race on Sunday the plan leaves Thu–Sat as rest (its volume already includes the marathon). For
  Kazan the owner chose exactly that (17.11.2026: no easy runs in the race week); for Solo plans it is still to ask.
- Ideas: a reminder on the week view when the filled weeks run out; a race-week sanity check; adapting volume to the
  fact; a coach view of athletes' plans; calendar export (ICS); analytics.
