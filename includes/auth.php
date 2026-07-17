<?php
declare(strict_types=1);

if (session_status() !== PHP_SESSION_ACTIVE) {
    session_start();
}

require_once __DIR__ . '/config.php';

function rentacar_current_user(): ?array
{
    return $_SESSION['user'] ?? null;
}

function rentacar_require_login(array $roles = []): void
{
    $user = rentacar_current_user();

    if (!$user) {
        header('Location: /rentacar/login.php');
        exit;
    }

    if ($roles && !in_array($user['role'], $roles, true)) {
        http_response_code(403);
        echo '403 - Access denied';
        exit;
    }
}

function rentacar_login_user(array $user): void
{
    $_SESSION['user'] = [
        'id' => $user['id'] ?? null,
        'username' => $user['username'] ?? '',
        'full_name' => $user['full_name'] ?? '',
        'role' => $user['role'] ?? 'sales'
    ];
}

function rentacar_logout_user(): void
{
    $_SESSION = [];

    if (ini_get('session.use_cookies')) {
        $params = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $params['path'], $params['domain'], $params['secure'], $params['httponly']);
    }

    session_destroy();
}

function rentacar_redirect_for_role(string $role): string
{
    switch ($role) {
        case 'washer':
            return '/rentacar/washer.php';
        case 'mechanic':
            return '/rentacar/mechanic.php';
        case 'admin':
            return '/rentacar/admin.php';
        case 'sales':
        default:
            return '/rentacar/sales.php';
    }
}
