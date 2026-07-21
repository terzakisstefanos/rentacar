<?php
declare(strict_types=1);

error_reporting(E_ALL);
ini_set('display_errors', 1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['admin', 'sales']);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Μη επιτρεπτή μέθοδος.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

$plate = trim($input['plate'] ?? '');
$location = trim($input['location'] ?? '');

if (empty($plate) || empty($location)) {
    echo json_encode(['status' => 'error', 'message' => 'Η πινακίδα και η τοποθεσία είναι υποχρεωτικά.']);
    exit;
}

try {
    $pdo = rentacar_pdo();
    
    // Get current location
    $stmt = $pdo->prepare("SELECT location FROM cars WHERE plate_number = ?");
    $stmt->execute([$plate]);
    $car = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$car) {
        echo json_encode(['status' => 'error', 'message' => 'Δεν βρέθηκε όχημα με αυτή την πινακίδα.']);
        exit;
    }
    
    $oldLocation = $car['location'] ?? 'Ηράκλειο';
    
    // Update car location
    $stmt = $pdo->prepare("UPDATE cars SET location = ? WHERE plate_number = ?");
    $updateResult = $stmt->execute([$location, $plate]);
    
    // Record transfer
    $stmt = $pdo->prepare("INSERT INTO transfers (plate_number, from_location, to_location, transferred_by) VALUES (?, ?, ?, ?)");
    $stmt->execute([$plate, $oldLocation, $location, $_SESSION['user_id'] ?? 1]);
    
    echo json_encode([
        'status' => 'success', 
        'message' => 'Μεταφέρθηκε από ' . $oldLocation . ' σε ' . $location,
        'old' => $oldLocation,
        'new' => $location
    ]);
    
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'DB Error: ' . $e->getMessage()]);
}