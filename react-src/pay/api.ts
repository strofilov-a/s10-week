// The live source: s10.run, same origin, the session cookie. Every request of the payment page is here.
import { Cur, Source, Status, cancelUrl } from './model';

/** The JSON may follow PHP notices on some servers: read from the first brace. */
function json(text: string): Status {
  const i = text.search(/[{[]/);
  return JSON.parse(i > 0 ? text.slice(i) : text) as Status;
}

export function liveSource(api?: string): Source {
  const base = api || '/apiweb/pay.php';
  const get = (url: string) => fetch(url, { credentials: 'include' });
  return {
    status() {
      return get(base + '?action=status').then((r) => {
        if (r.status === 401) return { ok: false, login: true } as Status;
        if (!r.ok) throw new Error('pay.php ' + r.status);
        return r.text().then(json);
      });
    },
    // the site's own «Отключить» links of /money2 and /money_stripe; the page reads the status again afterwards
    cancel(cur: Cur) {
      return get(cancelUrl(cur)).then(() => undefined);
    },
    // /money_stripe takes the email from the profile, and /money2?email= saves one there (the site's own way)
    saveEmail(email: string) {
      return get('/money2?email=' + encodeURIComponent(email.trim())).then(() => undefined);
    },
    go(url: string) {
      window.location.href = url;
    },
    // the site's login returns only to a full https://s10.run/… address
    login() {
      window.location.href = '/login?back=' + encodeURIComponent(window.location.href);
    },
  };
}
