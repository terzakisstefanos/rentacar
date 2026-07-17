<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'washer', 'mechanic', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Fetch all cars sorted by brand.
    $sql = "SELECT brand, model, plate_number, status FROM cars ORDER BY brand ASC";
    $stmt = $conn->query($sql);
    
    $cars = $stmt->fetchAll(PDO::FETCH_ASSOC);

    // Return the data to the JavaScript app.
    echo json_encode(["status" => "success", "data" => $cars]);

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>