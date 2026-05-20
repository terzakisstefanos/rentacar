/* I set default values and keep shared UI state here. */

// --- 1. I initialize global variables & defaults ---
const dateInput = document.getElementById('scheduleDate');
if (dateInput) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dateInput.value = `${year}-${month}-${day}`;
}

/* I store the selected car so I can reuse it for save + PDF. */
let selectedCarModel = "";
let selectedCarPlate = "";

// --- 2. I setup the signature pad (canvas) ---
const canvas = document.getElementById('signatureCanvas');
let signaturePad = null;

if (canvas) {
    /* I resize the canvas so drawing looks sharp on HiDPI screens. */
    function resizeCanvas() {
        const ratio =  Math.max(window.devicePixelRatio || 1, 1);
        canvas.width = canvas.offsetWidth * ratio;
        canvas.height = canvas.offsetHeight * ratio;
        canvas.getContext("2d").scale(ratio, ratio);
    }

    const contractModal = document.getElementById('contractModal');
    if (contractModal) {
        /* I initialize the pad when the modal is shown (so sizes are correct). */
        contractModal.addEventListener('shown.bs.modal', function () {
            resizeCanvas();
            if (!signaturePad) {
                signaturePad = new SignaturePad(canvas, {
                    backgroundColor: 'rgba(255, 255, 255, 0)',
                    penColor: 'rgb(0, 0, 100)'
                });
            }
        });
    }

    const clearBtn = document.getElementById('clearSignatureBtn');
    if (clearBtn) {
        /* I clear the signature when the user presses the button. */
        clearBtn.addEventListener('click', function() {
            if (signaturePad) {
                signaturePad.clear();
            }
        });
    }
}

// --- 3. I update the insurance description based on the dropdown ---
const insSelect = document.getElementById('insuranceType');
const insDesc = document.getElementById('insuranceDescription');

if (insSelect && insDesc) {
    /* I show a helpful explanation in the UI for each insurance tier. */
    insSelect.addEventListener('change', function() {
        let selectedValue = insSelect.value;
        if (selectedValue === 'basic') {
            insDesc.innerHTML = '<strong>Basic (CDW):</strong> Μικτή με απαλλαγή. Δεν καλύπτει ελαστικά/κρύσταλλα.';
            insDesc.className = 'alert alert-warning py-2 mb-0';
        } else if (selectedValue === 'full') {
            insDesc.innerHTML = '<strong>Full (SCDW):</strong> Πλήρης απαλλαγή. Δεν καλύπτει ζημιές εκτός δρόμου.';
            insDesc.className = 'alert alert-primary py-2 mb-0';
        } else if (selectedValue === 'vip') {
            insDesc.innerHTML = '<strong>VIP Premium:</strong> Μηδενική εγγύηση. Καλύπτει τα πάντα + Οδική βοήθεια.';
            insDesc.className = 'alert alert-success py-2 mb-0';
        }
    });
}

// --- 4. I fetch and render the daily schedule table ---
const showScheduleBtn = document.getElementById('showScheduleBtn');
if (showScheduleBtn) {
    /* I load the selected day's actions (pickups/returns) from the server. */
    showScheduleBtn.addEventListener('click', function() {
        const selectedDate = document.getElementById('scheduleDate').value;
        const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');
        document.getElementById('scheduleTitle').innerText = `Πρόγραμμα για: ${formattedDate}`;

        fetch(`api/get_schedule.php?date=${selectedDate}`)
            .then(response => response.json())
            .then(data => {
                const tableBody = document.getElementById('scheduleTableBody');
                tableBody.innerHTML = '';
                if (data.length === 0) {
                    tableBody.innerHTML = '<tr><td colspan="5" class="text-center text-muted py-4">Κανένα ραντεβού για αυτή την ημερομηνία.</td></tr>';
                    return;
                }
                data.forEach(item => {
                    let badgeColor = item.actionType === 'Παραλαβή' ? 'primary' : 'success';
                    tableBody.innerHTML += `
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
            .catch(error => {
                console.error('Σφάλμα λήψης:', error);
                document.getElementById('scheduleTableBody').innerHTML = '<tr><td colspan="5" class="text-center text-danger">Σφάλμα φόρτωσης.</td></tr>';
            });
    });
}

// --- 5. I handle car selection from the dropdown list ---
const carList = document.getElementById('carList');
if (carList) {
    /* I read data-* attributes so I can save + print the selected vehicle. */
    carList.addEventListener('click', function(e) {
        const option = e.target.closest('.car-option');  
        if (option) {
            e.preventDefault(); 
            selectedCarModel = option.getAttribute('data-model');
            selectedCarPlate = option.getAttribute('data-plate');
            document.getElementById('selectedCarText').innerHTML = `${selectedCarModel} (<b>${selectedCarPlate}</b>)`;
        }
    });
}

// --- 6. I improve UX by jumping from Date -> Time inputs ---
const pDateInput = document.getElementById('pickupDate');
const pTimeInput = document.getElementById('pickupTime');
const rDateInput = document.getElementById('returnDate');
const rTimeInput = document.getElementById('returnTime');

if (pDateInput && pTimeInput){
    pDateInput.addEventListener('change',function(){
        this.blur();
        pTimeInput.focus();
        try{ pTimeInput.showPicker(); } catch (e) {}
    });
}

if (rDateInput && rTimeInput) {
    rDateInput.addEventListener('change', function() {
        this.blur(); 
        rTimeInput.focus(); 
        try { rTimeInput.showPicker(); } catch (e) {}
    });
}

const scheduleInput = document.getElementById('scheduleDate');
if (scheduleInput) {
    /* I blur the date field so mobile keyboards/pickers close cleanly. */
    scheduleInput.addEventListener('change', function() { this.blur(); });
}

// --- 7. I save pickup/return actions to the database ---
/* I send one schedule event to the backend and return the JSON response. */
function saveEventToDatabase(eventData) {
    return fetch('api/add_schedule.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(eventData)
    }).then(res => {
        if (!res.ok) throw new Error("HTTP Error: " + res.status);
        return res.json(); 
    });
}

const saveContractBtn = document.getElementById('saveContractBtn');
if (saveContractBtn) {
    /* I validate fields, then create 2 events (pickup + return) and save both. */
    saveContractBtn.addEventListener('click', function(event) {
        event.preventDefault(); 
        
        try {
            const customerName = document.getElementById('customerName').value;
            const pDate = document.getElementById('pickupDate').value;
            const pTime = document.getElementById('pickupTime').value;
            const rDate = document.getElementById('returnDate').value; 
            const rTime = document.getElementById('returnTime').value;
            
            if (!customerName || !selectedCarModel || !pDate || !pTime || !rDate || !rTime) {
                alert('Παρακαλώ συμπληρώστε Όνομα, Όχημα και Ημ/Ώρες Παραλαβής & Επιστροφής.');
                return;
            }
            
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
            
            Promise.all([
                saveEventToDatabase(pickupData),
                saveEventToDatabase(returnData)
            ])
            .then(results => {
                if (results[0].status === 'success' && results[1].status === 'success') {
                    /* I close/reset the modal and refresh the schedule view. */
                    const modalElement = document.getElementById('contractModal');
                    const modalInstance = bootstrap.Modal.getInstance(modalElement);
                    if(modalInstance) modalInstance.hide();
                    
                    document.getElementById('contractForm').reset();
                    if (signaturePad) signaturePad.clear();
                    
                    document.getElementById('selectedCarText').innerHTML = "Επιλογή από διαθέσιμα...";
                    selectedCarModel = ""; selectedCarPlate = "";

                    const scheduleBtn = document.getElementById('showScheduleBtn');
                    if (scheduleBtn) scheduleBtn.click();
                } else {
                    alert('Σφάλμα: Πρόβλημα με την αποθήκευση στη βάση.');
                }
            })
            .catch(error => alert("Σφάλμα σύνδεσης με τον Server."));
        } catch (err) {
            console.error("Σφάλμα: ", err);
        }
    });
}

// --- 8. I generate and download the contract PDF ---
const downloadPdfBtn = document.getElementById('downloadPdfBtn');
if (downloadPdfBtn) {
    /* I map form fields to the hidden print template and then export it to PDF. */
    downloadPdfBtn.addEventListener('click', function(event) {
        event.preventDefault();
        
        try {
            if (typeof html2pdf === 'undefined') throw new Error("Η βιβλιοθήκη html2pdf λείπει.");

            /* I map fields from the form into the print template. */
            document.getElementById('pdf-customer-name').innerText = document.getElementById('customerName').value || "---";
            const phone = document.getElementById('customerPhone').value;
            const address = document.getElementById('customerAddress').value;
            document.getElementById('pdf-customer-address').innerText = (address || "---") + " | TEL: " + (phone || "---");
            document.getElementById('pdf-customer-dob').innerText = document.getElementById('customerDob').value || "---";

            document.getElementById('pdf-driver-licence').innerText = document.getElementById('driverLicence').value || "---";
            document.getElementById('pdf-dl-issue').innerText = document.getElementById('driverLicIssueDate').value || "---";
            document.getElementById('pdf-dl-expiry').innerText = document.getElementById('driverLicExpiryDate').value || "---";
            document.getElementById('pdf-dl-issued-by').innerText = document.getElementById('driverLicIssuedBy').value || "---";

            document.getElementById('pdf-driver-passport').innerText = document.getElementById('driverPassport').value || "---";
            const passCountry = document.getElementById('passportCountry').value;
            const passIssue = document.getElementById('passportIssueDate').value;
            document.getElementById('pdf-pass-country-date').innerText = (passCountry || "---") + " / " + (passIssue || "---");

            document.getElementById('pdf-ex-name').innerText = document.getElementById('extraDriverName').value || "---";
            document.getElementById('pdf-ex-licence').innerText = document.getElementById('extraDriverLicence').value || "---";
            document.getElementById('pdf-ex-dob').innerText = document.getElementById('extraDriverDob').value || "---";
            document.getElementById('pdf-ex-issue').innerText = document.getElementById('extraDriverLicIssueDate').value || "---";
            document.getElementById('pdf-ex-expiry').innerText = document.getElementById('extraDriverLicExpiryDate').value || "---";
            document.getElementById('pdf-ex-issued-by').innerText = document.getElementById('extraDriverLicIssuedBy').value || "---";

            document.getElementById('pdf-car-model').innerText = selectedCarModel || "---";
            document.getElementById('pdf-car-plate').innerText = selectedCarPlate || "---";
            document.getElementById('pdf-rented-at').innerText = document.getElementById('rentedAtLocation').value || "---";
            document.getElementById('pdf-return-to').innerText = document.getElementById('returnToLocation').value || "---";
            document.getElementById('pdf-fuel').innerText = document.getElementById('fuelLevel').value;

            document.getElementById('pdf-pickup-time').innerText = document.getElementById('pickupDate').value + " " + document.getElementById('pickupTime').value;
            document.getElementById('pdf-return-date').innerText = document.getElementById('returnDate').value + " " + document.getElementById('returnTime').value;

            document.getElementById('pdf-deposit').innerText = "€ " + (document.getElementById('depositAmount').value || "0");
            document.getElementById('pdf-net-total').innerText = "€ " + (document.getElementById('netTotal').value || "0");
            
            document.getElementById('pdf-ins-cdw').innerText = document.getElementById('insCDW').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-scdw').innerText = document.getElementById('insSCDW').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-tpc').innerText = document.getElementById('insTPC').checked ? '[ X ]' : '[   ]';
            document.getElementById('pdf-ins-pai').innerText = document.getElementById('insPAI').checked ? '[ X ]' : '[   ]';

            document.getElementById('pdf-current-date').innerText = new Date().toLocaleDateString('el-GR');

            // --- I place the signature image into the PDF template ---
            const sigImageElem = document.getElementById('pdf-customer-signature-img');
            if (signaturePad && !signaturePad.isEmpty()) {
                /* I convert the drawn signature into a PNG image. */
                sigImageElem.src = signaturePad.toDataURL("image/png");
                sigImageElem.style.display = 'block'; 
            } else {
                sigImageElem.src = "";
                sigImageElem.style.display = 'none'; 
            }

            /* I temporarily show the template, export it, then hide it again. */
            const element = document.getElementById('contract-print-template');
            element.style.display = 'block'; 

            const opt = {
                margin:       10,
                filename:     `Contract_${document.getElementById('customerName').value || 'Customer'}.pdf`,
                image:        { type: 'jpeg', quality: 0.98 },
                html2canvas:  { scale: 2, logging: false },
                jsPDF:        { unit: 'mm', format: 'a4', orientation: 'portrait' }
            };

            html2pdf().set(opt).from(element).save().then(() => {
                element.style.display = 'none'; 
            });

        } catch (error) {
            console.error("PDF generation failed:", error.message);
        }
    });
}
// --- CAMERA & OCR LOGIC FOR CAR RETURN ---

// I set up a variable to hold the camera stream so I can turn it off later.
let videoStream = null;

// I grab all the elements I need from the Return Modal.
const returnModal = document.getElementById('returnCarModal');
const cameraArea = document.getElementById('cameraArea');
const manualArea = document.getElementById('manualArea');
const scannerVideo = document.getElementById('scannerVideo');
const toggleInputModeBtn = document.getElementById('toggleInputModeBtn');
const capturePlateBtn = document.getElementById('capturePlateBtn');
const cameraStatus = document.getElementById('cameraStatus');
const manualPlateInput = document.getElementById('manualPlateInput');

if (returnModal) {
    // When I open the Return Modal, I automatically try to start the camera.
    returnModal.addEventListener('shown.bs.modal', function () {
        startCamera();
    });

    // When I close the Return Modal, I completely turn off the camera to save battery.
    returnModal.addEventListener('hidden.bs.modal', function () {
        stopCamera();
        
        // I also reset the UI back to "camera mode" for the next time I open it.
        cameraArea.classList.remove('d-none');
        manualArea.classList.add('d-none');
        toggleInputModeBtn.innerHTML = '⌨️ Αλλαγή σε Χειροκίνητη Πληκτρολόγηση';
        cameraStatus.innerText = "Ενεργοποίηση κάμερας...";
    });
}

if (toggleInputModeBtn) {
    // I use this button to switch between the live camera and the manual text input.
    toggleInputModeBtn.addEventListener('click', function() {
        if (manualArea.classList.contains('d-none')) {
            // I switch to manual typing mode.
            stopCamera();
            cameraArea.classList.add('d-none');
            manualArea.classList.remove('d-none');
            toggleInputModeBtn.innerHTML = '📸 Αλλαγή σε Κάμερα (Σκανάρισμα)';
            manualPlateInput.focus(); // I automatically put the cursor in the input box.
        } else {
            // I switch back to the live camera mode.
            manualArea.classList.add('d-none');
            cameraArea.classList.remove('d-none');
            toggleInputModeBtn.innerHTML = '⌨️ Αλλαγή σε Χειροκίνητη Πληκτρολόγηση';
            startCamera();
        }
    });
}

// Function to start the camera or fallback to manual
function startCamera() {
    // I try to access the camera. If no camera is available or access is denied, the catch block runs.
    navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
        .then(function(stream) {
            videoStream = stream;
            scannerVideo.srcObject = stream;
            cameraStatus.innerText = "Σκανάρισμα σε εξέλιξη...";
            
            // I immediately start the auto-scan loop once camera is live.
            startAutoScan(); 
        })
        .catch(function(error) {
            // If there's an error (no camera/denied access), I switch to manual mode automatically.
            console.warn("Camera inaccessible, switching to manual:", error);
            switchToManualMode(); 
        });
}

// Function to switch to manual input mode
function switchToManualMode() {
    stopCamera(); // I ensure the camera is off
    cameraArea.classList.add('d-none');
    manualArea.classList.remove('d-none');
    manualPlateInput.focus();
}

// Function to handle the continuous scan
function startAutoScan() {
    if (autoScanInterval) clearInterval(autoScanInterval);
    
    autoScanInterval = setInterval(async () => {
        if (!videoStream) return;

        const canvas = document.createElement('canvas');
        canvas.width = scannerVideo.videoWidth;
        canvas.height = scannerVideo.videoHeight;
        canvas.getContext('2d').drawImage(scannerVideo, 0, 0, canvas.width, canvas.height);

        try {
            const { data: { text } } = await Tesseract.recognize(canvas, 'eng');
            const cleanText = text.replace(/[^A-Z0-9]/gi, '').toUpperCase();

            // If a valid pattern is found, I lock it in.
            if (cleanText.length >= 4) {
                clearInterval(autoScanInterval);
                stopCamera();
                manualPlateInput.value = cleanText;
                
                // I switch to the manual view so the user can verify the result.
                cameraArea.classList.add('d-none');
                manualArea.classList.remove('d-none');
                cameraStatus.innerText = "Βρέθηκε πινακίδα!";
            }
        } catch (e) {
            console.error("OCR Error during auto-scan:", e);
        }
    }, 1500);
}