<?php
declare(strict_types=1);

require_once __DIR__ . '/auth.php';
rentacar_require_login(['washer', 'admin']);

$user = rentacar_current_user();
?>
<!DOCTYPE html>
<html lang="el">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Wash Dashboard</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        :root {
            --washer-ink: #0f172a;
            --washer-ink-2: #1e293b;
            --washer-accent: #14b8a6;
            --washer-accent-2: #0ea5e9;
            --washer-warm: #f59e0b;
            --washer-bg: #eef2ff;
        }

        body {
            background:
                radial-gradient(circle at top left, rgba(20, 184, 166, 0.10), transparent 28%),
                radial-gradient(circle at top right, rgba(14, 165, 233, 0.11), transparent 25%),
                linear-gradient(180deg, #f8fafc 0%, var(--washer-bg) 100%);
        }

        .hero-card {
            background: linear-gradient(135deg, var(--washer-ink) 0%, var(--washer-ink-2) 55%, #334155 100%);
            color: #fff;
            border: 0;
            overflow: hidden;
            position: relative;
        }

        .hero-card::after {
            content: '';
            position: absolute;
            inset: auto -20% -30% auto;
            width: 240px;
            height: 240px;
            border-radius: 999px;
            background: radial-gradient(circle, rgba(20,184,166,.32) 0%, rgba(20,184,166,0) 68%);
            pointer-events: none;
        }

        .soft-card {
            border: 0;
            box-shadow: 0 16px 40px rgba(15,23,42,.10);
            backdrop-filter: blur(8px);
        }

        .badge-clean { background: linear-gradient(135deg, #16a34a, #22c55e); }
        .badge-dirty { background: linear-gradient(135deg, #f59e0b, #fbbf24); color: #111827; }
        .badge-broken { background: linear-gradient(135deg, #dc2626, #ef4444); }

        .washer-btn-primary {
            background: linear-gradient(135deg, var(--washer-accent), var(--washer-accent-2));
            border: 0;
            color: #fff;
            box-shadow: 0 10px 24px rgba(14,165,233,.22);
        }

        .washer-btn-primary:hover,
        .washer-btn-primary:focus {
            color: #fff;
            filter: brightness(1.02);
        }

        .washer-btn-outline {
            border-color: rgba(255,255,255,.55);
            color: #fff;
        }

        .washer-btn-outline:hover,
        .washer-btn-outline:focus {
            background: rgba(255,255,255,.12);
            color: #fff;
            border-color: rgba(255,255,255,.8);
        }

        .section-label {
            letter-spacing: .08em;
            text-transform: uppercase;
            font-size: .75rem;
            font-weight: 700;
            color: #64748b;
        }

        .table thead.table-dark th {
            background: linear-gradient(135deg, var(--washer-ink), var(--washer-ink-2));
        }

        .table > :not(caption) > * > * {
            padding: .9rem .85rem;
        }
    </style>
</head>
<body>
    <nav class="navbar navbar-dark bg-dark mb-4">
        <div class="container d-flex">
            <span class="navbar-brand mb-0 h1">RentACar Washer</span>
            <div class="ms-auto d-flex align-items-center gap-2">
                <span class="badge bg-secondary"><?php echo htmlspecialchars($user['full_name'] ?? $user['username'] ?? 'User', ENT_QUOTES, 'UTF-8'); ?></span>
                <span class="badge bg-light text-dark"><?php echo htmlspecialchars($user['role'] ?? 'washer', ENT_QUOTES, 'UTF-8'); ?></span>
                <a class="btn btn-sm btn-outline-light" href="/rentacar/logout.php">Logout</a>
            </div>
        </div>
    </nav>

    <div class="container pb-5">
        <div class="row g-4 mb-4 align-items-stretch">
            <div class="col-lg-7">
                <div class="card hero-card soft-card rounded-4 h-100">
                    <div class="card-body p-4 p-md-5 d-flex flex-column justify-content-center">
                        <div class="section-label text-white-50 mb-2">Washer dashboard</div>
                        <h2 class="fw-bold mb-3">Καθαρά οχήματα, γρήγορη δήλωση ζημιάς</h2>
                        <div class="d-flex gap-2 flex-wrap">
                            <button id="showScheduleBtn" class="btn washer-btn-primary fw-bold px-4" data-bs-toggle="collapse" data-bs-target="#scheduleCollapse">Πρόγραμμα</button>
                            <button id="openDamageModalBtn" class="btn washer-btn-outline fw-bold px-4" data-bs-toggle="modal" data-bs-target="#damageModal">Δήλωση Ζημιάς</button>
                            <button id="refreshCarsBtn" class="btn btn-outline-light fw-bold px-4">Ανανέωση Οχημάτων</button>
                        </div>
                    </div>
                </div>
            </div>
            <div class="col-lg-5">
                <div class="card soft-card rounded-4 h-100">
                    <div class="card-body p-4 text-center d-flex flex-column justify-content-center">
                        <div class="section-label mb-2">Ημερολόγιο</div>
                        <input type="date" id="scheduleDate" class="form-control form-control-lg mb-4 text-center fw-bold" style="cursor:pointer;">
                    </div>
                </div>
            </div>
        </div>

        <div class="collapse show" id="scheduleCollapse">
            <div class="card soft-card rounded-4 mb-4">
                <div class="card-body p-4">
                    <div class="d-flex justify-content-between align-items-center mb-3">
                        <div>
                            <h4 class="mb-1" id="scheduleTitle">Πρόγραμμα Ημέρας</h4>
                        </div>
                    </div>
                    <div class="table-responsive">
                        <table class="table table-striped table-hover align-middle">
                            <thead class="table-dark">
                                <tr>
                                    <th>Πελάτης</th>
                                    <th>Αυτοκίνητο</th>
                                    <th>Πινακίδα</th>
                                    <th>Ενέργεια</th>
                                    <th>Ώρα</th>
                                </tr>
                            </thead>
                            <tbody id="scheduleTableBody"></tbody>
                        </table>
                    </div>
                </div>
            </div>
        </div>

        <div class="card soft-card rounded-4">
            <div class="card-body p-4">
                <div class="d-flex justify-content-between align-items-center mb-3">
                    <div>
                        <h4 class="mb-1">Οχήματα στο Πλύσιμο</h4>
                    </div>
                </div>
                <div class="table-responsive">
                    <table class="table align-middle">
                        <thead>
                            <tr>
                                <th>Μάρκα & Μοντέλο</th>
                                <th>Πινακίδα</th>
                                <th>Κατάσταση</th>
                                <th class="text-end">Ενέργειες</th>
                            </tr>
                        </thead>
                        <tbody id="washCarsTableBody"></tbody>
                    </table>
                </div>
            </div>
        </div>
    </div>

    <div class="modal fade" id="damageModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title">Δήλωση Ζημιάς</h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="mb-3">
                        <label class="form-label small text-muted">Πινακίδα</label>
                        <input type="text" id="damagePlate" class="form-control" placeholder="Πληκτρολόγησε πινακίδα ή άνοιξε από το όχημα">
                    </div>
                    <div class="mb-3">
                        <label class="form-label small text-muted">Περιγραφή Ζημιάς</label>
                        <textarea id="damageNote" class="form-control" rows="4" placeholder="Περιέγραψε τι βρήκες"></textarea>
                    </div>
                    <div class="mb-3">
                        <label class="form-label small text-muted">Φωτογραφίες Ζημιάς</label>
                        <input type="file" id="damagePhotos" class="form-control" accept="image/*" multiple capture="environment">
                        <div class="form-text">Μπορείς να βάλεις 1 ή περισσότερες φωτογραφίες.</div>
                    </div>
                    <button type="button" id="submitDamageBtn" class="btn btn-danger w-100 fw-bold">Καταχώρηση Ζημιάς</button>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="washer.js"></script>
</body>
</html>

