<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['sales', 'admin']);

header('Content-Type: application/json; charset=utf-8');

$contractId = $_GET['id'] ?? 0;

if (!$contractId) {
    echo json_encode(['status' => 'error', 'message' => 'Missing contract ID']);
    exit;
}

try {
    $pdo = rentacar_pdo();
    $stmt = $pdo->prepare("SELECT pdf_path FROM contracts WHERE contract_id = ?");
    $stmt->execute([$contractId]);
    $contract = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($contract && $contract['pdf_path']) {
        echo json_encode(['status' => 'success', 'path' => $contract['pdf_path']]);
    } else {
        echo json_encode(['status' => 'error', 'message' => 'Contract not found']);
    }
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'DB Error']);
}