<?php
declare(strict_types=1);

date_default_timezone_set('Europe/Athens');

$serverName = 'localhost';
$database = 'RentACarDB';

function rentacar_pdo(): PDO
{
    global $serverName, $database;

    $conn = new PDO("sqlsrv:server=$serverName;Database=$database");
    $conn->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

    return $conn;
}
