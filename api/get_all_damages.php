<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("
        SELECT d.*, c.brand, c.model 
        FROM damage_reports d
        LEFT JOIN cars c ON d.plate_number = c.plate_number
        ORDER BY d.created_at DESC
    ");
    
    $damages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $damages]);
    
} catch (PDOException $e) {
    error_log("All Damages Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}