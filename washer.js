document.addEventListener('DOMContentLoaded', function() {
    
    loadCars();
    
    // Submit damage
    document.getElementById('submitDamageBtn').addEventListener('click', async function() {
        const plate = document.getElementById('damagePlate').value.trim().toUpperCase();
        const note = document.getElementById('damageNote').value.trim();
        const photosInput = document.getElementById('damagePhotos');
        
        if (!plate) {
            alert('Παρακαλώ εισάγετε πινακίδα.');
            return;
        }
        
        if (!note) {
            alert('Παρακαλώ περιγράψτε τη ζημιά.');
            return;
        }
        
        const btn = this;
        const originalHTML = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Αποθήκευση...';
        btn.disabled = true;
        
        // Convert photos
        const files = photosInput.files;
// Προσωρινά χωρίς φωτογραφίες
for (let i = 0; i < Math.min(files.length, 1); i++) {
    photos.push(await fileToBase64(files[i]));
}
        
        fetch('api/report_damage.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plate, note, photos })
        })
        .then(res => res.json())
        .then(data => {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            
            if (data.status === 'success') {
                alert('Η ζημιά καταχωρήθηκε με επιτυχία!');
                
                document.getElementById('damagePlate').value = '';
                document.getElementById('damageNote').value = '';
                document.getElementById('damagePhotos').value = '';
                
                bootstrap.Modal.getInstance(document.getElementById('damageModal')).hide();
                loadCars();
            } else {
                alert('Σφάλμα: ' + data.message);
            }
        })
        .catch(err => {
            btn.innerHTML = originalHTML;
            btn.disabled = false;
            alert('Σφάλμα επικοινωνίας με τον server.');
        });
    });
    
});

function loadCars() {
    const locationFilter = document.getElementById('locationFilter')?.value || '';
    
    fetch('api/get_cars.php')
        .then(res => res.json())
        .then(data => {
            const tbody = document.getElementById('carsTableBody');
            
            if (data.status === 'success') {
                // Filter dirty cars
                let dirtyCars = data.data.filter(car => car.status === 'Βρώμικο');
                
                // Filter by location if selected
                if (locationFilter) {
                    dirtyCars = dirtyCars.filter(car => car.location === locationFilter);
                }
                
                document.getElementById('carsCount').textContent = dirtyCars.length;
                
                if (dirtyCars.length > 0) {
                    tbody.innerHTML = dirtyCars.map(car => `
                        <tr>
                            <td class="ps-4 fw-bold">${car.brand} ${car.model}</td>
                            <td><span class="badge bg-secondary fs-6">${car.plate_number}</span></td>
                            <td>${car.location || 'Ηράκλειο'}</td>
                            <td class="text-end pe-4">
                                <button class="btn btn-success btn-sm px-3" onclick="markAsClean('${car.plate_number}')">
                                    <i class="fas fa-check me-1"></i>Καθαρό
                                </button>
                            </td>
                        </tr>
                    `).join('');
                } else {
                    tbody.innerHTML = '<tr><td colspan="4" class="text-center py-4 text-success fw-bold">Όλα τα οχήματα είναι καθαρά!</td></tr>';
                }
            }
        });
}
function markAsClean(plate) {
    if (!confirm('Επιβεβαίωση: Το όχημα είναι καθαρό;')) return;
    
    fetch('api/update_car_status.php', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plate: plate, status: 'Διαθέσιμο' })
    })
    .then(res => res.json())
    .then(data => {
        if (data.status === 'success') {
            loadCars();
        } else {
            alert('Σφάλμα: ' + data.message);
        }
    })
    .catch(err => {
        alert('Σφάλμα δικτύου.');
    });
}

function refreshCars() {
    loadCars();
}

function fileToBase64(file) {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.readAsDataURL(file);
        reader.onload = () => resolve(reader.result);
        reader.onerror = error => reject(error);
    });
}