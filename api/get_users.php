<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("SELECT id, username, full_name, email, role, last_login FROM users ORDER BY role, username");
    
    $users = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $users]);
    
} catch (PDOException $e) {
    error_log("Users Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}