// The demo of the payment page on GitHub Pages: react-src/pay/App.tsx with a made-up account instead of s10.run.
// Nothing leaves the browser. ?state=free (default) | expired | sub | sub-eur | coach | club | none | nomail | error,
// ?cur=rub|eur. Built by deploy/pay.cjs into pay/app.js; not part of what the developer gets.
import * as React from 'react';
import * as ReactDOM from 'react-dom';
import { App } from '../react-src/pay/App';
import { Cur, HistoryRow, Source, Status } from '../react-src/pay/model';

const Q = new URLSearchParams(location.search);
const state = Q.get('state') || 'free';
if (Q.get('cur') === 'rub' || Q.get('cur') === 'eur') { try { localStorage.setItem('s10pay.cur', Q.get('cur') as string); } catch (e) { /* private */ } }

const history: HistoryRow[] = [
  { at: '2026-11-03 10:12', cur: 'rub', amount: 750, what: 'Premium, подписка, 1 месяц', kind: 'pay' },
  { at: '2026-10-03 09:58', cur: 'rub', amount: 750, what: 'Premium, подписка, 1 месяц', kind: 'pay' },
  { at: '2026-09-21 18:40', cur: 'rub', amount: 0, what: 'Отмена подписки', kind: 'cancel' },
  { at: '2025-09-02 12:05', cur: 'rub', amount: 9000, what: 'Premium, 12 месяцев', kind: 'pay' },
];

let sub: Status['sub'] = state === 'sub' ? { cur: 'rub', amount: 750 } : state === 'sub-eur' ? { cur: 'eur', amount: 9 } : null;

function status(): Status {
  const base: Status = {
    ok: true, today: '2026-12-18', email: state === 'nomail' ? '' : 'athlete@example.com',
    paidUntil: state === 'free' || state === 'nomail' ? null : state === 'expired' ? '2026-10-12' : '2027-01-03',
    prices: { rub: { month: 750, year: 8000 }, eur: { month: 9, year: 90 } },
    sub, history: state === 'free' || state === 'nomail' ? [] : history,
  };
  if (state === 'coach') return { ok: true, coach: true, today: base.today };
  if (state === 'club') return { ...base, club: true };
  if (state === 'none') return { ...base, prices: { rub: { month: 0, year: 0 }, eur: { month: 0, year: 0 } } };
  return base;
}

const bar = document.getElementById('demo-said') as HTMLElement;
const say = (t: string) => { bar.textContent = t; bar.hidden = false; };
const wait = <T,>(v: T) => new Promise<T>((r) => setTimeout(() => r(v), 350));

const demo: Source = {
  status: () => (state === 'error' ? new Promise<Status>((_, no) => setTimeout(() => no(new Error('demo')), 350)) : wait(status())),
  cancel: (cur: Cur) => { sub = null; say('Демо: здесь откроется ' + (cur === 'rub' ? '/money2?paysiterecur=off' : '/money_stripe?en=1&siterecuroff=off') + ', подписка отменена.'); return wait(undefined); },
  saveEmail: (email: string) => { say('Демо: почта ' + email + ' сохранена в профиле.'); return wait(undefined); },
  go: (url: string) => say('Демо: здесь откроется ' + url),
  login: () => say('Демо: здесь откроется вход /login?back=…'),
};

ReactDOM.render(<App source={demo} img="img/" />, document.getElementById('root'));
