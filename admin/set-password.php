<?php
/**
 * Change the admin password.
 * Writes the new hash into admin/config.php and admin/auth.js.
 * The plain password is never stored anywhere.
 */
$cfgPath  = __DIR__ . '/config.php';
$authPath = __DIR__ . '/auth.js';
$cfg = require $cfgPath;
$msg = '';
$ok = false;

function check_pass($pass, $cfg) {
    $h = bin2hex(hash_pbkdf2('sha256', $pass, hex2bin($cfg['password_salt']), (int) $cfg['password_iterations'], 32, true));
    return hash_equals($cfg['password_hash'], $h);
}

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $current = isset($_POST['current']) ? (string) $_POST['current'] : '';
    $next    = isset($_POST['next']) ? (string) $_POST['next'] : '';
    $again   = isset($_POST['again']) ? (string) $_POST['again'] : '';
    if (!check_pass($current, $cfg)) {
        $msg = 'The current password is wrong.';
    } elseif (strlen($next) < 10) {
        $msg = 'Use at least 10 characters.';
    } elseif ($next !== $again) {
        $msg = 'The two new passwords do not match.';
    } else {
        $salt = bin2hex(random_bytes(16));
        $iter = 150000;
        $hash = bin2hex(hash_pbkdf2('sha256', $next, hex2bin($salt), $iter, 32, true));
        $config = "<?php\n"
            . "/**\n * Vortixly admin configuration.\n"
            . " * Change the password at admin/set-password.php on the live site.\n"
            . " * Never put the plain password in this file, and never in admin.html.\n */\n"
            . "return array(\n"
            . "    'password_algo'       => 'pbkdf2-sha256',\n"
            . "    'password_salt'       => '" . $salt . "',\n"
            . "    'password_iterations' => " . $iter . ",\n"
            . "    'password_hash'       => '" . $hash . "',\n"
            . "    'default_password'    => false,\n"
            . "    'content_file'        => dirname(__DIR__) . '/content.js',\n"
            . "    'upload_dir'          => dirname(__DIR__) . '/assets/uploads',\n"
            . "    'upload_url'          => 'assets/uploads',\n"
            . "    'max_upload_bytes'    => 4194304,\n"
            . "    'max_video_bytes'     => 67108864,\n"
            . ");\n";
        $auth = 'window.VX_ADMIN_HASH = {salt:"' . $salt . '",iter:' . $iter . ',hash:"' . $hash . '",default_password:false};' . "\n";
        $w1 = file_put_contents($cfgPath . '.tmp', $config) && rename($cfgPath . '.tmp', $cfgPath);
        $w2 = file_put_contents($authPath . '.tmp', $auth) && rename($authPath . '.tmp', $authPath);
        if ($w1 && $w2) {
            $msg = 'Password changed. Use it at admin.html from now on.';
            $ok = true;
        } else {
            $msg = 'Could not write the files. Check permissions on admin/config.php and admin/auth.js (644).';
        }
    }
}
?>
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,nofollow">
<title>Admin password — Vortixly</title>
<link rel="stylesheet" href="../site.css">
<style>
body{display:grid;place-items:center;min-height:100vh;padding:24px;background:var(--bg)}
.card{width:100%;max-width:420px;padding:26px;background:#fff;border:1px solid rgba(20,33,61,.12);border-radius:14px;
  font-family:Inter,system-ui,sans-serif;color:#14213d}
h1{margin:0 0 6px;font-size:20px;letter-spacing:-.03em}
p{font-size:13px;line-height:1.6;color:rgba(20,33,61,.7);margin:0 0 18px}
label{display:block;font-size:12px;color:rgba(20,33,61,.6);margin:12px 0 6px}
input{width:100%;padding:11px 12px;border:1px solid rgba(20,33,61,.18);border-radius:8px;font:inherit;font-size:14px}
button{margin-top:18px;width:100%;height:42px;border:0;border-radius:8px;background:#e63946;color:#fff;
  font:inherit;font-size:14px;font-weight:500;cursor:pointer}
.msg{margin-top:16px;padding:10px 12px;border-radius:8px;font-size:13px;line-height:1.5;
  background:rgba(230,57,70,.08);border:1px solid rgba(230,57,70,.35)}
.msg.ok{background:rgba(39,174,96,.1);border-color:rgba(39,174,96,.4)}
a{color:#e63946}
</style>
</head>
<body>
<form class="card" method="post">
  <h1>Admin password</h1>
  <p>The password is stored as a PBKDF2 hash in <code>admin/config.php</code>. Changing it here updates the config and the offline copy the panel checks.</p>
  <?php if ($msg): ?><div class="msg<?php echo $ok ? ' ok' : ''; ?>"><?php echo htmlspecialchars($msg); ?></div><?php endif; ?>
  <label for="current">Current password</label>
  <input id="current" name="current" type="password" autocomplete="current-password" required>
  <label for="next">New password (10 characters or more)</label>
  <input id="next" name="next" type="password" autocomplete="new-password" required>
  <label for="again">New password again</label>
  <input id="again" name="again" type="password" autocomplete="new-password" required>
  <button type="submit">Change the password</button>
  <p style="margin-top:16px"><a href="../admin.html">Back to the admin panel</a></p>
</form>
</body>
</html>
