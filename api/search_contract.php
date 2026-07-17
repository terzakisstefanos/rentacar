<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'washer', 'mechanic', 'admin']);

$serverName = "localhost"; 
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $query = isset($_GET['q']) ? trim($_GET['q']) : '';

    if ($query !== '') {
        
        $sqlQuery = $query;
        if (strpos($query, '/') !== false) {
            $parts = explode('/', $query);
            if (count($parts) === 3) {
                $sqlQuery = $parts[2] . '-' . str_pad($parts[1], 2, '0', STR_PAD_LEFT) . '-' . str_pad($parts[0], 2, '0', STR_PAD_LEFT);
            }
        }

        // Η ΔΙΟΡΘΩΣΗ: Βάλαμε μοναδικά ονόματα :q1 και :q2
        $sql = "SELECT * FROM contracts 
                WHERE CAST(contract_id AS NVARCHAR) LIKE :q1 
                   OR customer_name LIKE :q2 
                   OR CAST(pickup_date AS NVARCHAR) LIKE :sqlQ
                ORDER BY pickup_date DESC, contract_id DESC";
                
        $stmt = $conn->prepare($sql);
        
        // Στέλνουμε την ίδια λέξη ($query) και στις δύο τρύπες
        $stmt->execute([
            'q1' => '%' . $query . '%',
            'q2' => '%' . $query . '%',
            'sqlQ' => '%' . $sqlQuery . '%'
        ]);
        
        $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

        if (count($results) > 0) {
            echo json_encode(["status" => "success", "data" => $results]);
        } else {
            echo json_encode(["status" => "not_found", "message" => "Δεν βρέθηκαν συμβόλαια με αυτό το κριτήριο."]);
        }
    } else {
        echo json_encode(["status" => "error", "message" => "Παρακαλώ εισάγετε όρο αναζήτησης."]);
    }

} catch(PDOException $e) {
    echo json_encode(["status" => "error", "message" => "Σφάλμα Βάσης: " . $e->getMessage()]);
}
?>