<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin', 'sales', 'washer', 'mechanic']);

header('Content-Type: application/json');

$plate = $_GET['plate'] ?? '';

if (empty($plate)) {
    echo json_encode(['status' => 'error', 'message' => 'Η πινακίδα είναι υποχρεωτική.']);
    exit;
}

try {
    $pdo = rentacar_pdo();
    
    $stmt = $pdo->prepare("SELECT * FROM damage_reports WHERE plate_number = ? ORDER BY created_at DESC");
    $stmt->execute([$plate]);
    $damages = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo json_encode(['status' => 'success', 'data' => $damages]);
    
} catch (PDOException $e) {
    error_log("Damage History Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}