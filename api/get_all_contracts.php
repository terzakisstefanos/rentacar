<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin']);

header('Content-Type: application/json; charset=utf-8');

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->query("SELECT contract_id, customer_name, car_model, plate_number, pickup_date, return_date, status FROM contracts ORDER BY contract_id DESC");
    
    $contracts = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $contracts]);
    
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'DB Error: ' . $e->getMessage()]);
}