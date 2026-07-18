<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/config.php';
require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['sales', 'admin', 'washer']);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Μη επιτρεπτή μέθοδος.']);
    exit;
}

$rawInput = file_get_contents('php://input');
$input = json_decode($rawInput, true);

$plate = trim($input['plate'] ?? '');
$note = trim($input['note'] ?? '');
$photos = $input['photos'] ?? [];

if (empty($plate) || empty($note)) {
    echo json_encode(['status' => 'error', 'message' => 'Η πινακίδα και η περιγραφή είναι υποχρεωτικά.']);
    exit;
}

try {
    $pdo = rentacar_pdo();
    
    // Check if car exists
    $stmt = $pdo->prepare("SELECT id FROM cars WHERE plate_number = ?");
    $stmt->execute([$plate]);
    if (!$stmt->fetch()) {
        echo json_encode(['status' => 'error', 'message' => 'Δεν βρέθηκε όχημα με αυτή την πινακίδα.']);
        exit;
    }
    
    // Save photos if any (limit to 3)
    $photosToSave = null;
    if (!empty($photos)) {
        $limitedPhotos = array_slice($photos, 0, 3);
        $photosToSave = json_encode($limitedPhotos, JSON_UNESCAPED_UNICODE);
    }
    
    // Insert damage report
    if ($photosToSave) {
        $stmt = $pdo->prepare("INSERT INTO damage_reports (plate_number, description, photos, status) VALUES (?, ?, ?, 'active')");
        $stmt->execute([$plate, $note, $photosToSave]);
    } else {
        $stmt = $pdo->prepare("INSERT INTO damage_reports (plate_number, description, status) VALUES (?, ?, 'active')");
        $stmt->execute([$plate, $note]);
    }
    
    // Update car status
    $stmt = $pdo->prepare("UPDATE cars SET status = N'Χαλασμένο' WHERE plate_number = ?");
    $stmt->execute([$plate]);
    
    echo json_encode(['status' => 'success', 'message' => 'Η ζημιά καταχωρήθηκε με επιτυχία.']);
    
} catch (PDOException $e) {
    error_log("Damage Report Error: " . $e->getMessage());
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα βάσης δεδομένων.']);
}