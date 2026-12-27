<?php
// S10 Premium payment page (pay/index.html: the payment log): GET /apiweb/pay.php?action=status → one JSON with everything the page
// shows. PHP 7.0 or newer and MySQL 8, built-in mysqli and json only, no libraries.
//
// Put this file into <site root>/apiweb/. The database connection and the logged-in user come from the site itself:
// p/mysqli.php (its MysqliDb settings) and p/jwt.php (tokengetid(), the same apptoken cookie every /apiweb/*.php reads).
// Read-only: it writes nothing. Payments and cancellations go through the site's own /money2 and /money_stripe.
//
// Answer (200):
//   {"ok":true,"coach":false,"club":false,"email":"…","today":"2026-12-18","paidUntil":"2027-01-03"|null,
//    "prices":{"rub":{"month":750,"year":8000},"eur":{"month":9,"year":90}},
//    "sub":{"cur":"rub","amount":750}|null,
//    "history":[{"at":"2026-11-03 10:12","cur":"rub","amount":750,"what":"Premium, подписка, 1 месяц","kind":"pay"},…]}
//   a coach: {"ok":true,"coach":true,"today":…}; not logged in: 401 {"ok":false,"login":true}.

// The year: one payment for 12 months, 10 % off, round figures (owner, 18.12.2026). Offered only to accounts whose
// month costs PAY_YEAR_FOR (the usual price group); the site charges these sums (see the package brief).
define('PAY_YEAR_RUB', 8000);
define('PAY_YEAR_EUR', 90);
define('PAY_YEAR_FOR_RUB', 750);
define('PAY_YEAR_FOR_EUR', 9);
define('PAY_HISTORY', 60);

date_default_timezone_set('Europe/Moscow');
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

function pay_out($code, $data)
{
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function pay_root()
{
    $env = getenv('S10_SITE');
    return $env ? rtrim($env, '/') : dirname(__DIR__);
}

/** The logged-in user: the site's own tokengetid() from p/jwt.php. */
function pay_user()
{
    if (!function_exists('tokengetid')) {
        $jwt = call_user_func(function ($file) {
            require_once $file;
            return isset($jwt) ? $jwt : null;
        }, pay_root() . '/p/jwt.php');
        if ($jwt && !isset($GLOBALS['jwt'])) {
            $GLOBALS['jwt'] = $jwt;
        }
    }
    return function_exists('tokengetid') ? (int) tokengetid() : 0;
}

/** A mysqli connection with the settings of the site's own MysqliDb ($db in p/mysqli.php, which connects lazily). */
function pay_db()
{
    $m = isset($GLOBALS['db']) && is_a($GLOBALS['db'], 'MysqliDb') ? $GLOBALS['db'] : null;
    if (!$m) {
        $m = call_user_func(function ($file) {
            require $file;
            return isset($db) ? $db : null;
        }, pay_root() . '/p/mysqli.php');
    }
    if (!is_a($m, 'MysqliDb')) {
        throw new RuntimeException('p/mysqli.php gave no MysqliDb $db');
    }
    $get = function ($name) use ($m) {
        $p = new ReflectionProperty($m, $name);
        if (PHP_VERSION_ID < 80100) {
            $p->setAccessible(true);   // needed before PHP 8.1
        }
        return $p->getValue($m);
    };
    $host = (string) $get('host');
    $port = (int) $get('port');
    $socket = null;
    if ($host !== '' && $host[0] === '/') {
        $socket = $host;
        $host = 'localhost';
    }
    mysqli_report(MYSQLI_REPORT_ERROR | MYSQLI_REPORT_STRICT);
    $c = new mysqli($host, (string) $get('username'), (string) $get('password'), (string) $get('db'), $port ? $port : 3306, $socket);
    $c->set_charset('utf8mb4');
    return $c;
}

/** Rows of a prepared query; every parameter is bound as a string (MySQL converts). */
function pay_rows($c, $sql, $params)
{
    $st = $c->prepare($sql);
    if ($params) {
        $refs = array(str_repeat('s', count($params)));
        foreach ($params as $k => $v) {
            $params[$k] = (string) $v;
            $refs[] = &$params[$k];
        }
        call_user_func_array(array($st, 'bind_param'), $refs);
    }
    $st->execute();
    $meta = $st->result_metadata();
    $out = array();
    if (!$meta) {
        return $out;
    }
    $row = array();
    $bind = array();
    foreach ($meta->fetch_fields() as $f) {
        $row[$f->name] = null;
        $bind[] = &$row[$f->name];
    }
    call_user_func_array(array($st, 'bind_result'), $bind);
    while ($st->fetch()) {
        $copy = array();
        foreach ($row as $k => $v) {
            $copy[$k] = $v;
        }
        $out[] = $copy;
    }
    $st->close();
    return $out;
}

function pay_one($c, $sql, $params)
{
    $r = pay_rows($c, $sql, $params);
    return $r ? $r[0] : null;
}

/** The same question /money2 and /money_stripe ask: does a club pay this athlete's Premium in rubles? */
function pay_club($uid)
{
    $ctx = stream_context_create(array('http' => array('timeout' => 3), 'https' => array('timeout' => 3)));
    $api = getenv('S10_CLUBS_API') ? getenv('S10_CLUBS_API') : 'https://challenges.s10.run/api/clubs/get?id=';
    $txt = @file_get_contents($api . (int) $uid, false, $ctx);
    $a = $txt ? json_decode($txt, true) : null;
    return is_array($a) && !empty($a['clubKey']) && isset($a['membershipCost']['rub']) && $a['membershipCost']['rub'] > 0;
}

function pay_months($n)
{
    $n = (int) $n;
    if ($n === 1) {
        return '1 месяц';
    }
    if ($n >= 2 && $n <= 4) {
        return $n . ' месяца';
    }
    return $n . ' месяцев';
}

/** What a billing row (rubles) was, in a few words. */
function pay_rub_what($r)
{
    $txt = (string) $r['txt'];   // the site writes these texts itself: «отмена подписки на сайт», «Подписка на ежемесячную оплату…»
    if ((int) $r['rur'] <= 0) {
        if (strpos($txt, 'отмена') === 0) {
            if (strpos($txt, 'тренер') !== false) {
                return array('cancel', 'Отмена подписки на тренера');
            }
            if (strpos($txt, 'клуб') !== false && strpos($txt, 'сайт') === false) {
                return array('cancel', 'Отмена подписки на клуб');
            }
            return array('cancel', 'Отмена подписки');
        }
        return null;
    }
    $m = (int) $r['addmonths'];
    if ((int) $r['trainer'] > 0) {
        return array('pay', 'Тренер, ' . pay_months($m > 0 ? $m : 1));
    }
    if (!empty($r['clubid']) || $r['typ'] === 'club') {
        return array('pay', 'Клуб');
    }
    if (strpos($txt, 'одписк') !== false) {
        return array('pay', 'Premium, подписка, 1 месяц');
    }
    return array('pay', 'Premium, ' . pay_months($m > 0 ? $m : 1));
}

/** What a paid Stripe order (euros) was. */
function pay_eur_what($r)
{
    switch ((string) $r['typ']) {
        case 'site':
            return 'Premium, 1 месяц';
        case 'site12':
            return 'Premium, 12 месяцев';
        case 'site+trainer':
            return 'Premium и тренер, 1 месяц';
        case 'trainer':
            return 'Тренер, 1 месяц';
        case 'club':
            return 'Клуб';
    }
    return 'Платёж';
}

function pay_status($c, $uid)
{
    $today = date('Y-m-d');
    $u = pay_one($c, 'SELECT id, istrainer, email, paysite, paysiterecur, paygroup FROM stravauser WHERE id = ?', array($uid));
    if (!$u) {
        pay_out(401, array('ok' => false, 'login' => true));
    }
    if ((int) $u['istrainer']) {
        return array('ok' => true, 'coach' => true, 'today' => $today);
    }
    $g = pay_one($c, 'SELECT rursite, eursite FROM paygroup WHERE id = ?', array($u['paygroup']));
    $rub = $g ? (int) $g['rursite'] : 0;
    $eur = $g ? (float) $g['eursite'] : 0;

    $sub = null;
    if (trim((string) $u['paysiterecur']) !== '') {
        $sub = array('cur' => 'rub', 'amount' => $rub);
    } else {
        $s = pay_one($c, "SELECT amount FROM stripe_order WHERE stravauser = ? AND typ = 'site' AND subscription_status = 'active' ORDER BY created DESC LIMIT 1", array($uid));
        if ($s) {
            $sub = array('cur' => 'eur', 'amount' => (float) $s['amount'] > 0 ? (float) $s['amount'] : $eur);
        }
    }

    $history = array();
    $rows = pay_rows($c, 'SELECT payts, rur, txt, addmonths, trainer, typ, clubid FROM billing WHERE stravauser = ? AND payed = 1 AND payts IS NOT NULL ORDER BY payts DESC LIMIT ' . PAY_HISTORY, array($uid));
    foreach ($rows as $r) {
        $w = pay_rub_what($r);
        if ($w) {
            $history[] = array('at' => substr((string) $r['payts'], 0, 16), 'cur' => 'rub', 'amount' => max(0, (int) $r['rur']), 'what' => $w[1], 'kind' => $w[0]);
        }
    }
    $rows = pay_rows($c, "SELECT COALESCE(payment_status_ts, created) AS at, amount, typ FROM stripe_order WHERE stravauser = ? AND payment_status = 'paid' ORDER BY at DESC LIMIT " . PAY_HISTORY, array($uid));
    foreach ($rows as $r) {
        $history[] = array('at' => substr((string) $r['at'], 0, 16), 'cur' => 'eur', 'amount' => (float) $r['amount'], 'what' => pay_eur_what($r), 'kind' => 'pay');
    }
    usort($history, function ($a, $b) {
        return strcmp($b['at'], $a['at']);
    });
    $history = array_slice($history, 0, PAY_HISTORY);

    $paid = (string) $u['paysite'];
    return array(
        'ok' => true,
        'coach' => false,
        'club' => pay_club($uid),
        'email' => (string) $u['email'],
        'today' => $today,
        'paidUntil' => $paid !== '' && $paid !== '1970-01-01' && $paid !== '0000-00-00' ? substr($paid, 0, 10) : null,
        'prices' => array(
            'rub' => array('month' => $rub, 'year' => $rub === PAY_YEAR_FOR_RUB ? PAY_YEAR_RUB : 0),
            'eur' => array('month' => $eur, 'year' => abs($eur - PAY_YEAR_FOR_EUR) < 0.001 ? PAY_YEAR_EUR : 0),
        ),
        'sub' => $sub,
        'history' => $history,
    );
}

if (!defined('PAY_NO_RUN')) {
    $action = isset($_GET['action']) ? (string) $_GET['action'] : 'status';
    if ($action !== 'status') {
        pay_out(400, array('ok' => false, 'error' => 'unknown action'));
    }
    try {
        $uid = pay_user();
        if ($uid <= 0) {
            pay_out(401, array('ok' => false, 'login' => true));
        }
        pay_out(200, pay_status(pay_db(), $uid));
    } catch (Throwable $e) {
        error_log('apiweb/pay.php: ' . $e->getMessage());
        pay_out(500, array('ok' => false, 'error' => 'server'));
    }
}
