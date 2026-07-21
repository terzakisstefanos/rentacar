<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin', 'sales', 'washer', 'mechanic']);

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("SELECT id, brand, model, plate_number, status, location FROM cars ORDER BY brand, model");
    
    $cars = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $cars]);
    
} catch (PDOException $e) {
    error_log("Get Cars Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}