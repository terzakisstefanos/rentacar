<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("SELECT * FROM contracts ORDER BY created_at DESC");
    
    $contracts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $contracts]);
    
} catch (PDOException $e) {
    error_log("All Contracts Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}