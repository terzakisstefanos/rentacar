<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $data = json_decode(file_get_contents("php://input"));

    if (!empty($data->customerName) && !empty($data->plateNumber)) {
        
        $contractId = isset($data->contractId) ? $data->contractId : null;
        $oldPlate = isset($data->oldPlate) ? $data->oldPlate : null;

        if ($contractId) {
            // --- UPDATE ---
            $sqlContract = "UPDATE contracts 
                            SET customer_name = :cname, car_model = :cmodel, plate_number = :plate, pickup_date = :pdate, return_date = :rdate 
                            WHERE contract_id = :cid";
            $stmtC = $conn->prepare($sqlContract);
            $stmtC->execute([
                'cname' => $data->customerName, 'cmodel' => $data->carModel,
                'plate' => $data->plateNumber, 'pdate' => $data->pickupDate, 'rdate' => $data->returnDate,
                'cid' => $contractId
            ]);
            $finalContractId = $contractId;

            $delSched = $conn->prepare("DELETE FROM car_schedule WHERE customer_name = :cname AND plate_number = :oldPlate");
            $delSched->execute(['cname' => $data->customerName, 'oldPlate' => $oldPlate]);

            if ($oldPlate !== $data->plateNumber) {
                $freeCarSql = "UPDATE cars SET status = N'Διαθέσιμο' WHERE plate_number = :oldPlate";
                $freeCarStmt = $conn->prepare($freeCarSql);
                $freeCarStmt->execute(['oldPlate' => $oldPlate]);
            }

        } else {
            // --- INSERT ---
            $sqlContract = "INSERT INTO contracts (customer_name, car_model, plate_number, pickup_date, return_date) 
                            VALUES (:cname, :cmodel, :plate, :pdate, :rdate)";
            $stmtC = $conn->prepare($sqlContract);
            $stmtC->execute([
                'cname' => $data->customerName, 'cmodel' => $data->carModel,
                'plate' => $data->plateNumber, 'pdate' => $data->pickupDate, 'rdate' => $data->returnDate
            ]);
            $finalContractId = $conn->lastInsertId();
        }

        // 2. Schedule
        $sqlSchedule = "INSERT INTO car_schedule (customer_name, car_model, plate_number, action_type, action_date, action_time) 
                        VALUES (:cname, :cmodel, :plate, :atype, :adate, :atime)";
        $stmtS = $conn->prepare($sqlSchedule);
        $stmtS->execute(['cname' => $data->customerName, 'cmodel' => $data->carModel, 'plate' => $data->plateNumber, 'atype' => 'Παραλαβή', 'adate' => $data->pickupDate, 'atime' => $data->pickupTime]);
        $stmtS->execute(['cname' => $data->customerName, 'cmodel' => $data->carModel, 'plate' => $data->plateNumber, 'atype' => 'Επιστροφή', 'adate' => $data->returnDate, 'atime' => $data->returnTime]);

        // 3. Update car status
        $updateSql = "UPDATE cars SET status = N'Νοικιασμένο' WHERE plate_number = :plate";
        $updateStmt = $conn->prepare($updateSql);
        $updateStmt->execute(['plate' => $data->plateNumber]);

        // 4. ΔΗΜΙΟΥΡΓΙΑ ΥΠΟΦΑΚΕΛΟΥ ΑΝΑ ΕΤΟΣ/ΜΗΝΑ
        $year = date('Y');
        $month = date('m');
        $pdfDir = __DIR__ . '/../pdfs/' . $year . '/' . $month;
        if (!is_dir($pdfDir)) {
            mkdir($pdfDir, 0755, true);
        }

        // 5. ΑΠΟΘΗΚΕΥΣΗ PDF
        if (!empty($data->pdfBase64)) {
            $pdfDecoded = base64_decode($data->pdfBase64);
            $pdfPath = $pdfDir . '/contract_' . $finalContractId . '.pdf';
            file_put_contents($pdfPath, $pdfDecoded);
            
            // Αποθήκευση path στη βάση
            $relativePath = 'pdfs/' . $year . '/' . $month . '/contract_' . $finalContractId . '.pdf';
            $updPdf = $conn->prepare("UPDATE contracts SET pdf_path = :ppath WHERE contract_id = :cid");
            $updPdf->execute(['ppath' => $relativePath, 'cid' => $finalContractId]);
        }

        // 6. ΑΠΟΘΗΚΕΥΣΗ JSON
        $jsonPath = $pdfDir . '/contract_' . $finalContractId . '.json';
        file_put_contents($jsonPath, json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT));

        echo json_encode(["status" => "success", "contract_id" => $finalContractId]);
    } else {
        echo json_encode(["status" => "error", "message" => "Λείπουν δεδομένα από τη φόρμα."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>