<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
rentacar_require_login(['mechanic', 'admin']);
?>
<!DOCTYPE html>
<html lang="el">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mechanic</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body class="bg-light">
    <div class="container py-4">
        <div class="d-flex justify-content-between align-items-center mb-4">
            <div>
                <h1 class="h3 mb-1">Σελίδα Μηχανικού</h1>
                <div class="text-muted">Οχήματα χαλασμένα και συνεργείο</div>
            </div>
            <a class="btn btn-outline-dark" href="/rentacar/logout.php">Logout</a>
        </div>
        <div class="alert alert-warning">Επόμενο βήμα: θα μπει εδώ η διαχείριση Χαλασμένο → Διαθέσιμο.</div>
    </div>
</body>
</html>
