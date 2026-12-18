<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfg = require dirname(__DIR__) . '/admin/config.php';

$in    = json_decode(file_get_contents('php://input'), true);
$pass  = isset($in['password']) ? (string) $in['password'] : '';
$body  = isset($in['content']) ? (string) $in['content'] : '';

$hash = bin2hex(hash_pbkdf2('sha256', $pass, hex2bin($cfg['password_salt']), (int) $cfg['password_iterations'], 32, true));
if (!hash_equals($cfg['password_hash'], $hash)) {
    http_response_code(403);
    echo json_encode(array('ok' => false, 'error' => 'Wrong password. Nothing was written.'));
    exit;
}
if (strpos($body, 'window.VX_CONTENT = ') === false || strpos($body, 'window.VX_CONTENT = ') > 400) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'That does not look like the content file. Nothing was written.'));
    exit;
}
if (strlen($body) > 3000000) {
    http_response_code(413);
    echo json_encode(array('ok' => false, 'error' => 'The content file is over 3 MB. Nothing was written.'));
    exit;
}

$target = $cfg['content_file'];
$dir    = dirname($target);
if (!is_dir($dir)) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'The site folder was not found.'));
    exit;
}
$tmp = $target . '.tmp-' . bin2hex(random_bytes(4));
if (file_put_contents($tmp, $body) === false) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'Could not write the file. Check permissions on content.js (644).'));
    exit;
}
if (!@rename($tmp, $target)) {
    @unlink($tmp);
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'Could not replace content.js. Check permissions (644).'));
    exit;
}
@chmod($target, 0644);

echo json_encode(array(
    'ok'    => true,
    'bytes' => strlen($body),
    'time'  => date('H:i:s'),
    'mtime' => filemtime($target),
));
