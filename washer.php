<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
rentacar_require_login(['washer', 'admin']);

$user = rentacar_current_user();
?>
<!DOCTYPE html>
<html lang="el">
<head>
    <meta name="apple-mobile-web-app-capable" content="yes">
<meta name="apple-mobile-web-app-status-bar-style" content="black">
<meta name="apple-mobile-web-app-title" content="RentACar">
<link rel="apple-touch-icon" href="icon-192.png">
<link rel="manifest" href="manifest.json">
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Washer - RentACar</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        body { background: #f8f9fa; }
        .card { border: none; box-shadow: 0 2px 12px rgba(0,0,0,0.06); border-radius: 12px; }
    </style>
</head>
<body>

    <nav class="navbar navbar-dark bg-dark mb-4">
        <div class="container">
            <span class="navbar-brand mb-0 h1">RentACar Washer</span>
            <div class="ms-auto d-flex align-items-center gap-2">
                <span class="badge bg-secondary"><?php echo htmlspecialchars($user['full_name'] ?? $user['username'] ?? 'User'); ?></span>
                <a class="btn btn-sm btn-outline-light" href="logout.php">Logout</a>
            </div>
        </div>
    </nav>

    <div class="container pb-5">
        
        <!-- Action Buttons -->
        <div class="row g-3 mb-4">
            <div class="col-6">
                <button class="btn btn-dark w-100 py-3 shadow-sm" onclick="refreshCars()">
                    <i class="fas fa-sync-alt me-2"></i>Ανανέωση
                </button>
            </div>
            <div class="col-6">
                <button class="btn btn-danger w-100 py-3 shadow-sm" data-bs-toggle="modal" data-bs-target="#damageModal">
                    <i class="fas fa-exclamation-triangle me-2"></i>Δήλωση Ζημιάς
                </button>
            </div>
        </div>

        <!-- Cars Table -->
<div class="card">
    <div class="card-header bg-white border-0 pt-3">
        <div class="row align-items-center">
            <div class="col-md-6">
                <h5 class="fw-bold mb-0">
                    <i class="fas fa-car me-2 text-muted"></i>Οχήματα για Πλύσιμο
                    <span class="badge bg-warning text-dark ms-2" id="carsCount">0</span>
                </h5>
            </div>
            <div class="col-md-3 ms-auto">
                <select id="locationFilter" class="form-select" onchange="loadCars()">
                    <option value="">Όλες οι τοποθεσίες</option>
                    <option value="Ηράκλειο">Ηράκλειο</option>
                    <option value="Αεροδρόμιο">Αεροδρόμιο</option>
                    <option value="Χερσόνησος">Χερσόνησος</option>
                    <option value="Άγιος Νικόλαος">Άγιος Νικόλαος</option>
                    <option value="Ρέθυμνο">Ρέθυμνο</option>
                    <option value="Χανιά">Χανιά</option>
                </select>
            </div>
        </div>
    </div>
            <div class="card-body p-0">
                <div class="table-responsive">
                    <table class="table table-hover align-middle mb-0">
                        <thead class="table-light">
    <tr>
        <th class="ps-4">Μοντέλο</th>
        <th>Πινακίδα</th>
        <th>Τοποθεσία</th>
        <th class="text-end pe-4">Ενέργεια</th>
    </tr>
</thead>
                        <tbody id="carsTableBody">
                            <tr>
                                <td colspan="3" class="text-center py-4 text-muted">
                                    <i class="fas fa-spinner fa-spin me-2"></i>Φόρτωση...
                                </td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </div>
        </div>

    </div>

    <!-- Damage Modal -->
    <div class="modal fade" id="damageModal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title">
                        <i class="fas fa-exclamation-triangle me-2"></i>Δήλωση Ζημιάς
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="mb-3">
                        <label class="form-label fw-bold">Πινακίδα Οχήματος</label>
                        <input type="text" id="damagePlate" class="form-control form-control-lg text-uppercase fw-bold text-center" 
                               placeholder="Π.χ. ΙΜΚ1234" style="letter-spacing: 2px;">
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold">Περιγραφή Ζημιάς</label>
                        <textarea id="damageNote" class="form-control" rows="4" 
                                  placeholder="Περιέγραψε τι βρήκες..."></textarea>
                    </div>
                    <div class="mb-4">
                        <label class="form-label fw-bold">Φωτογραφίες</label>
                        <input type="file" id="damagePhotos" class="form-control" accept="image/*" multiple capture="environment">
                    </div>
                    <button type="button" id="submitDamageBtn" class="btn btn-danger w-100 py-3 fw-bold">
                        <i class="fas fa-check me-2"></i>Καταχώρηση Ζημιάς
                    </button>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="washer.js"></script>
</body>
</html>