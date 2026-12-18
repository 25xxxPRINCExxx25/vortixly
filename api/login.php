<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfg = require dirname(__DIR__) . '/admin/config.php';

$raw = file_get_contents('php://input');
$in  = json_decode($raw, true);
$pass = isset($in['password']) ? (string) $in['password'] : '';

$hash = bin2hex(hash_pbkdf2('sha256', $pass, hex2bin($cfg['password_salt']), (int) $cfg['password_iterations'], 32, true));
$ok   = hash_equals($cfg['password_hash'], $hash);

echo json_encode(array(
    'ok'               => $ok,
    'default_password' => $ok && !empty($cfg['default_password']),
    'error'            => $ok ? null : 'Wrong password.',
));
