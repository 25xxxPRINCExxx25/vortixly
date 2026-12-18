<?php
/**
 * Vortixly admin configuration.
 * The password is stored as a PBKDF2-SHA256 hash with a random salt.
 * Change it at admin/set-password.php on the live site (it asks for the
 * current password first). The plain password is never written anywhere.
 */
return array(
    'password_algo'       => 'pbkdf2-sha256',
    'password_salt'       => '0873c95c17fe289820c7838563e0cedd',
    'password_iterations' => 150000,
    'password_hash'       => '02197c411419936671b741794807a5675cdb39d0754e796d44011e7fd0639c10',
    'default_password'    => false,
    'content_file'        => dirname(__DIR__) . '/content.js',
    'upload_dir'          => dirname(__DIR__) . '/assets/uploads',
    'upload_url'          => 'assets/uploads',
    'max_upload_bytes'    => 4194304,
    'max_video_bytes'     => 67108864,
);
