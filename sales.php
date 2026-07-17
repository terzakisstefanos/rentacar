<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
rentacar_require_login(['sales', 'admin']);
?>
<?php
$html = file_get_contents(__DIR__ . '/index.html');
$user = rentacar_current_user();
$inject = '<div class="ms-auto d-flex align-items-center gap-2">'
	. '<span class="badge bg-secondary">' . htmlspecialchars($user['full_name'] ?? $user['username'] ?? 'User', ENT_QUOTES, 'UTF-8') . '</span>'
	. '<span class="badge bg-light text-dark">' . htmlspecialchars($user['role'] ?? 'sales', ENT_QUOTES, 'UTF-8') . '</span>'
	. '<a class="btn btn-sm btn-outline-light" href="/rentacar/logout.php">Logout</a>'
	. '</div>';
$html = str_replace('<span class="navbar-brand mb-0 h1">RentACar Admin</span>', '<span class="navbar-brand mb-0 h1">RentACar Admin</span>' . $inject, $html);
echo $html;
?>
