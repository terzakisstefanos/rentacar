<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Μη επιτρεπτή μέθοδος.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$fullname = trim($input['fullname'] ?? '');
$username = trim($input['username'] ?? '');
$password = $input['password'] ?? '';
$role = trim($input['role'] ?? 'sales');

if (empty($fullname) || empty($username) || empty($password)) {
    echo json_encode(['status' => 'error', 'message' => 'Όλα τα πεδία είναι υποχρεωτικά.']);
    exit;
}

if (!in_array($role, ['sales', 'washer', 'mechanic', 'admin'])) {
    echo json_encode(['status' => 'error', 'message' => 'Μη έγκυρος ρόλος.']);
    exit;
}

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->prepare("SELECT id FROM users WHERE username = ?");
    $stmt->execute([$username]);
    if ($stmt->fetch()) {
        echo json_encode(['status' => 'error', 'message' => 'Το username υπάρχει ήδη.']);
        exit;
    }
    
    $hashedPassword = password_hash($password, PASSWORD_DEFAULT);
    
    $stmt = $pdo->prepare("INSERT INTO users (full_name, username, password, role) VALUES (?, ?, ?, ?)");
    $stmt->execute([$fullname, $username, $hashedPassword, $role]);
    
    echo json_encode(['status' => 'success', 'message' => 'Ο χρήστης προστέθηκε επιτυχώς.']);
    
} catch (PDOException $e) {
    error_log("Add User Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}