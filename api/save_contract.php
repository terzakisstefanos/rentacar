<?php
header('Content-Type: application/json; charset=utf-8');
$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->customerName) && !empty($data->plateNumber)) {
        
        // 1. Φτιάχνουμε το κεντρικό "Ντοσιέ" (Συμβόλαιο)
        $sqlContract = "INSERT INTO contracts (customer_name, car_model, plate_number, pickup_date, return_date) 
                        VALUES (:cname, :cmodel, :plate, :pdate, :rdate)";
        $stmtC = $conn->prepare($sqlContract);
        $stmtC->execute([
            'cname' => $data->customerName,
            'cmodel' => $data->carModel,
            'plate' => $data->plateNumber,
            'pdate' => $data->pickupDate,
            'rdate' => $data->returnDate
        ]);

        // 2. Ενημερώνουμε το Πρόγραμμα της Ημέρας (Παραλαβή & Επιστροφή)
        $sqlSchedule = "INSERT INTO car_schedule (customer_name, car_model, plate_number, action_type, action_date, action_time) 
                        VALUES (:cname, :cmodel, :plate, :atype, :adate, :atime)";
        $stmtS = $conn->prepare($sqlSchedule);
        
        // Βάζουμε την Παραλαβή (Αφαιρέθηκε το N)
        $stmtS->execute([
            'cname' => $data->customerName, 'cmodel' => $data->carModel, 'plate' => $data->plateNumber,
            'atype' => 'Παραλαβή', 'adate' => $data->pickupDate, 'atime' => $data->pickupTime
        ]);
        // Βάζουμε την Επιστροφή (Αφαιρέθηκε το N)
        $stmtS->execute([
            'cname' => $data->customerName, 'cmodel' => $data->carModel, 'plate' => $data->plateNumber,
            'atype' => 'Επιστροφή', 'adate' => $data->returnDate, 'atime' => $data->returnTime
        ]);

        // 3. Κλειδώνουμε το όχημα στον στόλο!
        $updateSql = "UPDATE cars SET status = N'Νοικιασμένο' WHERE plate_number = :plate";
        $updateStmt = $conn->prepare($updateSql);
        $updateStmt->execute(['plate' => $data->plateNumber]);

        echo json_encode(["status" => "success"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Λείπουν δεδομένα από τη φόρμα."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα: " . $e->getMessage()]);
}
?>