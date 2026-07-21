<?php
declare(strict_types=1);

require_once __DIR__ . '/../includes/auth.php';
rentacar_require_login(['sales', 'admin']);

header('Content-Type: application/json; charset=utf-8');

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    echo json_encode(['status' => 'error', 'message' => 'Μη επιτρεπτή μέθοδος.']);
    exit;
}

$input = json_decode(file_get_contents('php://input'), true);

// ============================================
// CONFIG - Ο ΠΕΛΑΤΗΣ ΒΑΖΕΙ ΤΑ ΔΙΚΑ ΤΟΥ
// ============================================
$mydataConfig = [
    'test_mode' => true,  // false για παραγωγικό
    'test_url' => 'https://mydata-dev.aade.gr/SendInvoices',
    'prod_url' => 'https://mydata.aade.gr/SendInvoices',
    'afm' => $input['afm'] ?? '123456789',
    'api_key' => $input['api_key'] ?? '',
];

// Διάλεξε URL
$url = $mydataConfig['test_mode'] ? $mydataConfig['test_url'] : $mydataConfig['prod_url'];

// Στοιχεία συμβολαίου
$contractId = $input['contractId'] ?? '0';
$customerName = $input['customerName'] ?? '';
$netTotal = $input['netTotal'] ?? 0;
$vatAmount = round($netTotal * 0.24, 2);
$grossTotal = round($netTotal + $vatAmount, 2);

// Δημιουργία XML
$xml = '<?xml version="1.0" encoding="UTF-8"?>
<InvoicesDoc xmlns="http://www.aade.gr/myDATA/invoice/v1.0">
    <invoice>
        <issuer>
            <vatNumber>' . htmlspecialchars($mydataConfig['afm']) . '</vatNumber>
            <country>GR</country>
            <branch>0</branch>
        </issuer>
        <counterpart>
            <vatNumber>999999999</vatNumber>
            <country>GR</country>
            <name>' . htmlspecialchars($customerName) . '</name>
        </counterpart>
        <invoiceHeader>
            <series>RENT</series>
            <aa>' . $contractId . '</aa>
            <issueDate>' . date('Y-m-d') . '</issueDate>
            <invoiceType>1.1</invoiceType>
            <currency>EUR</currency>
            <movePurpose>1</movePurpose>
        </invoiceHeader>
        <invoiceDetails>
            <lineNumber>1</lineNumber>
            <netValue>' . $netTotal . '</netValue>
            <vatCategory>1</vatCategory>
            <vatAmount>' . $vatAmount . '</vatAmount>
            <vatExemptionCategory>0</vatExemptionCategory>
            <incomeClassification>
                <classificationType>E3_561_001</classificationType>
                <classificationCategory>category1_1</classificationCategory>
                <amount>' . $netTotal . '</amount>
            </incomeClassification>
        </invoiceDetails>
        <invoiceSummary>
            <totalNetValue>' . $netTotal . '</totalNetValue>
            <totalVatAmount>' . $vatAmount . '</totalVatAmount>
            <totalGrossValue>' . $grossTotal . '</totalGrossValue>
            <incomeClassification>
                <classificationType>E3_561_001</classificationType>
                <classificationCategory>category1_1</classificationCategory>
                <amount>' . $netTotal . '</amount>
            </incomeClassification>
        </invoiceSummary>
    </invoice>
</InvoicesDoc>';

// Headers
$headers = [
    'Content-Type: application/xml',
    'Accept: application/json',
];

// Αν υπάρχει API key, το προσθέτουμε
if (!empty($mydataConfig['api_key'])) {
    $headers[] = 'aade-user-id: ' . $mydataConfig['afm'];
    $headers[] = 'ocp-apim-subscription-key: ' . $mydataConfig['api_key'];
}

// Αποστολή
$ch = curl_init($url);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $xml);
curl_setopt($ch, CURLOPT_HTTPHEADER, $headers);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
curl_setopt($ch, CURLOPT_TIMEOUT, 30);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
$curlError = curl_error($ch);
curl_close($ch);

// Αποτέλεσμα
$result = [
    'status' => $httpCode === 200 ? 'success' : 'error',
    'http_code' => $httpCode,
    'response' => $response ? json_decode($response, true) : null,
    'curl_error' => $curlError ?: null,
    'message' => ''
];

if ($httpCode === 200) {
    $result['message'] = 'Το παραστατικό στάλθηκε επιτυχώς στο myDATA.';
} elseif ($httpCode === 401 || $httpCode === 403) {
    $result['message'] = 'Σφάλμα αυθεντικοποίησης. Ελέγξτε το API key.';
} elseif ($httpCode === 0) {
    $result['message'] = 'Αδυναμία σύνδεσης με ΑΑΔΕ. Ελέγξτε το internet.';
} else {
    $result['message'] = 'Σφάλμα ΑΑΔΕ (HTTP ' . $httpCode . ').';
}

// Αποθήκευση στο log
$logDir = __DIR__ . '/../logs';
if (!is_dir($logDir)) mkdir($logDir, 0755, true);
file_put_contents(
    $logDir . '/mydata_' . date('Y-m-d') . '.log',
    date('Y-m-d H:i:s') . ' | Contract: ' . $contractId . ' | HTTP: ' . $httpCode . ' | ' . $result['message'] . "\n",
    FILE_APPEND
);

echo json_encode($result, JSON_UNESCAPED_UNICODE);