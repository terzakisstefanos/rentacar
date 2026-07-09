document.addEventListener('DOMContentLoaded', function() {
    
    // 1. Globals and defaults
    const dateInput = document.getElementById('scheduleDate');
    if (dateInput) {
        const today = new Date();
        const year = today.getFullYear();
        const month = String(today.getMonth() + 1).padStart(2, '0');
        const day = String(today.getDate()).padStart(2, '0');
        dateInput.value = `${year}-${month}-${day}`;
    }

    let selectedCarModel = "";
    let selectedCarPlate = "";
    let signaturePad = null;
    let videoStream = null;
    let autoScanInterval = null;

    // 2. Signature pad setup
    const canvas = document.getElementById('signatureCanvas');
    if (canvas) {
        function resizeCanvas() {
            const ratio = Math.max(window.devicePixelRatio || 1, 1);
            canvas.width = canvas.offsetWidth * ratio;
            canvas.height = canvas.offsetHeight * ratio;
            canvas.getContext("2d").scale(ratio, ratio);
        }

        const contractModal = document.getElementById('contractModal');
        if (contractModal) {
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
            clearBtn.addEventListener('click', function() {
                if (signaturePad) signaturePad.clear();
            });
        }
    }

    // 3. Insurance description update
    const insSelect = document.getElementById('insuranceType');
    const insDesc = document.getElementById('insuranceDescription');
    if (insSelect && insDesc) {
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

    // 4. Load and render the daily schedule
    function loadScheduleData() {
        const scheduleDateObj = document.getElementById('scheduleDate');
        if(!scheduleDateObj) return;
        
        const selectedDate = scheduleDateObj.value;
        const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');
        
        const titleObj = document.getElementById('scheduleTitle');
        if(titleObj) titleObj.innerText = `Πρόγραμμα για: ${formattedDate}`;

        fetch(`api/get_schedule.php?date=${selectedDate}`)
            .then(response => response.json())
            .then(data => {
                const tableBody = document.getElementById('scheduleTableBody');
                if(!tableBody) return;
                
                tableBody.innerHTML = '';
                if (!data || data.length === 0) {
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
                const tableBody = document.getElementById('scheduleTableBody');
                if(tableBody) tableBody.innerHTML = '<tr><td colspan="5" class="text-center text-danger">Σφάλμα φόρτωσης.</td></tr>';
            });
    }

    const showScheduleBtn = document.getElementById('showScheduleBtn');
    if (showScheduleBtn) {
        showScheduleBtn.addEventListener('click', loadScheduleData);
    }

    const scheduleInput = document.getElementById('scheduleDate');
    if (scheduleInput) {
        scheduleInput.addEventListener('change', function() { 
            this.blur();
            const scheduleCollapse = document.getElementById('scheduleCollapse');
            if (scheduleCollapse && scheduleCollapse.classList.contains('show')) {
                loadScheduleData();
            }
        });
    }

    // 5. Handle car selection
    const carList = document.getElementById('carList');
    if (carList) {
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

    // 6. Focus helpers
    const pDateInput = document.getElementById('pickupDate');
    const pTimeInput = document.getElementById('pickupTime');
    const rDateInput = document.getElementById('returnDate');
    const rTimeInput = document.getElementById('returnTime');

    if (pDateInput && pTimeInput){
        pDateInput.addEventListener('change',function(){
            this.blur(); pTimeInput.focus();
            try{ pTimeInput.showPicker(); } catch (e) {}
        });
    }

    if (rDateInput && rTimeInput) {
        rDateInput.addEventListener('change', function() {
            this.blur(); rTimeInput.focus(); 
            try { rTimeInput.showPicker(); } catch (e) {}
        });
    }

 // --- 7. Save Contract to Database ---
    const saveContractBtn = document.getElementById('saveContractBtn');
    if (saveContractBtn) {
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
                
                // Πλέον φτιάχνουμε ΕΝΑ ενιαίο πακέτο για το Συμβόλαιο
                const contractData = {
                    customerName: customerName, 
                    carModel: selectedCarModel, 
                    plateNumber: selectedCarPlate,
                    pickupDate: pDate, 
                    pickupTime: pTime,
                    returnDate: rDate, 
                    returnTime: rTime
                };
                
                // Φωνάζουμε τον νέο τηλεφωνητή
                fetch('api/save_contract.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify(contractData)
                })
                .then(res => res.json())
                .then(result => {
                    if (result.status === 'success') {
                        const modalElement = document.getElementById('contractModal');
                        const modalInstance = bootstrap.Modal.getInstance(modalElement);
                        if(modalInstance) modalInstance.hide();
                        
                        document.getElementById('contractForm').reset();
                        if (signaturePad) signaturePad.clear();
                        
                        document.getElementById('selectedCarText').innerHTML = "Επιλογή από διαθέσιμα...";
                        selectedCarModel = ""; selectedCarPlate = "";

                        const showScheduleBtn = document.getElementById('showScheduleBtn');
                        if (showScheduleBtn) showScheduleBtn.click();
                    } else {
                        alert('Σφάλμα: ' + result.message);
                    }
                })
                .catch(error => alert("Σφάλμα σύνδεσης με τον Server."));
            } catch (err) {
                console.error("Σφάλμα: ", err);
            }
        });
    }

    // 8. Generate the PDF contract
    const downloadPdfBtn = document.getElementById('downloadPdfBtn');
    if (downloadPdfBtn) {
        downloadPdfBtn.addEventListener('click', function(event) {
            event.preventDefault();
            
            try {
                if (typeof pdfMake === 'undefined') throw new Error("Η βιβλιοθήκη pdfMake λείπει.");

                // Collect form data
                const data = {
                    customerName: document.getElementById('customerName').value || "---",
                    phone: document.getElementById('customerPhone').value || "---",
                    address: document.getElementById('customerAddress').value || "---",
                    dob: document.getElementById('customerDob').value || "---",
                    
                    driverLicence: document.getElementById('driverLicence').value || "---",
                    driverLicIssueDate: document.getElementById('driverLicIssueDate').value || "---",
                    driverLicExpiryDate: document.getElementById('driverLicExpiryDate').value || "---",
                    driverLicIssuedBy: document.getElementById('driverLicIssuedBy').value || "---",
                    
                    driverPassport: document.getElementById('driverPassport').value || "---",
                    passportCountry: document.getElementById('passportCountry').value || "---",
                    passportIssueDate: document.getElementById('passportIssueDate').value || "---",
                    
                    exName: document.getElementById('extraDriverName').value || "---",
                    exLicence: document.getElementById('extraDriverLicence').value || "---",
                    exDob: document.getElementById('extraDriverDob').value || "---",
                    exIssueDate: document.getElementById('extraDriverLicIssueDate').value || "---",
                    exExpiryDate: document.getElementById('extraDriverLicExpiryDate').value || "---",
                    exIssuedBy: document.getElementById('extraDriverLicIssuedBy').value || "---",
                    
                    carModel: selectedCarModel || "---",
                    carPlate: selectedCarPlate || "---",
                    rentedAt: document.getElementById('rentedAtLocation').value || "---",
                    returnTo: document.getElementById('returnToLocation').value || "---",
                    fuel: document.getElementById('fuelLevel').value,
                    
                    pickupDate: document.getElementById('pickupDate').value,
                    pickupTime: document.getElementById('pickupTime').value,
                    returnDate: document.getElementById('returnDate').value,
                    returnTime: document.getElementById('returnTime').value,
                    
                    deposit: document.getElementById('depositAmount').value || "0",
                    netTotal: document.getElementById('netTotal').value || "0",
                    
                    insCDW: document.getElementById('insCDW').checked,
                    insSCDW: document.getElementById('insSCDW').checked,
                    insTPC: document.getElementById('insTPC').checked,
                    insPAI: document.getElementById('insPAI').checked
                };

                // Capture the customer signature as an image
                let sigImage = null;
                if (signaturePad && !signaturePad.isEmpty()) {
                    sigImage = signaturePad.toDataURL("image/png");
                }

                // Build the PDF document
                const docDefinition = {
                    pageSize: 'A4',
                    pageMargins: [ 20, 30, 20, 30 ],
                    defaultStyle: { fontSize: 9 },
                    content: [
                        {
                            columns: [
                                { text: 'CARAVEL', fontSize: 26, bold: true, color: '#d32f2f', width: '50%' },
                                { text: 'CARAVEL S.A.\nHEAD OFFICE: Iraklion, 25th August str. Tel: 2810 245345\nΑ.Φ.Μ.: 094259124 • Δ.Ο.Υ. ΗΡΑΚΛΕΙΟΥ • Α.Μ.Α.Ε. 32381/70/Β/94/62', alignment: 'right', fontSize: 8, width: '50%' }
                            ],
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                widths: ['*'],
                                body: [ [ { text: 'ΜΙΣΘΩΤΗΡΙΟ ΣΥΜΒΟΛΑΙΟ - RENTAL AGREEMENT\nΑΠΟΔΕΙΞΗ ΠΑΡΟΧΗΣ ΥΠΗΡΕΣΙΩΝ - Αποδ. του Άρθρου 13 Κ.Β.Σ.', alignment: 'center', bold: true, fillColor: '#3f51b5', color: 'white', margin: [0, 5, 0, 5] } ] ]
                            },
                            layout: 'noBorders',
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                widths: ['50%', '25%', '25%'],
                                body: [
                                    [
                                        { text: [ {text: "RENTER'S NAME / ΟΝΟΜΑ ΜΙΣΘΩΤΟΥ\n", fontSize: 7, color: 'gray'}, {text: data.customerName + "\n\n", bold: true, fontSize: 11}, {text: "ADDRESS / ΔΙΕΥΘΥΝΣΗ - TEL / ΤΗΛ\n", fontSize: 7, color: 'gray'}, {text: data.address + " | " + data.phone, bold: true, fontSize: 10} ] },
                                        { text: [ {text: "CAR MAKE / ΤΥΠΟΣ\n", fontSize: 7, color: 'gray'}, {text: data.carModel, bold: true, fontSize: 11} ] },
                                        { text: [ {text: "CAR LIC NO / ΚΥΚΛΟΦΟΡΙΑΣ\n", fontSize: 7, color: 'gray'}, {text: data.carPlate, bold: true, fontSize: 11} ] }
                                    ],
                                    [
                                        { text: [
                                            {text: "LICENCE No: ", fontSize: 7, color: 'gray'}, {text: data.driverLicence + "\n", bold: true},
                                            {text: "ISSUED BY: ", fontSize: 7, color: 'gray'}, {text: data.driverLicIssuedBy + "\n", bold: true},
                                            {text: "DATE OF ISSUE: ", fontSize: 7, color: 'gray'}, {text: data.driverLicIssueDate + "  ", bold: true},
                                            {text: "EXPIRY DATE: ", fontSize: 7, color: 'gray'}, {text: data.driverLicExpiryDate, bold: true}
                                        ] },
                                        { text: [ {text: "WILL RETURN BY / ΘΑ ΕΠΙΣΤΡΑΦΕΙ\n", fontSize: 7, color: 'gray'}, {text: data.returnDate + " " + data.returnTime, bold: true, fontSize: 11} ] },
                                        { text: [ {text: "WILL RETURN TO / ΣΗΜΕΙΟΝ ΕΠΙΣΤΡ.\n", fontSize: 7, color: 'gray'}, {text: data.returnTo, bold: true, fontSize: 11} ] }
                                    ],
                                    [
                                        { text: [
                                            {text: "PASSPORT No: ", fontSize: 7, color: 'gray'}, {text: data.driverPassport + "\n", bold: true},
                                            {text: "COUNTRY & DATE OF ISSUE: ", fontSize: 7, color: 'gray'}, {text: data.passportCountry + " / " + data.passportIssueDate + "\n", bold: true},
                                            {text: "DATE OF BIRTH: ", fontSize: 7, color: 'gray'}, {text: data.dob, bold: true}
                                        ] },
                                        { text: [ {text: "RENTED AT / ΠΑΡΑΔΟΣΕΩΣ\n", fontSize: 7, color: 'gray'}, {text: data.rentedAt, bold: true, fontSize: 11} ] },
                                        { text: [ {text: "TIME OUT / ΑΝΑΧΩΡΗΣΗ\n", fontSize: 7, color: 'gray'}, {text: data.pickupDate + " " + data.pickupTime, bold: true, fontSize: 11} ] }
                                    ]
                                ]
                            },
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                widths: ['100%'],
                                body: [
                                    [ { text: 'ADDITIONAL DRIVER / ΣΥΝΟΔΗΓΟΣ', fillColor: '#eeeeee', fontSize: 8, bold: true } ],
                                    [ { text: [
                                        {text: "NAME: ", fontSize: 7, color: 'gray'}, {text: data.exName + "   ", bold: true},
                                        {text: "LICENCE: ", fontSize: 7, color: 'gray'}, {text: data.exLicence + "   ", bold: true},
                                        {text: "DATE OF BIRTH: ", fontSize: 7, color: 'gray'}, {text: data.exDob + "\n", bold: true},
                                        {text: "ISSUED BY: ", fontSize: 7, color: 'gray'}, {text: data.exIssuedBy + "   ", bold: true},
                                        {text: "ISSUE DATE: ", fontSize: 7, color: 'gray'}, {text: data.exIssueDate + "   ", bold: true},
                                        {text: "EXPIRY DATE: ", fontSize: 7, color: 'gray'}, {text: data.exExpiryDate, bold: true}
                                    ] } ]
                                ]
                            },
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                widths: ['33%', '33%', '34%'],
                                body: [
                                    [
                                        { text: [ {text: "GASOLINE / ΒΕΝΖΙΝΗ\n", fontSize: 7, color: 'gray'}, {text: data.fuel, bold: true, fontSize: 12} ] },
                                        { text: [ {text: "DEPOSIT / ΠΡΟΚΑΤΑΒΟΛΗ\n", fontSize: 7, color: 'gray'}, {text: "€ " + data.deposit, bold: true, fontSize: 12} ] },
                                        { text: [ {text: "NET TOTAL / ΣΥΝΟΛΟ ΧΡΕΩΣΗΣ\n", fontSize: 7, color: 'red', bold: true}, {text: "€ " + data.netTotal, bold: true, fontSize: 14, color: 'red'} ], fillColor: '#f9f9f9', alignment: 'center' }
                                    ]
                                ]
                            },
                            margin: [0, 0, 0, 10]
                        },
                        {
                            table: {
                                widths: ['40%', '40%', '20%'],
                                headerRows: 1,
                                body: [
                                    [ {text: 'ENGLISH', fillColor: '#f0f0f0'}, {text: 'ΕΛΛΗΝΙΚΑ', fillColor: '#f0f0f0'}, {text: 'ACCEPT', fillColor: '#f0f0f0', alignment: 'center'} ],
                                    [ 'FULL INSURANCE (C.D.W.)', 'ΜΙΚΤΗ ΑΣΦΑΛΕΙΑ', {text: data.insCDW ? '[ X ]' : '[   ]', alignment: 'center', bold: true} ],
                                    [ 'SPECIAL FULL INSURANCE (S.C.D.W.)', 'ΜΙΚΤΗ ΑΣΦΑΛΕΙΑ ΜΕ ΠΛΗΡΗ ΑΠΑΛΛΑΓΗ', {text: data.insSCDW ? '[ X ]' : '[   ]', alignment: 'center', bold: true} ],
                                    [ 'THEFT PROTECTION (T.P.C.)', 'ΑΣΦΑΛΕΙΑ ΚΛΟΠΗΣ', {text: data.insTPC ? '[ X ]' : '[   ]', alignment: 'center', bold: true} ],
                                    [ 'PERSONAL ACCIDENT INSURANCE (P.A.I.)', 'ΠΡΟΣΩΠΙΚΗ ΑΣΦΑΛΕΙΑ', {text: data.insPAI ? '[ X ]' : '[   ]', alignment: 'center', bold: true} ]
                                ]
                            },
                            margin: [0, 0, 0, 10]
                        },
                        {
                            text: "Full Insurance doesn't cover tyres, wheels, passengers and damages under the car. The terms and conditions of this rental agreement have been properly explained to me and agreed thereto. If this rental is to be paid by credit card or charge card, my signature below will be considered to have been made on the applicable credit card voucher. I have read the terms and conditions on the reverse side of this rental agreement and agree thereto. Any and all disputes which may arise between Lessor and Renter will be settled before the competent courts of Athens in Greece.\n\nΗ μικτή ασφάλεια δεν καλύπτει ελαστικά, τροχούς (ζάντες), το κάτω μέρος του αυτοκινήτου και επιβάτες. Διάβασα προσεκτικά τους όρους και των δύο σελίδων αυτού του συμβολαίου και συμφωνώ απόλυτα. Αν η πληρωμή του συμβολαίου γίνει με πιστωτική κάρτα, η κάτωθι υπογραφή μου θεωρείται πως έγινε και στην αντίστοιχη πιστωτική κάρτα. Για κάθε διαφορά και υπόθεση από τη συμφωνία αυτή, αρμόδια είναι τα Δικαστήρια Ηρακλείου.",
                            fontSize: 7,
                            alignment: 'justify',
                            margin: [0, 0, 0, 20]
                        },
                        {
                            columns: [
                                { text: 'DATE / ΗΜΕΡΟΜΗΝΙΑ\n' + new Date().toLocaleDateString('el-GR'), width: '50%', bold: true },
                                {
                                    width: '50%',
                                    alignment: 'center',
                                    stack: [
                                        (sigImage ? { image: sigImage, width: 120, alignment: 'center', margin: [0, -15, 0, 0] } : { text: '\n\n\n' }),
                                        { canvas: [ { type: 'line', x1: 50, y1: 0, x2: 200, y2: 0, lineWidth: 1 } ], margin: [0, 5, 0, 5] },
                                        { text: "RENTER'S SIGNATURE / ΥΠΟΓΡΑΦΗ ΜΙΣΘΩΤΟΥ", fontSize: 8 }
                                    ]
                                }
                            ]
                        },
                        {
                            text: "Ο ΠΕΛΑΤΗΣ ΕΙΝΑΙ ΥΠΕΥΘΥΝΟΣ ΓΙΑ ΠΛΗΡΩΜΗ ΚΑΘΕ ΤΡΟΧΑΙΑΣ ΠΑΡΑΒΑΣΗΣ\nAGREE TO PAY ALL CHARGES FOR TRAFFIC VIOLATIONS",
                            alignment: 'center',
                            bold: true,
                            fontSize: 10,
                            margin: [0, 25, 0, 0]
                        }
                    ]
                };

                pdfMake.createPdf(docDefinition).download('Contract_' + (data.customerName !== "---" ? data.customerName : 'Caravel') + '.pdf');

            } catch (error) {
                console.error("PDF generation failed:", error);
                alert("Σφάλμα κατά τη δημιουργία του PDF.");
            }
        });
    }

    // 9. Camera and OCR for car returns
    const returnModal = document.getElementById('returnCarModal');
    const cameraArea = document.getElementById('cameraArea');
    const manualArea = document.getElementById('manualArea');
    const scannerVideo = document.getElementById('scannerVideo');
    const toggleInputModeBtn = document.getElementById('toggleInputModeBtn');
    const cameraStatus = document.getElementById('cameraStatus');
    const manualPlateInput = document.getElementById('manualPlateInput');

    if (returnModal) {
        returnModal.addEventListener('shown.bs.modal', function () {
            cameraArea.classList.remove('d-none');
            manualArea.classList.add('d-none');
            if (toggleInputModeBtn) {
                toggleInputModeBtn.classList.remove('d-none');
                toggleInputModeBtn.innerHTML = 'Αλλαγή σε Χειροκίνητη Πληκτρολόγηση';
            }
            startCamera();
        });

        returnModal.addEventListener('hidden.bs.modal', function () {
            stopCamera();
        });
    }

    if (toggleInputModeBtn) {
        toggleInputModeBtn.addEventListener('click', function() {
            if (manualArea.classList.contains('d-none')) {
                switchToManualMode();
                toggleInputModeBtn.innerHTML = 'Αλλαγή σε Κάμερα (Σκανάρισμα)';
            } else {
                manualArea.classList.add('d-none');
                cameraArea.classList.remove('d-none');
                toggleInputModeBtn.innerHTML = 'Αλλαγή σε Χειροκίνητη Πληκτρολόγηση';
                startCamera();
            }
        });
    }

    function startCamera() {
        if(cameraStatus) cameraStatus.innerText = "Αναζήτηση κάμερας...";
        
        navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment" } })
            .then(function(stream) {
                videoStream = stream;
                if(scannerVideo) scannerVideo.srcObject = stream;
                if(cameraStatus) cameraStatus.innerText = "Κεντράρετε την πινακίδα στο κόκκινο πλαίσιο.";
                startAutoScan(); 
            })
            .catch(function(error) {
                console.warn("Camera failed or denied, switching to manual mode:", error);
                if (toggleInputModeBtn) toggleInputModeBtn.classList.add('d-none');
                switchToManualMode(); 
            });
    }

    function stopCamera() {
        if (autoScanInterval) {
            clearInterval(autoScanInterval);
            autoScanInterval = null;
        }
        if (videoStream) {
            videoStream.getTracks().forEach(track => track.stop());
            videoStream = null;
        }
    }

    function switchToManualMode() {
        stopCamera(); 
        if (cameraArea) cameraArea.classList.add('d-none');
        if (manualArea) manualArea.classList.remove('d-none');
        if (manualPlateInput) manualPlateInput.focus();
    }

    function startAutoScan() {
        if (autoScanInterval) clearInterval(autoScanInterval);
        
        autoScanInterval = setInterval(async () => {
            if (!videoStream || !scannerVideo) return;

            const canvas = document.createElement('canvas');
            canvas.width = scannerVideo.videoWidth;
            canvas.height = scannerVideo.videoHeight;
            canvas.getContext('2d').drawImage(scannerVideo, 0, 0, canvas.width, canvas.height);

            try {
                const { data: { text } } = await Tesseract.recognize(canvas, 'eng', {
                    tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
                });
                
                const cleanText = text.replace(/[^A-Z0-9]/gi, '').toUpperCase();
                const plateMatch = cleanText.match(/[A-Z]{2,3}[0-9]{4}/);

                if (plateMatch) {
                    const finalPlate = plateMatch[0]; 
                    stopCamera();
                    
                    if (manualPlateInput) manualPlateInput.value = finalPlate;
                    if (cameraArea) cameraArea.classList.add('d-none');
                    if (manualArea) manualArea.classList.remove('d-none');
                    if (toggleInputModeBtn) toggleInputModeBtn.innerHTML = 'Αλλαγή σε Κάμερα (Σκανάρισμα)';
                    if (cameraStatus) cameraStatus.innerText = "Βρέθηκε πινακίδα!";
                    
                    console.log("Success! Plate found: " + finalPlate);
                } else if (cleanText.length > 2) {
                    if (cameraStatus) cameraStatus.innerText = "Βλέπω: " + cleanText + " (Ψάχνω πινακίδα...)";
                }
            } catch (e) {
                console.error("OCR Error during auto-scan:", e);
            }
        }, 1500); 
    }

}); // End of DOMContentLoaded

// 10. Search the plate in the database
    const searchPlateBtn = document.getElementById('searchPlateBtn');
    if (searchPlateBtn) {
        searchPlateBtn.addEventListener('click', function() {
            // Read the plate from the input
            const plate = document.getElementById('manualPlateInput').value.trim();
            
            if (!plate) {
                alert('Παρακαλώ εισάγετε πινακίδα.');
                return;
            }

            // Show loading state on the button
            searchPlateBtn.innerText = 'Αναζήτηση...';
            searchPlateBtn.disabled = true;

            // Call the PHP endpoint
            fetch('api/search_plate.php?plate=' + encodeURIComponent(plate))
                .then(function(response) { return response.json(); })
                .then(function(result) {
                    // Restore the button state
                    searchPlateBtn.innerText = 'Αναζήτηση';
                    searchPlateBtn.disabled = false;

                    // Show the contract data when the plate is found
                    if (result.status === 'success') {
                        // Fill the return details
                        document.getElementById('returnCustomerNameDisplay').innerText = result.data.customer_name;
                        document.getElementById('returnCarModelDisplay').innerText = result.data.car_model;
                        document.getElementById('returnPlateDisplay').innerText = result.data.plate_number;
                        
                        // Show the return details section
                        document.getElementById('returnDetailsSection').classList.remove('d-none');
                    } else if (result.status === 'not_found') {
                        alert('Δεν βρέθηκε συμβόλαιο για την πινακίδα: ' + plate);
                        document.getElementById('returnDetailsSection').classList.add('d-none');
                    } else {
                        alert(result.message); // Database error or similar
                    }
                })
                .catch(function(error) {
                    console.error('Communication error:', error);
                    alert('Σφάλμα επικοινωνίας με τον server.');
                    searchPlateBtn.innerText = 'Αναζήτηση';
                    searchPlateBtn.disabled = false;
                });
        });
    }

    // --- 11. Ολοκλήρωση Επιστροφής Οχήματος (Το Πράσινο Κουμπί) ---
    const finalizeReturnBtn = document.getElementById('finalizeReturnBtn');
    if (finalizeReturnBtn) {
        finalizeReturnBtn.addEventListener('click', function() {
            // Μαζεύουμε τα δεδομένα από την οθόνη
            const plate = document.getElementById('returnPlateDisplay').innerText;
            const fuel = document.getElementById('returnFuelLevel').value;
            const location = document.getElementById('actualReturnLocation').value;

            if (!plate || plate === "---") {
                alert("Σφάλμα: Δεν υπάρχει επιλεγμένο όχημα.");
                return;
            }

            // Αλλάζουμε το κείμενο για να δείξουμε ότι φορτώνει
            const originalText = finalizeReturnBtn.innerText;
            finalizeReturnBtn.innerText = "Αποθήκευση...";
            finalizeReturnBtn.disabled = true;

            // Παίρνουμε "τηλέφωνο" το νέο αρχείο PHP
            fetch('api/complete_return.php', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    plate: plate,
                    fuel: fuel,
                    location: location
                })
            })
            .then(function(response) { return response.json(); })
            .then(function(data) {
                finalizeReturnBtn.innerText = originalText;
                finalizeReturnBtn.disabled = false;

                if (data.status === 'success') {
                    alert("Η επιστροφή ολοκληρώθηκε με επιτυχία!");
                    
                    // Κλείνουμε το Modal
                    const modalElement = document.getElementById('returnCarModal');
                    const modalInstance = bootstrap.Modal.getInstance(modalElement);
                    if (modalInstance) modalInstance.hide();
                    
                    // Καθαρίζουμε τη φόρμα για την επόμενη φορά
                    document.getElementById('manualPlateInput').value = '';
                    document.getElementById('actualReturnLocation').value = '';
                    document.getElementById('returnDetailsSection').classList.add('d-none');
                    
                    // Ανανεώνουμε το πρόγραμμα της ημέρας!
                    const showScheduleBtn = document.getElementById('showScheduleBtn');
                    if (showScheduleBtn) showScheduleBtn.click();
                    
                } else {
                    alert("Σφάλμα: " + data.message);
                }
            })
            .catch(function(error) {
                console.error("Σφάλμα:", error);
                alert("Σφάλμα επικοινωνίας με τον server κατά την επιστροφή.");
                finalizeReturnBtn.innerText = originalText;
                finalizeReturnBtn.disabled = false;
            });
        });
    }

    function loadavailablecars(){
        fetch('dsadsa ').then(function(response){
            return response.json;
        }).then(function(data){const carListelement = document.getElementById('carlist');
            
        })
    }


// --- 12. Φόρτωση Διαθέσιμων Αυτοκινήτων από τη Βάση ---
    function loadAvailableCars() {
        fetch('api/get_cars.php')
            .then(function(response) { return response.json(); })
            .then(function(data) {
                const carListElement = document.getElementById('carList');
                if (!carListElement) return;

                carListElement.innerHTML = ''; // Αδειάζουμε τη λίστα για ασφάλεια

                if (data.status === 'success' && data.data.length > 0) {
                    let hasAvailableCars = false;

                    // Διαβάζουμε ένα-ένα τα αυτοκίνητα
                    data.data.forEach(function(car) {
                        // Αν το status του στη βάση είναι "Διαθέσιμο", το προσθέτουμε στο Dropdown!
                        if (car.status === 'Διαθέσιμο') {
                            hasAvailableCars = true;
                            
                            // Φτιάχνουμε το <li>
                            const li = document.createElement('li');
                            // Το "z-index" δεν χρειάζεται, απλά βάζουμε τα δεδομένα
                            li.innerHTML = `
                                <a class="dropdown-item car-option py-2 border-bottom" href="#" data-model="${car.brand} ${car.model}" data-plate="${car.plate_number}">
                                    <strong>${car.brand} ${car.model}</strong> 
                                    <span class="badge bg-light text-dark border ms-2">${car.plate_number}</span>
                                </a>`;
                            carListElement.appendChild(li);
                        }
                    });
                    
                    // Αν υπάρχουν αυτοκίνητα αλλά ΕΙΝΑΙ ΟΛΑ ΝΟΙΚΙΑΣΜΕΝΑ
                    if (!hasAvailableCars) {
                        carListElement.innerHTML = '<li><span class="dropdown-item text-danger">Κανένα διαθέσιμο όχημα αυτή τη στιγμή.</span></li>';
                    }
                } else {
                    carListElement.innerHTML = '<li><span class="dropdown-item text-muted">Δεν βρέθηκαν οχήματα στη βάση.</span></li>';
                }
            })
            .catch(function(error) {
                console.error("Σφάλμα φόρτωσης οχημάτων:", error);
            });
    }

    // Καλούμε την συνάρτηση αυτόματα με το που ανοίγει η σελίδα!
    loadAvailableCars();

    // --- 13. Προβολή Διαχείρισης Στόλου (Κουμπί "Διαθέσιμα Οχήματα") ---
    const availableCarsBtn = document.getElementById('available_cars_btn');
    if (availableCarsBtn) {
        availableCarsBtn.addEventListener('click', function() {
            
            // 1. Ανοίγουμε το παράθυρο
            const fleetModalElement = document.getElementById('fleetModal');
            const fleetModal = new bootstrap.Modal(fleetModalElement);
            fleetModal.show();

            // 2. Ζητάμε τα δεδομένα από τη βάση
            fetch('api/get_cars.php')
                .then(function(response) { return response.json(); })
                .then(function(data) {
                    const tbody = document.getElementById('fleetTableBody');
                    tbody.innerHTML = '';
                    
                    if (data.status === 'success' && data.data.length > 0) {
                        data.data.forEach(function(car) {
                            // Βάζουμε χρώματα ανάλογα με την κατάσταση
                            let badgeClass = 'bg-success'; // Πράσινο για Διαθέσιμο
                            if (car.status === 'Νοικιασμένο') badgeClass = 'bg-warning text-dark';
                            if (car.status === 'Συνεργείο' || car.status === 'Αποσύρθηκε') badgeClass = 'bg-danger';

                            // Φτιάχνουμε τη γραμμή του πίνακα
                            tbody.innerHTML += `
                                <tr>
                                    <td class="fw-bold">${car.brand} ${car.model}</td>
                                    <td><span class="badge bg-secondary border fs-6">${car.plate_number}</span></td>
                                    <td><span class="badge ${badgeClass} fs-6">${car.status}</span></td>
                                </tr>
                            `;
                        });
                    } else {
                        tbody.innerHTML = '<tr><td colspan="3" class="text-center text-muted py-4">Δεν βρέθηκαν οχήματα στον στόλο.</td></tr>';
                    }
                })
                .catch(function(error) {
                    console.error("Σφάλμα:", error);
                    document.getElementById('fleetTableBody').innerHTML = '<tr><td colspan="3" class="text-center text-danger">Σφάλμα φόρτωσης.</td></tr>';
                });
        });
    }

    // Ανανέωση της λίστας κάθε φορά που ανοίγει το παράθυρο Νέου Συμβολαίου!
    const contractModalObj = document.getElementById('contractModal');
    if (contractModalObj) {
        contractModalObj.addEventListener('show.bs.modal', function () {
            // Καθαρίζουμε την προηγούμενη επιλογή για σιγουριά
            document.getElementById('selectedCarText').innerHTML = 'Επιλογή από διαθέσιμα...';
            selectedCarModel = ''; 
            selectedCarPlate = '';
            
            // Τραβάμε τα φρέσκα δεδομένα
            loadAvailableCars();
        });
    }



// --- 14. Αναζήτηση Συμβολαίου βάσει ID ---
    const btnSearchContract = document.getElementById('btnSearchContract');
    if (btnSearchContract) {
        btnSearchContract.addEventListener('click', function() {
            const contractId = document.getElementById('searchContractId').value;
            const resultArea = document.getElementById('contractResultArea');
            
            if (!contractId) {
                alert("Παρακαλώ βάλε αριθμό συμβολαίου.");
                return;
            }

            // Κρύβουμε την προηγούμενη απάντηση και δείχνουμε ότι φορτώνει
            resultArea.classList.add('d-none');
            const originalText = btnSearchContract.innerText;
            btnSearchContract.innerText = "Ψάχνω...";
            btnSearchContract.disabled = true;

            fetch('api/search_contract.php?id=' + contractId)
                .then(res => res.json())
                .then(data => {
                    btnSearchContract.innerText = originalText;
                    btnSearchContract.disabled = false;
                    
                    if (data.status === 'success') {
                        const c = data.data;
                        
                        // Φτιάχνουμε το "Ντοσιέ" του πελάτη
                        resultArea.innerHTML = `
                            <div class="d-flex justify-content-between border-bottom pb-2 mb-2">
                                <strong><i class="fas fa-user text-primary"></i> ${c.customer_name}</strong>
                                <span class="badge bg-success">${c.status}</span>
                            </div>
                            <div class="mb-1"><strong>Όχημα:</strong> ${c.car_model} <span class="badge bg-secondary">${c.plate_number}</span></div>
                            <div class="mb-1"><strong>Παραλαβή:</strong> ${c.pickup_date}</div>
                            <div class="mb-1"><strong>Επιστροφή:</strong> ${c.return_date}</div>
                        `;
                        
                        // Αλλάζουμε το χρώμα σε μπλε (επιτυχία)
                        resultArea.classList.remove('alert-danger');
                        resultArea.classList.add('alert-info');
                        resultArea.classList.remove('d-none');
                        
                    } else {
                        // Αν δεν το βρει, βγάζουμε κόκκινο μήνυμα
                        resultArea.innerHTML = `<strong>Σφάλμα:</strong> ${data.message}`;
                        resultArea.classList.remove('alert-info');
                        resultArea.classList.add('alert-danger');
                        resultArea.classList.remove('d-none');
                    }
                })
                .catch(err => {
                    console.error("Σφάλμα επικοινωνίας:", err);
                    btnSearchContract.innerText = originalText;
                    btnSearchContract.disabled = false;
                    alert("Σφάλμα επικοινωνίας με τον server.");
                });
        });
    }