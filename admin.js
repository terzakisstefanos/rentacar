document.addEventListener('DOMContentLoaded', function() {
    
    var navLinks = document.querySelectorAll('.admin-nav .nav-link');
    var sections = {
        'dashboard': document.getElementById('section-dashboard'),
        'fleet': document.getElementById('section-fleet'),
        'contracts': document.getElementById('section-contracts'),
        'damages': document.getElementById('section-damages'),
        'transfers': document.getElementById('section-transfers'),
        'users': document.getElementById('section-users')
    };
    
    navLinks.forEach(function(link) {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            navLinks.forEach(function(l) { l.classList.remove('active'); });
            this.classList.add('active');
            var section = this.getAttribute('data-section');
            Object.values(sections).forEach(function(s) { s.style.display = 'none'; });
            sections[section].style.display = 'block';
            loadSection(section);
        });
    });
    
    function loadSection(section) {
        switch(section) {
            case 'dashboard': loadDashboard(); break;
            case 'fleet': window.refreshFleet(); break;
            case 'contracts': loadAllContracts(); break;
            case 'damages': loadAllDamages(); break;
            case 'transfers': loadTransfers(); break;
            case 'users': loadUsers(); break;
        }
    }
    
    function loadDashboard() {
        fetch('api/get_cars.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                if (data.status === 'success') {
                    var cars = data.data;
                    document.getElementById('totalCars').textContent = cars.length;
                    document.getElementById('availableCars').textContent = cars.filter(function(c) { return c.status === 'Διαθέσιμο'; }).length;
                    document.getElementById('rentedCars').textContent = cars.filter(function(c) { return c.status === 'Νοικιασμένο'; }).length;
                    document.getElementById('damagedCars').textContent = cars.filter(function(c) { return c.status === 'Χαλασμένο' || c.status === 'Συνεργείο'; }).length;
                }
            });
    }
    
    window.refreshFleet = function() {
        var filter = document.getElementById('fleetLocationFilter');
        var val = filter ? filter.value : '';

        fetch('api/get_cars.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var cars = data.data;
                if (val) cars = cars.filter(function(car) { return (car.location || 'Ηράκλειο') === val; });
                
                var tbody = document.getElementById('fleetTableBody');
                if (!tbody) return;
                
                if (cars.length === 0) {
                    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">Δεν βρέθηκαν οχήματα.</td></tr>';
                    return;
                }
                
                var grouped = {};
                cars.forEach(function(car) {
                    var loc = car.location || 'Ηράκλειο';
                    if (!grouped[loc]) grouped[loc] = [];
                    grouped[loc].push(car);
                });
                
                tbody.innerHTML = '';
                Object.keys(grouped).sort().forEach(function(loc) {
                    tbody.innerHTML += '<tr class="table-secondary"><td colspan="5" class="ps-4 fw-bold small">' + loc + ' (' + grouped[loc].length + ')</td></tr>';
                    grouped[loc].forEach(function(car) {
                        var bc = {'Διαθέσιμο':'bg-success','Νοικιασμένο':'bg-warning text-dark','Βρώμικο':'bg-warning text-dark','Χαλασμένο':'bg-danger','Συνεργείο':'bg-danger'}[car.status] || 'bg-secondary';
                        tbody.innerHTML += '<tr><td class="ps-4 fw-bold">' + car.brand + ' ' + car.model + '</td><td><span class="badge bg-secondary">' + car.plate_number + '</span></td><td>' + (car.location || 'Ηράκλειο') + '</td><td><span class="badge ' + bc + '">' + car.status + '</span></td><td class="text-end pe-4"><button class="btn btn-sm btn-outline-dark" onclick="window.showDamageHistory(\'' + car.plate_number + '\',\'' + car.brand + ' ' + car.model + '\')"><i class="fas fa-history"></i></button> <button class="btn btn-sm btn-outline-dark" onclick="window.openTransfer(\'' + car.plate_number + '\',\'' + car.brand + ' ' + car.model + '\',\'' + (car.location || 'Ηράκλειο') + '\')"><i class="fas fa-exchange-alt"></i></button></td></tr>';
                    });
                });
            });
    };
    
    function loadAllContracts() {
        fetch('api/get_all_contracts.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var tbody = document.getElementById('allContractsTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(function(c) {
                        return '<tr><td class="ps-4"><span class="badge bg-dark">#' + c.contract_id + '</span></td><td class="fw-bold">' + c.customer_name + '</td><td>' + c.car_model + '</td><td>' + (c.pickup_date ? c.pickup_date.split('-').reverse().join('/') : '-') + '</td><td>' + (c.return_date ? c.return_date.split('-').reverse().join('/') : '-') + '</td><td><span class="badge bg-' + (c.status === 'active' ? 'success' : 'secondary') + '">' + c.status + '</span></td><td class="text-end pe-4"><a href="pdfs/contract_' + c.contract_id + '.pdf" target="_blank" class="btn btn-sm btn-outline-danger btn-action"><i class="fas fa-file-pdf"></i></a></td></tr>';
                    }).join('');
                }
            });
    }
    
    window.searchContracts = function() {
        var query = document.getElementById('contractSearch').value.trim();
        if (!query) { loadAllContracts(); return; }
        fetch('api/search_contract.php?q=' + encodeURIComponent(query), { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var tbody = document.getElementById('allContractsTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(function(c) {
                        return '<tr><td class="ps-4"><span class="badge bg-dark">#' + c.contract_id + '</span></td><td class="fw-bold">' + c.customer_name + '</td><td>' + c.car_model + '</td><td>' + (c.pickup_date ? c.pickup_date.split('-').reverse().join('/') : '-') + '</td><td>' + (c.return_date ? c.return_date.split('-').reverse().join('/') : '-') + '</td><td><span class="badge bg-' + (c.status === 'active' ? 'success' : 'secondary') + '">' + c.status + '</span></td><td class="text-end pe-4"><a href="pdfs/contract_' + c.contract_id + '.pdf" target="_blank" class="btn btn-sm btn-outline-danger btn-action"><i class="fas fa-file-pdf"></i></a></td></tr>';
                    }).join('');
                }
            });
    };
    
    window.showDamageHistory = function(plate, model) {
        fetch('api/get_damage_history.php?plate=' + encodeURIComponent(plate), { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var body = document.getElementById('damageHistoryBody');
                var html = '<h6 class="mb-3">' + model + ' (' + plate + ')</h6>';
                if (data.status === 'success' && data.data.length > 0) {
                    html += '<table class="table table-hover"><thead class="table-light"><tr><th>Ημερομηνία</th><th>Περιγραφή</th><th>Φωτογραφίες</th><th>Κατάσταση</th></tr></thead><tbody>';
                    data.data.forEach(function(d) {
                        var date = new Date(d.created_at).toLocaleDateString('el-GR');
                        var time = new Date(d.created_at).toLocaleTimeString('el-GR');
                        var photosHtml = '-';
                        if (d.photos) {
                            try {
                                var photos = JSON.parse(d.photos);
                                photosHtml = photos.map(function(p) {
                                    return '<img src="' + p + '" style="max-height:40px;max-width:60px;cursor:pointer;margin:2px;" onclick="window.open(\'' + p + '\',\'_blank\')">';
                                }).join('');
                            } catch(e) {
                                photosHtml = '<span class="text-muted">-</span>';
                            }
                        }
                        html += '<tr><td><strong>' + date + '</strong><br><small class="text-muted">' + time + '</small></td><td>' + d.description + '</td><td>' + photosHtml + '</td><td><span class="badge bg-' + (d.status === 'fixed' ? 'success' : 'danger') + '">' + (d.status === 'fixed' ? 'Επισκευάστηκε' : 'Ενεργή') + '</span></td></tr>';
                    });
                    html += '</tbody></table>';
                } else {
                    html += '<p class="text-success">Κανένα ιστορικό ζημιών.</p>';
                }
                body.innerHTML = html;
                new bootstrap.Modal(document.getElementById('damageHistoryModal')).show();
            });
    };
    
    function loadAllDamages() {
        fetch('api/get_all_damages.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var tbody = document.getElementById('allDamagesTable');
                if (data.status === 'success' && data.data.length > 0) {
                    tbody.innerHTML = data.data.map(function(d) {
                        var date = new Date(d.created_at).toLocaleDateString('el-GR');
                        var time = new Date(d.created_at).toLocaleTimeString('el-GR');
                        return '<tr>' +
                            '<td class="ps-4"><strong>' + date + '</strong><br><small class="text-muted">' + time + '</small></td>' +
                            '<td class="fw-bold">' + d.brand + ' ' + d.model + '</td>' +
                            '<td><span class="badge bg-secondary">' + d.plate_number + '</span></td>' +
                            '<td>' + (d.description ? d.description.substring(0, 80) + '...' : '-') + '</td>' +
                            '<td><span class="badge bg-' + (d.status === 'fixed' ? 'success' : 'danger') + '">' + (d.status === 'fixed' ? 'Επισκευάστηκε' : 'Ενεργή') + '</span></td>' +
                            '<td class="text-end pe-4"><button class="btn btn-sm btn-outline-dark btn-view-damage" data-plate="' + d.plate_number + '" data-model="' + d.brand + ' ' + d.model + '"><i class="fas fa-eye"></i> Προβολή</button></td>' +
                            '</tr>';
                    }).join('');
                } else {
                    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-success">Καμία καταγεγραμμένη ζημιά.</td></tr>';
                }
            });
    }
    
    // Click handler για τα κουμπιά προβολής ζημιών
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-view-damage')) {
            var btn = e.target.closest('.btn-view-damage');
            var plate = btn.getAttribute('data-plate');
            var model = btn.getAttribute('data-model');
            window.showDamageHistory(plate, model);
        }
    });
    
    var currentTransferPlate = '';
    
    window.openTransfer = function(plate, model, currentLocation) {
        currentTransferPlate = plate;
        document.getElementById('transferCarInfo').textContent = model;
        document.getElementById('transferCarPlate').textContent = plate;
        document.getElementById('currentLocation').value = currentLocation || 'Ηράκλειο';
        document.getElementById('newLocation').value = '';
        new bootstrap.Modal(document.getElementById('transferModal')).show();
    };
    
    document.getElementById('confirmTransferBtn').addEventListener('click', function() {
        var newLocation = document.getElementById('newLocation').value;
        if (!newLocation) { alert('Επιλέξτε νέα τοποθεσία.'); return; }
        var btn = this;
        var orig = btn.innerHTML;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;
        
        fetch('api/transfer_car.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ plate: currentTransferPlate, location: newLocation })
        })
        .then(function(res) { return res.json(); })
        .then(function(data) {
            btn.innerHTML = orig;
            btn.disabled = false;
            if (data.status === 'success') {
                alert(data.message);
                bootstrap.Modal.getInstance(document.getElementById('transferModal')).hide();
                window.refreshFleet();
            } else {
                alert('Σφάλμα: ' + data.message);
            }
        })
        .catch(function(err) {
            btn.innerHTML = orig;
            btn.disabled = false;
            alert('Σφάλμα δικτύου.');
        });
    });
    
    function loadTransfers() {
        fetch('api/get_transfers.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var tbody = document.getElementById('transfersTable');
                if (data.status === 'success' && data.data.length > 0) {
                    tbody.innerHTML = data.data.map(function(t) {
                        var date = new Date(t.transfer_date).toLocaleDateString('el-GR');
                        return '<tr><td class="ps-4">' + date + '</td><td class="fw-bold">' + (t.car_info || t.plate_number) + '</td><td><span class="badge bg-secondary">' + t.plate_number + '</span></td><td>' + t.from_location + '</td><td>' + t.to_location + '</td></tr>';
                    }).join('');
                } else {
                    tbody.innerHTML = '<tr><td colspan="5" class="text-center py-4 text-muted">Δεν υπάρχουν μεταφορές.</td></tr>';
                }
            });
    }
    
    function loadUsers() {
        fetch('api/get_users.php', { credentials: 'same-origin' })
            .then(function(res) { return res.json(); })
            .then(function(data) {
                var tbody = document.getElementById('usersTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(function(u) {
                        var lastLogin = u.last_login ? new Date(u.last_login).toLocaleString('el-GR') : 'Ποτέ';
                        var roleBadge = { admin: 'bg-dark', sales: 'bg-primary', washer: 'bg-info text-dark', mechanic: 'bg-warning text-dark' }[u.role] || 'bg-secondary';
                        return '<tr><td class="ps-4 fw-bold">' + (u.full_name || '-') + '</td><td>' + u.username + '</td><td>' + (u.email || '-') + '</td><td><span class="badge ' + roleBadge + '">' + u.role + '</span></td><td><small class="text-muted">' + lastLogin + '</small></td></tr>';
                    }).join('');
                }
            });
    }
    
    document.getElementById('addUserBtn').addEventListener('click', function() {
        var fullname = document.getElementById('newUserFullname').value.trim();
        var username = document.getElementById('newUserUsername').value.trim();
        var password = document.getElementById('newUserPassword').value;
        var role = document.getElementById('newUserRole').value;
        
        if (!fullname || !username || !password) {
            alert('Όλα τα πεδία είναι υποχρεωτικά.');
            return;
        }
        
        var btn = this;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;
        
        fetch('api/add_user.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ fullname: fullname, username: username, password: password, role: role })
        })
        .then(function(res) { return res.json(); })
        .then(function(data) {
            btn.innerHTML = '<i class="fas fa-plus me-2"></i>Προσθήκη';
            btn.disabled = false;
            
            if (data.status === 'success') {
                alert('Ο χρήστης προστέθηκε!');
                bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
                document.getElementById('newUserFullname').value = '';
                document.getElementById('newUserUsername').value = '';
                document.getElementById('newUserPassword').value = '';
                loadUsers();
            } else {
                alert('Σφάλμα: ' + data.message);
            }
        });
    });
    
    loadDashboard();
    
});