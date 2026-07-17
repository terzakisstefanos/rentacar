<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Διαβάζουμε το πακέτο από τη Javascript
    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->customerName) && !empty($data->plateNumber)) {
        
        // 1. Καταχωρούμε το ραντεβού κανονικά (Παραλαβή ή Επιστροφή)
        $sql = "INSERT INTO car_schedule (customer_name, car_model, plate_number, action_type, action_date, action_time) 
                VALUES (:cname, :cmodel, :plate, :atype, :adate, :atime)";
                
        $stmt = $conn->prepare($sql);
        $stmt->execute([
            'cname' => $data->customerName,
            'cmodel' => $data->carModel,
            'plate' => $data->plateNumber,
            'atype' => $data->actionType,
            'adate' => $data->actionDate,
            'atime' => $data->actionTime
        ]);

        // 2. Η ΛΥΣΗ ΤΟΥ BUG: Αν είναι "Παραλαβή", κλειδώνουμε το αμάξι!
        if ($data->actionType === 'Παραλαβή') {
            $updateSql = "UPDATE cars SET status = N'Νοικιασμένο' WHERE plate_number = :plate";
            $updateStmt = $conn->prepare($updateSql);
            $updateStmt->execute(['plate' => $data->plateNumber]);
        }

        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Λείπουν δεδομένα από τη φόρμα."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>