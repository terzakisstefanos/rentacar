<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';

if (rentacar_current_user()) {
    header('Location: ' . rentacar_redirect_for_role(rentacar_current_user()['role']));
    exit;
}

$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $username = trim($_POST['username'] ?? '');
    $password = (string)($_POST['password'] ?? '');

    try {
        $conn = rentacar_pdo();
        $stmt = $conn->prepare('SELECT TOP 1 id, username, full_name, password_hash, role, is_active FROM app_users WHERE username = :username');
        $stmt->execute(['username' => $username]);
        $user = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($user && (int)$user['is_active'] === 1 && password_verify($password, $user['password_hash'])) {
            rentacar_login_user($user);
            header('Location: ' . rentacar_redirect_for_role($user['role']));
            exit;
        }

        $error = 'Λάθος στοιχεία σύνδεσης.';
    } catch (Throwable $e) {
        $error = 'Σφάλμα σύνδεσης με τη βάση.';
    }
}
?>
<!DOCTYPE html>
<html lang="el">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>RentACar Login</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body { min-height: 100vh; background: linear-gradient(135deg, #111827 0%, #1f2937 45%, #374151 100%); }
        .login-shell { min-height: 100vh; display: grid; place-items: center; padding: 24px; }
        .login-card { width: min(100%, 420px); background: rgba(255,255,255,0.96); border-radius: 24px; box-shadow: 0 30px 80px rgba(0,0,0,0.35); overflow: hidden; }
        .login-header { background: linear-gradient(135deg, #b91c1c, #1f2937); color: #fff; padding: 28px; }
        .login-body { padding: 28px; }
    </style>
</head>
<body>
<div class="login-shell">
    <div class="login-card">
        <div class="login-header">
            <div class="text-uppercase small opacity-75">RentACar Admin</div>
            <h1 class="h3 mb-1">Σύνδεση Χρήστη</h1>
            <div class="opacity-75">Πωλητής, πλυστής, μηχανικός, διαχειριστής</div>
        </div>
        <div class="login-body">
            <?php if ($error): ?>
                <div class="alert alert-danger"><?php echo htmlspecialchars($error, ENT_QUOTES, 'UTF-8'); ?></div>
            <?php endif; ?>
            <form method="post">
                <div class="mb-3">
                    <label class="form-label">Username</label>
                    <input type="text" name="username" class="form-control form-control-lg" required autofocus>
                </div>
                <div class="mb-4">
                    <label class="form-label">Password</label>
                    <input type="password" name="password" class="form-control form-control-lg" required>
                </div>
                <button class="btn btn-dark btn-lg w-100">Είσοδος</button>
            </form>

            <div class="alert alert-light border mt-4 mb-0 small">
                <div class="fw-bold mb-2">Test users</div>
                <div>sales1 / sales123</div>
                <div>washer1 / wash123</div>
                <div>mechanic1 / mech123</div>
                <div>admin1 / admin123</div>
            </div>
        </div>
    </div>
</div>
</body>
</html>
