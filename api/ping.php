<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfg = require dirname(__DIR__) . '/admin/config.php';
echo json_encode(array(
    'ok'       => true,
    'php'      => PHP_VERSION,
    'writable' => is_writable($cfg['content_file']),
    'exists'   => file_exists($cfg['content_file']),
));
