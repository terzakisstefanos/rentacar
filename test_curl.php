<?php
echo 'Curl enabled: ' . (function_exists('curl_version') ? 'YES' : 'NO') . '<br>';

if (function_exists('curl_version')) {
    $ch = curl_init('https://www.aade.gr');
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_SSL_VERIFYPEER, false);
    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $error = curl_error($ch);
    curl_close($ch);
    
    echo 'HTTP Code: ' . $httpCode . '<br>';
    echo 'Error: ' . $error . '<br>';
}