document.addEventListener('DOMContentLoaded', function() {
    
    // Navigation
    const navLinks = document.querySelectorAll('.admin-nav .nav-link');
    const sections = {
        'dashboard': document.getElementById('section-dashboard'),
        'fleet': document.getElementById('section-fleet'),
        'contracts': document.getElementById('section-contracts'),
        'damages': document.getElementById('section-damages'),
        'transfers': document.getElementById('section-transfers'),
        'users': document.getElementById('section-users')
    };
    
    navLinks.forEach(link => {
        link.addEventListener('click', function(e) {
            e.preventDefault();
            
            navLinks.forEach(l => l.classList.remove('active'));
            this.classList.add('active');
            
            const section = this.getAttribute('data-section');
            Object.values(sections).forEach(s => s.style.display = 'none');
            sections[section].style.display = 'block';
            
            loadSection(section);
        });
    });
    
    function loadSection(section) {
        switch(section) {
            case 'dashboard': loadDashboard(); break;
            case 'fleet': refreshFleet(); break;
            case 'contracts': loadAllContracts(); break;
            case 'damages': loadAllDamages(); break;
            case 'transfers': loadTransfers(); break;
            case 'users': loadUsers(); break;
        }
    }
    
    // ============ DASHBOARD ============
    function loadDashboard() {
        fetch('api/get_cars.php')
            .then(res => res.json())
            .then(data => {
                if (data.status === 'success') {
                    const cars = data.data;
                    document.getElementById('totalCars').textContent = cars.length;
                    document.getElementById('availableCars').textContent = cars.filter(c => c.status === 'Διαθέσιμο').length;
                    document.getElementById('rentedCars').textContent = cars.filter(c => c.status === 'Νοικιασμένο').length;
                    document.getElementById('damagedCars').textContent = cars.filter(c => c.status === 'Χαλασμένο' || c.status === 'Συνεργείο').length;
                    
                    generateSuggestions(cars);
                }
            });
        
        fetch('api/get_active_contracts.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('activeContractsTable');
                if (data.status === 'success' && data.data.length > 0) {
                    tbody.innerHTML = data.data.map(c => `
                        <tr>
                            <td class="ps-4"><span class="badge bg-dark">#${c.contract_id}</span></td>
                            <td class="fw-bold">${c.customer_name}</td>
                            <td>${c.car_model}</td>
                            <td><span class="badge bg-secondary">${c.plate_number}</span></td>
                            <td>${c.return_date ? c.return_date.split('-').reverse().join('/') : '-'}</td>
                            <td><span class="badge bg-success">${c.status}</span></td>
                        </tr>
                    `).join('');
                } else {
                    tbody.innerHTML = '<tr><td colspan="6" class="text-center py-4 text-muted">Κανένα ενεργό συμβόλαιο.</td></tr>';
                }
            });
    }
    
    function generateSuggestions(cars) {
        const available = cars.filter(c => c.status === 'Διαθέσιμο').length;
        const rented = cars.filter(c => c.status === 'Νοικιασμένο').length;
        const dirty = cars.filter(c => c.status === 'Βρώμικο').length;
        const damaged = cars.filter(c => c.status === 'Χαλασμένο' || c.status === 'Συνεργείο').length;
        
        let suggestions = [];
        
        if (dirty > 3) suggestions.push(`<i class="fas fa-exclamation-circle text-warning me-1"></i> <strong>${dirty}</strong> οχήματα περιμένουν πλύσιμο - ενημέρωσε τον washer.`);
        if (damaged > 2) suggestions.push(`<i class="fas fa-tools text-danger me-1"></i> <strong>${damaged}</strong> οχήματα σε συνεργείο - έλεγξε την κατάστασή τους.`);
        if (available < 2 && rented > 5) suggestions.push(`<i class="fas fa-exclamation-triangle text-danger me-1"></i> Μόνο <strong>${available}</strong> διαθέσιμα οχήματα!`);
        
        const suggestionsDiv = document.getElementById('smartAssistant');
        suggestionsDiv.innerHTML = suggestions.length > 0 ? 
            suggestions.map(s => `<div class="mb-2">${s}</div>`).join('') :
            '<span class="text-success"><i class="fas fa-check-circle me-1"></i>Όλα καλά, καμία ενέργεια δεν απαιτείται.</span>';
    }
    
    // ============ FLEET ============
    window.refreshFleet = function() {
        fetch('api/get_cars.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('fleetTableBody');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(car => {
                        const badgeClass = {
                            'Διαθέσιμο': 'bg-success',
                            'Νοικιασμένο': 'bg-warning text-dark',
                            'Βρώμικο': 'bg-warning text-dark',
                            'Χαλασμένο': 'bg-danger',
                            'Συνεργείο': 'bg-danger'
                        }[car.status] || 'bg-secondary';
                        
                        return `
                            <tr>
                                <td class="ps-4 fw-bold">${car.brand} ${car.model}</td>
                                <td><span class="badge bg-secondary">${car.plate_number}</span></td>
                                <td>${car.location || 'Ηράκλειο'}</td>
                                <td><span class="badge ${badgeClass}">${car.status}</span></td>
                                <td class="text-end pe-4">
                                    <button class="btn btn-sm btn-outline-dark btn-action" onclick="showDamageHistory('${car.plate_number}', '${car.brand} ${car.model}')">
                                        <i class="fas fa-history"></i>
                                    </button>
                                    <button class="btn btn-sm btn-outline-dark btn-action" onclick="openTransfer('${car.plate_number}', '${car.brand} ${car.model}', '${car.location || 'Ηράκλειο'}')">
                                        <i class="fas fa-exchange-alt"></i>
                                    </button>
                                </td>
                            </tr>
                        `;
                    }).join('');
                }
            });
    };
    
    // ============ CONTRACTS ============
    function loadAllContracts() {
        fetch('api/get_all_contracts.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('allContractsTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(c => `
                        <tr>
                            <td class="ps-4"><span class="badge bg-dark">#${c.contract_id}</span></td>
                            <td class="fw-bold">${c.customer_name}</td>
                            <td>${c.car_model}</td>
                            <td>${c.pickup_date ? c.pickup_date.split('-').reverse().join('/') : '-'}</td>
                            <td>${c.return_date ? c.return_date.split('-').reverse().join('/') : '-'}</td>
                            <td><span class="badge bg-${c.status === 'active' ? 'success' : 'secondary'}">${c.status}</span></td>
                            <td class="text-end pe-4">
                                <a href="pdfs/contract_${c.contract_id}.pdf" target="_blank" class="btn btn-sm btn-outline-danger btn-action">
                                    <i class="fas fa-file-pdf"></i>
                                </a>
                            </td>
                        </tr>
                    `).join('');
                }
            });
    }
    
    window.searchContracts = function() {
        const query = document.getElementById('contractSearch').value.trim();
        if (!query) { loadAllContracts(); return; }
        
        fetch('api/search_contract.php?q=' + encodeURIComponent(query))
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('allContractsTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(c => `
                        <tr>
                            <td class="ps-4"><span class="badge bg-dark">#${c.contract_id}</span></td>
                            <td class="fw-bold">${c.customer_name}</td>
                            <td>${c.car_model}</td>
                            <td>${c.pickup_date ? c.pickup_date.split('-').reverse().join('/') : '-'}</td>
                            <td>${c.return_date ? c.return_date.split('-').reverse().join('/') : '-'}</td>
                            <td><span class="badge bg-${c.status === 'active' ? 'success' : 'secondary'}">${c.status}</span></td>
                            <td class="text-end pe-4">
                                <a href="pdfs/contract_${c.contract_id}.pdf" target="_blank" class="btn btn-sm btn-outline-danger btn-action">
                                    <i class="fas fa-file-pdf"></i>
                                </a>
                            </td>
                        </tr>
                    `).join('');
                }
            });
    };
    
    // ============ DAMAGES ============
    window.showDamageHistory = function(plate, model) {
        fetch('api/get_damage_history.php?plate=' + encodeURIComponent(plate))
            .then(res => res.json())
            .then(data => {
                const body = document.getElementById('damageHistoryBody');
                
                let html = `<h6 class="mb-3">${model} (${plate})</h6>`;
                
                if (data.status === 'success' && data.data.length > 0) {
                    html += `<table class="table table-hover"><thead class="table-light"><tr><th>Ημερομηνία</th><th>Περιγραφή</th><th>Κατάσταση</th></tr></thead><tbody>`;
                    
                    data.data.forEach(d => {
                        const date = new Date(d.created_at).toLocaleDateString('el-GR');
                        html += `
                            <tr>
                                <td>${date}</td>
                                <td>${d.description}</td>
                                <td><span class="badge bg-${d.status === 'fixed' ? 'success' : 'danger'}">${d.status === 'fixed' ? 'Επισκευάστηκε' : 'Ενεργή'}</span></td>
                            </tr>
                        `;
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
        fetch('api/get_all_damages.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('allDamagesTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(d => {
                        const date = new Date(d.created_at).toLocaleDateString('el-GR');
                        return `
                            <tr>
                                <td class="ps-4">${date}</td>
                                <td class="fw-bold">${d.brand} ${d.model}</td>
                                <td><span class="badge bg-secondary">${d.plate_number}</span></td>
                                <td>${d.description.substring(0, 80)}...</td>
                                <td><span class="badge bg-${d.status === 'fixed' ? 'success' : 'danger'}">${d.status === 'fixed' ? 'Επισκευάστηκε' : 'Ενεργή'}</span></td>
                            </tr>
                        `;
                    }).join('');
                }
            });
    }
    
    // ============ TRANSFERS ============
    let currentTransferPlate = '';
    
    window.openTransfer = function(plate, model, currentLocation) {
        currentTransferPlate = plate;
        document.getElementById('transferCarInfo').textContent = model;
        document.getElementById('transferCarPlate').textContent = plate;
        document.getElementById('currentLocation').value = currentLocation || 'Ηράκλειο';
        document.getElementById('newLocation').value = '';
        new bootstrap.Modal(document.getElementById('transferModal')).show();
    };
    
    document.getElementById('confirmTransferBtn').addEventListener('click', function() {
        const newLocation = document.getElementById('newLocation').value;
        if (!newLocation) { alert('Επιλέξτε νέα τοποθεσία.'); return; }
        
        const btn = this;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;
        
        fetch('api/transfer_car.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plate: currentTransferPlate, location: newLocation })
        })
        .then(res => res.json())
        .then(data => {
            btn.innerHTML = '<i class="fas fa-check me-2"></i>Επιβεβαίωση Μεταφοράς';
            btn.disabled = false;
            
            if (data.status === 'success') {
                alert('Το όχημα μεταφέρθηκε επιτυχώς!');
                bootstrap.Modal.getInstance(document.getElementById('transferModal')).hide();
                refreshFleet();
            } else {
                alert('Σφάλμα: ' + data.message);
            }
        });
    });
    
    function loadTransfers() {
        fetch('api/get_transfers.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('transfersTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(t => {
                        const date = new Date(t.transfer_date).toLocaleDateString('el-GR');
                        return `
                            <tr>
                                <td class="ps-4">${date}</td>
                                <td class="fw-bold">${t.car_info}</td>
                                <td><span class="badge bg-secondary">${t.plate_number}</span></td>
                                <td>${t.from_location}</td>
                                <td>${t.to_location}</td>
                            </tr>
                        `;
                    }).join('');
                }
            });
    }
    
    // ============ USERS ============
    function loadUsers() {
        fetch('api/get_users.php')
            .then(res => res.json())
            .then(data => {
                const tbody = document.getElementById('usersTable');
                if (data.status === 'success') {
                    tbody.innerHTML = data.data.map(u => {
                        const lastLogin = u.last_login ? new Date(u.last_login).toLocaleString('el-GR') : 'Ποτέ';
                        const roleBadge = {
                            'admin': 'bg-dark',
                            'sales': 'bg-primary',
                            'washer': 'bg-info text-dark',
                            'mechanic': 'bg-warning text-dark'
                        }[u.role] || 'bg-secondary';
                        
                        return `
                            <tr>
                                <td class="ps-4 fw-bold">${u.full_name || '-'}</td>
                                <td>${u.username}</td>
                                <td>${u.email || '-'}</td>
                                <td><span class="badge ${roleBadge}">${u.role}</span></td>
                                <td><small class="text-muted">${lastLogin}</small></td>
                            </tr>
                        `;
                    }).join('');
                }
            });
    }
    
    document.getElementById('addUserBtn').addEventListener('click', function() {
        const fullname = document.getElementById('newUserFullname').value.trim();
        const username = document.getElementById('newUserUsername').value.trim();
        const password = document.getElementById('newUserPassword').value;
        const role = document.getElementById('newUserRole').value;
        
        if (!fullname || !username || !password) {
            alert('Όλα τα πεδία είναι υποχρεωτικά.');
            return;
        }
        
        const btn = this;
        btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
        btn.disabled = true;
        
        fetch('api/add_user.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fullname, username, password, role })
        })
        .then(res => res.json())
        .then(data => {
            btn.innerHTML = '<i class="fas fa-plus me-2"></i>Προσθήκη';
            btn.disabled = false;
            
            if (data.status === 'success') {
                alert('Ο χρήστης προστέθηκε επιτυχώς!');
                bootstrap.Modal.getInstance(document.getElementById('addUserModal')).hide();
                ['newUserFullname', 'newUserUsername', 'newUserPassword'].forEach(id => document.getElementById(id).value = '');
                loadUsers();
            } else {
                alert('Σφάλμα: ' + data.message);
            }
        });
    });
    
    // Initial load
    loadDashboard();
    
});