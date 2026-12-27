export const mockInventoryItems = [
  { item_code: 'ITM-001', item_name: 'Paracetamol 500mg', manufacturer: 'GSK', category: 'Analgesics', salt: 'Paracetamol IP', shelf: 'Shelf A-1', pack_size: '10 Tabs', stock: 1450, min_stock: 500, mrp: 20, purchase_price: 12, cgst: 6, sgst: 6, isScheduleH1: false },
  { item_code: 'ITM-002', item_name: 'Amoxicillin 250mg', manufacturer: 'Cipla', category: 'Antibiotics', salt: 'Amoxicillin Trihydrate', shelf: 'Shelf B-4', pack_size: '10 Caps', stock: 840, min_stock: 400, mrp: 55, purchase_price: 33, cgst: 9, sgst: 9, isScheduleH1: true, schedule: 'Schedule H1' },
  { item_code: 'ITM-003', item_name: 'Cetirizine 10mg', manufacturer: 'Sun Pharma', category: 'Antihistamines', salt: 'Cetirizine Dihydrochloride', shelf: 'Shelf C-2', pack_size: '15 Tabs', stock: 2310, min_stock: 600, mrp: 18, purchase_price: 8, cgst: 6, sgst: 6, isScheduleH1: false },
  { item_code: 'ITM-004', item_name: 'Azithromycin 500mg', manufacturer: 'Lupin', category: 'Antibiotics', salt: 'Azithromycin dihydrate', shelf: 'Shelf B-3', pack_size: '5 Tabs', stock: 450, min_stock: 200, mrp: 120, purchase_price: 80, cgst: 9, sgst: 9, isScheduleH1: true, schedule: 'Schedule H1' },
  { item_code: 'ITM-005', item_name: 'Pantoprazole 40mg', manufacturer: 'Zydus', category: 'Antacids', salt: 'Pantoprazole Sodium Sesquihydrate', shelf: 'Shelf D-1', pack_size: '10 Tabs', stock: 960, min_stock: 300, mrp: 85, purchase_price: 51, cgst: 9, sgst: 9 },
  { item_code: 'ITM-006', item_name: 'Telmisartan 40mg', manufacturer: 'Mankind', category: 'Antihypertensives', salt: 'Telmisartan IP', shelf: 'Shelf E-2', pack_size: '10 Tabs', stock: 0, min_stock: 250, mrp: 45, purchase_price: 25, cgst: 6, sgst: 6 }
];

export const mockInventoryBatches = [
  { batch_no: 'BAT-2026A', item_code: 'ITM-001', qty: 950, mrp: 20, purchase_price: 12, mfg_date: '2026-01-01', expiry_date: '2028-12-31', location: 'Rack A-2', supplier: 'Medico Suppliers' },
  { batch_no: 'BAT-2026B', item_code: 'ITM-001', qty: 500, mrp: 20, purchase_price: 12.5, mfg_date: '2026-03-01', expiry_date: '2029-01-01', location: 'Rack A-2', supplier: 'Pharma Distributors' },
  { batch_no: 'BAT-3091B', item_code: 'ITM-002', qty: 400, mrp: 55, purchase_price: 33, mfg_date: '2025-11-10', expiry_date: '2027-11-10', location: 'Rack B-1', supplier: 'Sun Pharma Direct' },
  { batch_no: 'BAT-3091C', item_code: 'ITM-002', qty: 440, mrp: 55, purchase_price: 32.8, mfg_date: '2026-02-05', expiry_date: '2028-02-05', location: 'Rack B-1', supplier: 'Pharma Distributors' },
  { batch_no: 'BAT-908A', item_code: 'ITM-003', qty: 1300, mrp: 18, purchase_price: 10, mfg_date: '2026-01-15', expiry_date: '2028-01-15', location: 'Rack C-5', supplier: 'Medico Suppliers' },
  { batch_no: 'BAT-908B', item_code: 'ITM-003', qty: 1010, mrp: 18, purchase_price: 9.8, mfg_date: '2026-04-01', expiry_date: '2028-04-01', location: 'Rack C-5', supplier: 'Medico Suppliers' },
  { batch_no: 'BAT-550X', item_code: 'ITM-004', qty: 450, mrp: 120, purchase_price: 72, mfg_date: '2026-02-28', expiry_date: '2024-12-31', location: 'Cold Box 1', supplier: 'Sun Pharma Direct' },
  { batch_no: 'BAT-7711', item_code: 'ITM-005', qty: 960, mrp: 85, purchase_price: 51, mfg_date: '2026-03-10', expiry_date: '2028-03-10', location: 'Rack D-3', supplier: 'Pharma Distributors' }
];

export const mockSales = [
  {
    bill_no: 'SAL-2026-001',
    date: new Date().toISOString().split('T')[0],
    time: '10:30 AM',
    customer_name: 'Rahul Sharma',
    doctor_name: 'Dr. Rajesh Mehta',
    doctor_id: 'DOC-101',
    billing_type: 'Retail',
    items: [
      {
        item_code: 'ITM-001',
        item_name: 'Paracetamol 500mg',
        batch_no: 'BAT-2026A',
        qty: 10,
        mrp: 20,
        unit_price: 20,
        cgst_pct: 6,
        sgst_pct: 6,
        igst_pct: 0,
        discount_pct: 0,
        discount_amt: 0,
        taxable_value: 200,
        cgst_amount: 12,
        sgst_amount: 12,
        igst_amount: 0,
        net_amount: 224
      }
    ],
    subtotal: 200,
    discount_total: 0,
    cgst_total: 12,
    sgst_total: 12,
    igst_total: 0,
    net_amount: 224,
    payment_mode: 'Cash',
    status: 'PAID'
  },
  {
    bill_no: 'SAL-2026-002',
    date: new Date().toISOString().split('T')[0],
    time: '11:45 AM',
    customer_name: 'Anjali Patel',
    doctor_name: 'Dr. Priya Sharma',
    doctor_id: 'DOC-102',
    billing_type: 'Retail',
    items: [
      {
        item_code: 'ITM-002',
        item_name: 'Amoxicillin 250mg',
        batch_no: 'BAT-3091B',
        qty: 10,
        mrp: 55,
        unit_price: 55,
        cgst_pct: 9,
        sgst_pct: 9,
        igst_pct: 0,
        discount_pct: 5,
        discount_amt: 27.5,
        taxable_value: 522.5,
        cgst_amount: 47.03,
        sgst_amount: 47.03,
        igst_amount: 0,
        net_amount: 616.56
      }
    ],
    subtotal: 550,
    discount_total: 27.5,
    cgst_total: 47.03,
    sgst_total: 47.03,
    igst_total: 0,
    net_amount: 616.56,
    payment_mode: 'UPI',
    status: 'PAID'
  },
  {
    bill_no: 'SAL-2026-003',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    time: '04:15 PM',
    customer_name: 'Suresh Menon',
    doctor_name: 'Dr. Vikram Roy',
    doctor_id: 'DOC-105',
    billing_type: 'Credit',
    items: [
      {
        item_code: 'ITM-005',
        item_name: 'Pantoprazole 40mg',
        batch_no: 'BAT-7711',
        qty: 20,
        mrp: 85,
        unit_price: 85,
        cgst_pct: 9,
        sgst_pct: 9,
        igst_pct: 0,
        discount_pct: 10,
        discount_amt: 170,
        taxable_value: 1530,
        cgst_amount: 137.7,
        sgst_amount: 137.7,
        igst_amount: 0,
        net_amount: 1805.4
      }
    ],
    subtotal: 1700,
    discount_total: 170,
    cgst_total: 137.7,
    sgst_total: 137.7,
    igst_total: 0,
    net_amount: 1805.4,
    payment_mode: 'Credit Account',
    status: 'CREDIT'
  }
];

export const mockCustomers = [
  { name: "Rahul Sharma", phone: "9876543210", gstin: "27AAAAA1111A1Z1", credit_limit: 50000, outstanding: 224.00, uhid: "UHID-88291034", patientCategory: "General", consultingDoctor: "Dr. Rajesh Mehta" },
  { name: "Anjali Patel", phone: "9123456789", gstin: "Unregistered", credit_limit: 30000, outstanding: 0.00, uhid: "UHID-65127394", patientCategory: "VIP", consultingDoctor: "Dr. Priya Sharma" },
  { name: "Suresh Menon", phone: "9811223344", gstin: "Unregistered", credit_limit: 45000, outstanding: 1200.50, uhid: "UHID-40918237", patientCategory: "Corporate", consultingDoctor: "Dr. Vikram Roy" }
];

export const mockSuppliers = [
  { name: "Medico Suppliers", phone: "9822114400", gstin: "27AAAAA5555M1Z9", credit_days: 30, outstanding: 12400.00 },
  { name: "Pharma Distributors", phone: "9133445566", gstin: "27BBBBB6666K2Z8", credit_days: 45, outstanding: 45000.50 },
  { name: "Sun Pharma Direct", phone: "9855667788", gstin: "27CCCCC7777J3Z7", credit_days: 15, outstanding: 0.00 }
];

export const mockPurchases: any[] = [];

export const mockAccounts = [
  { ledger: 'Bank of Baroda', code: 'LED-000125', group: 'Bank Accounts', balance: 1245800.00, uncleared: 235000.00, type: 'Dr' },
  { ledger: 'ABC Medical Pvt Ltd', code: 'LED-000568', group: 'Sundry Debtors', balance: 125000.00, type: 'Dr' },
  { ledger: 'Cash Account', group: 'Cash-in-hand', balance: 150000.00, type: 'Dr' },
  { ledger: 'HDFC Bank', group: 'Bank Accounts', balance: 500000.00, type: 'Dr' },
  { ledger: 'HDFC Bank Account', group: 'Bank Accounts', balance: 500000.00, type: 'Dr' },
  { ledger: 'Sales Account', group: 'Sales Accounts', balance: 224.00, type: 'Cr' },
  { ledger: 'Purchase Account', group: 'Purchase Accounts', balance: 12400.00, type: 'Dr' },
  { ledger: 'Doctor Referral Commission Account', group: 'Direct Expenses', balance: 0.00, type: 'Dr' }
];

export const mockDoctors = [
  {
    id: 'DOC-101',
    name: 'Dr. Rajesh Mehta',
    qualification: 'MD, DM (Cardiology)',
    regNo: 'MCI-48921',
    specialization: 'Cardiology',
    clinicName: 'Apex Heart & Multispeciality Clinic',
    hospitalAffiliation: 'Apollo Hospitals',
    phone: '+91 98201 44552',
    email: 'dr.mehta@apexheart.in',
    city: 'Mumbai',
    address: 'Suite 402, Apex Medical Enclave, Dadar West',
    commissionPct: 8.0,
    consultationHours: 'Mon-Sat 10:00 AM - 02:00 PM',
    status: 'Active',
    totalPrescriptions: 142,
    totalSalesValue: 84500.00,
    earnedReferral: 6760.00,
    paidReferral: 5000.00,
    pendingReferral: 1760.00,
    notes: 'Key cardiologist prescriber. Prefers Telmisartan & Atorvastatin molecules.'
  },
  {
    id: 'DOC-102',
    name: 'Dr. Priya Sharma',
    qualification: 'MBBS, DCH (Paediatrics)',
    regNo: 'DMC-33104',
    specialization: 'Paediatrics',
    clinicName: 'Little Steps Child & Neonatal Clinic',
    hospitalAffiliation: 'Fortis Memorial',
    phone: '+91 98112 99881',
    email: 'dr.priya@littlesteps.com',
    city: 'New Delhi',
    address: 'B-14 Ground Floor, South Extn Part 2',
    commissionPct: 5.0,
    consultationHours: 'Mon-Fri 09:00 AM - 01:00 PM',
    status: 'Active',
    totalPrescriptions: 98,
    totalSalesValue: 42300.00,
    earnedReferral: 2115.00,
    paidReferral: 1500.00,
    pendingReferral: 615.00,
    notes: 'Specialist in pediatric syrups, Amoxicillin drops, and nebulizer solutions.'
  },
  {
    id: 'DOC-103',
    name: 'Dr. Anand Kulkarni',
    qualification: 'MS (Orthopaedics), MCh',
    regNo: 'MMC-19842',
    specialization: 'Orthopaedics',
    clinicName: 'Sancheti Bone & Joint Care',
    hospitalAffiliation: 'Ruby Hall Clinic',
    phone: '+91 98450 11223',
    email: 'dranand@jointcare.org',
    city: 'Pune',
    address: 'Plot 88, Shivaji Nagar Road',
    commissionPct: 7.0,
    consultationHours: 'Tue-Sun 04:00 PM - 08:00 PM',
    status: 'Active',
    totalPrescriptions: 76,
    totalSalesValue: 56200.00,
    earnedReferral: 3934.00,
    paidReferral: 3000.00,
    pendingReferral: 934.00,
    notes: 'Focus on calcium supplements, anti-inflammatory analgesics and knee braces.'
  },
  {
    id: 'DOC-104',
    name: 'Dr. Sunita Nair',
    qualification: 'MD, DGO (Gynaecology & Obstetrics)',
    regNo: 'KMC-77412',
    specialization: 'Gynaecology',
    clinicName: 'Motherhood Maternity Care',
    hospitalAffiliation: 'Manipal Hospital',
    phone: '+91 98765 22119',
    email: 'dr.sunita@motherhood.in',
    city: 'Bengaluru',
    address: '77 100ft Road, Indiranagar',
    commissionPct: 6.0,
    consultationHours: 'Mon-Sat 11:00 AM - 05:00 PM',
    status: 'Active',
    totalPrescriptions: 84,
    totalSalesValue: 61800.00,
    earnedReferral: 3708.00,
    paidReferral: 2500.00,
    pendingReferral: 1208.00,
    notes: 'High volume of prenatal vitamins, folic acid, and hormone therapies.'
  },
  {
    id: 'DOC-105',
    name: 'Dr. Vikram Roy',
    qualification: 'MD (Internal Medicine & Diabetology)',
    regNo: 'WBMC-55910',
    specialization: 'Diabetology',
    clinicName: 'Metro Diabetes & Endocrine Care',
    hospitalAffiliation: 'AMRI Hospitals',
    phone: '+91 98300 44889',
    email: 'dr.vikram@metrodiabetes.com',
    city: 'Kolkata',
    address: '12B Camac Street, Park Street Area',
    commissionPct: 10.0,
    consultationHours: 'Mon-Sat 08:30 AM - 12:30 PM',
    status: 'Active',
    totalPrescriptions: 115,
    totalSalesValue: 92400.00,
    earnedReferral: 9240.00,
    paidReferral: 7000.00,
    pendingReferral: 2240.00,
    notes: 'High volume chronic prescription refiller: Pantoprazole, Metformin, Glimepiride.'
  },
  {
    id: 'DOC-106',
    name: 'Dr. Ananya Sen',
    qualification: 'MD, DVD (Dermatology & Cosmetology)',
    regNo: 'TNC-89123',
    specialization: 'Dermatology',
    clinicName: 'DermaGlow Skin & Laser Clinic',
    hospitalAffiliation: 'SIMS Hospital',
    phone: '+91 98401 55667',
    email: 'dr.ananya@dermaglow.in',
    city: 'Chennai',
    address: 'No 45, Nungambakkam High Road',
    commissionPct: 7.5,
    consultationHours: 'Wed-Sun 02:00 PM - 07:00 PM',
    status: 'Active',
    totalPrescriptions: 52,
    totalSalesValue: 34100.00,
    earnedReferral: 2557.50,
    paidReferral: 2000.00,
    pendingReferral: 557.50,
    notes: 'Top prescriber for Azithromycin, antifungal creams, and sunscreens.'
  }
];

export const mockPrescriptions = [
  {
    id: 'RX-2026-081',
    prescriptionNo: 'RX-2026-081',
    date: new Date().toISOString().split('T')[0],
    patientName: 'Rahul Sharma',
    patientAge: 42,
    patientGender: 'Male',
    patientPhone: '9876543210',
    patientUhid: 'UHID-88291034',
    doctorId: 'DOC-101',
    doctorName: 'Dr. Rajesh Mehta',
    diagnosis: 'Stage 1 Hypertension & Tension Headache',
    items: [
      { itemCode: 'ITM-001', itemName: 'Paracetamol 500mg', salt: 'Paracetamol IP', dosage: '1-0-1 After Food', duration: '5 Days', qty: 10, isScheduleH: false },
      { itemCode: 'ITM-006', itemName: 'Telmisartan 40mg', salt: 'Telmisartan IP', dosage: '1-0-0 Morning (Empty Stomach)', duration: '30 Days', qty: 30, isScheduleH: true }
    ],
    status: 'Fully Dispensed',
    linkedBillNo: 'SAL-2026-001',
    totalValue: 224.00,
    notes: 'Monitor BP weekly. Low sodium diet advised.'
  },
  {
    id: 'RX-2026-082',
    prescriptionNo: 'RX-2026-082',
    date: new Date().toISOString().split('T')[0],
    patientName: 'Anjali Patel',
    patientAge: 29,
    patientGender: 'Female',
    patientPhone: '9123456789',
    patientUhid: 'UHID-65127394',
    doctorId: 'DOC-102',
    doctorName: 'Dr. Priya Sharma',
    diagnosis: 'Acute Upper Respiratory Tract Infection (URTI)',
    items: [
      { itemCode: 'ITM-002', itemName: 'Amoxicillin 250mg', salt: 'Amoxicillin Trihydrate', dosage: '1-1-1 After Meals', duration: '7 Days', qty: 21, isScheduleH1: true },
      { itemCode: 'ITM-003', itemName: 'Cetirizine 10mg', salt: 'Cetirizine Dihydrochloride', dosage: '0-0-1 Bedtime', duration: '5 Days', qty: 5, isScheduleH: false }
    ],
    status: 'Partially Dispensed',
    linkedBillNo: 'SAL-2026-002',
    totalValue: 616.56,
    notes: 'Hydrate well. Return if fever persists beyond 3 days.'
  },
  {
    id: 'RX-2026-083',
    prescriptionNo: 'RX-2026-083',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    patientName: 'Suresh Menon',
    patientAge: 56,
    patientGender: 'Male',
    patientPhone: '9811223344',
    patientUhid: 'UHID-40918237',
    doctorId: 'DOC-105',
    doctorName: 'Dr. Vikram Roy',
    diagnosis: 'Type 2 Diabetes Mellitus with Severe GERD',
    items: [
      { itemCode: 'ITM-005', itemName: 'Pantoprazole 40mg', salt: 'Pantoprazole Sodium Sesquihydrate', dosage: '1-0-0 30 mins before breakfast', duration: '30 Days', qty: 30, isScheduleH: false },
      { itemCode: 'ITM-004', itemName: 'Azithromycin 500mg', salt: 'Azithromycin dihydrate', dosage: '1-0-0 Once Daily', duration: '3 Days', qty: 3, isScheduleH1: true }
    ],
    status: 'Fully Dispensed',
    linkedBillNo: 'SAL-2026-003',
    totalValue: 1805.40,
    notes: 'HbA1c test scheduled for next month. Avoid NSAIDs.'
  },
  {
    id: 'RX-2026-084',
    prescriptionNo: 'RX-2026-084',
    date: new Date(Date.now() - 172800000).toISOString().split('T')[0],
    patientName: 'Meera Deshmukh',
    patientAge: 61,
    patientGender: 'Female',
    patientPhone: '9870011223',
    patientUhid: 'UHID-77218903',
    doctorId: 'DOC-103',
    doctorName: 'Dr. Anand Kulkarni',
    diagnosis: 'Bilateral Knee Osteoarthritis Grade II',
    items: [
      { itemCode: 'ITM-001', itemName: 'Paracetamol 500mg', salt: 'Paracetamol IP', dosage: '1-0-1 SOS for joint pain', duration: '15 Days', qty: 30, isScheduleH: false }
    ],
    status: 'Pending Dispense',
    linkedBillNo: '',
    totalValue: 600.00,
    notes: 'Physiotherapy exercises recommended. Hot fomentation.'
  },
  {
    id: 'RX-2026-085',
    prescriptionNo: 'RX-2026-085',
    date: new Date(Date.now() - 259200000).toISOString().split('T')[0],
    patientName: 'Kavita Sundaram',
    patientAge: 34,
    patientGender: 'Female',
    patientPhone: '9840987654',
    patientUhid: 'UHID-22901844',
    doctorId: 'DOC-104',
    doctorName: 'Dr. Sunita Nair',
    diagnosis: 'Pregnancy Week 18 Antenatal Care & Nutritional Support',
    items: [
      { itemCode: 'ITM-005', itemName: 'Pantoprazole 40mg', salt: 'Pantoprazole Sodium Sesquihydrate', dosage: '1-0-0 Morning', duration: '15 Days', qty: 15, isScheduleH: false }
    ],
    status: 'Pending Dispense',
    linkedBillNo: '',
    totalValue: 1275.00,
    notes: 'Routine anomaly scan scheduled for next week.'
  }
];

export const mockReferrals = [
  {
    id: 'REF-2026-01',
    refNo: 'REF-2026-01',
    doctorId: 'DOC-101',
    doctorName: 'Dr. Rajesh Mehta',
    date: new Date(Date.now() - 86400000).toISOString().split('T')[0],
    prescriptionsCount: 18,
    qualifyingSales: 12400.00,
    ratePct: 8.0,
    commissionAmount: 992.00,
    tdsPct: 10.0,
    tdsAmount: 99.20,
    netPayable: 892.80,
    paymentMode: 'Bank Transfer (NEFT)',
    referenceVoucher: 'PAY-2026-091',
    status: 'Paid',
    settledDate: new Date().toISOString().split('T')[0]
  },
  {
    id: 'REF-2026-02',
    refNo: 'REF-2026-02',
    doctorId: 'DOC-105',
    doctorName: 'Dr. Vikram Roy',
    date: new Date().toISOString().split('T')[0],
    prescriptionsCount: 12,
    qualifyingSales: 18200.00,
    ratePct: 10.0,
    commissionAmount: 1820.00,
    tdsPct: 10.0,
    tdsAmount: 182.00,
    netPayable: 1638.00,
    paymentMode: 'UPI',
    referenceVoucher: '',
    status: 'Approved',
    settledDate: ''
  },
  {
    id: 'REF-2026-03',
    refNo: 'REF-2026-03',
    doctorId: 'DOC-102',
    doctorName: 'Dr. Priya Sharma',
    date: new Date().toISOString().split('T')[0],
    prescriptionsCount: 9,
    qualifyingSales: 6160.00,
    ratePct: 5.0,
    commissionAmount: 308.00,
    tdsPct: 0.0,
    tdsAmount: 0.00,
    netPayable: 308.00,
    paymentMode: 'Bank Transfer (IMPS)',
    referenceVoucher: '',
    status: 'Accrued',
    settledDate: ''
  }
];

