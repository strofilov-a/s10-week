// The S10 Premium payment page: data, texts and addresses, no React. App.tsx draws what this decides.
//
// Everything the page knows comes from one read, GET /apiweb/pay.php?action=status (server/apiweb/pay.php, PHP 7):
// the account, the prices, the paid-until date, the subscription and the payment log. Payments and cancellations go
// through the site's own pages, /money2 (rubles, Т-Банк) and /money_stripe (euros, Stripe), as their own buttons do.

export type Cur = 'rub' | 'eur';
export type Period = 'month' | 'year';

export interface Price {
  month: number; // 0 = this currency cannot be paid by this account
  year: number;  // 0 = no year offer (only for accounts that pay 750 ₽ / 9 € a month)
}

export interface HistoryRow {
  at: string;          // 'YYYY-MM-DD HH:MM', Moscow time
  cur: Cur;
  amount: number;      // 0 for a cancellation
  what: string;        // 'Premium, 1 месяц', 'Отмена подписки', …
  kind: 'pay' | 'cancel';
}

export interface Status {
  ok: boolean;
  login?: boolean;                 // not logged in
  coach?: boolean;                 // a coach account: no Premium
  club?: boolean;                  // Premium is paid through a club
  email?: string;
  today?: string;                  // 'YYYY-MM-DD', Moscow
  paidUntil?: string | null;       // 'YYYY-MM-DD'
  prices?: { rub: Price; eur: Price };
  sub?: { cur: Cur; amount: number } | null;   // an active monthly subscription
  history?: HistoryRow[];
}

/** Where the page gets its data and where its buttons lead. Live: api.ts; the checks and the demo bring their own. */
export interface Source {
  status(): Promise<Status>;
  cancel(cur: Cur): Promise<void>;
  saveEmail(email: string): Promise<void>;
  go(url: string): void;
  login(): void;
}

export type Kind = 'coach' | 'club' | 'sub' | 'form' | 'none';

export const TELEGRAM = 'https://t.me/lost_manual';
export const OFFER = 'https://strofilov-a.github.io/tilda/85144/offer_tinkoff';
export const FALLBACK: { rub: Price; eur: Price } = { rub: { month: 750, year: 8000 }, eur: { month: 9, year: 90 } };

const MON = ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'];
const NBSP = ' ';

/** 8000 → «8 000», 9.5 → «9,50». */
export function num(v: number): string {
  const whole = Math.floor(v) === v;
  const s = whole ? String(v) : v.toFixed(2);
  const parts = s.split('.');
  const int = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, NBSP);
  return parts.length > 1 ? int + ',' + parts[1] : int;
}

export function money(v: number, cur: Cur): string {
  return num(v) + NBSP + (cur === 'rub' ? '₽' : '€');
}

/** '2027-02-03' → «3 февраля 2027». */
export function longDate(iso: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!m) return iso;
  return Number(m[3]) + ' ' + MON[Number(m[2]) - 1] + ' ' + m[1];
}

/** '2027-02-03 10:51' → «03.02.2027». */
export function shortDate(at: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(at);
  return m ? m[3] + '.' + m[2] + '.' + m[1] : at;
}

export function kindOf(s: Status): Kind {
  if (s.coach) return 'coach';
  if (s.club) return 'club';
  if (s.sub) return 'sub';
  const p = s.prices;
  if (!p || (!p.rub.month && !p.eur.month)) return 'none';
  return 'form';
}

export function paidLine(s: Status): string {
  if (s.coach) return 'Premium оформляют спортсмены. У тренерского аккаунта его нет.';
  const until = s.paidUntil;
  if (until && s.today && until >= s.today) return 'Premium оплачен до ' + longDate(until) + '.';
  if (until) return 'Premium закончился ' + longDate(until) + '.';
  return 'Premium не оплачен.';
}

/** The currency the form opens with: one the account can pay, the one chosen before, else by the browser's language. */
export function firstCur(p: { rub: Price; eur: Price }, stored: string | null, ruBrowser: boolean): Cur {
  const can = (c: Cur) => p[c].month > 0;
  if ((stored === 'rub' || stored === 'eur') && can(stored)) return stored;
  const want: Cur = ruBrowser ? 'rub' : 'eur';
  if (can(want)) return want;
  return want === 'rub' ? 'eur' : 'rub';
}

/** Т-Банк needs an email for the receipt; Stripe takes the profile's, so only an empty profile is asked. */
export function needsEmail(cur: Cur, profileEmail: string): boolean {
  return cur === 'rub' || !profileEmail;
}

export function validEmail(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

/**
 * The address «Оформить подписку» / «Оплатить год» opens.
 * Month = a subscription: /money2 with recur=1 (Т-Банк keeps the card, the site charges it monthly),
 * /money_stripe with siterecur=1 (Stripe's own form on that page). Year = one payment for 12 months, no renewal:
 * /money2 with paymonth12=1 (the site charges 8 000 ₽ after the developer's one-line change), /money_stripe with
 * paysite12=1 (new on the site, see the package brief). en=1 keeps Russian users on /money_stripe.
 */
export function payUrl(cur: Cur, period: Period, email: string): string {
  if (cur === 'rub') {
    return '/money2?paysite=1&' + (period === 'year' ? 'paymonth12=1' : 'recur=1') + '&email=' + encodeURIComponent(email.trim());
  }
  return '/money_stripe?en=1&' + (period === 'year' ? 'paysite12=1' : 'siterecur=1');
}

/** The site's own «Отключить» links of /money2 and /money_stripe. */
export function cancelUrl(cur: Cur): string {
  return cur === 'rub' ? '/money2?paysiterecur=off' : '/money_stripe?en=1&siterecuroff=off';
}

/** The small print under the button: what this choice does, in this currency. */
export function fineText(cur: Cur, period: Period, p: Price): { text: string; offer: boolean } {
  const noRefund = 'Деньги за Premium не возвращаются.';
  if (period === 'year') {
    return { text: 'Один платёж за 12 месяцев, без автоматических списаний. ' + noRefund, offer: false };
  }
  if (cur === 'rub') {
    return { text: 'Подписка списывает ' + money(p.month, 'rub') + ' раз в месяц, пока вы её не отмените. ' + noRefund + ' Подписка в рублях идёт по', offer: true };
  }
  return { text: 'Подписка списывает ' + money(p.month, 'eur') + ' раз в месяц через Stripe, пока вы её не отмените. Данные карты хранит Stripe, S10.run их не видит. ' + noRefund, offer: false };
}

/** «экономия 1 000 ₽» against 12 months of subscription; '' when the year is not cheaper. */
export function saving(cur: Cur, p: Price): string {
  const d = p.month * 12 - p.year;
  return d > 0 ? 'экономия ' + money(d, cur) : '';
}

export const DISCLAIMER = [
  'Если перерыв в оплате меньше месяца, следующая оплата передвигает срок оплаты на месяц вперёд от предыдущей даты оплаты.',
  'Если оплата задержана больше чем на месяц, расширенный датасет пользователя удаляется и остаются данные непремиум-пользователя. Например, сырые данные треков удаляются, остаётся только сводка: общий километраж, общее время, средний темп и средний пульс.',
];
