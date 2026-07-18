<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("
        SELECT t.*, CONCAT(c.brand, ' ', c.model) as car_info
        FROM transfers t
        LEFT JOIN cars c ON t.plate_number = c.plate_number
        ORDER BY t.transfer_date DESC
    ");
    
    $transfers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $transfers]);
    
} catch (PDOException $e) {
    error_log("Transfers Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}