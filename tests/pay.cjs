// The Premium payment page (react-src/pay/, React since 18.12.2026) as the developers' app mounts it: <App /> with its
// live source (tests/react/dist/pay-live.js, built by deploy/pay.cjs), opened at http://s10.run:<port>/pay/. Chromium
// maps s10.run to a local stand-in that answers /apiweb/pay.php (server/apiweb/pay.php's JSON) and the site's
// /money2, /money_stripe and /login. Nothing leaves the machine. The owner's edits of 18.12.2026 are checked one by one.
const { chromium } = require('playwright');
const http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..');
const BUNDLE = path.join(ROOT, 'tests', 'react', 'dist', 'pay-live.js'), IMG = path.join(ROOT, 'react-src', 'pay', 'img');
if (!fs.existsSync(BUNDLE)) { console.error('pay: run `node deploy/pay.cjs` first'); process.exit(1); }

const results = []; const check = (n, ok, i = '') => { results.push(!!ok); console.log(`${ok ? 'PASS' : 'FAIL'}  ${n}${i ? `  (${i})` : ''}`); };
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const OFFER = 'https://strofilov-a.github.io/tilda/85144/offer_tinkoff';

const HISTORY = [
  { at: '2026-11-03 10:12', cur: 'rub', amount: 750, what: 'Premium, подписка, 1 месяц', kind: 'pay' },
  { at: '2026-10-20 08:00', cur: 'rub', amount: 0, what: 'Отмена подписки', kind: 'cancel' },
  { at: '2026-08-15 11:00', cur: 'eur', amount: 9, what: 'Premium, 1 месяц', kind: 'pay' },
];
const PRICES = { rub: { month: 750, year: 8000 }, eur: { month: 9, year: 90 } };
function status(o) {
  if (o.coach) return { ok: true, coach: true, today: '2026-12-18' };
  return { ok: true, coach: false, club: !!o.club, email: o.email, today: '2026-12-18', paidUntil: o.paidUntil, prices: o.prices, sub: o.sub, history: o.history };
}

let O = {}, HITS = [];
const srv = http.createServer((q, r) => {
  const u = new URL(q.url, 'http://s10.run'), pth = u.pathname, o = O;
  const send = (code, type, body, h = {}) => { r.writeHead(code, { 'Content-Type': type, ...h }); r.end(body); };
  if (/^\/(money2|money_stripe|clubPayment|login|apiweb\/pay\.php)/.test(pth)) HITS.push(pth + u.search);
  if (pth === '/pay/' || pth === '/pay') return send(200, 'text/html; charset=utf-8', '<!DOCTYPE html><html lang="ru"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>S10</title></head><body style="margin:0"><div id="app"></div><script src="/test/pay-live.js"></script></body></html>');
  if (pth === '/test/pay-live.js') return send(200, 'text/javascript', fs.readFileSync(BUNDLE));
  if (pth.startsWith('/pay/img/')) {
    const f = path.join(IMG, path.basename(pth));
    return fs.existsSync(f) ? send(200, 'image/webp', fs.readFileSync(f)) : send(404, 'text/plain', '');
  }
  if (pth === '/apiweb/pay.php') {
    if (u.searchParams.get('action') !== 'status' || q.headers.cookie !== 'apptoken=t') return send(400, 'application/json', '{"ok":false}');
    if (o.loggedOut) return send(401, 'application/json', '{"ok":false,"login":true}');
    if (o.fail) return send(500, 'application/json', '{"ok":false,"error":"server"}');
    return send(200, 'application/json', (o.notice ? '<br />\n<b>Deprecated</b>: something on line <b>9</b><br />\n' : '') + JSON.stringify(status(o)));
  }
  // the site's own cancel links (they answer with the money page; the page reads the status again)
  if (pth === '/money2' && u.searchParams.get('paysiterecur') === 'off') { if (o.sub && o.sub.cur === 'rub' && !o.cancelFails) o.sub = null; return send(200, 'text/html', '<html>money2</html>'); }
  if (pth === '/money_stripe' && u.searchParams.get('siterecuroff') === 'off') { if (o.sub && o.sub.cur === 'eur') o.sub = null; return send(200, 'text/html', '<html>stripe</html>'); }
  if (pth === '/money2' && u.searchParams.has('email') && !u.searchParams.has('paysite')) { o.email = u.searchParams.get('email'); return send(200, 'text/html', '<html>money2</html>'); }
  if (/^\/(money2|money_stripe|clubPayment|login)$/.test(pth)) return send(200, 'text/html', '<html>site</html>');
  send(404, 'text/plain', '');
});
let BASE = '';

let LAST = null;
async function open(b, o = {}, { width = 1280, height = 900, locale = 'ru-RU', cur } = {}) {
  if (LAST && !LAST.isClosed()) await LAST.close();
  O = { email: 'athlete@example.com', paidUntil: null, prices: JSON.parse(JSON.stringify(PRICES)), sub: null, history: [], ...o };
  HITS = [];
  const ctx = await b.newContext({ viewport: { width, height }, locale, timezoneId: locale === 'ru-RU' ? 'Europe/Moscow' : 'Europe/Berlin' });
  await ctx.addCookies([{ name: 'apptoken', value: 't', url: BASE }]);
  if (cur) await ctx.addInitScript((c) => localStorage.setItem('s10pay.cur', c), cur);
  const p = await ctx.newPage();
  LAST = p;
  p.errs = []; p.on('pageerror', (e) => p.errs.push(e.message)); p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) p.errs.push(m.text()); });
  await p.route((url) => url.hostname !== 's10.run', (route) => route.abort());
  await p.goto(BASE + '/pay/');
  if (!o.loggedOut) await p.waitForSelector('.s10pay-form, .s10pay-sub, .s10pay-alt', { timeout: 8000 });
  return p;
}
const text = (p, sel) => p.$eval(sel, (e) => e.textContent.replace(/\s+/g, ' ').trim()).catch(() => null);
// press the main button and catch the page it opens
async function pay(p, { cur, year = false, mail } = {}) {
  if (cur) await p.click(`.s10pay-seg__o:has(input[value=${cur}])`);
  if (year) await p.click('.s10pay-plan:has(input[value=year])');
  if (mail !== undefined) await p.fill('#s10pay-email', mail);
  const nav = p.waitForRequest((r) => r.isNavigationRequest() && /\/money(2|_stripe)\?.*(paysite|siterecur)/.test(r.url()), { timeout: 4000 }).catch(() => null);
  await p.click('.s10pay-form button[type=submit]');
  const r = await nav; return r ? new URL(r.url()) : null;
}

srv.listen(0, '127.0.0.1', async () => {
  BASE = `http://s10.run:${srv.address().port}`;
  const b = await chromium.launch({ args: ['--host-resolver-rules=MAP s10.run 127.0.0.1'] });

  { const p = await open(b, { history: HISTORY, paidUntil: '2026-10-12' });
    // 1. the payment first, the intro after it
    const order = await p.evaluate(() => {
      const pay = document.querySelector('#s10pay-pay'), about = document.querySelector('#s10pay-about');
      return { first: pay === document.querySelector('.s10pay > section'), before: !!(pay.compareDocumentPosition(about) & Node.DOCUMENT_POSITION_FOLLOWING),
        btn: document.querySelector('.s10pay-form button[type=submit]').getBoundingClientRect().bottom, h: innerHeight };
    });
    check('1. the payment is the first block; «S10 Premium для бегунов с целью» comes after it', order.first && order.before);
    check('1. the pay button is on the first screen of a computer', order.btn < order.h, `${order.btn} of ${order.h}`);
    check('1. the intro says what it said, without the plan to the race', (await text(p, '.s10pay-lead')) === 'Каждая тренировка разобрана по кругам и сверена с заданием. Форма и загрузка на графиках.');
    // 2. real screens
    const imgs = await p.$$eval('.s10pay-shot img', (a) => a.map((i) => ({ src: i.getAttribute('src'), alt: i.alt })));
    await p.$$eval('.s10pay-shot img', (a) => a.forEach((i) => i.scrollIntoView()));
    await p.waitForFunction(() => Array.from(document.querySelectorAll('.s10pay-shot img')).every((i) => i.complete && i.naturalWidth > 0), null, { timeout: 5000 }).catch(() => {});
    const loaded = await p.$$eval('.s10pay-shot img', (a) => a.filter((i) => i.naturalWidth > 0).length);
    check('2. eight screens of the real S10.run, each loads, each described', imgs.length === 8 && loaded === 8 && imgs.every((i) => i.src.startsWith('/pay/img/') && i.alt.includes('S10.run')), `${loaded} of ${imgs.length}`);
    check('2. no drawn mock-ups left (no svg pictures in the sections)', (await p.$$('.s10pay-sec svg')).length === 0);
    // 3. no Solo
    const body = await p.evaluate(() => document.querySelector('.s10pay').innerText + ' ' + Array.from(document.querySelectorAll('.s10pay [href]')).map((a) => a.getAttribute('href')).join(' '));
    check('3. no Solo anywhere on the page', !/solo|соло/i.test(body));
    // 4. Telegram
    const tg = await p.$$eval('.s10pay a[href*="t.me"]', (a) => a.map((x) => x.getAttribute('href')));
    check('4. every Telegram link is https://t.me/lost_manual', tg.length >= 2 && tg.every((h) => h === 'https://t.me/lost_manual'), tg.join(' '));
    // 5. no auto-renewal words, a subscription instead
    check('5. no «автопродление», «автоплатёж», «продлить»', !/автопрод|автоплат|продлить/i.test(body));
    check('5. month = «Подписка, отменить можно в любой момент», button «Оформить подписку»', (await text(p, '.s10pay-plan:has(input[value=month]) .s10pay-plan__s')) === 'Подписка, отменить можно в любой момент' && (await text(p, '.s10pay-form button[type=submit]')) === 'Оформить подписку');
    // 6. the year
    check('6. ru: month 750 ₽, year 8 000 ₽ in one payment, экономия 1 000 ₽', (await text(p, '.s10pay-plan:has(input[value=month]) .s10pay-plan__p')) === '750 ₽' && (await text(p, '.s10pay-plan:has(input[value=year]) .s10pay-plan__p')) === '8 000 ₽' && (await text(p, '.s10pay-plan:has(input[value=year]) .s10pay-plan__s')) === 'Один платёж, экономия 1 000 ₽');
    // 7. the fine print follows the currency
    const fr = await text(p, '.s10pay-fine'), offer = await p.$eval('.s10pay-fine a', (a) => a.getAttribute('href')).catch(() => null);
    check('7. ₽ month: «Деньги за Premium не возвращаются», «по соглашению с Т-Банком», the owner\'s agreement link', /Деньги за Premium не возвращаются\./.test(fr) && /идёт по соглашению с Т-Банком\.$/.test(fr) && offer === OFFER, fr);
    await p.click('.s10pay-seg__o:has(input[value=eur])');
    const fe = await text(p, '.s10pay-fine');
    check('7. € month: Stripe, no Т-Банк, no agreement link, still no refunds', /Stripe/.test(fe) && !/Т-Банк|соглашени/.test(fe) && /Деньги за Premium не возвращаются/.test(fe) && !(await p.$('.s10pay-fine a')), fe);
    check('6. €: month 9 €, year 90 €, экономия 18 €', (await text(p, '.s10pay-plan:has(input[value=month]) .s10pay-plan__p')) === '9 €' && (await text(p, '.s10pay-plan:has(input[value=year]) .s10pay-plan__p')) === '90 €' && /экономия 18 €/.test(await text(p, '.s10pay-plan:has(input[value=year])')));
    await p.click('.s10pay-plan:has(input[value=year])');
    const fy = await text(p, '.s10pay-fine');
    check('7. year: one payment, no automatic charges, no refunds; button «Оплатить год», 90 € to pay now', /Один платёж за 12 месяцев, без автоматических списаний\. Деньги за Premium не возвращаются\./.test(fy) && (await text(p, '.s10pay-form button[type=submit]')) === 'Оплатить год' && (await text(p, '.s10pay-sum b')) === '90 €', fy);
    // 8. the disclaimer
    const terms = await text(p, '.s10pay-terms');
    check('8. «Как устроена оплата»: the month moves on from the last payment; over a month late the extended data go, the summary stays', /^Как устроена оплата/.test(terms) && /меньше месяца.*на месяц вперёд от предыдущей даты оплаты/.test(terms) && /больше чем на месяц, расширенный датасет пользователя удаляется/.test(terms) && /общий километраж, общее время, средний темп и средний пульс/.test(terms), terms);
    check('8. the disclaimer stands next to the form, in quiet small type', await p.$eval('.s10pay-terms', (e) => parseFloat(getComputedStyle(e).fontSize) <= 13 && !!e.closest('.s10pay-pay')));
    // 9. the log
    const h = await p.$eval('.s10pay-hist', (d) => ({ open: d.open, size: parseFloat(getComputedStyle(d).fontSize), sum: d.querySelector('summary').textContent, rows: d.querySelectorAll('tbody tr').length }));
    await p.click('.s10pay-hist summary');
    const rows = await p.$$eval('.s10pay-hist tbody tr', (a) => a.map((r) => r.textContent.replace(/\s+/g, ' ').trim()));
    check('9. «История платежей»: closed, small, under the form; opens to the payments and the cancellation', !h.open && h.size <= 13 && h.sum === 'История платежей' && h.rows === 3
      && rows[0] === '03.11.2026Premium, подписка, 1 месяц750 ₽' && rows[1] === '20.10.2026Отмена подписки—' && rows[2] === '15.08.2026Premium, 1 месяц9 €', rows.join(' | '));
    check('status line: «Premium закончился 12 октября 2026.»', (await text(p, '.s10pay-paid')) === 'Premium закончился 12 октября 2026.');
    check('no errors', !p.errs.length, p.errs.join('; ')); }

  { const p = await open(b);
    check('nothing paid, no payments: «Premium не оплачен.», no log', (await text(p, '.s10pay-paid')) === 'Premium не оплачен.' && !(await p.$('.s10pay-hist')));
    const u = await pay(p, {});
    check('₽ month: /money2?paysite=1&recur=1&email=… (the subscription)', u && u.pathname === '/money2' && u.searchParams.get('paysite') === '1' && u.searchParams.get('recur') === '1' && u.searchParams.get('email') === 'athlete@example.com' && !u.searchParams.has('paymonth12'), u && u.search); }
  { const p = await open(b);
    const u = await pay(p, { year: true });
    check('₽ year: /money2?paysite=1&paymonth12=1&email=…, no recur', u && u.pathname === '/money2' && u.searchParams.get('paymonth12') === '1' && !u.searchParams.has('recur'), u && u.search); }
  { const p = await open(b);
    const u = await pay(p, { cur: 'eur' });
    check('€ month: /money_stripe?en=1&siterecur=1 (en=1 keeps a Russian user on Stripe)', u && u.pathname === '/money_stripe' && u.searchParams.get('en') === '1' && u.searchParams.get('siterecur') === '1', u && u.search);
    check('the currency is remembered', (await p.evaluate(() => localStorage.getItem('s10pay.cur'))) === 'eur'); }
  { const p = await open(b, {}, { cur: 'eur' });
    const u = await pay(p, { year: true });
    check('€ year: /money_stripe?en=1&paysite12=1', u && u.pathname === '/money_stripe' && u.searchParams.get('paysite12') === '1' && !u.searchParams.has('siterecur'), u && u.search); }
  { const p = await open(b, {}, { locale: 'de-DE' });
    check('a browser outside Russia opens in euros', await p.$eval('.s10pay-seg__o:has(input[value=eur]) input', (i) => i.checked)); }

  // 5. a subscription: «Отменить подписку» instead of anything to extend
  { const p = await open(b, { sub: { cur: 'rub', amount: 750 }, paidUntil: '2027-01-03', history: HISTORY });
    const s = await text(p, '.s10pay-sub');
    check('5. no «продл…» on the subscription card either', !/продл|автопрод/i.test(s));
    check('5. ₽ subscription: «Подписка оформлена», 750 ₽ a month, paid until, «Отменить подписку»; no pay form', /^Подписка оформлена/.test(s) && /750 ₽ в месяц, через Т-Банк/.test(s) && /до 3 января 2027/.test(s) && (await text(p, '.s10pay-sub button')) === 'Отменить подписку' && !(await p.$('.s10pay-form')), s);
    await p.click('.s10pay-sub button');
    const c = await text(p, '.s10pay-confirm');
    check('5. cancel asks first: no more charges, Premium stays to the paid date', /^Отменить подписку\? Списаний больше не будет\. Premium останется до 3 января 2027\./.test(c) && HITS.every((x) => !/paysiterecur/.test(x)), c);
    await p.click('.s10pay-confirm button:has-text("Оставить")');
    check('5. «Оставить» changes nothing', !(await p.$('.s10pay-confirm')) && HITS.every((x) => !/paysiterecur/.test(x)));
    await p.click('.s10pay-sub button'); await p.click('.s10pay-confirm .s10pay-btn--danger');
    await p.waitForSelector('.s10pay-note', { timeout: 4000 }).catch(() => {});
    check('5. cancel: the site\'s /money2?paysiterecur=off, then the status again', HITS.includes('/money2?paysiterecur=off') && HITS.filter((x) => x.startsWith('/apiweb/pay.php')).length === 2, HITS.join(' '));
    check('5. after it: «Подписка отменена…», the form back in rubles', (await text(p, '.s10pay-note')) === 'Подписка отменена, списаний больше не будет. Premium действует до 3 января 2027.' && await p.$eval('.s10pay-seg__o:has(input[value=rub]) input', (i) => i.checked));
    check('no errors', !p.errs.length, p.errs.join('; ')); }
  { const p = await open(b, { sub: { cur: 'eur', amount: 9 }, paidUntil: '2027-01-05' });
    check('€ subscription: through Stripe', /9 € в месяц, через Stripe/.test(await text(p, '.s10pay-sub')));
    await p.click('.s10pay-sub button'); await p.click('.s10pay-confirm .s10pay-btn--danger');
    await p.waitForSelector('.s10pay-note', { timeout: 4000 }).catch(() => {});
    check('€ cancel: the site\'s /money_stripe?en=1&siterecuroff=off, form back in euros', HITS.includes('/money_stripe?en=1&siterecuroff=off') && await p.$eval('.s10pay-seg__o:has(input[value=eur]) input', (i) => i.checked).catch(() => false), HITS.join(' ')); }
  { const p = await open(b, { sub: { cur: 'rub', amount: 750 }, paidUntil: '2027-01-03', cancelFails: true });
    await p.click('.s10pay-sub button'); await p.click('.s10pay-confirm .s10pay-btn--danger'); await wait(600);
    check('a cancel the site did not take: says so, the subscription still shown', /Не получилось отменить подписку/.test(await text(p, '.s10pay-sub .s10pay-status')) && !!(await p.$('.s10pay-sub'))); }

  // 10. coaches have no Premium
  { const p = await open(b, { coach: true });
    const all = await text(p, '.s10pay-pay');
    check('10. coach: «У тренеров нет Premium», no plans, no prices, no disclaimer, a link to the pupils\' payments', (await text(p, 'h1')) === 'У тренеров нет Premium' && !(await p.$('.s10pay-plan')) && !(await p.$('.s10pay-terms')) && !(await p.$('.s10pay-checks')) && (await p.$eval('.s10pay-alt a', (a) => a.getAttribute('href'))) === '/money2' && !/₽|€/.test(all), all);
    check('10. the FAQ says coaches have none', /Есть ли Premium у тренеров\?\s*Нет\./.test(await text(p, '.s10pay-faq__list'))); }
  { const p = await open(b, { club: true });
    check('club: «Premium через клуб», to /clubPayment', (await text(p, 'h1')) === 'Premium через клуб' && (await p.$eval('.s10pay-alt a', (a) => a.getAttribute('href'))) === '/clubPayment'); }
  { const p = await open(b, { prices: { rub: { month: 0, year: 0 }, eur: { month: 0, year: 0 } } });
    check('nothing to pay here (zero prices): to /money2, no 750 made up', (await p.$eval('.s10pay-alt a', (a) => a.getAttribute('href'))) === '/money2' && !(await p.$('.s10pay-plan'))); }
  { const p = await open(b, { prices: { rub: { month: 500, year: 0 }, eur: { month: 6, year: 0 } } });
    check('another price group: 500 ₽ a month, no year', (await text(p, '.s10pay-plan__p')) === '500 ₽' && (await p.$$('.s10pay-plan')).length === 1); }
  { const p = await open(b, { prices: { rub: { month: 750, year: 8000 }, eur: { month: 0, year: 0 } } });
    check('euros not payable: that choice is off', await p.$eval('.s10pay-seg__o:has(input[value=eur]) input', (i) => i.disabled)); }

  // email
  { const p = await open(b, { email: '' }, { cur: 'eur' });
    check('€ without an email in the profile: asks for it', !!(await p.$('#s10pay-email')));
    const u = await pay(p, { mail: 'new@example.com' });
    check('€ without email: saved by /money2?email= first, then Stripe', HITS.includes('/money2?email=new%40example.com') && u && u.pathname === '/money_stripe', HITS.join(' ')); }
  { const p = await open(b, { email: '' });
    await p.click('.s10pay-form button[type=submit]'); await wait(200);
    check('₽ without a valid email: stays, says why', await p.isVisible('#s10pay-email-err') && new URL(p.url()).pathname === '/pay/' && (await p.$eval('#s10pay-email', (i) => i.getAttribute('aria-invalid'))) === 'true'); }
  { const p = await open(b, {}, { cur: 'eur' });
    check('€ with an email in the profile: no field (Stripe takes the profile\'s)', !(await p.$('#s10pay-email'))); }

  // the server
  { const p = await open(b, { notice: true, paidUntil: '2027-02-03' });
    check('a PHP notice before the JSON is skipped', (await text(p, '.s10pay-paid')) === 'Premium оплачен до 3 февраля 2027.'); }
  { O = {}; const p = await open(b, { fail: true });
    check('the status fails: says so, a retry button', /Не получилось загрузить данные оплаты/.test(await text(p, '.s10pay-alt')));
    O.fail = false; await p.click('.s10pay-alt button');
    await p.waitForSelector('.s10pay-form', { timeout: 4000 }).catch(() => {});
    check('retry loads the form', !!(await p.$('.s10pay-form'))); }
  { const ctx = await b.newContext(); await ctx.addCookies([{ name: 'apptoken', value: 't', url: BASE }]);
    const p = await ctx.newPage(); O = { loggedOut: true }; HITS = [];
    await p.route((url) => url.hostname !== 's10.run', (route) => route.abort());
    const nav = p.waitForRequest((r) => r.isNavigationRequest() && r.url().includes('/login'), { timeout: 6000 }).catch(() => null);
    await p.goto(BASE + '/pay/?x=1');
    const r = await nav;
    check('logged out (401): to /login with the full address back', r && new URL(r.url()).searchParams.get('back') === BASE + '/pay/?x=1', r && r.url());
    await ctx.close(); }

  // phone, and the developers' app: unmount and mount again
  { const p = await open(b, { history: HISTORY }, { width: 390, height: 844 });
    const m = await p.evaluate(() => ({ card: document.querySelector('.s10pay-card').getBoundingClientRect().top, list: document.querySelector('.s10pay-checks').getBoundingClientRect().top,
      btn: document.querySelector('.s10pay-form button[type=submit]').getBoundingClientRect().bottom, wide: document.documentElement.scrollWidth - innerWidth }));
    check('phone: the card before the list of what is included, no sideways scroll', m.card < m.list && m.wide <= 0, JSON.stringify(m));
    check('phone: the pay button within the first two screens', m.btn < 844 * 2, m.btn);
    await p.evaluate(() => { const w = window; w.__s10.unmount(); });
    const gone = await p.evaluate(() => !document.querySelector('.s10pay'));
    await p.evaluate(() => { const w = window; w.__s10.mount(); });
    await p.waitForSelector('.s10pay-form', { timeout: 4000 });
    check('unmount leaves nothing, mount again draws one page', gone && (await p.$$('.s10pay')).length === 1);
    check('no errors', !p.errs.length, p.errs.join('; ')); }

  if (LAST && !LAST.isClosed()) await LAST.close();
  await b.close();
  const failed = results.filter((x) => !x).length;
  console.log(`\npay: ${results.length - failed} passed, ${failed} failed`);
  srv.close();
  process.exit(failed ? 1 : 0);
});
