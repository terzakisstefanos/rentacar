// This file wires up the UI behavior for:
// - insurance selection (shows a description + styling)
// - daily schedule lookup (calls the PHP API and renders the table)
// - defaulting the date picker to today

const insSelect = document.getElementById('insuranceType');
const insDesc = document.getElementById('insuranceDescription');

// When I change the insurance dropdown, I update the explanatory text and the alert style.
insSelect.addEventListener('change', function() {
  let selectedValue = insSelect.value;
  // Basic insurance
  if (selectedValue == 'basic') {
    insDesc.innerHTML =
        '<strong>Basic (CDW):</strong> Μικτή με απαλλαγή. Δεν καλύπτει ελαστικά/κρύσταλλα.';
    insDesc.className = 'alert alert-warning py-2 mb-0';
  // Full insurance
  } else if (selectedValue === 'full') {
    insDesc.innerHTML =
        '<strong>Full (SCDW):</strong> Πλήρης απαλλαγή. Δεν καλύπτει ζημιές εκτός δρόμου.';
    insDesc.className = 'alert alert-primary py-2 mb-0';
  // VIP insurance
  } else if (selectedValue = 'vip') {
    insDesc.innerHTML =
        '<strong>VIP Premium:</strong> Μηδενική εγγύηση. Καλύπτει τα πάντα + Οδική βοήθεια.';
    insDesc.className = 'alert alert-success py-2 mb-0';
  }
})
document.getElementById('showScheduleBtn')
    // When I click “Open schedule”, I fetch the schedule for the selected date and render it.
    .addEventListener('click', function() {
      const dateInput = document.getElementById('scheduleDate');
      const selectedDate = dateInput.value;
      const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');
      document.getElementById('scheduleTitle').innerText =
          `Πρόγραμμα για: ${formattedDate}`;

      // I call the backend endpoint with ?date=YYYY-MM-DD.
      const backendURL = `api/get_schedule.php?date=${selectedDate}`;
      fetch(backendURL)
          .then(function(response) {
            return response.json();
          })
          .then(function(data) {
            const tableBody = document.getElementById(
                'scheduleTableBody');

            // I clear old rows and then fill the table with the new results.
            tableBody.innerHTML = '';
            if (data.length === 0) {
              tableBody.innerHTML =
                  '<tr><td colspan=\'5\' class=\'text-center text-muted py-4\'>Κανένα ραντεβού για αυτή την ημερομηνία.</td></tr>';
              return;
            }
            data.forEach(function(item) {
              // I color the badge based on action type (pickup vs return).
              let badgeColor =
                  item.actionType === 'Παραλαβή' ? 'primary' : 'success';
              let rowHtml = `
                        <tr>
                            <td class="fw-bold">${item.customerName}</td>
                            <td>${item.carModel}</td>
                            <td>${item.plateNumber}</td>
                            <td><span class="badge bg-${badgeColor}">${
                  item.actionType}</span></td>
                            <td>${item.time}</td>
                        </tr>
                    `;
              tableBody.innerHTML += rowHtml;
            })
          })
          .catch(function(error) {
            // If the request fails, I log it and show a friendly error row.
            console.error('Υπήρξε πρόβλημα με τη λήψη των δεδομένων:', error);
            document.getElementById('scheduleTableBody').innerHTML =
                '<tr><td colspan=\'5\' class=\'text-center text-danger\'>Σφάλμα φόρτωσης δεδομένων.</td></tr>';
          })
    })

// I prefill the date picker with today's date (YYYY-MM-DD).
const dateInput = document.getElementById('scheduleDate');
const today = new Date();
const year = today.getFullYear();
const month = String(today.getMonth() + 1).padStart(2, '0');
const day = String(today.getDate()).padStart(2, '0');
const todayFormatted = `${year}-${month}-${day}`;
dateInput.value = todayFormatted;