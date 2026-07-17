<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

$user = rentacar_current_user();

if (!$user) {
    header('Location: /rentacar/login.php');
    exit;
}

header('Location: ' . rentacar_redirect_for_role($user['role']));
exit;
