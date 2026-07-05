<?php
header('Content-Type: application/json; charset=utf-8');

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->plate)) {
        
        // Use N-prefixed Unicode strings so Greek text is stored correctly in SQL Server.
        // Match return rows with LIKE so hidden spacing or encoding differences do not block the update.
        // No date check is applied here.
        $sql = "UPDATE car_schedule 
                SET action_type = N'Ολοκληρώθηκε' 
                WHERE plate_number = :plate AND action_type LIKE N'%Επιστροφ%'";
        
        $stmt = $conn->prepare($sql);
        $stmt->execute(['plate' => $data->plate]);

        // Check whether any row was updated.
        if ($stmt->rowCount() > 0) {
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