<?php
declare(strict_types=1);

require_once __DIR__ . '/../config.php';

$users = [
    [
        'username' => 'sales1',
        'full_name' => 'Sales User',
        'password' => 'sales123',
        'role' => 'sales'
    ],
    [
        'username' => 'washer1',
        'full_name' => 'Wash User',
        'password' => 'wash123',
        'role' => 'washer'
    ],
    [
        'username' => 'mechanic1',
        'full_name' => 'Mechanic User',
        'password' => 'mech123',
        'role' => 'mechanic'
    ],
    [
        'username' => 'admin1',
        'full_name' => 'Admin User',
        'password' => 'admin123',
        'role' => 'admin'
    ],
];

try {
    $conn = rentacar_pdo();

    $conn->exec("IF OBJECT_ID('dbo.app_users', 'U') IS NULL
BEGIN
    CREATE TABLE app_users (
        id INT IDENTITY(1,1) PRIMARY KEY,
        username NVARCHAR(50) NOT NULL UNIQUE,
        full_name NVARCHAR(100) NOT NULL,
        password_hash NVARCHAR(255) NOT NULL,
        role NVARCHAR(20) NOT NULL,
        is_active BIT NOT NULL DEFAULT 1,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END");

    $stmt = $conn->prepare('SELECT COUNT(*) FROM app_users WHERE username = :username');
    $insert = $conn->prepare('INSERT INTO app_users (username, full_name, password_hash, role, is_active) VALUES (:username, :full_name, :password_hash, :role, 1)');

    foreach ($users as $user) {
        $stmt->execute(['username' => $user['username']]);
        $exists = (int)$stmt->fetchColumn() > 0;

        if (!$exists) {
            $insert->execute([
                'username' => $user['username'],
                'full_name' => $user['full_name'],
                'password_hash' => password_hash($user['password'], PASSWORD_DEFAULT),
                'role' => $user['role']
            ]);
            echo $user['username'] . " inserted\n";
        } else {
            echo $user['username'] . " already exists\n";
        }
    }
} catch (Throwable $e) {
    fwrite(STDERR, 'Seed failed: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}
