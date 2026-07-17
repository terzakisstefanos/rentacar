<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'washer', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->plate)) {
        
        // 1. Κλείνουμε το ραντεβού (όπως πριν)
        $sql = "UPDATE car_schedule 
                SET action_type = N'Ολοκληρώθηκε' 
                WHERE plate_number = :plate AND action_type LIKE N'%Επιστροφ%'";
        
        $stmt = $conn->prepare($sql);
        $stmt->execute(['plate' => $data->plate]);

        if ($stmt->rowCount() > 0) {
            
            // 2. Η επιστροφή καταχωρήθηκε, άρα το αμάξι μένει ως Βρώμικο μέχρι να καθαριστεί.
            $updateSql = "UPDATE cars SET status = N'Βρώμικο' WHERE plate_number = :plate";
            $updateStmt = $conn->prepare($updateSql);
            $updateStmt->execute(['plate' => $data->plate]);

            echo json_encode(["status" => "success", "message" => "Η επιστροφή καταχωρήθηκε!"]);
        } else {
            echo json_encode(["status" => "error", "message" => "Δεν βρέθηκε εκκρεμές ραντεβού Επιστροφής για αυτή την πινακίδα."]);
        }

    } else {
        echo json_encode(["status" => "error", "message" => "Λείπει η πινακίδα."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>