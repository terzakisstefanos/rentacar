<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin', 'sales']);

header('Content-Type: application/json');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("
        SELECT c.* 
        FROM contracts c
        WHERE c.status = 'active'
        ORDER BY c.return_date ASC
    ");
    
    $contracts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $contracts]);
    
} catch (PDOException $e) {
    error_log("Active Contracts Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}