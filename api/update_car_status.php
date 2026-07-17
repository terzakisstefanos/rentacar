<?php
header('Content-Type: application/json; charset=utf-8');

require_once __DIR__ . '/../auth.php';
rentacar_require_login(['washer', 'mechanic', 'admin']);

$serverName = "localhost";
$database = "RentACarDB";

try {
    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    $isMultipart = !empty($_FILES);
    $data = $isMultipart ? $_POST : json_decode(file_get_contents("php://input"));

    $plate = trim($data->plate ?? '');
    $status = trim($data->status ?? '');
    $note = trim($data->note ?? '');

    $allowedStatuses = ['Διαθέσιμο', 'Βρώμικο', 'Χαλασμένο'];

    if ($plate === '' || $status === '' || !in_array($status, $allowedStatuses, true)) {
        echo json_encode(['status' => 'error', 'message' => 'Μη έγκυρα δεδομένα.']);
        exit;
    }

    if ($status === 'Χαλασμένο') {
        $conn->exec("IF OBJECT_ID('dbo.car_damage_reports', 'U') IS NULL
BEGIN
    CREATE TABLE car_damage_reports (
        id INT IDENTITY(1,1) PRIMARY KEY,
        plate_number NVARCHAR(20) NOT NULL,
        note NVARCHAR(500) NULL,
        created_by NVARCHAR(100) NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END");

        $reportStmt = $conn->prepare('INSERT INTO car_damage_reports (plate_number, note, created_by) VALUES (:plate, :note, :created_by)');
        $reportStmt->execute([
            'plate' => $plate,
            'note' => $note !== '' ? $note : null,
            'created_by' => rentacar_current_user()['username'] ?? null
        ]);

        $reportId = (int)$conn->query('SELECT CAST(SCOPE_IDENTITY() AS INT)')->fetchColumn();

        if ($isMultipart && !empty($_FILES['photos']['name']) && is_array($_FILES['photos']['name'])) {
            $uploadDir = realpath(__DIR__ . '/../') . DIRECTORY_SEPARATOR . 'uploads' . DIRECTORY_SEPARATOR . 'damage_reports';

            if (!is_dir($uploadDir)) {
                mkdir($uploadDir, 0777, true);
            }

            $conn->exec("IF OBJECT_ID('dbo.car_damage_photos', 'U') IS NULL
BEGIN
    CREATE TABLE car_damage_photos (
        id INT IDENTITY(1,1) PRIMARY KEY,
        report_id INT NOT NULL,
        file_path NVARCHAR(300) NOT NULL,
        created_at DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END");

            $photoStmt = $conn->prepare('INSERT INTO car_damage_photos (report_id, file_path) VALUES (:report_id, :file_path)');

            foreach ($_FILES['photos']['name'] as $index => $originalName) {
                if (empty($_FILES['photos']['tmp_name'][$index]) || !is_uploaded_file($_FILES['photos']['tmp_name'][$index])) {
                    continue;
                }

                $extension = strtolower(pathinfo($originalName, PATHINFO_EXTENSION));
                $allowedExtensions = ['jpg', 'jpeg', 'png', 'webp'];

                if (!in_array($extension, $allowedExtensions, true)) {
                    continue;
                }

                $safeName = 'damage_' . $reportId . '_' . uniqid('', true) . '.' . $extension;
                $targetPath = $uploadDir . DIRECTORY_SEPARATOR . $safeName;

                if (move_uploaded_file($_FILES['photos']['tmp_name'][$index], $targetPath)) {
                    $relativePath = 'uploads/damage_reports/' . $safeName;
                    $photoStmt->execute([
                        'report_id' => $reportId,
                        'file_path' => $relativePath
                    ]);
                }
            }
        }
    }

    $updateStmt = $conn->prepare('UPDATE cars SET status = :status WHERE plate_number = :plate');
    $updateStmt->execute([
        'status' => $status,
        'plate' => $plate
    ]);

    echo json_encode(['status' => 'success']);
} catch (PDOException $e) {
    echo json_encode(['status' => 'error', 'message' => 'Σφάλμα Βάσης: ' . $e->getMessage()]);
}
