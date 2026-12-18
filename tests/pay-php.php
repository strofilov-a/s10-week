<?php
// server/apiweb/pay.php on a real MySQL, run the way the site runs it: a stand-in of the site's web root in a temp
// folder (p/mysqli.php with the MysqliDb shape, p/jwt.php with tokengetid()), the file itself as a separate PHP process.
//
//   MYSQL_PORT=3411 php tests/pay-php.php                       # tables made here with the columns pay.php reads
//   S10_SCHEMA=<the site's schema dump> MYSQL_PORT=3411 php …   # the same on the site's real tables (dump not in git)
//
// The account ids are made up. Nothing reaches the network: the club check reads local files.
$H = getenv('MYSQL_HOST') ?: '127.0.0.1';
$P = (int) (getenv('MYSQL_PORT') ?: 3306);
$U = getenv('MYSQL_USER') ?: 'root';
$W = getenv('MYSQL_PASSWORD') ?: '';
$DB = 's10pay_test';
$FILE = dirname(__DIR__) . '/server/apiweb/pay.php';

$n = 0;
$fails = 0;
function ok($cond, $name, $info = '')
{
    global $n, $fails;
    $n++;
    if (!$cond) {
        $fails++;
    }
    echo ($cond ? 'PASS  ' : 'FAIL  ') . $name . (!$cond && $info !== '' ? '  (' . $info . ')' : '') . "\n";
}

$root = new mysqli($H, $U, $W, '', $P);
$root->query("DROP DATABASE IF EXISTS $DB");
$root->query("CREATE DATABASE $DB CHARACTER SET utf8mb4");
$db = new mysqli($H, $U, $W, $DB, $P);
$db->set_charset('utf8mb4');

$schema = getenv('S10_SCHEMA');
if ($schema) {
    $cmd = sprintf('mysql -h%s -P%d -u%s %s %s < %s 2>&1', escapeshellarg($H), $P, escapeshellarg($U), $W !== '' ? '-p' . escapeshellarg($W) : '', $DB, escapeshellarg($schema));
    exec($cmd, $out, $code);
    ok($code === 0, 'the site schema loads', implode(' ', $out));
} else {
    // only the columns pay.php reads, with the site's types
    $db->query("CREATE TABLE stravauser (id bigint NOT NULL PRIMARY KEY, email varchar(200) DEFAULT NULL, istrainer smallint NOT NULL DEFAULT 0,
      paysite date DEFAULT NULL, paygroup smallint unsigned NOT NULL DEFAULT 1, paysiterecur varchar(100) DEFAULT NULL)");
    $db->query("CREATE TABLE paygroup (id int NOT NULL AUTO_INCREMENT PRIMARY KEY, name varchar(200) NOT NULL, rursite int NOT NULL, eursite int NOT NULL)");
    $db->query("CREATE TABLE billing (stravauser bigint unsigned NOT NULL DEFAULT 0, trainer bigint unsigned NOT NULL DEFAULT 0, ordernumber varchar(36) NOT NULL UNIQUE,
      rur int DEFAULT NULL, payed int NOT NULL DEFAULT 0, payts datetime DEFAULT NULL, txt text, addmonths tinyint DEFAULT NULL, typ varchar(100) DEFAULT NULL, clubid int unsigned DEFAULT NULL)");
    $db->query("CREATE TABLE stripe_order (stravauser bigint unsigned NOT NULL, trainer bigint unsigned NOT NULL, typ tinytext NOT NULL, orderid varchar(200) NOT NULL UNIQUE,
      txt varchar(200) NOT NULL, log varchar(200) NOT NULL, amount decimal(5,2) NOT NULL, created datetime NOT NULL, payment_status tinytext,
      payment_status_ts datetime DEFAULT NULL, subscription_status varchar(100) DEFAULT NULL)");
}
$ins = function ($table, array $row) use ($db) {
    $cols = array_keys($row);
    $sql = 'INSERT INTO ' . $table . ' (`' . implode('`,`', $cols) . '`) VALUES (' . implode(',', array_fill(0, count($cols), '?')) . ')';
    $st = $db->prepare($sql);
    $vals = array_map(function ($v) { return $v === null ? null : (string) $v; }, array_values($row));
    $st->bind_param(str_repeat('s', count($vals)), ...$vals);
    if (!$st->execute()) {
        throw new RuntimeException($st->error);
    }
};
$user = function ($id, array $more = array()) use ($ins, $schema) {
    $row = array_merge(array('id' => $id, 'email' => 'a' . $id . '@example.com', 'istrainer' => 0, 'paysite' => null, 'paygroup' => 1, 'paysiterecur' => null), $more);
    if ($schema) {
        $row += array('firstname' => 'Тест', 'lastname' => 'Тест', 'curtrainer' => 0);
    }
    $ins('stravauser', $row);
};
$db->query("DELETE FROM paygroup");
$ins('paygroup', array('id' => 1, 'name' => 'обычная', 'rursite' => 750, 'eursite' => 9));
$ins('paygroup', array('id' => 2, 'name' => 'другая', 'rursite' => 500, 'eursite' => 6));
$ins('paygroup', array('id' => 3, 'name' => 'бесплатная', 'rursite' => 0, 'eursite' => 0));

$FREE = 9100000001; $SUBR = 9100000002; $SUBE = 9100000003; $COACH = 9100000004; $GRP2 = 9100000005; $OLD = 9100000006; $CLUB = 9100000007; $ZERO = 9100000008;
$user($FREE, array('paysite' => '1970-01-01'));
$user($SUBR, array('paysite' => '2027-01-03', 'paysiterecur' => '8467362812'));
$user($SUBE, array('paysite' => '2027-01-05', 'email' => ''));
$user($COACH, array('istrainer' => 1));
$user($GRP2, array('paygroup' => 2, 'paysite' => '2026-10-12'));
$user($OLD, array('paysite' => '2026-11-20'));
$user($CLUB, array('paysite' => '2027-03-01'));
$user($ZERO, array('paygroup' => 3));

// the rubles log of $OLD: a subscription month, a year, a cancellation, a coach month, an unpaid order, someone else's
$bill = function ($uid, $n, $more) use ($ins) { $ins('billing', array_merge(array('stravauser' => $uid, 'ordernumber' => '20260101000000-' . $uid . '-' . $n), $more)); };
$bill($OLD, 1, array('rur' => 750, 'payed' => 1, 'payts' => '2026-10-20 10:12:00', 'addmonths' => 1, 'txt' => 'Подписка на ежемесячную оплату за использование сайта за 750 рублей'));
$bill($OLD, 2, array('rur' => 9000, 'payed' => 1, 'payts' => '2025-09-02 12:05:00', 'addmonths' => 12, 'txt' => '+12 месяц(ев) использования сайта за 9000 рублей'));
$bill($OLD, 3, array('rur' => 0, 'payed' => 1, 'payts' => '2026-11-01 08:00:00', 'txt' => 'отмена подписки на сайт'));
$bill($OLD, 4, array('rur' => 5000, 'payed' => 1, 'payts' => '2026-09-10 09:00:00', 'addmonths' => 1, 'trainer' => 9100000004, 'txt' => '+1 месяц тренировок за 5000 рублей'));
$bill($OLD, 5, array('rur' => 750, 'payed' => 0, 'payts' => null, 'addmonths' => 1, 'txt' => 'не оплачен'));
$bill($FREE, 6, array('rur' => 750, 'payed' => 1, 'payts' => '2026-10-01 10:00:00', 'addmonths' => 1, 'txt' => 'чужой'));
$so = function ($uid, $id, $more) use ($ins) {
    $ins('stripe_order', array_merge(array('stravauser' => $uid, 'trainer' => 0, 'typ' => 'site', 'orderid' => 'so-' . $id, 'txt' => 'Month payment for s10.run site', 'log' => '', 'amount' => 9, 'created' => '2026-12-03 10:00:00'), $more));
};
$so($SUBE, 1, array('payment_status' => 'paid', 'payment_status_ts' => '2026-12-03 10:01:00', 'subscription_status' => 'active'));
$so($OLD, 2, array('payment_status' => 'paid', 'payment_status_ts' => '2026-08-15 11:00:00'));
$so($OLD, 3, array('payment_status' => 'created'));
$so($OLD, 4, array('typ' => 'site12', 'amount' => 90, 'payment_status' => 'paid', 'payment_status_ts' => '2026-11-10 14:30:00'));

// ---- the stand-in of the site's root ----
$site = sys_get_temp_dir() . '/s10pay-site-' . getmypid();
@mkdir($site . '/p', 0777, true);
@mkdir($site . '/clubs', 0777, true);
file_put_contents($site . '/p/mysqli.php', '<?php
class MysqliDb { protected $host; protected $username; protected $password; protected $db; protected $port;
  public function __construct($a) { foreach ($a as $k => $v) { $this->$k = $v; } } }
$db = new MysqliDb(' . var_export(array('host' => $H, 'username' => $U, 'password' => $W, 'db' => $DB, 'port' => $P), true) . ');
');
file_put_contents($site . '/p/jwt.php', '<?php
$jwt = new stdClass();
function tokengetid() { return (int) getenv("TEST_UID"); }
');
file_put_contents($site . '/clubs/' . $CLUB, json_encode(array('id' => 7, 'clubKey' => 'abc', 'membershipCost' => array('rub' => 1500, 'eur' => 0))));
file_put_contents($site . '/clubs/' . $OLD, json_encode(array('id' => 0)));

$call = function ($uid, $query = 'action=status') use ($FILE, $site) {
    $env = 'S10_SITE=' . escapeshellarg($site) . ' TEST_UID=' . (int) $uid . ' S10_CLUBS_API=' . escapeshellarg($site . '/clubs/');
    $code = 'parse_str(' . var_export($query, true) . ', $_GET); require ' . var_export($FILE, true) . ';';
    $out = shell_exec($env . ' php -d display_errors=stderr -r ' . escapeshellarg($code) . ' 2>&1');
    $j = json_decode((string) $out, true);
    return array($j, (string) $out);
};

list($j, $raw) = $call(0);
ok($j === array('ok' => false, 'login' => true), 'logged out: {ok:false, login:true}', $raw);
list($j, $raw) = $call(9199999999);
ok($j === array('ok' => false, 'login' => true), 'an id with no account: the same', $raw);
list($j, $raw) = $call($FREE, 'action=delete');
ok($j && $j['ok'] === false && $j['error'] === 'unknown action', 'only action=status', $raw);

list($j, $raw) = $call($COACH);
ok($j && $j['coach'] === true && !isset($j['prices']) && !isset($j['history']), 'a coach: coach, no prices, no log', $raw);

list($j, $raw) = $call($FREE);
ok($j && $j['ok'] === true && $j['coach'] === false && $j['club'] === false, 'an athlete: ok, not coach, not club', $raw);
ok($j && $j['paidUntil'] === null, 'paysite 1970-01-01 = never paid', $raw);
ok($j && $j['prices'] === array('rub' => array('month' => 750, 'year' => 8000), 'eur' => array('month' => 9, 'year' => 90)), 'the usual group: 750 ₽ / 9 € a month, the year 8 000 ₽ / 90 €', json_encode($j['prices'] ?? null));
ok($j && $j['sub'] === null, 'no subscription', $raw);
ok($j && $j['email'] === 'a' . $FREE . '@example.com', 'the profile email', $raw);
ok($j && preg_match('/^\d{4}-\d{2}-\d{2}$/', $j['today']), 'today as a date', $raw);
ok($j && count($j['history']) === 1 && $j['history'][0]['what'] === 'Premium, 1 месяц', 'only own payments in the log', json_encode($j['history'] ?? null, JSON_UNESCAPED_UNICODE));

list($j, $raw) = $call($SUBR);
ok($j && $j['sub'] === array('cur' => 'rub', 'amount' => 750) && $j['paidUntil'] === '2027-01-03', 'a ruble subscription (paysiterecur set): sub rub 750, paid until', $raw);

list($j, $raw) = $call($SUBE);
ok($j && $j['sub'] === array('cur' => 'eur', 'amount' => 9) && $j['email'] === '', 'a Stripe subscription (stripe_order active): sub eur 9, no email', $raw);

list($j, $raw) = $call($GRP2);
ok($j && $j['prices'] === array('rub' => array('month' => 500, 'year' => 0), 'eur' => array('month' => 6, 'year' => 0)), 'another price group: its prices, no year offer', $raw);
ok($j && $j['paidUntil'] === '2026-10-12', 'a past paysite as it is', $raw);

list($j, $raw) = $call($ZERO);
ok($j && $j['prices']['rub']['month'] === 0 && $j['prices']['eur']['month'] === 0, 'a free group: month 0 in both', $raw);

list($j, $raw) = $call($CLUB);
ok($j && $j['club'] === true, 'a club with a ruble fee: club', $raw);

list($j, $raw) = $call($OLD);
$h = $j ? $j['history'] : array();
$what = array_map(function ($r) { return substr($r['at'], 0, 10) . ' ' . $r['cur'] . ' ' . $r['amount'] . ' ' . $r['what'] . ' ' . $r['kind']; }, $h);
ok($what === array(
    '2026-11-10 eur 90 Premium, 12 месяцев pay',
    '2026-11-01 rub 0 Отмена подписки cancel',
    '2026-10-20 rub 750 Premium, подписка, 1 месяц pay',
    '2026-09-10 rub 5000 Тренер, 1 месяц pay',
    '2026-08-15 eur 9 Premium, 1 месяц pay',
    '2025-09-02 rub 9000 Premium, 12 месяцев pay',
), 'the log: rubles and euros newest first, the cancellation, the coach month; unpaid orders left out', json_encode($what, JSON_UNESCAPED_UNICODE));
ok($j && $h && $h[0]['at'] === '2026-11-10 14:30', 'the log time to the minute', $raw);

// PHP 7: nothing newer than 7.0 in the file (no ?? = , fn, match, nullsafe, typed properties, named arguments)
$src = file_get_contents($FILE);
ok(!preg_match('/\?\?=|\bfn\s*\(|\bmatch\s*\(|\?->|(public|private|protected)\s+\??[a-z]+\s+\$|\bstr_contains\b|\bstr_starts_with\b|\.\.\.\$/', $src), 'no syntax or functions newer than PHP 7.0');
ok(!preg_match('/\bmb_|\bPDO\b|composer|require.*vendor/', $src), 'only mysqli and json: no mbstring, no PDO, no libraries');

$root->query("DROP DATABASE IF EXISTS $DB");
array_map('unlink', glob($site . '/{p,clubs}/*', GLOB_BRACE));
@rmdir($site . '/p'); @rmdir($site . '/clubs'); @rmdir($site);
echo "\n" . ($n - $fails) . ' of ' . $n . " passed\n";
exit($fails ? 1 : 0);
