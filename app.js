document.addEventListener('DOMContentLoaded', function() {
  // Helper για ημερομηνίες
  function formatDateGR(dateStr) {
    if (!dateStr || dateStr === '---' || dateStr === '') return dateStr;
    const parts = dateStr.split('-');
    if (parts.length === 3) {
      return parts[2] + '/' + parts[1] + '/' + parts[0];
    }
    return dateStr;
  }

  // 1. Globals and defaults
  const dateInput = document.getElementById('scheduleDate');
  if (dateInput) {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    dateInput.value = `${year}-${month}-${day}`;
  }

  let selectedCarModel = '';
  let selectedCarPlate = '';

  // -- ΜΕΤΑΒΛΗΤΕΣ ΕΠΕΞΕΡΓΑΣΙΑΣ ΚΑΙ ΜΝΗΜΗΣ ΥΠΟΓΡΑΦΗΣ --
  let currentEditingId = null;
  let originalCarPlate = '';
  let savedSignatureData = null;
  let pendingSignatureData = null;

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
      canvas.getContext('2d').scale(ratio, ratio);
    }

    const contractModal = document.getElementById('contractModal');
    if (contractModal) {
      contractModal.addEventListener('shown.bs.modal', function() {
        resizeCanvas();

        if (!signaturePad) {
          signaturePad = new SignaturePad(canvas, {
            backgroundColor: 'rgba(255, 255, 255, 0)',
            penColor: 'rgb(0, 0, 100)'
          });
        }

        const signatureToRestore = pendingSignatureData || savedSignatureData;
        if (signaturePad && signatureToRestore) {
          setTimeout(() => {
            if (signaturePad && signatureToRestore) {
              signaturePad.clear();
              signaturePad.fromDataURL(signatureToRestore);
            }
          }, 0);
        }
      });
    }

    const clearBtn = document.getElementById('clearSignatureBtn');
    if (clearBtn) {
      clearBtn.addEventListener('click', function() {
        if (signaturePad) signaturePad.clear();
        savedSignatureData = null;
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
        insDesc.innerHTML =
            '<strong>Basic (CDW):</strong> Μικτή με απαλλαγή. Δεν καλύπτει ελαστικά/κρύσταλλα.';
        insDesc.className = 'alert alert-warning py-2 mb-0';
      } else if (selectedValue === 'full') {
        insDesc.innerHTML =
            '<strong>Full (SCDW):</strong> Πλήρης απαλλαγή. Δεν καλύπτει ζημιές εκτός δρόμου.';
        insDesc.className = 'alert alert-primary py-2 mb-0';
      } else if (selectedValue === 'vip') {
        insDesc.innerHTML =
            '<strong>VIP Premium:</strong> Μηδενική εγγύηση. Καλύπτει τα πάντα + Οδική βοήθεια.';
        insDesc.className = 'alert alert-success py-2 mb-0';
      }
    });
  }

  // 4. Load and render the daily schedule
  function loadScheduleData() {
    const scheduleDateObj = document.getElementById('scheduleDate');
    if (!scheduleDateObj) return;

    const selectedDate = scheduleDateObj.value;
    const formattedDate = new Date(selectedDate).toLocaleDateString('el-GR');

    const titleObj = document.getElementById('scheduleTitle');
    if (titleObj) titleObj.innerText = `Πρόγραμμα για: ${formattedDate}`;

    fetch(`api/get_schedule.php?date=${selectedDate}`)
        .then(response => response.json())
        .then(data => {
          const tableBody = document.getElementById('scheduleTableBody');
          if (!tableBody) return;

          tableBody.innerHTML = '';
          if (!data || data.length === 0) {
            tableBody.innerHTML =
                '<tr><td colspan="5" class="text-center text-muted py-4">Κανένα ραντεβού για αυτή την ημερομηνία.</td></tr>';
            return;
          }
          data.forEach(item => {
            let badgeColor =
                item.actionType === 'Παραλαβή' ? 'primary' : 'success';
            tableBody.innerHTML += `
                        <tr>
                            <td class="fw-bold">${item.customerName}</td>
                            <td>${item.carModel}</td>
                            <td>${item.plateNumber}</td>
                            <td><span class="badge bg-${badgeColor}">${
                item.actionType}</span></td>
                            <td>${item.time}</td>
                        </tr>
                    `;
          });
        })
        .catch(error => console.error('Σφάλμα λήψης:', error));
  }

  function trimSignatureDataUrl(dataUrl) {
    return new Promise((resolve) => {
      if (!dataUrl) {
        resolve(null);
        return;
      }

      const image = new Image();
      image.onload = function() {
        const sourceCanvas = document.createElement('canvas');
        sourceCanvas.width = image.width;
        sourceCanvas.height = image.height;

        const sourceContext = sourceCanvas.getContext('2d');
        sourceContext.drawImage(image, 0, 0);

        const imageData =
            sourceContext
                .getImageData(0, 0, sourceCanvas.width, sourceCanvas.height)
                .data;
        let top = sourceCanvas.height;
        let bottom = 0;
        let left = sourceCanvas.width;
        let right = 0;
        let hasInk = false;

        for (let y = 0; y < sourceCanvas.height; y++) {
          for (let x = 0; x < sourceCanvas.width; x++) {
            const alpha = imageData[(y * sourceCanvas.width + x) * 4 + 3];
            if (alpha > 0) {
              hasInk = true;
              if (x < left) left = x;
              if (x > right) right = x;
              if (y < top) top = y;
              if (y > bottom) bottom = y;
            }
          }
        }

        if (!hasInk) {
          resolve(dataUrl);
          return;
        }

        const padding = 6;
        const startX = Math.max(0, left - padding);
        const startY = Math.max(0, top - padding);
        const endX = Math.min(sourceCanvas.width, right + padding + 1);
        const endY = Math.min(sourceCanvas.height, bottom + padding + 1);
        const trimmedWidth = endX - startX;
        const trimmedHeight = endY - startY;
        const trimmedCanvas = document.createElement('canvas');
        trimmedCanvas.width = trimmedWidth;
        trimmedCanvas.height = trimmedHeight;

        const trimmedContext = trimmedCanvas.getContext('2d');
        trimmedContext.drawImage(
            sourceCanvas, startX, startY, trimmedWidth, trimmedHeight, 0, 0,
            trimmedWidth, trimmedHeight);

        resolve(trimmedCanvas.toDataURL('image/png'));
      };
      image.onerror = function() {
        resolve(dataUrl);
      };
      image.src = dataUrl;
    });
  }

  function getCarStatusBadgeClass(status) {
    switch (status) {
      case 'Διαθέσιμο':
        return 'bg-success';
      case 'Νοικιασμένο':
        return 'bg-warning text-dark';
      case 'Βρώμικο':
        return 'bg-warning text-dark';
      case 'Χαλασμένο':
        return 'bg-danger';
      case 'Συνεργείο':
        return 'bg-danger';
      case 'Αποσύρθηκε':
        return 'bg-secondary';
      default:
        return 'bg-secondary';
    }
  }

  function buildContractPdfDefinition(data, signatureImage) {
    return {
      pageSize: 'A4',
      pageMargins: [15, 15, 15, 15],
      defaultStyle: {fontSize: 8},
      content: [
        {
          columns: [
            {
              text: 'CARAVEL',
              fontSize: 24,
              bold: true,
              color: '#d32f2f',
              width: '50%'
            },
            {
              text:
                  'CARAVEL S.A.\nHEAD OFFICE: Iraklion, 25th August str. Tel: 2810 245345\nΑ.Φ.Μ.: 094259124 • Δ.Ο.Υ. ΗΡΑΚΛΕΙΟΥ',
              alignment: 'right',
              fontSize: 7,
              width: '50%'
            }
          ],
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['*'],
            body: [[{
              text:
                  'ΜΙΣΘΩΤΗΡΙΟ ΣΥΜΒΟΛΑΙΟ - RENTAL AGREEMENT\nΑΠΟΔΕΙΞΗ ΠΑΡΟΧΗΣ ΥΠΗΡΕΣΙΩΝ - Αποδ. του Άρθρου 13 Κ.Β.Σ.',
              alignment: 'center',
              bold: true,
              fillColor: '#3f51b5',
              color: 'white',
              margin: [0, 2, 0, 2]
            }]]
          },
          layout: 'noBorders',
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['50%', '25%', '25%'],
            body: [
              [
                {
                  text: [
                    {
                      text: 'RENTER\'S NAME / ΟΝΟΜΑ ΜΙΣΘΩΤΟΥ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {text: data.customerName + '\n', bold: true, fontSize: 10},
                    {
                      text: 'ADDRESS / ΔΙΕΥΘΥΝΣΗ - TEL / ΤΗΛ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {
                      text: data.address + ' | ' + data.phone,
                      bold: true,
                      fontSize: 9
                    }
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {text: 'CAR MAKE / ΤΥΠΟΣ\n', fontSize: 6, color: 'gray'},
                    {text: data.carModel, bold: true, fontSize: 10}
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {
                      text: 'CAR LIC NO / ΚΥΚΛΟΦΟΡΙΑΣ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {text: data.carPlate, bold: true, fontSize: 10}
                  ],
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {
                  text: [
                    {text: 'LICENCE No: ', fontSize: 6, color: 'gray'},
                    {text: data.driverLicence + '\n', bold: true},
                    {text: 'ISSUED BY: ', fontSize: 6, color: 'gray'},
                    {text: data.driverLicIssuedBy + '\n', bold: true},
                    {text: 'DATE OF ISSUE: ', fontSize: 6, color: 'gray'}, {
                      text: formatDateGR(data.driverLicIssueDate) + '  ',
                      bold: true
                    },
                    {text: 'EXPIRY DATE: ', fontSize: 6, color: 'gray'},
                    {text: formatDateGR(data.driverLicExpiryDate), bold: true}
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {
                      text: 'WILL RETURN BY / ΘΑ ΕΠΙΣΤΡΑΦΕΙ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {
                      text:
                          formatDateGR(data.returnDate) + ' ' + data.returnTime,
                      bold: true,
                      fontSize: 10
                    }
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {
                      text: 'WILL RETURN TO / ΣΗΜΕΙΟΝ ΕΠΙΣΤΡ.\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {text: data.returnTo, bold: true, fontSize: 10}
                  ],
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {
                  text: [
                    {text: 'PASSPORT No: ', fontSize: 6, color: 'gray'},
                    {text: data.driverPassport + '\n', bold: true}, {
                      text: 'COUNTRY & DATE OF ISSUE: ',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {
                      text: data.passportCountry + ' / ' +
                          formatDateGR(data.passportIssueDate) + '\n',
                      bold: true
                    },
                    {text: 'DATE OF BIRTH: ', fontSize: 6, color: 'gray'},
                    {text: formatDateGR(data.dob), bold: true}
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {
                      text: 'RENTED AT / ΠΑΡΑΔΟΣΕΩΣ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {text: data.rentedAt, bold: true, fontSize: 10}
                  ],
                  margin: [0, 2, 0, 2]
                },
                {
                  text: [
                    {
                      text: 'TIME OUT / ΑΝΑΧΩΡΗΣΗ\n',
                      fontSize: 6,
                      color: 'gray'
                    },
                    {
                      text:
                          formatDateGR(data.pickupDate) + ' ' + data.pickupTime,
                      bold: true,
                      fontSize: 10
                    }
                  ],
                  margin: [0, 2, 0, 2]
                }
              ]
            ]
          },
          layout: {
            paddingTop: function() {
              return 0;
            },
            paddingBottom: function() {
              return 0;
            }
          },
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['100%'],
            body: [
              [{
                text: 'ADDITIONAL DRIVER / ΣΥΝΟΔΗΓΟΣ',
                fillColor: '#eeeeee',
                fontSize: 7,
                bold: true,
                margin: [0, 2, 0, 2]
              }],
              [{
                text: [
                  {text: 'NAME: ', fontSize: 6, color: 'gray'},
                  {text: data.exName + '   ', bold: true},
                  {text: 'LICENCE: ', fontSize: 6, color: 'gray'},
                  {text: data.exLicence + '   ', bold: true},
                  {text: 'DATE OF BIRTH: ', fontSize: 6, color: 'gray'},
                  {text: formatDateGR(data.exDob) + '\n', bold: true},
                  {text: 'ISSUED BY: ', fontSize: 6, color: 'gray'},
                  {text: data.exIssuedBy + '   ', bold: true},
                  {text: 'ISSUE DATE: ', fontSize: 6, color: 'gray'},
                  {text: formatDateGR(data.exIssueDate) + '   ', bold: true},
                  {text: 'EXPIRY DATE: ', fontSize: 6, color: 'gray'},
                  {text: formatDateGR(data.exExpiryDate), bold: true}
                ],
                margin: [0, 2, 0, 2]
              }]
            ]
          },
          layout: {
            paddingTop: function() {
              return 0;
            },
            paddingBottom: function() {
              return 0;
            }
          },
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['33%', '33%', '34%'],
            body: [[
              {
                text: [
                  {text: 'GASOLINE / ΒΕΝΖΙΝΗ\n', fontSize: 6, color: 'gray'},
                  {text: data.fuel, bold: true, fontSize: 10}
                ],
                margin: [0, 2, 0, 2]
              },
              {
                text: [
                  {text: 'DEPOSIT / ΠΡΟΚΑΤΑΒΟΛΗ\n', fontSize: 6, color: 'gray'},
                  {text: '€ ' + data.deposit, bold: true, fontSize: 10}
                ],
                margin: [0, 2, 0, 2]
              },
              {
                text: [
                  {
                    text: 'NET TOTAL / ΣΥΝΟΛΟ ΧΡΕΩΣΗΣ\n',
                    fontSize: 6,
                    color: 'red',
                    bold: true
                  },
                  {
                    text: '€ ' + data.netTotal,
                    bold: true,
                    fontSize: 12,
                    color: 'red'
                  }
                ],
                fillColor: '#f9f9f9',
                alignment: 'center',
                margin: [0, 2, 0, 2]
              }
            ]]
          },
          layout: {
            paddingTop: function() {
              return 0;
            },
            paddingBottom: function() {
              return 0;
            }
          },
          margin: [0, 0, 0, 5]
        },
        {
          table: {
            widths: ['40%', '40%', '20%'],
            headerRows: 1,
            body: [
              [
                {text: 'ENGLISH', fillColor: '#f0f0f0', margin: [0, 2, 0, 2]},
                {text: 'ΕΛΛΗΝΙΚΑ', fillColor: '#f0f0f0', margin: [0, 2, 0, 2]},
                {
                  text: 'ACCEPT',
                  fillColor: '#f0f0f0',
                  alignment: 'center',
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {text: 'FULL INSURANCE (C.D.W.)', margin: [0, 2, 0, 2]},
                {text: 'ΜΙΚΤΗ ΑΣΦΑΛΕΙΑ', margin: [0, 2, 0, 2]}, {
                  text: data.insCDW ? '[ X ]' : '[   ]',
                  alignment: 'center',
                  bold: true,
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {
                  text: 'SPECIAL FULL INSURANCE (S.C.D.W.)',
                  margin: [0, 2, 0, 2]
                },
                {
                  text: 'ΜΙΚΤΗ ΑΣΦΑΛΕΙΑ ΜΕ ΠΛΗΡΗ ΑΠΑΛΛΑΓΗ',
                  margin: [0, 2, 0, 2]
                },
                {
                  text: data.insSCDW ? '[ X ]' : '[   ]',
                  alignment: 'center',
                  bold: true,
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {text: 'THEFT PROTECTION (T.P.C.)', margin: [0, 2, 0, 2]},
                {text: 'ΑΣΦΑΛΕΙΑ ΚΛΟΠΗΣ', margin: [0, 2, 0, 2]}, {
                  text: data.insTPC ? '[ X ]' : '[   ]',
                  alignment: 'center',
                  bold: true,
                  margin: [0, 2, 0, 2]
                }
              ],
              [
                {
                  text: 'PERSONAL ACCIDENT INSURANCE (P.A.I.)',
                  margin: [0, 2, 0, 2]
                },
                {text: 'ΠΡΟΣΩΠΙΚΗ ΑΣΦΑΛΕΙΑ', margin: [0, 2, 0, 2]}, {
                  text: data.insPAI ? '[ X ]' : '[   ]',
                  alignment: 'center',
                  bold: true,
                  margin: [0, 2, 0, 2]
                }
              ]
            ]
          },
          layout: {
            paddingTop: function() {
              return 0;
            },
            paddingBottom: function() {
              return 0;
            }
          },
          margin: [0, 0, 0, 5]
        },
        {
          text:
              'Full Insurance doesn\'t cover tyres, wheels, passengers and damages under the car. The terms and conditions of this rental agreement have been properly explained to me and agreed thereto. If this rental is to be paid by credit card or charge card, my signature below will be considered to have been made on the applicable credit card voucher. I have read the terms and conditions on the reverse side of this rental agreement and agree thereto. Any and all disputes which may arise between Lessor and Renter will be settled before the competent courts of Athens in Greece.\nΗ μικτή ασφάλεια δεν καλύπτει ελαστικά, τροχούς (ζάντες), το κάτω μέρος του αυτοκινήτου και επιβάτες. Διάβασα προσεκτικά τους όρους και των δύο σελίδων αυτού του συμβολαίου και συμφωνώ απόλυτα. Αν η πληρωμή του συμβολαίου γίνει με πιστωτική κάρτα, η κάτωθι υπογραφή μου θεωρείται πως έγινε και στην αντίστοιχη πιστωτική κάρτα. Για κάθε διαφορά και υπόθεση από τη συμφωνία αυτή, αρμόδια είναι τα Δικαστήρια Ηρακλείου.',
          fontSize: 5.4,
          lineHeight: 0.9,
          alignment: 'justify',
          margin: [0, 0, 0, 0]
        },
        {
          columns: [
            {
              text: 'DATE / ΗΜΕΡΟΜΗΝΙΑ\n' +
                  new Date().toLocaleDateString('el-GR'),
              width: '50%',
              bold: true,
              fontSize: 8,
              margin: [0, 0, 0, 0]
            },
            {
              width: '50%',
              alignment: 'center',
              stack: [
                signatureImage ? {
                  image: signatureImage,
                  width: 82,
                  fit: [82, 24],
                  alignment: 'center',
                  margin: [0, 0, 0, 0]
                } :
                                 {text: '', margin: [0, 0, 0, 0], fontSize: 1},
                {
                  canvas: [
                    {type: 'line', x1: 50, y1: 0, x2: 135, y2: 0, lineWidth: 1}
                  ],
                  margin: [0, 0, 0, 0]
                },
                {
                  text: 'RENTER\'S SIGNATURE / ΥΠΟΓΡΑΦΗ ΜΙΣΘΩΤΟΥ',
                  fontSize: 5.6,
                  margin: [0, 0, 0, 0]
                }
              ],
              margin: [0, 0, 0, 0]
            }
          ],
          margin: [0, 0, 0, 0],
          unbreakable: true
        },
        {
          text:
              'Ο ΠΕΛΑΤΗΣ ΕΙΝΑΙ ΥΠΕΥΘΥΝΟΣ ΓΙΑ ΠΛΗΡΩΜΗ ΚΑΘΕ ΤΡΟΧΑΙΑΣ ΠΑΡΑΒΑΣΗΣ\nAGREE TO PAY ALL CHARGES FOR TRAFFIC VIOLATIONS',
          alignment: 'center',
          bold: true,
          fontSize: 6.8,
          margin: [0, 0, 0, 0]
        }
      ]
    };
  }

  const showScheduleBtn = document.getElementById('showScheduleBtn');
  if (showScheduleBtn)
    showScheduleBtn.addEventListener('click', loadScheduleData);

  const scheduleInput = document.getElementById('scheduleDate');
  if (scheduleInput) {
    scheduleInput.addEventListener('change', function() {
      this.blur();
      const scheduleCollapse = document.getElementById('scheduleCollapse');
      if (scheduleCollapse && scheduleCollapse.classList.contains('show'))
        loadScheduleData();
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
        document.getElementById('selectedCarText').innerHTML =
            `${selectedCarModel} (<b>${selectedCarPlate}</b>)`;
      }
    });
  }

  // 6. Focus helpers
  const pDateInput = document.getElementById('pickupDate');
  const pTimeInput = document.getElementById('pickupTime');
  const rDateInput = document.getElementById('returnDate');
  const rTimeInput = document.getElementById('returnTime');

  if (pDateInput && pTimeInput) {
    pDateInput.addEventListener('change', function() {
      this.blur();
      pTimeInput.focus();
      try {
        pTimeInput.showPicker();
      } catch (e) {
      }
    });
  }
  if (rDateInput && rTimeInput) {
    rDateInput.addEventListener('change', function() {
      this.blur();
      rTimeInput.focus();
      try {
        rTimeInput.showPicker();
      } catch (e) {
      }
    });
  }

  // --- 7 & 8. ΑΠΟΘΗΚΕΥΣΗ ΣΥΜΒΟΛΑΙΟΥ & ΓΕΝΝΗΤΡΙΑ PDF ---
  const saveContractBtn = document.getElementById('saveContractBtn');
  if (saveContractBtn) {
    saveContractBtn.addEventListener('click', async function(event) {
      event.preventDefault();

      if (saveContractBtn.dataset.saving === 'true') return;
      saveContractBtn.dataset.saving = 'true';

      try {
        if (typeof pdfMake === 'undefined')
          throw new Error('Η βιβλιοθήκη pdfMake λείπει.');

        const customerName = document.getElementById('customerName').value;
        const pDate = document.getElementById('pickupDate').value;
        const pTime = document.getElementById('pickupTime').value;
        const rDate = document.getElementById('returnDate').value;
        const rTime = document.getElementById('returnTime').value;

        if (!customerName || !selectedCarModel || !pDate || !pTime || !rDate ||
            !rTime) {
          alert(
              'Παρακαλώ συμπληρώστε Όνομα, Όχημα και Ημ/Ώρες Παραλαβής & Επιστροφής.');
          saveContractBtn.dataset.saving = 'false';
          return;
        }

        const originalText = saveContractBtn.innerHTML;
        saveContractBtn.innerHTML =
            '<i class="fas fa-spinner fa-spin"></i> Αποθήκευση...';
        saveContractBtn.disabled = true;

        const data = {
          contractId: currentEditingId,
          oldPlate: originalCarPlate,
          customerName: customerName || '---',
          phone: document.getElementById('customerPhone').value || '---',
          address: document.getElementById('customerAddress').value || '---',
          dob: document.getElementById('customerDob').value || '---',

          driverLicence:
              document.getElementById('driverLicence').value || '---',
          driverLicIssueDate:
              document.getElementById('driverLicIssueDate').value || '---',
          driverLicExpiryDate:
              document.getElementById('driverLicExpiryDate').value || '---',
          driverLicIssuedBy:
              document.getElementById('driverLicIssuedBy').value || '---',

          driverPassport:
              document.getElementById('driverPassport').value || '---',
          passportCountry:
              document.getElementById('passportCountry').value || '---',
          passportIssueDate:
              document.getElementById('passportIssueDate').value || '---',

          exName: document.getElementById('extraDriverName').value || '---',
          exLicence:
              document.getElementById('extraDriverLicence').value || '---',
          exDob: document.getElementById('extraDriverDob').value || '---',
          exIssueDate:
              document.getElementById('extraDriverLicIssueDate').value || '---',
          exExpiryDate:
              document.getElementById('extraDriverLicExpiryDate').value ||
              '---',
          exIssuedBy:
              document.getElementById('extraDriverLicIssuedBy').value || '---',

          carModel: selectedCarModel || '---',
          carPlate: selectedCarPlate || '---',
          plateNumber: selectedCarPlate,
          rentedAt: document.getElementById('rentedAtLocation').value || '---',
          returnTo: document.getElementById('returnToLocation').value || '---',
          fuel: document.getElementById('fuelLevel') ?
              document.getElementById('fuelLevel').value :
              '',

          pickupDate: pDate,
          pickupTime: pTime,
          returnDate: rDate,
          returnTime: rTime,

          deposit: document.getElementById('depositAmount').value || '0',
          netTotal: document.getElementById('netTotal').value || '0',

          insCDW: document.getElementById('insCDW').checked,
          insSCDW: document.getElementById('insSCDW').checked,
          insTPC: document.getElementById('insTPC').checked,
          insPAI: document.getElementById('insPAI').checked
        };

        let finalSignature = null;
        if (signaturePad && !signaturePad.isEmpty()) {
          finalSignature = signaturePad.toDataURL('image/png');
        } else if (savedSignatureData) {
          finalSignature = savedSignatureData;
        }
        const trimmedSignature = await trimSignatureDataUrl(finalSignature);
        data.signatureBase64 = trimmedSignature;

        const docDefinition =
            buildContractPdfDefinition(data, trimmedSignature);
        const pdfDocGenerator = pdfMake.createPdf(docDefinition);

        pdfDocGenerator.getBase64((pdfBase64String) => {
          data.pdfBase64 = pdfBase64String;

          fetch('api/save_contract.php', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify(data)
          })
              .then(res => res.json())
              .then(result => {
                saveContractBtn.innerHTML = originalText;
                saveContractBtn.disabled = false;
                saveContractBtn.dataset.saving = 'false';

                if (result.status === 'success') {
                  pdfDocGenerator.download(
                      'Contract_' + result.contract_id + '.pdf');
                  // Send to AADE myDATA
                  fetch('api/send_to_mydata.php', {
                    method: 'POST',
                    headers: {'Content-Type': 'application/json'},
                    body: JSON.stringify({
                      contractId: result.contract_id,
                      customerName: data.customerName,
                      netTotal: data.netTotal
                    })
                  });

                  const modalElement = document.getElementById('contractModal');
                  const modalInstance =
                      bootstrap.Modal.getInstance(modalElement);
                  if (modalInstance) modalInstance.hide();

                  currentEditingId = null;
                  originalCarPlate = '';
                  savedSignatureData = null;

                  document.getElementById('contractForm').reset();
                  if (signaturePad) signaturePad.clear();
                  document.getElementById('selectedCarText').innerHTML =
                      'Επιλογή από διαθέσιμα...';
                  selectedCarModel = '';
                  selectedCarPlate = '';

                  const showScheduleBtn =
                      document.getElementById('showScheduleBtn');
                  if (showScheduleBtn) showScheduleBtn.click();

                } else {
                  alert('Σφάλμα: ' + result.message);
                }
              })
              .catch(err => {
                console.error('Σφάλμα:', err);
                saveContractBtn.innerHTML = originalText;
                saveContractBtn.disabled = false;
                saveContractBtn.dataset.saving = 'false';
                alert('Σφάλμα σύνδεσης με τον Server.');
              });
        });

      } catch (err) {
        console.error('Σφάλμα: ', err);
        saveContractBtn.innerHTML = 'Αποθήκευση';
        saveContractBtn.disabled = false;
        saveContractBtn.dataset.saving = 'false';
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
    returnModal.addEventListener('shown.bs.modal', function() {
      cameraArea.classList.remove('d-none');
      manualArea.classList.add('d-none');
      if (toggleInputModeBtn) {
        toggleInputModeBtn.classList.remove('d-none');
        toggleInputModeBtn.innerHTML = 'Αλλαγή σε Χειροκίνητη Πληκτρολόγηση';
      }
      startCamera();
    });

    returnModal.addEventListener('hidden.bs.modal', function() {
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
    if (cameraStatus) cameraStatus.innerText = 'Αναζήτηση κάμερας...';

    navigator.mediaDevices.getUserMedia({video: {facingMode: 'environment'}})
        .then(function(stream) {
          videoStream = stream;
          if (scannerVideo) scannerVideo.srcObject = stream;
          if (cameraStatus)
            cameraStatus.innerText =
                'Κεντράρετε την πινακίδα στο κόκκινο πλαίσιο.';
          startAutoScan();
        })
        .catch(function(error) {
          console.warn(
              'Camera failed or denied, switching to manual mode:', error);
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
      canvas.getContext('2d').drawImage(
          scannerVideo, 0, 0, canvas.width, canvas.height);

      try {
        const {data: {text}} = await Tesseract.recognize(
            canvas, 'eng',
            {tessedit_char_whitelist: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'});

        const cleanText = text.replace(/[^A-Z0-9]/gi, '').toUpperCase();
        const plateMatch = cleanText.match(/[A-Z]{2,3}[0-9]{4}/);

        if (plateMatch) {
          const finalPlate = plateMatch[0];
          stopCamera();

          if (manualPlateInput) manualPlateInput.value = finalPlate;
          if (cameraArea) cameraArea.classList.add('d-none');
          if (manualArea) manualArea.classList.remove('d-none');
          if (toggleInputModeBtn)
            toggleInputModeBtn.innerHTML = 'Αλλαγή σε Κάμερα (Σκανάρισμα)';
          if (cameraStatus) cameraStatus.innerText = 'Βρέθηκε πινακίδα!';
        } else if (cleanText.length > 2) {
          if (cameraStatus)
            cameraStatus.innerText =
                'Βλέπω: ' + cleanText + ' (Ψάχνω πινακίδα...)';
        }
      } catch (e) {
        console.error('OCR Error during auto-scan:', e);
      }
    }, 1500);
  }

  // 10. Search the plate in the database
  const searchPlateBtn = document.getElementById('searchPlateBtn');
  if (searchPlateBtn) {
    searchPlateBtn.addEventListener('click', function() {
      const plate = document.getElementById('manualPlateInput').value.trim();
      if (!plate) {
        alert('Παρακαλώ εισάγετε πινακίδα.');
        return;
      }

      searchPlateBtn.innerText = 'Αναζήτηση...';
      searchPlateBtn.disabled = true;

      fetch('api/search_plate.php?plate=' + encodeURIComponent(plate))
          .then(function(response) {
            return response.json();
          })
          .then(function(result) {
            searchPlateBtn.innerText = 'Αναζήτηση';
            searchPlateBtn.disabled = false;

            if (result.status === 'success') {
              document.getElementById('returnCustomerNameDisplay').innerText =
                  result.data.customer_name;
              document.getElementById('returnCarModelDisplay').innerText =
                  result.data.car_model;
              document.getElementById('returnPlateDisplay').innerText =
                  result.data.plate_number;

              document.getElementById('returnDetailsSection')
                  .classList.remove('d-none');
            } else if (result.status === 'not_found') {
              alert('Δεν βρέθηκε συμβόλαιο για την πινακίδα: ' + plate);
              document.getElementById('returnDetailsSection')
                  .classList.add('d-none');
            } else {
              alert(result.message);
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

  // --- 11. Ολοκλήρωση Επιστροφής Οχήματος ---
  const finalizeReturnBtn = document.getElementById('finalizeReturnBtn');
  if (finalizeReturnBtn) {
    finalizeReturnBtn.addEventListener('click', function() {
      const plate = document.getElementById('returnPlateDisplay').innerText;
      const fuel = document.getElementById('returnFuelLevel').value;
      const location = document.getElementById('actualReturnLocation').value;

      if (!plate || plate === '---') {
        alert('Σφάλμα: Δεν υπάρχει επιλεγμένο όχημα.');
        return;
      }

      const originalText = finalizeReturnBtn.innerText;
      finalizeReturnBtn.innerText = 'Αποθήκευση...';
      finalizeReturnBtn.disabled = true;

      fetch('api/complete_return.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({plate: plate, fuel: fuel, location: location})
      })
          .then(function(response) {
            return response.json();
          })
          .then(function(data) {
            finalizeReturnBtn.innerText = originalText;
            finalizeReturnBtn.disabled = false;

            if (data.status === 'success') {
              alert('Η επιστροφή ολοκληρώθηκε με επιτυχία!');

              const modalElement = document.getElementById('returnCarModal');
              const modalInstance = bootstrap.Modal.getInstance(modalElement);
              if (modalInstance) modalInstance.hide();

              document.getElementById('manualPlateInput').value = '';
              document.getElementById('actualReturnLocation').value = '';
              document.getElementById('returnDetailsSection')
                  .classList.add('d-none');

              const showScheduleBtn =
                  document.getElementById('showScheduleBtn');
              if (showScheduleBtn) showScheduleBtn.click();
            } else {
              alert('Σφάλμα: ' + data.message);
            }
          })
          .catch(function(error) {
            console.error('Σφάλμα:', error);
            alert('Σφάλμα επικοινωνίας με τον server κατά την επιστροφή.');
            finalizeReturnBtn.innerText = originalText;
            finalizeReturnBtn.disabled = false;
          });
    });
  }

  // --- 12. Φόρτωση Διαθέσιμων Αυτοκινήτων από τη Βάση ---
  function loadAvailableCars() {
    fetch('api/get_cars.php', {credentials: 'same-origin'})
        .then(function(response) {
          return response.json();
        })
        .then(function(data) {
          const carListElement = document.getElementById('carList');
          if (!carListElement) return;

          carListElement.innerHTML = '';

          // Προσθήκη search box
          carListElement.innerHTML = `
                    <li class="px-2 py-1">
                        <input type="text" id="carSearchInput" class="form-control form-control-sm" placeholder="Αναζήτηση οχήματος..." oninput="filterCarList()">
                    </li>
                    <li><hr class="dropdown-divider"></li>
                `;

          if (currentEditingId && originalCarPlate) {
            carListElement.innerHTML += `
                        <li>
                            <a class="dropdown-item car-option py-2 border-bottom bg-info text-white" href="#" data-model="${
                selectedCarModel}" data-plate="${originalCarPlate}">
                                <strong>${
                selectedCarModel}</strong> <span class="badge bg-light text-dark ms-2">${
                originalCarPlate}</span> (Τρέχον)
                            </a>
                        </li>
                    `;
          }

          if (data.status === 'success' && data.data.length > 0) {
            const visibleStatuses = ['Διαθέσιμο', 'Βρώμικο', 'Χαλασμένο'];
            const availableCars =
                data.data.filter(car => visibleStatuses.includes(car.status));

            // Ομαδοποίηση ανά τοποθεσία
            const grouped = {};
            availableCars.forEach(car => {
              const loc = car.location || 'Ηράκλειο';
              if (!grouped[loc]) grouped[loc] = [];
              grouped[loc].push(car);
            });

            // Εμφάνιση ανά ομάδα
            Object.keys(grouped).sort().forEach(location => {
              carListElement.innerHTML += `
                            <li><span class="dropdown-item-text fw-bold text-muted small py-0">${
                  location} (${grouped[location].length})</span></li>
                        `;

              grouped[location].forEach(car => {
                const badgeClass = getCarStatusBadgeClass(car.status);
                carListElement.innerHTML += `
                                <li>
                                    <a class="dropdown-item car-option py-2 border-bottom" href="#" data-model="${
                    car.brand} ${car.model}" data-plate="${car.plate_number}">
                                        <strong>${car.brand} ${
                    car.model}</strong> 
                                        <span class="badge bg-light text-dark border ms-2">${
                    car.plate_number}</span>
                                        <span class="badge ${
                    badgeClass} ms-2">${car.status}</span>
                                    </a>
                                </li>
                            `;
              });
            });

            if (availableCars.length === 0 && !currentEditingId) {
              carListElement.innerHTML +=
                  '<li><span class="dropdown-item text-danger">Κανένα διαθέσιμο όχημα.</span></li>';
            }
          } else if (!currentEditingId) {
            carListElement.innerHTML +=
                '<li><span class="dropdown-item text-muted">Δεν βρέθηκαν οχήματα.</span></li>';
          }
        });
  }

  // Συνάρτηση φιλτραρίσματος για το dropdown
  window.filterCarList = function() {
    const searchTerm =
        document.getElementById('carSearchInput')?.value.toLowerCase() || '';
    const items = document.querySelectorAll('#carList .car-option');

    items.forEach(item => {
      const text = item.textContent.toLowerCase();
      const parentLi = item.parentElement;

      if (text.includes(searchTerm)) {
        parentLi.style.display = '';
      } else {
        parentLi.style.display = 'none';
      }
    });

    // Hide location headers if no visible items under them
    document.querySelectorAll('#carList .dropdown-item-text')
        .forEach(header => {
          let next = header.nextElementSibling;
          let hasVisible = false;
          while (next && !next.classList.contains('dropdown-item-text')) {
            if (next.style.display !== 'none') hasVisible = true;
            next = next.nextElementSibling;
          }
          header.style.display = hasVisible ? '' : 'none';
        });
  };

  loadAvailableCars();

  // --- 13. Προβολή Διαχείρισης Στόλου (Sales) ---
  const availableCarsBtn = document.getElementById('available_cars_btn');
  if (availableCarsBtn) {
    availableCarsBtn.addEventListener('click', function() {
      const fleetModalElement = document.getElementById('fleetModal');
      const fleetModal = new bootstrap.Modal(fleetModalElement);
      fleetModal.show();
      loadSalesFleet();
    });
  }

  window.loadSalesFleet =
      function() {
    const locationFilter =
        document.getElementById('salesFleetLocationFilter')?.value || '';
    const searchTerm =
        document.getElementById('salesFleetSearchInput')?.value.toLowerCase() ||
        '';

    fetch('api/get_cars.php').then(res => res.json()).then(data => {
      const tbody = document.getElementById('fleetTableBody');
      tbody.innerHTML = '';

      if (data.status === 'success' && data.data.length > 0) {
        let cars = data.data;

        if (locationFilter) {
          cars = cars.filter(
              car => (car.location || 'Ηράκλειο') === locationFilter);
        }

        if (searchTerm) {
          cars = cars.filter(
              car => car.brand.toLowerCase().includes(searchTerm) ||
                  car.model.toLowerCase().includes(searchTerm) ||
                  car.plate_number.toLowerCase().includes(searchTerm));
        }

        if (cars.length === 0) {
          tbody.innerHTML =
              '<tr><td colspan="4" class="text-center py-4 text-muted">Δεν βρέθηκαν οχήματα.</td></tr>';
          return;
        }

        const grouped = {};
        cars.forEach(car => {
          const loc = car.location || 'Ηράκλειο';
          if (!grouped[loc]) grouped[loc] = [];
          grouped[loc].push(car);
        });

        Object.keys(grouped).sort().forEach(loc => {
          tbody.innerHTML +=
              `<tr class="table-secondary"><td colspan="4" class="ps-3 fw-bold small">${
                  loc} (${grouped[loc].length})</td></tr>`;

          grouped[loc].forEach(car => {
            const badgeClass = getCarStatusBadgeClass(car.status);
            tbody.innerHTML += `
                                <tr>
                                    <td class="fw-bold">${car.brand} ${
                car.model}</td>
                                    <td><span class="badge bg-secondary border fs-6">${
                car.plate_number}</span></td>
                                    <td>${car.location || 'Ηράκλειο'}</td>
                                    <td><span class="badge ${
                badgeClass} fs-6">${car.status}</span></td>
                                </tr>
                            `;
          });
        });
      } else {
        tbody.innerHTML =
            '<tr><td colspan="4" class="text-center py-4 text-muted">Δεν βρέθηκαν οχήματα.</td></tr>';
      }
    });
  }

  const contractModalObj = document.getElementById('contractModal');
  if (contractModalObj) {
    contractModalObj.addEventListener('show.bs.modal', function() {
      if (!currentEditingId) {
        document.getElementById('selectedCarText').innerHTML =
            'Επιλογή από διαθέσιμα...';
        selectedCarModel = '';
        selectedCarPlate = '';
        pendingSignatureData = null;
      }
      loadAvailableCars();
    });

    contractModalObj.addEventListener('hidden.bs.modal', function() {
      currentEditingId = null;
      originalCarPlate = '';
      savedSignatureData = null;
      pendingSignatureData = null;
      document.getElementById('contractForm').reset();
      if (signaturePad) signaturePad.clear();
    });
  }

  // --- 14. Έξυπνη Αναζήτηση & Επεξεργασία Συμβολαίου ---
  const btnSearchContract = document.getElementById('btnSearchContract');
  if (btnSearchContract) {
    btnSearchContract.addEventListener('click', function() {
      const searchInput =
          document.getElementById('searchContractId').value.trim();
      const resultArea = document.getElementById('contractResultArea');

      if (!searchInput) {
        alert('Παρακαλώ βάλε ID, Όνομα ή Ημερομηνία.');
        return;
      }

      resultArea.classList.add('d-none');
      const originalText = btnSearchContract.innerText;
      btnSearchContract.innerText = 'Ψάχνω...';
      btnSearchContract.disabled = true;

      fetch('api/search_contract.php?q=' + encodeURIComponent(searchInput))
          .then(res => res.json())
          .then(data => {
            btnSearchContract.innerText = originalText;
            btnSearchContract.disabled = false;

            if (data.status === 'success') {
              let htmlContent =
                  `<div class="text-success mb-3 fw-bold"><i class="fas fa-check-circle"></i> Βρέθηκαν ${
                      data.data.length} συμβόλαια:</div>`;

              data.data.forEach(c => {
                const pDateGR = c.pickup_date ?
                    c.pickup_date.split('-').reverse().join('/') :
                    '';
                const rDateGR = c.return_date ?
                    c.return_date.split('-').reverse().join('/') :
                    '';

                htmlContent += `
                                <div class="card mb-3 shadow-sm border-0 bg-white">
                                    <div class="card-body p-3">
                                        <div class="d-flex justify-content-between border-bottom pb-2 mb-2">
                                            <strong><i class="fas fa-user text-primary"></i> ${
                    c.customer_name} <span class="text-muted">(#${
                    c.contract_id})</span></strong>
                                            <span class="badge bg-success">${
                    c.status}</span>
                                        </div>
                                        <div class="mb-1"><strong>Όχημα:</strong> ${
                    c.car_model} <span class="badge bg-secondary">${
                    c.plate_number}</span></div>
                                        <div class="mb-1"><strong>Παραλαβή:</strong> ${
                    pDateGR}</div>
                                        <div class="mb-1"><strong>Επιστροφή:</strong> ${
                    rDateGR}</div>
                                        
                                        <div class="d-flex gap-2 mt-3">
                                            <a href="pdfs/contract_${
                    c.contract_id}.pdf" target="_blank" class="btn btn-sm btn-danger w-50 shadow-sm">
                                                <i class="fas fa-file-pdf"></i> Προβολή
                                            </a>
                                            <button type="button" class="btn btn-sm btn-warning w-50 shadow-sm btn-edit-contract" data-id="${
                    c.contract_id}">
                                                <i class="fas fa-edit"></i> Επεξεργασία
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            `;
              });

              resultArea.innerHTML = htmlContent;
              resultArea.className = 'p-3 bg-light rounded mt-3';

              document.querySelectorAll('.btn-edit-contract').forEach(btn => {
                btn.addEventListener('click', function() {
                  const cid = this.getAttribute('data-id');
                  loadContractForm(cid);
                });
              });

            } else {
              resultArea.innerHTML =
                  `<strong>Δεν βρέθηκε:</strong> ${data.message}`;
              resultArea.className = 'alert alert-warning mt-3';
            }
            resultArea.classList.remove('d-none');
          })
          .catch(err => {
            console.error('Σφάλμα επικοινωνίας:', err);
            btnSearchContract.innerText = originalText;
            btnSearchContract.disabled = false;
            alert('Σφάλμα επικοινωνίας με τον server.');
          });
    });
  }

  function loadContractForm(contractId) {
    // Πρέπει να βρούμε το σωστό path. Το αποθηκεύουμε μαζί με το contract_id
    fetch('api/get_contract_path.php?id=' + contractId)
        .then(r => r.json())
        .then(pathData => {
          if (pathData.status === 'success') {
            return fetch(pathData.path);
          }
          throw new Error('Path not found');
        })
        .then(r => r.json())
        .then(jsonData => {
          currentEditingId = contractId;
          originalCarPlate = jsonData.carPlate;

          document.getElementById('customerName').value =
              jsonData.customerName !== '---' ? jsonData.customerName : '';
          document.getElementById('customerPhone').value =
              jsonData.phone !== '---' ? jsonData.phone : '';
          document.getElementById('customerAddress').value =
              jsonData.address !== '---' ? jsonData.address : '';
          document.getElementById('customerDob').value =
              jsonData.dob !== '---' ? jsonData.dob : '';

          document.getElementById('driverLicence').value =
              jsonData.driverLicence !== '---' ? jsonData.driverLicence : '';
          document.getElementById('driverLicIssueDate').value =
              jsonData.driverLicIssueDate !== '---' ?
              jsonData.driverLicIssueDate :
              '';
          document.getElementById('driverLicExpiryDate').value =
              jsonData.driverLicExpiryDate !== '---' ?
              jsonData.driverLicExpiryDate :
              '';
          document.getElementById('driverLicIssuedBy').value =
              jsonData.driverLicIssuedBy !== '---' ?
              jsonData.driverLicIssuedBy :
              '';

          document.getElementById('driverPassport').value =
              jsonData.driverPassport !== '---' ? jsonData.driverPassport : '';
          document.getElementById('passportCountry').value =
              jsonData.passportCountry !== '---' ? jsonData.passportCountry :
                                                   '';
          document.getElementById('passportIssueDate').value =
              jsonData.passportIssueDate !== '---' ?
              jsonData.passportIssueDate :
              '';

          document.getElementById('extraDriverName').value =
              jsonData.exName !== '---' ? jsonData.exName : '';
          document.getElementById('extraDriverLicence').value =
              jsonData.exLicence !== '---' ? jsonData.exLicence : '';
          document.getElementById('extraDriverDob').value =
              jsonData.exDob !== '---' ? jsonData.exDob : '';
          document.getElementById('extraDriverLicIssueDate').value =
              jsonData.exIssueDate !== '---' ? jsonData.exIssueDate : '';
          document.getElementById('extraDriverLicExpiryDate').value =
              jsonData.exExpiryDate !== '---' ? jsonData.exExpiryDate : '';
          document.getElementById('extraDriverLicIssuedBy').value =
              jsonData.exIssuedBy !== '---' ? jsonData.exIssuedBy : '';

          document.getElementById('pickupDate').value = jsonData.pickupDate;
          document.getElementById('pickupTime').value = jsonData.pickupTime;
          document.getElementById('returnDate').value = jsonData.returnDate;
          document.getElementById('returnTime').value = jsonData.returnTime;
          document.getElementById('rentedAtLocation').value =
              jsonData.rentedAt !== '---' ? jsonData.rentedAt : '';
          document.getElementById('returnToLocation').value =
              jsonData.returnTo !== '---' ? jsonData.returnTo : '';

          if (document.getElementById('fuelLevel'))
            document.getElementById('fuelLevel').value = jsonData.fuel;
          document.getElementById('depositAmount').value = jsonData.deposit;
          document.getElementById('netTotal').value = jsonData.netTotal;

          document.getElementById('insCDW').checked = jsonData.insCDW;
          document.getElementById('insSCDW').checked = jsonData.insSCDW;
          document.getElementById('insTPC').checked = jsonData.insTPC;
          document.getElementById('insPAI').checked = jsonData.insPAI;

          selectedCarModel = jsonData.carModel;
          selectedCarPlate = jsonData.carPlate;
          document.getElementById('selectedCarText').innerHTML = `<strong>${
              jsonData
                  .carModel}</strong> <span class="badge bg-secondary ms-2">${
              jsonData.carPlate}</span>`;

          if (jsonData.signatureBase64) {
            savedSignatureData = jsonData.signatureBase64;
            pendingSignatureData = jsonData.signatureBase64;
          } else {
            savedSignatureData = null;
            pendingSignatureData = null;
          }

          const searchModalElement =
              document.getElementById('searchContractModal');
          bootstrap.Modal.getInstance(searchModalElement).hide();

          const contractModal =
              new bootstrap.Modal(document.getElementById('contractModal'));
          contractModal.show();
        })
        .catch(err => {
          console.error('Σφάλμα:', err);
          alert(
              'Δεν βρέθηκε το αρχείο δεδομένων (JSON) για αυτό το συμβόλαιο.');
        });
  }

  // --- 15. Δήλωση Ζημιάς ---
  const submitDamageBtn = document.getElementById('submitDamageBtn');
  if (submitDamageBtn) {
    submitDamageBtn.addEventListener('click', async function() {
      const plate = document.getElementById('damagePlate').value.trim();
      const note = document.getElementById('damageNote').value.trim();
      const photosInput = document.getElementById('damagePhotos');

      if (!plate) {
        alert('Παρακαλώ εισάγετε πινακίδα οχήματος.');
        return;
      }

      if (!note) {
        alert('Παρακαλώ περιγράψτε τη ζημιά.');
        return;
      }

      const photoFiles = photosInput.files;
      const photos = [];

      if (photoFiles.length > 0) {
        for (let i = 0; i < photoFiles.length; i++) {
          const base64 = await fileToBase64(photoFiles[i]);
          photos.push(base64);
        }
      }

      const originalText = submitDamageBtn.innerHTML;
      submitDamageBtn.innerHTML =
          '<i class="fas fa-spinner fa-spin"></i> Αποθήκευση...';
      submitDamageBtn.disabled = true;

      fetch('api/report_damage.php', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({plate: plate, note: note, photos: photos})
      })
          .then(res => res.json())
          .then(data => {
            submitDamageBtn.innerHTML = originalText;
            submitDamageBtn.disabled = false;

            if (data.status === 'success') {
              alert('Η ζημιά καταχωρήθηκε με επιτυχία!');

              document.getElementById('damagePlate').value = '';
              document.getElementById('damageNote').value = '';
              document.getElementById('damagePhotos').value = '';

              const modalElement = document.getElementById('damageModal');
              const modalInstance = bootstrap.Modal.getInstance(modalElement);
              if (modalInstance) modalInstance.hide();

              loadAvailableCars();
            } else {
              alert('Σφάλμα: ' + data.message);
            }
          })
          .catch(err => {
            console.error('Σφάλμα:', err);
            alert('Σφάλμα επικοινωνίας με τον server.');
            submitDamageBtn.innerHTML = originalText;
            submitDamageBtn.disabled = false;
          });
    });
  }

  function fileToBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  }
});