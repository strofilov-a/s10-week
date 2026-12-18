// S10 Premium payment page, the root component. Importing it mounts nothing: render <App /> where the router serves
// /pay/ (main.tsx in the demo does ReactDOM.render). Everything is under .s10pay (pay.css); no global styles.
import React, { useEffect, useRef, useState } from 'react';
import './pay.css';
import { liveSource } from './api';
import {
  Cur, DISCLAIMER, FALLBACK, HistoryRow, Kind, OFFER, Period, Source, Status, TELEGRAM,
  fineText, firstCur, kindOf, longDate, money, needsEmail, paidLine, payUrl, saving, shortDate, validEmail,
} from './model';

export interface AppProps {
  /** Where the data comes from and where the buttons lead. Default: s10.run itself (api.ts). */
  source?: Source;
  /** The status endpoint, when the default /apiweb/pay.php lives elsewhere. */
  api?: string;
  /** Where the screenshots (react-src/pay/img/) are served. Default '/pay/img/'. */
  img?: string;
}

const RU_TZ = /^(Europe\/(Moscow|Kaliningrad|Samara|Volgograd|Saratov|Astrakhan|Ulyanovsk|Kirov)|Asia\/(Yekaterinburg|Omsk|Novosibirsk|Krasnoyarsk|Irkutsk|Chita|Yakutsk|Vladivostok|Magadan|Kamchatka|Tomsk|Barnaul|Novokuznetsk|Sakhalin))$/;
function ruBrowser(): boolean {
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { /* old browser */ }
  return /^ru\b/i.test(navigator.language || '') || RU_TZ.test(tz);
}
function stored(): string | null {
  try { return window.localStorage.getItem('s10pay.cur'); } catch (e) { return null; }
}
function store(cur: Cur): void {
  try { window.localStorage.setItem('s10pay.cur', cur); } catch (e) { /* private mode */ }
}

interface Shot { f: string; w: number; h: number; alt: string; cap: string }
const SHOTS: { [k: string]: Shot } = {
  workout: { f: 'workout.webp', w: 800, h: 470, alt: 'Разбор тренировки на S10.run: 6,4 км в темпе 4:34, пульс 173, каденс 164; расстояние в боевых режимах за тренировку, 7 и 30 дней; лучшие отрезки; новый личный рекорд на 1 км', cap: 'Итоги тренировки: километры в боевых режимах, лучшие отрезки, личные рекорды' },
  chart: { f: 'workout-chart.webp', w: 800, h: 470, alt: 'График тренировки на S10.run: темп, тренд темпа, пульс и высота по дистанции', cap: 'Темп, пульс и высота по всей дистанции' },
  laps: { f: 'laps.webp', w: 470, h: 800, alt: 'Быстрые и медленные километры тренировки и таблица кругов интервальной тренировки на S10.run', cap: 'Быстро и медленно, таблица кругов' },
  training: { f: 'training.webp', w: 800, h: 560, alt: 'Приборы формы и загрузки, исполнение плана за 7 и 30 дней, быстрые и медленные километры за неделю на S10.run', cap: 'Форма и загрузка, исполнение плана, быстрые и медленные километры недели' },
  formLoad: { f: 'form-load.webp', w: 556, h: 815, alt: 'График S10.run «Загрузка, форма и баланс» за два месяца', cap: 'Загрузка, форма и баланс: когда добавить, когда отдохнуть' },
  hrCost: { f: 'hr-cost.webp', w: 556, h: 715, alt: 'График S10.run «Зависимость пульсовой стоимости от темпа»: сегодняшняя тренировка красной точкой рядом со средней кривой', cap: 'Пульсовая стоимость: тяжелее ли сегодня, чем обычно на этом темпе' },
  pace: { f: 'pace.webp', w: 556, h: 660, alt: 'График S10.run «Распределение объемов бега по темпу» за 30 дней и для сравнения', cap: 'Сколько километров в неделю на каждом темпе' },
  racePace: { f: 'race-pace.webp', w: 556, h: 690, alt: 'График S10.run «Дистанции в боевом темпе» за 7 дней: 5, 10, 21,1 и 42,2 км', cap: 'Какая часть дистанции старта пробежана в её темпе' },
};

function Figure(props: { shot: Shot; img: string; wide?: boolean }) {
  const s = props.shot;
  return (
    <figure className={'s10pay-shot' + (props.wide ? ' s10pay-shot--wide' : '')}>
      <div className="s10pay-shot__frame">
        <img src={props.img + s.f} width={s.w} height={s.h} alt={s.alt} loading="lazy" decoding="async" />
      </div>
      <figcaption>{s.cap}</figcaption>
    </figure>
  );
}

function History(props: { rows: HistoryRow[] }) {
  if (!props.rows.length) return null;
  return (
    <details className="s10pay-hist">
      <summary>История платежей</summary>
      <table>
        <thead><tr><th>Дата</th><th>Что</th><th>Сумма</th></tr></thead>
        <tbody>
          {props.rows.map((r, i) => (
            <tr key={i} className={r.kind === 'cancel' ? 's10pay-hist__cancel' : undefined}>
              <td>{shortDate(r.at)}</td>
              <td>{r.what}</td>
              <td>{r.kind === 'cancel' || !r.amount ? '—' : money(r.amount, r.cur)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </details>
  );
}

function Disclaimer() {
  return (
    <div className="s10pay-terms">
      <p className="s10pay-terms__h">Как устроена оплата</p>
      {DISCLAIMER.map((t, i) => <p key={i}>{t}</p>)}
    </div>
  );
}

export function App(props: AppProps) {
  const src = useRef<Source>(props.source || liveSource(props.api));
  const img = props.img || '/pay/img/';
  const alive = useRef(true);
  const mailRef = useRef<HTMLInputElement>(null);

  const [st, setSt] = useState<Status | null>(null);
  const [failed, setFailed] = useState(false);
  const [cur, setCur] = useState<Cur>('rub');
  const [period, setPeriod] = useState<Period>('month');
  const [email, setEmail] = useState('');
  const [mailErr, setMailErr] = useState(false);
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('');
  const [err, setErr] = useState('');

  const take = (s: Status, first: boolean) => {
    if (!alive.current) return;
    if (s.login) { src.current.login(); return; }
    if (!s.ok) throw new Error('status not ok');
    setSt(s);
    if (first) {
      const prices = s.prices || FALLBACK;
      setCur(s.sub ? s.sub.cur : firstCur(prices, stored(), ruBrowser()));
      setEmail(s.email || '');
    }
  };
  const load = () => {
    setFailed(false);
    return src.current.status().then((s) => take(s, true)).catch(() => { if (alive.current) setFailed(true); });
  };
  useEffect(() => {
    alive.current = true;
    load();
    const back = (e: PageTransitionEvent) => { if (e.persisted && alive.current) setBusy(false); };
    window.addEventListener('pageshow', back);
    return () => { alive.current = false; window.removeEventListener('pageshow', back); };
  }, []);

  const kind: Kind | null = st ? kindOf(st) : null;
  const prices = (st && st.prices) || FALLBACK;
  const p = prices[cur];
  const yearOk = p.year > 0;
  const per: Period = yearOk ? period : 'month';
  const askMail = !!st && needsEmail(cur, st.email || '');
  const until = st && st.paidUntil && st.today && st.paidUntil >= st.today ? st.paidUntil : '';

  const pickCur = (c: Cur) => {
    setCur(c);
    store(c);
    setMailErr(false);
    setErr('');
  };

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!st || busy) return;
    if (askMail && !validEmail(email)) {
      setMailErr(true);
      if (mailRef.current) mailRef.current.focus();
      return;
    }
    const url = payUrl(cur, per, email);
    setErr('');
    setBusy(true);
    if (cur === 'eur' && !st.email) {
      src.current.saveEmail(email).then(() => src.current.go(url)).catch(() => {
        if (!alive.current) return;
        setBusy(false);
        setErr('Не получилось сохранить почту. Попробуйте ещё раз.');
      });
    } else {
      src.current.go(url);
    }
    // the bank's page replaces this one; if the person comes back (Back, or the page kept in memory), the button works again
    window.setTimeout(() => { if (alive.current) setBusy(false); }, 4000);
  };

  const cancel = () => {
    if (!st || !st.sub || busy) return;
    const c = st.sub.cur;
    setBusy(true);
    setErr('');
    src.current.cancel(c).then(() => src.current.status()).then((s) => {
      if (!alive.current) return;
      setBusy(false);
      setAsk(false);
      take(s, false);
      if (s.sub) {
        setErr('Не получилось отменить подписку. Попробуйте ещё раз или напишите нам в Telegram.');
      } else {
        setCur(c);
        const u = s.paidUntil && s.today && s.paidUntil >= s.today ? s.paidUntil : '';
        setNote('Подписка отменена, списаний больше не будет.' + (u ? ' Premium действует до ' + longDate(u) + '.' : ''));
      }
    }).catch(() => {
      if (!alive.current) return;
      setBusy(false);
      setErr('Не получилось отменить подписку. Попробуйте ещё раз или напишите нам в Telegram.');
    });
  };

  const head = kind === 'coach' ? 'У тренеров нет Premium' : kind === 'club' ? 'Premium через клуб' : 'S10 Premium';
  const fine = fineText(cur, per, p);
  const save = saving(cur, p);

  let card: React.ReactNode;
  if (failed) {
    card = (
      <div className="s10pay-alt" role="alert">
        <p>Не получилось загрузить данные оплаты.</p>
        <button type="button" className="s10pay-btn" onClick={() => { load(); }}>Попробовать ещё раз</button>
      </div>
    );
  } else if (!st || !kind) {
    card = <div className="s10pay-wait" aria-busy="true">Загружаем данные оплаты…</div>;
  } else if (kind === 'coach') {
    card = (
      <div className="s10pay-alt">
        <p>Premium — подписка спортсмена. Тренерский аккаунт не оплачивает Premium и не получает его.</p>
        <p className="s10pay-muted">Оплаты ваших учеников видны на странице «Платежи».</p>
        <a className="s10pay-btn" href="/money2">Платежи учеников</a>
      </div>
    );
  } else if (kind === 'club') {
    card = (
      <div className="s10pay-alt">
        <p>Ваш Premium оплачивается через клуб: цена и срок для участников на странице клуба.</p>
        <a className="s10pay-btn" href="/clubPayment">Оплатить через клуб</a>
      </div>
    );
  } else if (kind === 'none') {
    card = (
      <div className="s10pay-alt">
        <p>Для вашего аккаунта оплата открывается на странице S10.</p>
        <a className="s10pay-btn" href="/money2">Перейти к оплате</a>
      </div>
    );
  } else if (kind === 'sub' && st.sub) {
    const sc = st.sub.cur;
    card = (
      <div className="s10pay-sub">
        <p className="s10pay-sub__h">Подписка оформлена</p>
        <p>
          {money(st.sub.amount || prices[sc].month, sc)} в месяц, {sc === 'rub' ? 'через Т-Банк' : 'через Stripe'}.
          {until ? ' Premium оплачен до ' + longDate(until) + '.' : ''} Пока подписка действует, оплата списывается раз в месяц.
        </p>
        {!ask ? (
          <button type="button" className="s10pay-btn s10pay-btn--ghost" onClick={() => { setAsk(true); setErr(''); }}>Отменить подписку</button>
        ) : (
          <div className="s10pay-confirm" role="group" aria-label="Отмена подписки">
            <p>Отменить подписку? Списаний больше не будет.{until ? ' Premium останется до ' + longDate(until) + '.' : ''}</p>
            <div className="s10pay-row">
              <button type="button" className="s10pay-btn s10pay-btn--danger" onClick={cancel} disabled={busy}>{busy ? 'Отменяем…' : 'Отменить подписку'}</button>
              <button type="button" className="s10pay-btn s10pay-btn--ghost" onClick={() => setAsk(false)} disabled={busy}>Оставить</button>
            </div>
          </div>
        )}
        <p className="s10pay-status" role="status">{err}</p>
      </div>
    );
  } else {
    card = (
      <form className="s10pay-form" onSubmit={submit} noValidate>
        {note ? <p className="s10pay-note" role="status">{note}</p> : null}
        <fieldset className="s10pay-seg">
          <legend className="s10pay-sr">Валюта</legend>
          {(['rub', 'eur'] as Cur[]).map((c) => (
            <label key={c} className={'s10pay-seg__o' + (cur === c ? ' is-on' : '')}>
              <input type="radio" name="s10pay-cur" value={c} checked={cur === c} disabled={!prices[c].month} onChange={() => pickCur(c)} />
              <span>{c === 'rub' ? 'Рубли · Т-Банк' : 'Евро · Stripe'}</span>
            </label>
          ))}
        </fieldset>
        <fieldset className="s10pay-plans">
          <legend className="s10pay-sr">Срок</legend>
          <label className={'s10pay-plan' + (per === 'month' ? ' is-on' : '')}>
            <input type="radio" name="s10pay-period" value="month" checked={per === 'month'} onChange={() => setPeriod('month')} />
            <span className="s10pay-plan__t">Месяц</span>
            <span className="s10pay-plan__p">{money(p.month, cur)}</span>
            <span className="s10pay-plan__s">Подписка, отменить можно в любой момент</span>
          </label>
          {yearOk ? (
            <label className={'s10pay-plan' + (per === 'year' ? ' is-on' : '')}>
              <input type="radio" name="s10pay-period" value="year" checked={per === 'year'} onChange={() => setPeriod('year')} />
              <span className="s10pay-plan__t">Год</span>
              <span className="s10pay-plan__p">{money(p.year, cur)}</span>
              <span className="s10pay-plan__s">Один платёж{save ? ', ' + save : ''}</span>
            </label>
          ) : null}
        </fieldset>
        {askMail ? (
          <div className="s10pay-field">
            <label htmlFor="s10pay-email">{cur === 'rub' ? 'Почта для чека Т-Банка' : 'Почта для Stripe, сохраним её в профиле'}</label>
            <input
              id="s10pay-email" ref={mailRef} type="email" autoComplete="email" inputMode="email" placeholder="you@example.com"
              value={email} aria-invalid={mailErr ? true : undefined} aria-describedby="s10pay-email-err"
              onChange={(e) => { setEmail(e.target.value); setMailErr(false); }}
            />
            <p className="s10pay-field__err" id="s10pay-email-err" hidden={!mailErr}>Нужна почта: без неё {cur === 'rub' ? 'Т-Банк' : 'Stripe'} не примет платёж</p>
          </div>
        ) : null}
        <div className="s10pay-sum"><span>К оплате сейчас</span><b>{money(per === 'year' ? p.year : p.month, cur)}</b></div>
        <button type="submit" className="s10pay-btn s10pay-btn--primary" disabled={busy}>{per === 'year' ? 'Оплатить год' : 'Оформить подписку'}</button>
        <p className="s10pay-status" role="status">{err || (busy ? 'Открываем страницу оплаты…' : '')}</p>
        <p className="s10pay-fine">
          {fine.text}{fine.offer ? <> <a href={OFFER} target="_blank" rel="noopener">соглашению</a> с Т-Банком.</> : null}
        </p>
      </form>
    );
  }

  const m = prices.rub.month, me = prices.eur.month;
  return (
    <div className="s10pay">
      <section className="s10pay-pay" id="s10pay-pay" aria-labelledby="s10pay-h">
        <div className="s10pay-wrap s10pay-pay__grid">
          <div className="s10pay-pay__info">
            <h1 id="s10pay-h">{head}</h1>
            <p className="s10pay-paid">{st ? paidLine(st) : ' '}</p>
            {kind !== 'coach' ? (
              <ul className="s10pay-checks">
                <li>Разбор каждой тренировки: круги, темп, пульс, боевые режимы, рекорды</li>
                <li>Графики формы, загрузки и пульсовой стоимости</li>
                <li>Telegram-бот: разбор тренировки, напоминания и задачи</li>
                <li>Отчёты и комментарии тренера в одном месте</li>
                <li>Более 100 подкастов на беговые темы</li>
                <li>Приложения для iOS и Android</li>
              </ul>
            ) : null}
          </div>
          <div className="s10pay-pay__card">
            <div className="s10pay-card">{card}</div>
            {kind !== 'coach' ? <Disclaimer /> : null}
            {st && st.history ? <History rows={st.history} /> : null}
          </div>
        </div>
      </section>

      <section className="s10pay-sec s10pay-sec--intro" aria-labelledby="s10pay-about">
        <div className="s10pay-wrap">
          <h2 id="s10pay-about">S10 Premium для бегунов с целью</h2>
          <p className="s10pay-lead">Каждая тренировка разобрана по кругам и сверена с заданием. Форма и загрузка на графиках.</p>
          <p className="s10pay-muted s10pay-real">Ниже экраны S10.run как есть, на настоящих тренировках.</p>
        </div>
      </section>

      <section className="s10pay-sec" aria-labelledby="s10pay-workout">
        <div className="s10pay-wrap">
          <h2 id="s10pay-workout">Каждая тренировка разобрана</h2>
          <p className="s10pay-text">Трек приходит с часов. S10 считает темп, пульс и каденс, километры в боевых режимах, лучшие отрезки и личные рекорды, делит тренировку на быстрое и медленное и показывает круги рядом с заданием.</p>
          <div className="s10pay-shots">
            <Figure shot={SHOTS.workout} img={img} wide />
            <Figure shot={SHOTS.chart} img={img} wide />
            <Figure shot={SHOTS.laps} img={img} />
            <Figure shot={SHOTS.racePace} img={img} />
          </div>
        </div>
      </section>

      <section className="s10pay-sec s10pay-sec--tint" aria-labelledby="s10pay-charts">
        <div className="s10pay-wrap">
          <h2 id="s10pay-charts">Форма и загрузка на графиках</h2>
          <p className="s10pay-text">Видно, растёт ли форма, когда добавить объём и когда отдохнуть перед стартом.</p>
          <div className="s10pay-shots">
            <Figure shot={SHOTS.training} img={img} wide />
            <Figure shot={SHOTS.formLoad} img={img} />
            <Figure shot={SHOTS.hrCost} img={img} />
            <Figure shot={SHOTS.pace} img={img} />
          </div>
        </div>
      </section>

      <section className="s10pay-sec s10pay-founder" aria-labelledby="s10pay-founder">
        <div className="s10pay-wrap">
          <h2 className="s10pay-sr" id="s10pay-founder">Зачем разбирать каждую пробежку</h2>
          <figure className="s10pay-quote">
            <blockquote>Когда вы регулярно тратите на что-то час-полтора в день, имеет смысл делать это осознанно. Именно так добиваются результатов.</blockquote>
            <figcaption>Юрий Строфилов, основатель S10.run</figcaption>
          </figure>
          <dl className="s10pay-stats">
            <div><dt>атлетов на S10.run</dt><dd>33 000+</dd></div>
            <div><dt>тренеров на S10.run</dt><dd>410</dd></div>
            <div><dt>подкастов о беге в Premium</dt><dd>100+</dd></div>
          </dl>
        </div>
      </section>

      <section className="s10pay-sec" aria-labelledby="s10pay-faq">
        <div className="s10pay-wrap s10pay-faq">
          <div>
            <h2 id="s10pay-faq">Вопросы</h2>
            <p className="s10pay-muted">Не нашли ответ? <a href={TELEGRAM}>Напишите нам в Telegram</a>.</p>
          </div>
          <div className="s10pay-faq__list">
            <div><h3>Сколько стоит Premium?</h3><p>{money(m, 'rub')} или {money(me, 'eur')} в месяц по подписке.{prices.rub.year || prices.eur.year ? ' Год одним платежом: ' + [prices.rub.year ? money(prices.rub.year, 'rub') : '', prices.eur.year ? money(prices.eur.year, 'eur') : ''].filter(Boolean).join(' или ') + ', дешевле, чем 12 месяцев подписки.' : ''}</p></div>
            <div><h3>Как работает подписка?</h3><p>Подписка списывает плату раз в месяц, пока вы её не отмените. Отменить можно на этой странице кнопкой «Отменить подписку»: списаний больше не будет, Premium останется до конца оплаченного срока. За год платите один раз, без автоматических списаний.</p></div>
            <div><h3>Чем отличаются рубли и евро?</h3><p>Только банком. Рубли принимает Т-Банк, евро принимает Stripe, доступ одинаковый.</p></div>
            <div><h3>Где вводятся данные карты?</h3><p>На странице Т-Банка или Stripe. Эта страница данные карты не спрашивает.</p></div>
            <div><h3>Что будет, если не оплатить вовремя?</h3>{DISCLAIMER.map((t, i) => <p key={i}>{t}</p>)}</div>
            <div><h3>Можно ли вернуть деньги?</h3><p>Нет, деньги за Premium не возвращаются.</p></div>
            <div><h3>Есть ли Premium у тренеров?</h3><p>Нет. Premium — подписка спортсмена, у тренерского аккаунта его нет.</p></div>
          </div>
        </div>
      </section>

      <footer className="s10pay-foot">
        <div className="s10pay-wrap s10pay-foot__in">
          {kind === 'form' || kind === 'sub' ? <a className="s10pay-btn s10pay-btn--primary" href="#s10pay-pay">{kind === 'sub' ? 'К подписке' : 'Оформить Premium'}</a> : <span />}
          <ul>
            <li><a href="/">Вернуться в S10</a></li>
            <li><a href="/about">Условия использования</a></li>
            <li><a href={OFFER} target="_blank" rel="noopener">Соглашение о списаниях</a></li>
            <li><a href={TELEGRAM}>Вопросы в Telegram</a></li>
          </ul>
        </div>
      </footer>
    </div>
  );
}

export default App;
