<?php
header('Content-Type: application/json; charset=utf-8');
$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // Παίρνουμε το ID που μας στέλνει η Javascript
    $id = isset($_GET['id']) ? intval($_GET['id']) : 0;

    if ($id > 0) {
        $sql = "SELECT * FROM contracts WHERE contract_id = :id";
        $stmt = $conn->prepare($sql);
        $stmt->execute(['id' => $id]);
        
        $result = $stmt->fetch(PDO::FETCH_ASSOC);

        if ($result) {
            echo json_encode(["status" => "success", "data" => $result]);
        } else {
            echo json_encode(["status" => "not_found", "message" => "Δεν βρέθηκε συμβόλαιο με αυτόν τον αριθμό."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Παρακαλώ εισάγετε έναν έγκυρο αριθμό (π.χ. 1000)."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>