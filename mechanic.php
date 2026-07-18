<?php
declare(strict_types=1);

require_once __DIR__ . '/includes/auth.php';
rentacar_require_login(['mechanic', 'admin']);

$user = rentacar_current_user();
?>
<!DOCTYPE html>
<html lang="el">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mechanic - RentACar</title>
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
            <span class="navbar-brand mb-0 h1">RentACar Mechanic</span>
            <div class="ms-auto d-flex align-items-center gap-2">
                <span class="badge bg-secondary"><?php echo htmlspecialchars($user['full_name'] ?? $user['username'] ?? 'User'); ?></span>
                <a class="btn btn-sm btn-outline-light" href="logout.php">Logout</a>
            </div>
        </div>
    </nav>

    <div class="container pb-5">
        
        <div class="d-flex justify-content-between align-items-center mb-4">
            <h5 class="fw-bold text-dark mb-0">
                <i class="fas fa-tools me-2 text-muted"></i>Οχήματα στο Συνεργείο
            </h5>
            <button class="btn btn-dark btn-sm" onclick="location.reload()">
                <i class="fas fa-sync-alt me-1"></i>Ανανέωση
            </button>
        </div>

        <div class="row" id="carsContainer">
            <div class="col-12 text-center py-5 text-muted">
                <i class="fas fa-spinner fa-spin me-2"></i>Φόρτωση...
            </div>
        </div>

    </div>

    <!-- Action Modal -->
    <div class="modal fade" id="actionModal" tabindex="-1">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content">
                <div class="modal-header bg-dark text-white">
                    <h5 class="modal-title">
                        <i class="fas fa-tools me-2"></i>Λεπτομέρειες Ζημιάς
                    </h5>
                    <button type="button" class="btn-close btn-close-white" data-bs-dismiss="modal"></button>
                </div>
                <div class="modal-body p-4">
                    <div class="text-center mb-4">
                        <h5 id="carModel" class="fw-bold"></h5>
                        <span id="carPlate" class="badge bg-secondary fs-6"></span>
                    </div>
                    
                    <div class="bg-light p-3 rounded mb-4">
                        <small class="text-muted text-uppercase fw-bold">Περιγραφή Ζημιάς</small>
                        <p id="carNotes" class="mb-0 mt-2"></p>
                    </div>
                    
                    <div id="carPhotos" class="row g-2 mb-4"></div>
                    
                    <hr>
                    
                    <button class="btn btn-warning text-dark w-100 py-2 mb-2 fw-bold" onclick="updateStatus('Βρώμικο')">
                        <i class="fas fa-check me-2"></i>Επισκευάστηκε - Για Πλύσιμο
                    </button>
                    <button class="btn btn-success w-100 py-2 fw-bold" onclick="updateStatus('Διαθέσιμο')">
                        <i class="fas fa-check-circle me-2"></i>Επισκευάστηκε & Καθαρό
                    </button>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script>
        let currentPlate = '';
        
        document.addEventListener('DOMContentLoaded', loadCars);
        
        function loadCars() {
            fetch('api/get_cars.php', { credentials: 'same-origin' })
                .then(res => res.json())
                .then(data => {
                    const container = document.getElementById('carsContainer');
                    
                    if (data.status === 'success') {
                        const mechanicCars = data.data.filter(car => 
                            car.status === 'Συνεργείο' || car.status === 'Χαλασμένο'
                        );
                        
                        if (mechanicCars.length === 0) {
                            container.innerHTML = `
                                <div class="col-12 text-center py-5">
                                    <i class="fas fa-check-circle fa-3x text-success mb-3"></i>
                                    <h6 class="text-success">Κανένα όχημα στο συνεργείο</h6>
                                </div>
                            `;
                            return;
                        }
                        
                        container.innerHTML = '';
                        
                        mechanicCars.forEach(car => {
                            fetch('api/get_damage_history.php?plate=' + encodeURIComponent(car.plate_number), { credentials: 'same-origin' })
                                .then(res => res.json())
                                .then(damageData => {
                                    let notes = 'Δεν υπάρχει καταγεγραμμένη περιγραφή ζημιάς.';
                                    
                                    if (damageData.status === 'success' && damageData.data.length > 0) {
                                        notes = damageData.data[0].description;
                                    }
                                    
                                    const cardDiv = document.createElement('div');
                                    cardDiv.className = 'col-12 col-md-6 col-lg-4 mb-3';
                                    cardDiv.innerHTML = `
                                        <div class="card h-100">
                                            <div class="card-body">
                                                <div class="d-flex justify-content-between align-items-start mb-3">
                                                    <div>
                                                        <h6 class="fw-bold mb-1">${car.brand} ${car.model}</h6>
                                                        <span class="badge bg-secondary">${car.plate_number}</span>
                                                    </div>
                                                    <span class="badge bg-danger">${car.status}</span>
                                                </div>
                                                
                                                <div class="bg-light p-2 rounded mb-3" style="font-size: 0.85rem;">
                                                    <small class="text-muted">Περιγραφή:</small><br>
                                                    ${notes.substring(0, 100)}${notes.length > 100 ? '...' : ''}
                                                </div>
                                                
                                                <div class="d-grid gap-2">
                                                    <button class="btn btn-warning btn-sm text-dark fw-bold" 
                                                        onclick="updateStatusCar('${car.plate_number}', 'Βρώμικο')">
                                                        <i class="fas fa-check me-1"></i>Επισκευάστηκε - Για Πλύσιμο
                                                    </button>
                                                    <button class="btn btn-success btn-sm fw-bold" 
                                                        onclick="updateStatusCar('${car.plate_number}', 'Διαθέσιμο')">
                                                        <i class="fas fa-check-circle me-1"></i>Επισκευάστηκε & Καθαρό
                                                    </button>
                                                    <button class="btn btn-outline-dark btn-sm" 
                                                        onclick="openDetails('${car.plate_number}', '${car.brand} ${car.model}')">
                                                        <i class="fas fa-info-circle me-1"></i>Λεπτομέρειες
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    `;
                                    container.appendChild(cardDiv);
                                })
                                .catch(err => {
                                    console.error('Error loading damage history:', err);
                                });
                        });
                    }
                })
                .catch(err => {
                    console.error('Error loading cars:', err);
                    document.getElementById('carsContainer').innerHTML = '<div class="col-12 text-center py-5 text-danger">Σφάλμα φόρτωσης οχημάτων.</div>';
                });
        }
        
        function updateStatusCar(plate, status) {
            if (!confirm('Επιβεβαίωση της αλλαγής;')) return;
            
            fetch('api/update_car_status.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                credentials: 'same-origin',
                body: JSON.stringify({ plate, status })
            })
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    location.reload();
                } else {
                    alert('Σφάλμα: ' + data.message);
                }
            })
            .catch(err => {
                alert('Σφάλμα σύνδεσης με τον server.');
            });
        }
        
        function openDetails(plate, model) {
            currentPlate = plate;
            document.getElementById('carModel').textContent = model;
            document.getElementById('carPlate').textContent = plate;
            
            fetch('api/get_damage_history.php?plate=' + encodeURIComponent(plate), { credentials: 'same-origin' })
                .then(res => res.json())
                .then(data => {
                    if (data.status === 'success' && data.data.length > 0) {
                        const damage = data.data[0];
                        document.getElementById('carNotes').textContent = damage.description;
                        
                        const photosDiv = document.getElementById('carPhotos');
                        photosDiv.innerHTML = '';
                        
                        if (damage.photos) {
                            try {
                                const photos = JSON.parse(damage.photos);
                                photos.forEach(photo => {
                                    photosDiv.innerHTML += `
                                        <div class="col-6 col-md-4">
                                            <img src="${photo}" class="img-fluid rounded" style="cursor:pointer; max-height: 200px; width: 100%; object-fit: cover;" onclick="window.open('${photo}', '_blank')">
                                        </div>
                                    `;
                                });
                            } catch(e) {
                                photosDiv.innerHTML = '<p class="text-muted">Δεν υπάρχουν διαθέσιμες φωτογραφίες.</p>';
                            }
                        } else {
                            photosDiv.innerHTML = '<p class="text-muted">Δεν υπάρχουν φωτογραφίες για αυτή τη ζημιά.</p>';
                        }
                    } else {
                        document.getElementById('carNotes').textContent = 'Δεν υπάρχει καταγεγραμμένη περιγραφή.';
                        document.getElementById('carPhotos').innerHTML = '';
                    }
                    
                    new bootstrap.Modal(document.getElementById('actionModal')).show();
                })
                .catch(err => {
                    alert('Σφάλμα φόρτωσης λεπτομερειών ζημιάς.');
                });
        }
        
        function updateStatus(status) {
            bootstrap.Modal.getInstance(document.getElementById('actionModal')).hide();
            updateStatusCar(currentPlate, status);
        }
    </script>
</body>
</html>