<?php
// I use Athens timezone so PHP's default date/time functions match my local schedule dates.
date_default_timezone_set('Europe/Athens');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['sales', 'washer', 'mechanic', 'admin']);

// I return JSON because this endpoint is called from the frontend via fetch/AJAX.
header('Content-Type: application/json; charset=utf-8');

// My SQL Server connection settings.
$serverName = "localhost"; 
$database = "RentACarDB";

try {
    // I connect to SQL Server using PDO (sqlsrv driver) and fail fast on DB errors.
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    // I accept an optional ?date=YYYY-MM-DD; if it's missing I default to today's date.
    $date = isset($_GET['date']) ? $_GET['date'] : date('Y-m-d');

    // I query the schedule for the selected date and return a simple, frontend-friendly shape.
    $sql = "SELECT 
                customer_name as customerName,
                car_model as carModel,
                plate_number as plateNumber,
                action_type as actionType,
                CONVERT(varchar(5), action_time, 108) as time
            FROM car_schedule
            WHERE action_date = :selected_date
            ORDER BY action_time ASC";

    $stmt = $conn->prepare($sql);
    $stmt->execute(['selected_date' => $date]);
    
    // I fetch all rows as associative arrays (key/value pairs) and echo them as JSON.
    $results = $stmt->fetchAll(PDO::FETCH_ASSOC);

    echo json_encode($results);

} catch(PDOException $e) {
    // If something goes wrong (DB down, bad query, etc.), I return a JSON error payload.
    echo json_encode(array("error" => "Αποτυχία: " . $e->getMessage()));
}
?>