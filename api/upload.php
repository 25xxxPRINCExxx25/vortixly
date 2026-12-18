<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
$cfg = require dirname(__DIR__) . '/admin/config.php';

$in   = json_decode(file_get_contents('php://input'), true);
$pass = isset($in['password']) ? (string) $in['password'] : '';
$hash = bin2hex(hash_pbkdf2('sha256', $pass, hex2bin($cfg['password_salt']), (int) $cfg['password_iterations'], 32, true));
if (!hash_equals($cfg['password_hash'], $hash)) {
    http_response_code(403);
    echo json_encode(array('ok' => false, 'error' => 'Wrong password. Nothing was uploaded.'));
    exit;
}

$name = isset($in['name']) ? (string) $in['name'] : 'image';
$data = isset($in['data']) ? (string) $in['data'] : '';
$isImage = preg_match('#^data:image/(png|jpe?g|webp|gif|svg\+xml);base64,#i', $data, $m);
$isVideo = !$isImage && preg_match('#^data:video/(mp4|webm);base64,#i', $data, $mv);
if (!$isImage && !$isVideo) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => 'That is not a PNG, JPG, WebP, GIF, SVG, MP4 or WebM file.'));
    exit;
}
$m = $isImage ? $m : $mv;
$bin = base64_decode(substr($data, strlen($m[0])), true);
$cap = $isVideo ? (int) $cfg['max_video_bytes'] : (int) $cfg['max_upload_bytes'];
if ($bin === false || strlen($bin) > $cap) {
    http_response_code(400);
    echo json_encode(array('ok' => false, 'error' => $isVideo
        ? 'The video is empty or larger than ' . round($cap / 1048576) . ' MB.'
        : 'The image is empty or larger than ' . round($cap / 1048576) . ' MB.'));
    exit;
}
$ext = strtolower($m[1]);
$ext = $ext === 'jpeg' ? 'jpg' : ($ext === 'svg+xml' ? 'svg' : $ext);
$base = strtolower(preg_replace('/[^a-zA-Z0-9]+/', '-', pathinfo($name, PATHINFO_FILENAME)));
$base = trim($base, '-');
if ($base === '') { $base = 'image'; }
$file = substr($base, 0, 40) . '-' . bin2hex(random_bytes(3)) . '.' . $ext;

$dir = $cfg['upload_dir'];
if (!is_dir($dir) && !@mkdir($dir, 0755, true)) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'Could not create assets/uploads. Make the assets folder writable (755).'));
    exit;
}
if (file_put_contents($dir . '/' . $file, $bin) === false) {
    http_response_code(500);
    echo json_encode(array('ok' => false, 'error' => 'Could not write the image. Check permissions on assets/uploads (755).'));
    exit;
}
@chmod($dir . '/' . $file, 0644);
echo json_encode(array('ok' => true, 'path' => $cfg['upload_url'] . '/' . $file, 'bytes' => strlen($bin)));
