<?php
// JSON response
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'washer', 'mechanic', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Read the plate number from the request
    $plate = isset($_GET['plate']) ? trim($_GET['plate']) : '';

    if (empty($plate)) {
        echo json_encode(["status" => "error", "message" => "Δεν δόθηκε πινακίδα."]);
        exit;
    }

    // Get the most recent contract for this plate number
    $sql = "SELECT TOP 1 customer_name, car_model, plate_number 
            FROM car_schedule 
            WHERE plate_number = :plate 
            ORDER BY action_date DESC, action_time DESC";
            
    $stmt = $conn->prepare($sql);
    $stmt->execute(['plate' => $plate]);
    
    // Fetch the result
    $result = $stmt->fetch(PDO::FETCH_ASSOC);

    if ($result) {
        // Return success data
        echo json_encode(["status" => "success", "data" => $result]);
    } else {
        // No contract found
        echo json_encode(["status" => "not_found", "message" => "Δεν βρέθηκε συμβόλαιο."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>