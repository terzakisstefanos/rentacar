<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
rentacar_require_login(['admin']);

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
    <title>Admin Panel - RentACar</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css">
    <style>
        body { background: #f8f9fa; }
        
        .admin-nav {
            background: #1a1a1a;
            min-height: 100vh;
        }
        
        .admin-nav .nav-link {
            color: rgba(255,255,255,0.6);
            padding: 10px 16px;
            border-radius: 6px;
            margin: 2px 0;
            font-size: 0.9rem;
            transition: all 0.2s;
        }
        
        .admin-nav .nav-link:hover,
        .admin-nav .nav-link.active {
            color: white;
            background: rgba(255,255,255,0.1);
        }
        
        .admin-nav .nav-link i {
            width: 20px;
            margin-right: 8px;
            text-align: center;
        }
        
        .stat-box {
            background: white;
            border-radius: 8px;
            padding: 20px;
            box-shadow: 0 1px 8px rgba(0,0,0,0.06);
            border-left: 3px solid #0d6efd;
        }
        
        .stat-box.green { border-left-color: #198754; }
        .stat-box.yellow { border-left-color: #ffc107; }
        .stat-box.red { border-left-color: #dc3545; }
        
        .stat-box .number {
            font-size: 28px;
            font-weight: 700;
            color: #212529;
        }
        
        .stat-box .label {
            font-size: 0.8rem;
            color: #6c757d;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        
        .card {
            border: none;
            box-shadow: 0 1px 8px rgba(0,0,0,0.06);
            border-radius: 8px;
        }
        
        .card-header {
            background: white;
            border-bottom: 1px solid #eee;
        }
        
        .section-title {
            font-weight: 700;
            font-size: 1.1rem;
            color: #212529;
        }
        
        .btn-action {
            padding: 4px 10px;
            font-size: 0.85rem;
        }
    </style>
</head>
<body>
    <div class="container-fluid">
        <div class="row">
            
            <!-- Sidebar -->
            <div class="col-md-2 d-none d-md-block admin-nav p-0">
                <div class="p-3">
                    <h5 class="text-white mb-4 px-2">
                        <i class="fas fa-car me-2"></i>RentACar
                    </h5>
                    
                    <nav class="nav flex-column">
                        <a class="nav-link active" href="#" data-section="dashboard">
                            <i class="fas fa-th-large"></i>Dashboard
                        </a>
                        <a class="nav-link" href="#" data-section="fleet">
                            <i class="fas fa-car"></i>Στόλος
                        </a>
                        <a class="nav-link" href="#" data-section="contracts">
                            <i class="fas fa-file-contract"></i>Συμβόλαια
                        </a>
                        <a class="nav-link" href="#" data-section="damages">
                            <i class="fas fa-exclamation-triangle"></i>Ζημιές
                        </a>
                        <a class="nav-link" href="#" data-section="transfers">
                            <i class="fas fa-exchange-alt"></i>Μεταφορές
                        </a>
                        <a class="nav-link" href="#" data-section="users">
                            <i class="fas fa-users"></i>Χρήστες
                        </a>
                    </nav>
                </div>
                
                <div class="p-3 mt-auto" style="position: absolute; bottom: 0; width: 100%;">
                    <div class="text-white small mb-2 px-2">
                        <strong><?php echo htmlspecialchars($user['full_name'] ?? $user['username'] ?? 'Admin'); ?></strong>
                        <br><span class="text-white-50">Administrator</span>
                    </div>
                    <a href="logout.php" class="btn btn-outline-light btn-sm w-100">
                        <i class="fas fa-sign-out-alt me-1"></i>Logout
                    </a>
                </div>
            </div>
            
            <!-- Main Content -->
            <div class="col-md-10 ms-auto p-4">
                
                <!-- Dashboard Section -->
                <div id="section-dashboard">
                    <h4 class="mb-4 fw-bold text-dark">Dashboard</h4>
                    
                    <!-- Stats -->
                    <div class="row g-3 mb-4">
                        <div class="col-6 col-lg-3">
                            <div class="stat-box">
                                <div class="number" id="totalCars">-</div>
                                <div class="label">Συνολικά Οχήματα</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="stat-box green">
                                <div class="number" id="availableCars">-</div>
                                <div class="label">Διαθέσιμα</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="stat-box yellow">
                                <div class="number" id="rentedCars">-</div>
                                <div class="label">Νοικιασμένα</div>
                            </div>
                        </div>
                        <div class="col-6 col-lg-3">
                            <div class="stat-box red">
                                <div class="number" id="damagedCars">-</div>
                                <div class="label">Συνεργείο/Ζημιές</div>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Smart Assistant -->
                    <div class="card mb-4 bg-light border-0">
                        <div class="card-body">
                            <h6 class="fw-bold mb-3">
                                <i class="fas fa-lightbulb text-warning me-2"></i>Προτάσεις
                            </h6>
                            <div id="smartAssistant">
                                <span class="text-muted">Ανάλυση δεδομένων...</span>
                            </div>
                        </div>
                    </div>
                    
                    <!-- Active Contracts -->
                    <div class="card">
                        <div class="card-header">
                            <span class="section-title">
                                <i class="fas fa-file-contract me-2 text-muted"></i>Ενεργά Συμβόλαια
                            </span>
                        </div>
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">ID</th>
                                            <th>Πελάτης</th>
                                            <th>Όχημα</th>
                                            <th>Πινακίδα</th>
                                            <th>Επιστροφή</th>
                                            <th>Κατάσταση</th>
                                        </tr>
                                    </thead>
                                    <tbody id="activeContractsTable">
                                        <tr><td colspan="6" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Fleet Section -->
                <div id="section-fleet" style="display:none;">
                    <div class="d-flex justify-content-between align-items-center mb-4">
                        <h4 class="fw-bold text-dark mb-0">Διαχείριση Στόλου</h4>
                        <button class="btn btn-dark btn-sm" onclick="refreshFleet()">
                            <i class="fas fa-sync-alt me-1"></i>Ανανέωση
                        </button>
                    </div>
                    
                    <div class="card">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">Μοντέλο</th>
                                            <th>Πινακίδα</th>
                                            <th>Τοποθεσία</th>
                                            <th>Κατάσταση</th>
                                            <th class="text-end pe-4">Ενέργειες</th>
                                        </tr>
                                    </thead>
                                    <tbody id="fleetTableBody">
                                        <tr><td colspan="5" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Contracts Section -->
                <div id="section-contracts" style="display:none;">
                    <div class="d-flex justify-content-between align-items-center mb-4">
                        <h4 class="fw-bold text-dark mb-0">Συμβόλαια</h4>
                        <div class="input-group" style="max-width: 300px;">
                            <input type="text" id="contractSearch" class="form-control" placeholder="Αναζήτηση...">
                            <button class="btn btn-dark" onclick="searchContracts()">
                                <i class="fas fa-search"></i>
                            </button>
                        </div>
                    </div>
                    
                    <div class="card">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">ID</th>
                                            <th>Πελάτης</th>
                                            <th>Όχημα</th>
                                            <th>Παραλαβή</th>
                                            <th>Επιστροφή</th>
                                            <th>Κατάσταση</th>
                                            <th class="text-end pe-4">PDF</th>
                                        </tr>
                                    </thead>
                                    <tbody id="allContractsTable">
                                        <tr><td colspan="7" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Damages Section -->
                <div id="section-damages" style="display:none;">
                    <h4 class="mb-4 fw-bold text-dark">Ιστορικό Ζημιών</h4>
                    
                    <div class="card">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">Ημερομηνία</th>
                                            <th>Όχημα</th>
                                            <th>Πινακίδα</th>
                                            <th>Περιγραφή</th>
                                            <th>Κατάσταση</th>
                                        </tr>
                                    </thead>
                                    <tbody id="allDamagesTable">
                                        <tr><td colspan="5" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Transfers Section -->
                <div id="section-transfers" style="display:none;">
                    <h4 class="mb-4 fw-bold text-dark">Ιστορικό Μεταφορών</h4>
                    
                    <div class="card">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">Ημερομηνία</th>
                                            <th>Όχημα</th>
                                            <th>Πινακίδα</th>
                                            <th>Από</th>
                                            <th>Προς</th>
                                        </tr>
                                    </thead>
                                    <tbody id="transfersTable">
                                        <tr><td colspan="5" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
                <!-- Users Section -->
                <div id="section-users" style="display:none;">
                    <div class="d-flex justify-content-between align-items-center mb-4">
                        <h4 class="fw-bold text-dark mb-0">Χρήστες</h4>
                        <button class="btn btn-dark btn-sm" data-bs-toggle="modal" data-bs-target="#addUserModal">
                            <i class="fas fa-plus me-1"></i>Νέος Χρήστης
                        </button>
                    </div>
                    
                    <div class="card">
                        <div class="card-body p-0">
                            <div class="table-responsive">
                                <table class="table table-hover align-middle mb-0">
                                    <thead class="table-light">
                                        <tr>
                                            <th class="ps-4">Όνομα</th>
                                            <th>Username</th>
                                            <th>Email</th>
                                            <th>Ρόλος</th>
                                            <th>Τελευταία Σύνδεση</th>
                                        </tr>
                                    </thead>
                                    <tbody id="usersTable">
                                        <tr><td colspan="5" class="text-center py-4 text-muted">Φόρτωση...</td></tr>
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
                
            </div>
        </div>
    </div>
    
    <!-- Damage History Modal -->
    <div class="modal fade" id="damageHistoryModal" tabindex="-1">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title"><i class="fas fa-history me-2"></i>Ιστορικό Ζημιών</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4" id="damageHistoryBody"></div>
            </div>
        </div>
    </div>
    
    <!-- Transfer Modal -->
    <div class="modal fade" id="transferModal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title"><i class="fas fa-exchange-alt me-2"></i>Μεταφορά Οχήματος</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="text-center mb-3">
                        <h5 id="transferCarInfo" class="fw-bold"></h5>
                        <span class="badge bg-secondary fs-6" id="transferCarPlate"></span>
                    </div>
                    <div class="mb-3">
                        <label class="form-label fw-bold">Τρέχουσα Τοποθεσία</label>
                        <input type="text" id="currentLocation" class="form-control" readonly>
                    </div>
                    <div class="mb-4">
                        <label class="form-label fw-bold">Νέα Τοποθεσία</label>
                        <select id="newLocation" class="form-select">
                            <option value="">Επιλέξτε κατάστημα...</option>
                            <option value="Ηράκλειο">Ηράκλειο</option>
                            <option value="Αεροδρόμιο">Αεροδρόμιο</option>
                            <option value="Χερσόνησος">Χερσόνησος</option>
                            <option value="Άγιος Νικόλαος">Άγιος Νικόλαος</option>
                            <option value="Ρέθυμνο">Ρέθυμνο</option>
                            <option value="Χανιά">Χανιά</option>
                        </select>
                    </div>
                    <button type="button" id="confirmTransferBtn" class="btn btn-dark w-100 py-2 fw-bold">
                        <i class="fas fa-check me-2"></i>Επιβεβαίωση Μεταφοράς
                    </button>
                </div>
            </div>
        </div>
    </div>
    
    <!-- Add User Modal -->
    <div class="modal fade" id="addUserModal" tabindex="-1">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title"><i class="fas fa-user-plus me-2"></i>Νέος Χρήστης</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="mb-3">
                        <label class="form-label">Ονοματεπώνυμο</label>
                        <input type="text" id="newUserFullname" class="form-control">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Username</label>
                        <input type="text" id="newUserUsername" class="form-control">
                    </div>
                    <div class="mb-3">
                        <label class="form-label">Password</label>
                        <input type="password" id="newUserPassword" class="form-control">
                    </div>
                    <div class="mb-4">
                        <label class="form-label">Ρόλος</label>
                        <select id="newUserRole" class="form-select">
                            <option value="sales">Sales</option>
                            <option value="washer">Washer</option>
                            <option value="mechanic">Mechanic</option>
                            <option value="admin">Admin</option>
                        </select>
                    </div>
                    <button type="button" id="addUserBtn" class="btn btn-dark w-100 py-2 fw-bold">
                        <i class="fas fa-plus me-2"></i>Προσθήκη
                    </button>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="admin.js"></script>
</body>
</html>