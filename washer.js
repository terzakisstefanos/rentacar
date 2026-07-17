document.addEventListener('DOMContentLoaded', function() {
    const scheduleDate = document.getElementById('scheduleDate');
    const scheduleTitle = document.getElementById('scheduleTitle');
    const scheduleTableBody = document.getElementById('scheduleTableBody');
    const washCarsTableBody = document.getElementById('washCarsTableBody');
    const refreshCarsBtn = document.getElementById('refreshCarsBtn');
    const showScheduleBtn = document.getElementById('showScheduleBtn');
    const openDamageModalBtn = document.getElementById('openDamageModalBtn');
    const damageModal = document.getElementById('damageModal');
    const damagePlate = document.getElementById('damagePlate');
    const damageNote = document.getElementById('damageNote');
    const damagePhotos = document.getElementById('damagePhotos');
    const submitDamageBtn = document.getElementById('submitDamageBtn');
    const damageModalInstance = damageModal ? new bootstrap.Modal(damageModal) : null;

    let selectedDamagePlate = '';

    if (scheduleDate) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        scheduleDate.value = `${year}-${month}-${day}`;
    }

    function getStatusBadge(status) {
        switch (status) {
            case 'Διαθέσιμο': return 'badge-clean';
            case 'Βρώμικο': return 'badge-dirty';
            case 'Χαλασμένο': return 'badge-broken';
            case 'Νοικιασμένο': return 'bg-warning text-dark';
            default: return 'bg-secondary';
        }
    }

    function loadScheduleData() {
        if (!scheduleDate || !scheduleTitle || !scheduleTableBody) return;

        const selectedDate = scheduleDate.value;
        const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');
        scheduleTitle.innerText = `Πρόγραμμα για: ${formattedDate}`;

        fetch(`api/get_schedule.php?date=${selectedDate}`)
            .then(response => response.json())
            .then(data => {
                scheduleTableBody.innerHTML = '';

                if (!data || data.length === 0) {
                    scheduleTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Κανένα ραντεβού για αυτή την ημερομηνία.</td></tr>';
                    return;
                }

                data.forEach(item => {
                    const badgeColor = item.actionType === 'Παραλαβή' ? 'primary' : 'success';
                    scheduleTableBody.innerHTML += `
                        <tr>
                            <td class="fw-bold">${item.customerName}</td>
                            <td>${item.carModel}</td>
                            <td>${item.plateNumber}</td>
                            <td><span class="badge bg-${badgeColor}">${item.actionType}</span></td>
                            <td>${item.time}</td>
                        </tr>
                    `;
                });
            })
            .catch(() => {
                scheduleTableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger py-4">Σφάλμα φόρτωσης προγράμματος.</td></tr>';
            });
    }

    function loadCars() {
        if (!washCarsTableBody) return;

        fetch('api/get_cars.php')
            .then(response => response.json())
            .then(data => {
                washCarsTableBody.innerHTML = '';

                if (data.status !== 'success' || !data.data || data.data.length === 0) {
                    washCarsTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-muted py-4">Δεν βρέθηκαν οχήματα.</td></tr>';
                    return;
                }

                const dirtyCars = data.data.filter(car => car.status === 'Βρώμικο');

                if (dirtyCars.length === 0) {
                    washCarsTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-success py-4">Δεν υπάρχουν βρώμικα οχήματα αυτή τη στιγμή.</td></tr>';
                    return;
                }

                dirtyCars.forEach(car => {
                    const badgeClass = getStatusBadge(car.status);
                    const canClean = car.status === 'Βρώμικο';

                    washCarsTableBody.innerHTML += `
                        <tr>
                            <td class="fw-bold">${car.brand} ${car.model}</td>
                            <td><span class="badge bg-secondary">${car.plate_number}</span></td>
                            <td><span class="badge ${badgeClass}">${car.status}</span></td>
                            <td class="text-end">
                                ${canClean ? `<button class="btn btn-sm btn-success me-2 btn-mark-clean" data-plate="${car.plate_number}">Βρώμικο → Καθαρό</button>` : ''}
                                <button class="btn btn-sm btn-danger btn-report-damage" data-plate="${car.plate_number}">Δήλωση Ζημιάς</button>
                            </td>
                        </tr>
                    `;
                });

                document.querySelectorAll('.btn-mark-clean').forEach(btn => {
                    btn.addEventListener('click', function() {
                        updateStatus(this.dataset.plate, 'Διαθέσιμο');
                    });
                });

                document.querySelectorAll('.btn-report-damage').forEach(btn => {
                    btn.addEventListener('click', function() {
                        selectedDamagePlate = this.dataset.plate;
                        if (damagePlate) damagePlate.value = selectedDamagePlate;
                        if (damageNote) damageNote.value = '';
                        if (damagePhotos) damagePhotos.value = '';
                        if (damageModalInstance) damageModalInstance.show();
                    });
                });
            })
            .catch(() => {
                washCarsTableBody.innerHTML = '<tr><td colspan="4" class="text-center text-danger py-4">Σφάλμα φόρτωσης οχημάτων.</td></tr>';
            });
    }

    function updateStatus(plate, status, note = '') {
        const photoFiles = damagePhotos && damagePhotos.files ? Array.from(damagePhotos.files) : [];
        const hasPhotos = photoFiles.length > 0;
        if (status === 'Χαλασμένο' && hasPhotos) {
            const formData = new FormData();
            formData.append('plate', plate);
            formData.append('status', status);
            formData.append('note', note);
            photoFiles.forEach(file => formData.append('photos[]', file));

            fetch('api/update_car_status.php', {
                method: 'POST',
                body: formData
            })
                .then(response => response.json())
                .then(result => {
                    if (result.status === 'success') {
                        loadCars();
                        loadScheduleData();
                    } else {
                        alert(result.message || 'Σφάλμα ενημέρωσης κατάστασης.');
                    }
                })
                .catch(() => alert('Σφάλμα επικοινωνίας με τον server.'));
            return;
        }

        fetch('api/update_car_status.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ plate, status, note })
        })
            .then(response => response.json())
            .then(result => {
                if (result.status === 'success') {
                    loadCars();
                    loadScheduleData();
                } else {
                    alert(result.message || 'Σφάλμα ενημέρωσης κατάστασης.');
                }
            })
            .catch(() => alert('Σφάλμα επικοινωνίας με τον server.'));
    }

    if (submitDamageBtn) {
        submitDamageBtn.addEventListener('click', function() {
            const plateValue = damagePlate ? damagePlate.value.trim() : selectedDamagePlate;
            if (!plateValue) return;
            selectedDamagePlate = plateValue;
            updateStatus(plateValue, 'Χαλασμένο', damageNote ? damageNote.value.trim() : '');
            if (damageModalInstance) damageModalInstance.hide();
        });
    }

    if (showScheduleBtn) showScheduleBtn.addEventListener('click', loadScheduleData);
    if (openDamageModalBtn) {
        openDamageModalBtn.addEventListener('click', function() {
            selectedDamagePlate = '';
            if (damagePlate) damagePlate.value = '';
            if (damageNote) damageNote.value = '';
            if (damagePhotos) damagePhotos.value = '';
        });
    }
    if (refreshCarsBtn) refreshCarsBtn.addEventListener('click', loadCars);
    if (scheduleDate) scheduleDate.addEventListener('change', loadScheduleData);

    loadScheduleData();
    loadCars();
});
