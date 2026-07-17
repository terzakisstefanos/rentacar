<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
rentacar_logout_user();
header('Location: /rentacar/login.php');
exit;
