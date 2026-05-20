<?php
// Λέμε ότι δεχόμαστε και στέλνουμε JSON
header('Content-Type: application/json; charset=utf-8');

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Διαβάζουμε το "πακέτο" δεδομένων που μας έστειλε η JavaScript
    $data = json_decode(file_get_contents("php://input"));

    // Αν υπάρχουν τα βασικά δεδομένα, προχωράμε στην αποθήκευση
    if (!empty($data->customerName) && !empty($data->carModel)) {
        
        // Η εντολή INSERT για τον SQL Server
        $sql = "INSERT INTO car_schedule (customer_name, car_model, plate_number, action_type, action_date, action_time) 
                VALUES (:customer_name, :car_model, :plate_number, :action_type, :action_date, :action_time)";
        
        $stmt = $conn->prepare($sql);
        
        // Εκτελούμε την εντολή βάζοντας τα δεδομένα του JS στις αντίστοιχες θέσεις
        $stmt->execute([
            'customer_name' => $data->customerName,
            'car_model'     => $data->carModel,
            'plate_number'  => $data->plateNumber,
            'action_type'   => $data->actionType,
            'action_date'   => $data->actionDate,
            'action_time'   => $data->actionTime
        ]);

        // Στέλνουμε μήνυμα επιτυχίας πίσω στη JavaScript
        echo json_encode(["status" => "success", "message" => "Το ραντεβού αποθηκεύτηκε επιτυχώς!"]);
    } else {
        echo json_encode(["status" => "error", "message" => "Λείπουν απαραίτητα δεδομένα."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>