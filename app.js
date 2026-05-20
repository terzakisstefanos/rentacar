// This file wires up the UI behavior for:
// - insurance selection (shows a description + styling)
// - daily schedule lookup (calls the PHP API and renders the table)
// - defaulting the date picker to today

const insSelect = document.getElementById('insuranceType');
const insDesc = document.getElementById('insuranceDescription');

// When I change the insurance dropdown, I update the explanatory text and the alert style.
if (insSelect && insDesc) {
    insSelect.addEventListener('change', function() {
        let selectedValue = insSelect.value;
        // Basic insurance
        if (selectedValue === 'basic') {
            insDesc.innerHTML = '<strong>Basic (CDW):</strong> Μικτή με απαλλαγή. Δεν καλύπτει ελαστικά/κρύσταλλα.';
            insDesc.className = 'alert alert-warning py-2 mb-0';
        // Full insurance
        } else if (selectedValue === 'full') {
            insDesc.innerHTML = '<strong>Full (SCDW):</strong> Πλήρης απαλλαγή. Δεν καλύπτει ζημιές εκτός δρόμου.';
            insDesc.className = 'alert alert-primary py-2 mb-0';
        // VIP insurance
        } else if (selectedValue === 'vip') {
            insDesc.innerHTML = '<strong>VIP Premium:</strong> Μηδενική εγγύηση. Καλύπτει τα πάντα + Οδική βοήθεια.';
            insDesc.className = 'alert alert-success py-2 mb-0';
        }
    });
}

// When I click “Open schedule”, I fetch the schedule for the selected date and render it.
const showScheduleBtn = document.getElementById('showScheduleBtn');
if (showScheduleBtn) {
    showScheduleBtn.addEventListener('click', function() {
        const dateInput = document.getElementById('scheduleDate');
        const selectedDate = dateInput.value;
        const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');
        document.getElementById('scheduleTitle').innerText = `Πρόγραμμα για: ${formattedDate}`;

        // I call the backend endpoint with ?date=YYYY-MM-DD.
        const backendURL = `api/get_schedule.php?date=${selectedDate}`;
        fetch(backendURL)
            .then(function(response) {
                return response.json();
            })
            .then(function(data) {
                const tableBody = document.getElementById('scheduleTableBody');

                // I clear old rows and then fill the table with the new results.
                tableBody.innerHTML = '';
                if (data.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Κανένα ραντεβού για αυτή την ημερομηνία.</td></tr>';
                    return;
                }
                data.forEach(function(item) {
                    // I color the badge based on action type (pickup vs return).
                    let badgeColor = item.actionType === 'Παραλαβή' ? 'primary' : 'success';
                    let rowHtml = `
                        <tr>
                            <td class="fw-bold">${item.customerName}</td>
                            <td>${item.carModel}</td>
                            <td>${item.plateNumber}</td>
                            <td><span class="badge bg-${badgeColor}">${item.actionType}</span></td>
                            <td>${item.time}</td>
                        </tr>
                    `;
                    tableBody.innerHTML += rowHtml;
                });
            })
            .catch(function(error) {
                // If the request fails, I log it and show a friendly error row.
                console.error('Υπήρξε πρόβλημα με τη λήψη των δεδομένων:', error);
                document.getElementById('scheduleTableBody').innerHTML = '<tr><td colspan="5" class="text-center text-danger">Σφάλμα φόρτωσης δεδομένων.</td></tr>';
            });
    });
}

// I prefill the date picker with today's date (YYYY-MM-DD).
const dateInput = document.getElementById('scheduleDate');
if (dateInput) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    const todayFormatted = `${year}-${month}-${day}`;
    dateInput.value = todayFormatted;
}

// Global variables for car selection
let selectedCarModel = "";
let selectedCarPlate = "";
const carList = document.getElementById('carList');

if (carList) {
    carList.addEventListener('click', function(e) {
        // Find the closest element with the class 'car-option' that was clicked
        const option = e.target.closest('.car-option');  
        // If a valid car option was clicked
        if (option) {
            e.preventDefault(); // Stop the page from jumping
            // Extract data
            selectedCarModel = option.getAttribute('data-model');
            selectedCarPlate = option.getAttribute('data-plate');
            // Update the button text visually
            document.getElementById('selectedCarText').innerHTML = `${selectedCarModel} (<b>${selectedCarPlate}</b>)`;
        }
    });
}

// Helper function to send a single event (Pickup or Return) to the database
function saveEventToDatabase(eventData) {
    return fetch('api/add_schedule.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(eventData)
    }).then(function(response) {
        if (!response.ok) {
            throw new Error("HTTP Error: " + response.status);
        }
        return response.text(); 
    }).then(function(text) {
        return JSON.parse(text); 
    });
}



// Auto jump from date to time 
const pDateInput = document.getElementById('pickupDate');
const pTimeInput = document.getElementById('pickupTime');
const rDateInput = document.getElementById('returnDate');
const rTimeInput = document.getElementById('returnTime');

if (pDateInput && pTimeInput){// if the boxes exist
    pDateInput.addEventListener('change',function(){
        this.blur()// closes the date dialog
        pTimeInput.focus();
        try{
            pTimeInput.showPicker();
        } catch (error) {
            console.log("Browser doesn't support auto-opening the time menu.");
        }
    });
}
// same for return date and time 
if (rDateInput && rTimeInput) {
    rDateInput.addEventListener('change', function() {
        this.blur(); 
        rTimeInput.focus(); 
        try {
            rTimeInput.showPicker();
        } catch (error) {
            console.log("Browser doesn't support auto-opening the time menu.");
        }
    });
}
// same for the main calendar 
const scheduleInput = document.getElementById('scheduleDate');
if (scheduleInput) {
    scheduleInput.addEventListener('change', function() {
        this.blur();
    });
}
// Handle the Save Contract Button click
const saveContractBtn = document.getElementById('saveContractBtn');

if (saveContractBtn) {
    saveContractBtn.addEventListener('click', function(event) {
        // PREVENT default form submission behavior (which causes a page reload)
        event.preventDefault(); 
        
        try {
            // 1. Collect elements
            const nameElement = document.getElementById('customerName');
            const pickupElement = document.getElementById('pickupDateTime');
            const returnElement = document.getElementById('returnDateTime'); // ΝΕΟ ΠΕΔΙΟ
            const formElement = document.getElementById('contractForm');

            // 2. Collect values
            const customerName = nameElement ? nameElement.value : "";
            const pickupDateTime = pickupElement ? pickupElement.value : "";
            const returnDateTime = returnElement ? returnElement.value : "";
            
            // Check for empty values and alert the user
            if (!customerName || !selectedCarModel || !pickupDateTime || !returnDateTime) {
                alert('Please fill in the Customer Name, select a Car, and set BOTH Date/Times (Pickup and Return).');
                return;
            }
            
            // Format the data
            const [pDate, pTime] = pickupDateTime.split('T');
            const [rDate, rTime] = returnDateTime.split('T');
            
            // Create the JSON objects for both events
            const pickupData = {
                customerName: customerName,
                carModel: selectedCarModel,
                plateNumber: selectedCarPlate,
                actionType: 'Παραλαβή',
                actionDate: pDate,
                actionTime: pTime
            };

            const returnData = {
                customerName: customerName,
                carModel: selectedCarModel,
                plateNumber: selectedCarPlate,
                actionType: 'Επιστροφή',
                actionDate: rDate,
                actionTime: rTime
            };
            
            // Send BOTH requests at the same time
            Promise.all([
                saveEventToDatabase(pickupData),
                saveEventToDatabase(returnData)
            ])
            .then(function(results) {
                const pickupResult = results[0];
                const returnResult = results[1];

                if (pickupResult.status === 'success' && returnResult.status === 'success') {
                    // Close the Bootstrap modal dynamically
                    const modalElement = document.getElementById('contractModal');
                    const modalInstance = bootstrap.Modal.getInstance(modalElement);
                    if(modalInstance) {
                        modalInstance.hide();
                    } else {
                         const newModalInstance = new bootstrap.Modal(modalElement);
                         newModalInstance.hide();
                         document.querySelector('.modal-backdrop')?.remove();
                         document.body.classList.remove('modal-open');
                         document.body.style.removeProperty('padding-right');
                         document.body.style.removeProperty('overflow');
                    }

                    // Clear the form fields explicitly so it's fresh next time
                    if(formElement) formElement.reset();
                    document.getElementById('selectedCarText').innerHTML = "Επιλογή από διαθέσιμα...";
                    selectedCarModel = "";
                    selectedCarPlate = "";

                    // Programmatically click the refresh schedule button to update the table
                    const scheduleBtn = document.getElementById('showScheduleBtn');
                    if (scheduleBtn) scheduleBtn.click();
                    
                } else {
                    alert('Σφάλμα: Υπήρξε πρόβλημα με την αποθήκευση μιας από τις δύο ενέργειες.');
                }
            })
            .catch(function(error) {
                alert("Σφάλμα σύνδεσης. Δες την κονσόλα (F12) για λεπτομέρειες.");
                console.error('Connection error:', error);
            });
        } catch (err) {
            console.error("JavaScript Error: ", err);
        }
    });
}

const downloadPdfBtn = document.getElementById('downloadPdfBtn');
if (downloadPdfBtn) {
    downloadPdfBtn.addEventListener('click', function(event) {
        event.preventDefault();
        
        try {
            if (typeof html2pdf === 'undefined') throw new Error("html2pdf library missing");

           // 1. Γενικά Στοιχεία
            document.getElementById('pdf-customer-name').innerText = document.getElementById('customerName').value || "---";
            const phone = document.getElementById('customerPhone').value;
            const address = document.getElementById('customerAddress').value;
            document.getElementById('pdf-customer-address').innerText = (address || "---") + " | TEL: " + (phone || "---");
            document.getElementById('pdf-customer-dob').innerText = document.getElementById('customerDob').value || "---";

            // 2. Στοιχεία Διπλώματος
            document.getElementById('pdf-driver-licence').innerText = document.getElementById('driverLicence').value || "---";
            document.getElementById('pdf-dl-issue').innerText = document.getElementById('driverLicIssueDate').value || "---";
            document.getElementById('pdf-dl-expiry').innerText = document.getElementById('driverLicExpiryDate').value || "---";
            document.getElementById('pdf-dl-issued-by').innerText = document.getElementById('driverLicIssuedBy').value || "---";

            // 3. Στοιχεία Διαβατηρίου
            document.getElementById('pdf-driver-passport').innerText = document.getElementById('driverPassport').value || "---";
            const passCountry = document.getElementById('passportCountry').value;
            const passIssue = document.getElementById('passportIssueDate').value;
            document.getElementById('pdf-pass-country-date').innerText = (passCountry || "---") + " / " + (passIssue || "---");

            // 4. Στοιχεία Συνοδηγού
            document.getElementById('pdf-ex-name').innerText = document.getElementById('extraDriverName').value || "---";
            document.getElementById('pdf-ex-licence').innerText = document.getElementById('extraDriverLicence').value || "---";
            document.getElementById('pdf-ex-dob').innerText = document.getElementById('extraDriverDob').value || "---";
            document.getElementById('pdf-ex-issue').innerText = document.getElementById('extraDriverLicIssueDate').value || "---";
            document.getElementById('pdf-ex-expiry').innerText = document.getElementById('extraDriverLicExpiryDate').value || "---";
            document.getElementById('pdf-ex-issued-by').innerText = document.getElementById('extraDriverLicIssuedBy').value || "---";

            // 5. Όχημα & Τοποθεσίες
            document.getElementById('pdf-car-model').innerText = selectedCarModel || "---";
            document.getElementById('pdf-car-plate').innerText = selectedCarPlate || "---";
            document.getElementById('pdf-rented-at').innerText = document.getElementById('rentedAtLocation').value || "---";
            document.getElementById('pdf-return-to').innerText = document.getElementById('returnToLocation').value || "---";
            document.getElementById('pdf-fuel').innerText = document.getElementById('fuelLevel').value;

            // 6. Ημερομηνίες & Ώρες
            document.getElementById('pdf-pickup-time').innerText = document.getElementById('pickupDate').value + " " + document.getElementById('pickupTime').value;
            document.getElementById('pdf-return-date').innerText = document.getElementById('returnDate').value + " " + document.getElementById('returnTime').value;

            // 7. Οικονομικά & Ασφάλειες
            document.getElementById('pdf-deposit').innerText = "€ " + (document.getElementById('depositAmount').value || "0");
            document.getElementById('pdf-net-total').innerText = "€ " + (document.getElementById('netTotal').value || "0");
            
            // Checkboxes ασφαλειών (τικάρει όποιο είναι επιλεγμένο)
            document.getElementById('pdf-ins-cdw').innerText = document.getElementById('insCDW').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-scdw').innerText = document.getElementById('insSCDW').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-tpc').innerText = document.getElementById('insTPC').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-pai').innerText = document.getElementById('insPAI').checked ? '[ X ]' : '[   ]';

            // 8. Αυτόματη σημερινή ημερομηνία για την υπογραφή
            const today = new Date();
            document.getElementById('pdf-current-date').innerText = today.toLocaleDateString('el-GR');

            // Generate the PDF from the template
            const element = document.getElementById('contract-print-template');
            element.style.display = 'block'; // Temporarily show for capture

            const opt = {
                margin:       10,
                filename:     `Contract_${document.getElementById('customerName').value || 'Customer'}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, logging: false },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(element).save().then(() => {
                element.style.display = 'none'; // Hide again when done
            });

        } catch (error) {
            console.error("PDF generation failed:", error.message);
        }
    });
}
// --- SIGNATURE PAD SETUP ---
const canvas = document.getElementById('signatureCanvas');
let signaturePad;

if (canvas) {
    // Βοηθητική συνάρτηση που υπολογίζει το σωστό μέγεθος του καμβά όταν ανοίγει το παράθυρο
    function resizeCanvas() {
        const ratio =  Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext("2d").scale(ratio, ratio);
    }

    // Όταν το Modal ΑΝΟΙΞΕΙ ΠΛΗΡΩΣ, τότε φτιάχνουμε την υπογραφή
    const contractModal = document.getElementById('contractModal');
    if (contractModal) {
        contractModal.addEventListener('shown.bs.modal', function () {
            resizeCanvas();
            
            // Αν δεν υπάρχει ήδη το pad, το δημιουργούμε
            if (!signaturePad) {
                signaturePad = new SignaturePad(canvas, {
                    backgroundColor: 'rgba(255, 255, 255, 0)', // Διάφανο φόντο
                    penColor: 'rgb(0, 0, 100)' // Σκούρο μπλε χρώμα (σαν στυλό)
                });
            }
        });
    }

    // Λειτουργία του κουμπιού "Καθαρισμός"
    const clearBtn = document.getElementById('clearSignatureBtn');
    if (clearBtn) {
        clearBtn.addEventListener('click', function() {
            if (signaturePad) {
                signaturePad.clear();
            }
        });
    }
}