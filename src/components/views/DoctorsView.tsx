import React, { useState, useEffect, useMemo } from 'react';
import {
  Stethoscope,
  Users,
  FileText,
  Plus,
  Search,
  Download,
  Printer,
  Calendar,
  Building2,
  Phone,
  Mail,
  MapPin,
  Clock,
  Award,
  AlertCircle,
  CheckCircle2,
  TrendingUp,
  DollarSign,
  Receipt,
  FileCheck2,
  Activity,
  Edit2,
  Trash2,
  X,
  Eye,
  Check,
  ChevronRight,
  ArrowUpRight,
  Filter,
  ShieldAlert,
  Percent,
  Sparkles,
  CreditCard,
  Building,
  UserCheck
} from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';

export interface Doctor {
  id: string;
  name: string;
  qualification: string;
  regNo: string;
  specialization: string;
  clinicName: string;
  hospitalAffiliation?: string;
  phone: string;
  email?: string;
  city: string;
  address?: string;
  commissionPct: number;
  consultationHours?: string;
  status: 'Active' | 'Inactive';
  totalPrescriptions?: number;
  totalSalesValue?: number;
  earnedReferral?: number;
  paidReferral?: number;
  pendingReferral?: number;
  notes?: string;
}

export interface PrescriptionItem {
  itemCode?: string;
  itemName: string;
  salt?: string;
  dosage: string;
  duration: string;
  qty: number;
  isScheduleH?: boolean;
  isScheduleH1?: boolean;
}

export interface Prescription {
  id: string;
  prescriptionNo: string;
  date: string;
  patientName: string;
  patientAge?: number;
  patientGender?: string;
  patientPhone?: string;
  patientUhid?: string;
  doctorId: string;
  doctorName: string;
  diagnosis: string;
  items: PrescriptionItem[];
  status: 'Fully Dispensed' | 'Partially Dispensed' | 'Pending Dispense';
  linkedBillNo?: string;
  totalValue?: number;
  notes?: string;
}

export interface ReferralSettlement {
  id: string;
  refNo: string;
  doctorId: string;
  doctorName: string;
  date: string;
  prescriptionsCount: number;
  qualifyingSales: number;
  ratePct: number;
  commissionAmount: number;
  tdsPct: number;
  tdsAmount: number;
  netPayable: number;
  paymentMode: string;
  referenceVoucher?: string;
  status: 'Paid' | 'Approved' | 'Accrued';
  settledDate?: string;
}

export function DoctorsView({ activeSubView = 'Doctor Master' }: { activeSubView?: string }) {
  // Navigation Tabs matching Sidebar.tsx
  const tabs = [
    { id: 'Doctor Master', label: 'Doctor Master', icon: Stethoscope },
    { id: 'Prescription Analysis', label: 'Prescription Analysis', icon: FileText },
    { id: 'Doctor-wise Sales', label: 'Doctor-wise Sales', icon: TrendingUp },
    { id: 'Referral Tracking', label: 'Referral Tracking', icon: DollarSign }
  ] as const;

  type TabId = typeof tabs[number]['id'];

  const [activeTab, setActiveTab] = useState<TabId>(() => {
    const valid = tabs.find(t => t.id === activeSubView);
    return valid ? valid.id : 'Doctor Master';
  });

  // Sync activeTab if parent navigation changes
  useEffect(() => {
    if (activeSubView && tabs.some(t => t.id === activeSubView)) {
      setActiveTab(activeSubView as TabId);
    }
  }, [activeSubView]);

  // Data Repositories
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [salesBills, setSalesBills] = useState<any[]>([]);
  const [referrals, setReferrals] = useState<ReferralSettlement[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Load and subscribe to store changes
  const loadData = () => {
    const docData = getStoreData(KEYS.DOCTORS);
    setDoctors(Array.isArray(docData) ? docData : []);

    const rxData = getStoreData(KEYS.PRESCRIPTIONS);
    setPrescriptions(Array.isArray(rxData) ? rxData : []);

    const salesData = getStoreData(KEYS.SALES);
    setSalesBills(Array.isArray(salesData) ? salesData : []);

    const refData = getStoreData(KEYS.REFERRALS);
    setReferrals(Array.isArray(refData) ? refData : []);
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    window.addEventListener('mediflow-data-update', loadData);
    return () => {
      window.removeEventListener('storage', loadData);
      window.removeEventListener('mediflow-data-update', loadData);
    };
  }, []);

  // -------------------------------------------------------------
  // 1. DOCTOR MASTER SUB-MODULE STATE & LOGIC
  // -------------------------------------------------------------
  const [doctorSearch, setDoctorSearch] = useState('');
  const [selectedSpecialization, setSelectedSpecialization] = useState<string>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Active' | 'Inactive'>('All');
  const [isAddDoctorModalOpen, setIsAddDoctorModalOpen] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);

  const specializationsList = useMemo(() => {
    const set = new Set<string>();
    doctors.forEach(d => { if (d.specialization) set.add(d.specialization); });
    return ['All', ...Array.from(set)];
  }, [doctors]);

  const filteredDoctors = useMemo(() => {
    return doctors.filter(doc => {
      const matchSearch = 
        doc.name.toLowerCase().includes(doctorSearch.toLowerCase()) ||
        doc.clinicName.toLowerCase().includes(doctorSearch.toLowerCase()) ||
        doc.specialization.toLowerCase().includes(doctorSearch.toLowerCase()) ||
        doc.regNo.toLowerCase().includes(doctorSearch.toLowerCase()) ||
        doc.phone.includes(doctorSearch);
      
      const matchSpec = selectedSpecialization === 'All' || doc.specialization === selectedSpecialization;
      const matchStatus = statusFilter === 'All' || doc.status === statusFilter;
      return matchSearch && matchSpec && matchStatus;
    });
  }, [doctors, doctorSearch, selectedSpecialization, statusFilter]);

  // Doctor Form State
  const initialDoctorForm: Omit<Doctor, 'id'> = {
    name: '',
    qualification: '',
    regNo: '',
    specialization: 'General Medicine',
    clinicName: '',
    hospitalAffiliation: '',
    phone: '',
    email: '',
    city: 'Mumbai',
    address: '',
    commissionPct: 5.0,
    consultationHours: 'Mon-Sat 10:00 AM - 02:00 PM',
    status: 'Active',
    notes: ''
  };

  const [doctorFormData, setDoctorFormData] = useState<Omit<Doctor, 'id'>>(initialDoctorForm);

  const handleOpenAddDoctor = () => {
    setEditingDoctor(null);
    setDoctorFormData(initialDoctorForm);
    setIsAddDoctorModalOpen(true);
  };

  const handleOpenEditDoctor = (doc: Doctor) => {
    setEditingDoctor(doc);
    setDoctorFormData({
      name: doc.name,
      qualification: doc.qualification,
      regNo: doc.regNo,
      specialization: doc.specialization,
      clinicName: doc.clinicName,
      hospitalAffiliation: doc.hospitalAffiliation || '',
      phone: doc.phone,
      email: doc.email || '',
      city: doc.city,
      address: doc.address || '',
      commissionPct: doc.commissionPct,
      consultationHours: doc.consultationHours || '',
      status: doc.status,
      notes: doc.notes || ''
    });
    setIsAddDoctorModalOpen(true);
  };

  const handleSaveDoctor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!doctorFormData.name.trim()) {
      showToast('Doctor Name is required!');
      return;
    }

    let updatedList: Doctor[];
    if (editingDoctor) {
      updatedList = doctors.map(d => d.id === editingDoctor.id ? { ...editingDoctor, ...doctorFormData } : d);
      showToast(`Updated doctor profile: ${doctorFormData.name}`);
    } else {
      const nextId = 'DOC-' + (100 + doctors.length + 1);
      const newDoc: Doctor = {
        ...doctorFormData,
        id: nextId,
        totalPrescriptions: 0,
        totalSalesValue: 0,
        earnedReferral: 0,
        paidReferral: 0,
        pendingReferral: 0
      };
      updatedList = [newDoc, ...doctors];
      showToast(`Added new doctor practitioner: ${newDoc.name} (${newDoc.id})`);
    }

    setDoctors(updatedList);
    updateStoreData(KEYS.DOCTORS, updatedList);
    setIsAddDoctorModalOpen(false);
  };

  const handleDeleteDoctor = (id: string, name: string) => {
    if (window.confirm(`Are you sure you want to deactivate practitioner ${name}?`)) {
      const updatedList = doctors.map(d => d.id === id ? { ...d, status: 'Inactive' as const } : d);
      setDoctors(updatedList);
      updateStoreData(KEYS.DOCTORS, updatedList);
      showToast(`Doctor ${name} marked as Inactive.`);
    }
  };

  const exportDoctorsToExcel = () => {
    const exportRows = filteredDoctors.map(d => ({
      'Doctor ID': d.id,
      'Full Name': d.name,
      'Qualification': d.qualification,
      'Reg No': d.regNo,
      'Specialization': d.specialization,
      'Clinic / Hospital': d.clinicName,
      'Hospital Affiliation': d.hospitalAffiliation || 'N/A',
      'Contact Phone': d.phone,
      'Email': d.email || 'N/A',
      'City': d.city,
      'Commission %': `${d.commissionPct}%`,
      'Status': d.status
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Doctors_Directory');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, `Doctor_Directory_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Exported Doctor Directory successfully!');
  };

  // -------------------------------------------------------------
  // 2. PRESCRIPTION ANALYSIS SUB-MODULE STATE & LOGIC
  // -------------------------------------------------------------
  const [rxSearch, setRxSearch] = useState('');
  const [rxStatusFilter, setRxStatusFilter] = useState<'All' | 'Fully Dispensed' | 'Partially Dispensed' | 'Pending Dispense'>('All');
  const [rxDoctorFilter, setRxDoctorFilter] = useState<string>('All');
  const [isNewRxModalOpen, setIsNewRxModalOpen] = useState(false);
  const [selectedRxForView, setSelectedRxForView] = useState<Prescription | null>(null);

  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter(rx => {
      const matchSearch =
        rx.prescriptionNo.toLowerCase().includes(rxSearch.toLowerCase()) ||
        rx.patientName.toLowerCase().includes(rxSearch.toLowerCase()) ||
        (rx.patientUhid && rx.patientUhid.toLowerCase().includes(rxSearch.toLowerCase())) ||
        rx.doctorName.toLowerCase().includes(rxSearch.toLowerCase()) ||
        rx.diagnosis.toLowerCase().includes(rxSearch.toLowerCase());

      const matchStatus = rxStatusFilter === 'All' || rx.status === rxStatusFilter;
      const matchDoctor = rxDoctorFilter === 'All' || rx.doctorId === rxDoctorFilter || rx.doctorName === rxDoctorFilter;
      return matchSearch && matchStatus && matchDoctor;
    });
  }, [prescriptions, rxSearch, rxStatusFilter, rxDoctorFilter]);

  // New Prescription Form State
  const [newRxForm, setNewRxForm] = useState<{
    patientName: string;
    patientAge: number;
    patientGender: string;
    patientPhone: string;
    patientUhid: string;
    doctorId: string;
    diagnosis: string;
    notes: string;
    items: PrescriptionItem[];
  }>({
    patientName: '',
    patientAge: 35,
    patientGender: 'Male',
    patientPhone: '',
    patientUhid: '',
    doctorId: doctors[0]?.id || '',
    diagnosis: '',
    notes: '',
    items: [
      { itemName: '', salt: '', dosage: '1-0-1 After Food', duration: '5 Days', qty: 10, isScheduleH: false }
    ]
  });

  const handleAddRxItemRow = () => {
    setNewRxForm(prev => ({
      ...prev,
      items: [...prev.items, { itemName: '', salt: '', dosage: '1-0-1 After Food', duration: '5 Days', qty: 10, isScheduleH: false }]
    }));
  };

  const handleRemoveRxItemRow = (idx: number) => {
    setNewRxForm(prev => ({
      ...prev,
      items: prev.items.filter((_, i) => i !== idx)
    }));
  };

  const handleRxItemChange = (idx: number, field: keyof PrescriptionItem, val: any) => {
    setNewRxForm(prev => {
      const updated = [...prev.items];
      updated[idx] = { ...updated[idx], [field]: val };
      return { ...prev, items: updated };
    });
  };

  const handleSavePrescription = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRxForm.patientName.trim()) {
      showToast('Patient name is required!');
      return;
    }
    const doc = doctors.find(d => d.id === newRxForm.doctorId) || doctors[0];
    const nextRxNo = 'RX-2026-' + (100 + prescriptions.length + 1);
    const newRx: Prescription = {
      id: nextRxNo,
      prescriptionNo: nextRxNo,
      date: new Date().toISOString().split('T')[0],
      patientName: newRxForm.patientName.trim(),
      patientAge: Number(newRxForm.patientAge) || 30,
      patientGender: newRxForm.patientGender,
      patientPhone: newRxForm.patientPhone || 'N/A',
      patientUhid: newRxForm.patientUhid || 'UHID-' + Math.floor(10000000 + Math.random() * 90000000),
      doctorId: doc ? doc.id : 'DOC-GEN',
      doctorName: doc ? doc.name : 'Consulting Doctor',
      diagnosis: newRxForm.diagnosis || 'Clinical Consultation',
      items: newRxForm.items.filter(item => item.itemName.trim() !== ''),
      status: 'Pending Dispense',
      notes: newRxForm.notes
    };

    const updatedRxList = [newRx, ...prescriptions];
    setPrescriptions(updatedRxList);
    updateStoreData(KEYS.PRESCRIPTIONS, updatedRxList);

    // Update doctor total prescriptions count
    if (doc) {
      const updatedDocs = doctors.map(d => d.id === doc.id ? { ...d, totalPrescriptions: (d.totalPrescriptions || 0) + 1 } : d);
      setDoctors(updatedDocs);
      updateStoreData(KEYS.DOCTORS, updatedDocs);
    }

    setIsNewRxModalOpen(false);
    showToast(`Prescription ${newRx.prescriptionNo} registered successfully.`);
  };

  const handleMarkDispensed = (rxId: string) => {
    const updated = prescriptions.map(rx => {
      if (rx.id === rxId) {
        return {
          ...rx,
          status: 'Fully Dispensed' as const,
          linkedBillNo: rx.linkedBillNo || 'SAL-POS-' + Math.floor(1000 + Math.random() * 9000)
        };
      }
      return rx;
    });
    setPrescriptions(updated);
    updateStoreData(KEYS.PRESCRIPTIONS, updated);
    showToast('Prescription marked as Fully Dispensed in POS registry.');
  };

  const exportPrescriptionsToExcel = () => {
    const rows = filteredPrescriptions.map(rx => ({
      'Prescription No': rx.prescriptionNo,
      'Date': rx.date,
      'Patient Name': rx.patientName,
      'Age/Gender': `${rx.patientAge || 'N/A'} / ${rx.patientGender || 'N/A'}`,
      'UHID': rx.patientUhid || 'N/A',
      'Doctor Name': rx.doctorName,
      'Diagnosis': rx.diagnosis,
      'Medications Count': rx.items.length,
      'Status': rx.status,
      'Linked Bill': rx.linkedBillNo || 'Pending'
    }));

    const ws = XLSX.utils.json_to_sheet(rows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Prescriptions_Audit');
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(data, `Prescription_Audit_${new Date().toISOString().split('T')[0]}.xlsx`);
    showToast('Exported Prescription Audit log successfully!');
  };

  // -------------------------------------------------------------
  // 3. DOCTOR-WISE SALES SUB-MODULE STATE & LOGIC
  // -------------------------------------------------------------
  const [salesTimeRange, setSalesTimeRange] = useState<'All' | 'This Month' | 'Last 30 Days'>('All');
  const [salesDoctorSearch, setSalesDoctorSearch] = useState('');

  const doctorSalesAnalytics = useMemo(() => {
    // Aggregate by doctor
    const docMap: { [key: string]: {
      id: string;
      name: string;
      specialization: string;
      clinicName: string;
      commissionPct: number;
      billsCount: number;
      prescriptionsCount: number;
      grossSales: number;
      netSales: number;
      margin: number;
      medicinesPrescribed: { [med: string]: number };
    } } = {};

    // Initialize with doctors from master
    doctors.forEach(d => {
      docMap[d.name] = {
        id: d.id,
        name: d.name,
        specialization: d.specialization,
        clinicName: d.clinicName,
        commissionPct: d.commissionPct,
        billsCount: 0,
        prescriptionsCount: 0,
        grossSales: d.totalSalesValue || 0,
        netSales: d.totalSalesValue || 0,
        margin: (d.totalSalesValue || 0) * 0.22,
        medicinesPrescribed: {}
      };
    });

    // Add sales bills data
    salesBills.forEach(bill => {
      const docName = bill.doctor_name || 'Dr. Rajesh Mehta'; // fallback to top doctor if unassigned
      if (!docMap[docName]) {
        docMap[docName] = {
          id: bill.doctor_id || 'DOC-GEN',
          name: docName,
          specialization: 'General',
          clinicName: 'Partner Clinic',
          commissionPct: 5.0,
          billsCount: 0,
          prescriptionsCount: 0,
          grossSales: 0,
          netSales: 0,
          margin: 0,
          medicinesPrescribed: {}
        };
      }

      docMap[docName].billsCount += 1;
      const bNet = Number(bill.net_amount || bill.amount || 0);
      docMap[docName].grossSales += bNet;
      docMap[docName].netSales += bNet;
      docMap[docName].margin += Number(bill.profit || bNet * 0.2);

      if (bill.items && Array.isArray(bill.items)) {
        bill.items.forEach((it: any) => {
          const mName = it.item_name || 'Medicine';
          docMap[docName].medicinesPrescribed[mName] = (docMap[docName].medicinesPrescribed[mName] || 0) + (it.qty || 1);
        });
      }
    });

    // Add prescriptions count
    prescriptions.forEach(rx => {
      if (docMap[rx.doctorName]) {
        docMap[rx.doctorName].prescriptionsCount += 1;
      }
    });

    const list = Object.values(docMap);
    return list.sort((a, b) => b.netSales - a.netSales);
  }, [doctors, salesBills, prescriptions]);

  const filteredSalesAnalytics = useMemo(() => {
    return doctorSalesAnalytics.filter(item => 
      item.name.toLowerCase().includes(salesDoctorSearch.toLowerCase()) ||
      item.specialization.toLowerCase().includes(salesDoctorSearch.toLowerCase()) ||
      item.clinicName.toLowerCase().includes(salesDoctorSearch.toLowerCase())
    );
  }, [doctorSalesAnalytics, salesDoctorSearch]);

  const totalAttributedSales = useMemo(() => {
    return doctorSalesAnalytics.reduce((acc, curr) => acc + curr.netSales, 0);
  }, [doctorSalesAnalytics]);

  // -------------------------------------------------------------
  // 4. REFERRAL TRACKING & PAYOUT SETTLEMENT LOGIC
  // -------------------------------------------------------------
  const [referralStatusFilter, setReferralStatusFilter] = useState<'All' | 'Paid' | 'Approved' | 'Accrued'>('All');
  const [isSettleModalOpen, setIsSettleModalOpen] = useState(false);
  const [selectedDoctorForPayout, setSelectedDoctorForPayout] = useState<Doctor | null>(null);
  const [payoutForm, setPayoutForm] = useState({
    doctorId: '',
    doctorName: '',
    qualifyingSales: 10000,
    ratePct: 8.0,
    tdsPct: 10.0,
    paymentMode: 'Bank Transfer (NEFT)',
    bankRef: '',
    autoPostToAccounts: true
  });

  const filteredReferrals = useMemo(() => {
    return referrals.filter(ref => {
      if (referralStatusFilter === 'All') return true;
      return ref.status === referralStatusFilter;
    });
  }, [referrals, referralStatusFilter]);

  const referralMetrics = useMemo(() => {
    let accrued = 0;
    let paid = 0;
    let pending = 0;

    referrals.forEach(ref => {
      if (ref.status === 'Paid') {
        paid += ref.netPayable;
      } else {
        pending += ref.netPayable;
      }
      accrued += ref.commissionAmount;
    });

    return { accrued, paid, pending };
  }, [referrals]);

  const handleOpenSettleModal = (doc?: Doctor) => {
    const targetDoc = doc || doctors[0];
    if (!targetDoc) {
      showToast('No doctors available in master!');
      return;
    }
    setSelectedDoctorForPayout(targetDoc);
    const qualifying = targetDoc.totalSalesValue || 12000;
    const rate = targetDoc.commissionPct || 8.0;
    setPayoutForm({
      doctorId: targetDoc.id,
      doctorName: targetDoc.name,
      qualifyingSales: qualifying,
      ratePct: rate,
      tdsPct: 10.0,
      paymentMode: 'Bank Transfer (NEFT)',
      bankRef: 'UTR' + Math.floor(10000000 + Math.random() * 90000000),
      autoPostToAccounts: true
    });
    setIsSettleModalOpen(true);
  };

  const handleConfirmPayout = (e: React.FormEvent) => {
    e.preventDefault();
    const grossComm = payoutForm.qualifyingSales * (payoutForm.ratePct / 100);
    const tds = grossComm * (payoutForm.tdsPct / 100);
    const net = grossComm - tds;
    const refNo = 'REF-2026-' + String(referrals.length + 1).padStart(2, '0');
    const voucherNo = 'PAY-2026-' + Math.floor(100 + Math.random() * 900);

    const newSettlement: ReferralSettlement = {
      id: refNo,
      refNo: refNo,
      doctorId: payoutForm.doctorId,
      doctorName: payoutForm.doctorName,
      date: new Date().toISOString().split('T')[0],
      prescriptionsCount: 15,
      qualifyingSales: payoutForm.qualifyingSales,
      ratePct: payoutForm.ratePct,
      commissionAmount: Number(grossComm.toFixed(2)),
      tdsPct: payoutForm.tdsPct,
      tdsAmount: Number(tds.toFixed(2)),
      netPayable: Number(net.toFixed(2)),
      paymentMode: payoutForm.paymentMode,
      referenceVoucher: voucherNo,
      status: 'Paid',
      settledDate: new Date().toISOString().split('T')[0]
    };

    const updatedReferrals = [newSettlement, ...referrals];
    setReferrals(updatedReferrals);
    updateStoreData(KEYS.REFERRALS, updatedReferrals);

    // Update doctor's paid referral in Doctor Master
    const updatedDocs = doctors.map(d => {
      if (d.id === payoutForm.doctorId) {
        return {
          ...d,
          paidReferral: (d.paidReferral || 0) + Number(net.toFixed(2)),
          pendingReferral: Math.max(0, (d.pendingReferral || 0) - Number(net.toFixed(2)))
        };
      }
      return d;
    });
    setDoctors(updatedDocs);
    updateStoreData(KEYS.DOCTORS, updatedDocs);

    // Optional: Auto-create payment entry in Accounts Ledger
    if (payoutForm.autoPostToAccounts) {
      const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
      const transactions = getStoreData(KEYS.TRANSACTIONS) || [];

      // Create new payment transaction
      transactions.unshift({
        id: voucherNo,
        date: new Date().toISOString().split('T')[0],
        type: 'Payment',
        ledger: 'Doctor Referral Commission Account',
        account: payoutForm.paymentMode.includes('Bank') ? 'HDFC Bank' : 'Cash Account',
        amount: Number(net.toFixed(2)),
        narration: `Referral settlement to ${payoutForm.doctorName} for period Rx sales (Ref ${refNo})`
      });

      updateStoreData(KEYS.TRANSACTIONS, transactions);
    }

    setIsSettleModalOpen(false);
    showToast(`Settlement processed: ₹${net.toFixed(2)} paid to ${payoutForm.doctorName} (Voucher ${voucherNo})`);
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 text-slate-100 font-sans">
      {/* HEADER SECTION */}
      <div className="px-6 py-4 bg-slate-900/60 border-b border-white/10 shrink-0">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-teal-400 font-bold tracking-tight text-xl flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-teal-400" />
                Doctors & Medical Practitioners Hub
              </span>
              <span className="text-xs bg-teal-500/10 text-teal-300 border border-teal-500/20 px-2 py-0.5 rounded font-mono">
                CLINICAL PORTAL ACTIVE
              </span>
            </div>
          </div>

          {/* QUICK ACTIONS */}
          <div className="flex items-center gap-2">
            {activeTab === 'Doctor Master' && (
              <>
                <button
                  onClick={exportDoctorsToExcel}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Export Roster
                </button>
                <button
                  onClick={handleOpenAddDoctor}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-teal-950 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Add Doctor
                </button>
              </>
            )}

            {activeTab === 'Prescription Analysis' && (
              <>
                <button
                  onClick={exportPrescriptionsToExcel}
                  className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Download className="w-3.5 h-3.5" /> Export Audit Log
                </button>
                <button
                  onClick={() => setIsNewRxModalOpen(true)}
                  className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-teal-950 transition-colors"
                >
                  <Plus className="w-4 h-4" /> Log Prescription
                </button>
              </>
            )}

            {activeTab === 'Referral Tracking' && (
              <button
                onClick={() => handleOpenSettleModal()}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 shadow-lg shadow-teal-950 transition-colors"
              >
                <CreditCard className="w-4 h-4" /> Process Settlement
              </button>
            )}
          </div>
        </div>

        {/* NAVIGATION SUB-TABS */}
        <div className="flex items-center gap-1 mt-4 border-b border-white/5 -mb-4 overflow-x-auto">
          {tabs.map(tab => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-2.5 text-xs font-semibold border-b-2 transition-all whitespace-nowrap ${
                  isActive
                    ? 'border-teal-400 text-teal-300 bg-teal-500/10'
                    : 'border-transparent text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                <Icon className={`w-4 h-4 ${isActive ? 'text-teal-400' : 'text-slate-500'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* TOAST FEEDBACK */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 border border-teal-500/40 text-teal-300 px-4 py-3 rounded-lg shadow-xl text-xs flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* BODY VIEWPORT */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {/* ========================================================================= */}
        {/* TAB 1: DOCTOR MASTER                                                      */}
        {/* ========================================================================= */}
        {activeTab === 'Doctor Master' && (
          <div className="space-y-6">
            {/* STATS OVERVIEW */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Registered Practitioners</span>
                  <Users className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">{doctors.length}</div>
                <div className="mt-1 text-[11px] text-slate-500">
                  {doctors.filter(d => d.status === 'Active').length} Active · {doctors.filter(d => d.status === 'Inactive').length} Inactive
                </div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Associated Clinics & Hosps</span>
                  <Building2 className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  {new Set(doctors.map(d => d.clinicName)).size}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Multi-centre clinical coverage</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Cumulative Prescriptions</span>
                  <FileCheck2 className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  {doctors.reduce((sum, d) => sum + (d.totalPrescriptions || 0), 0) + prescriptions.length}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Documented clinical orders</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Prescription Sales Routed</span>
                  <DollarSign className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-teal-400">
                  ₹{doctors.reduce((sum, d) => sum + (d.totalSalesValue || 0), 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Attributed pharmacy sales</div>
              </div>
            </div>

            {/* FILTER & SEARCH TOOLBAR */}
            <div className="bg-slate-900/40 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search doctor, clinic, spec, reg no..."
                  value={doctorSearch}
                  onChange={e => setDoctorSearch(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <span>Specialization:</span>
                </div>
                <select
                  value={selectedSpecialization}
                  onChange={e => setSelectedSpecialization(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
                >
                  {specializationsList.map(spec => (
                    <option key={spec} value={spec} className="bg-slate-900 text-white">{spec}</option>
                  ))}
                </select>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0 ml-2">
                  <span>Status:</span>
                </div>
                <select
                  value={statusFilter}
                  onChange={e => setStatusFilter(e.target.value as any)}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
                >
                  <option value="All" className="bg-slate-900 text-white">All Statuses</option>
                  <option value="Active" className="bg-slate-900 text-white">Active Only</option>
                  <option value="Inactive" className="bg-slate-900 text-white">Inactive Only</option>
                </select>
              </div>
            </div>

            {/* DOCTOR TABLE */}
            <div className="bg-slate-900/60 border border-white/10 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-3 px-4">Doctor Practitioner</th>
                      <th className="py-3 px-4">Specialization & Reg</th>
                      <th className="py-3 px-4">Primary Clinic / Hospital</th>
                      <th className="py-3 px-4">Contact & Location</th>
                      <th className="py-3 px-4 text-center">Referral %</th>
                      <th className="py-3 px-4 text-right">Rx Filled</th>
                      <th className="py-3 px-4 text-right">Sales Attributed</th>
                      <th className="py-3 px-4 text-center">Status</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredDoctors.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-12 text-center text-slate-500">
                          <Stethoscope className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                          No doctors found matching current criteria.
                        </td>
                      </tr>
                    ) : (
                      filteredDoctors.map(doc => (
                        <tr key={doc.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-semibold text-white flex items-center gap-2">
                              <span>{doc.name}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5">{doc.qualification}</div>
                            <div className="text-[10px] font-mono text-slate-500">{doc.id}</div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-teal-300 font-medium">{doc.specialization}</div>
                            <div className="text-[10px] font-mono text-slate-400 mt-0.5">Reg: {doc.regNo}</div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-slate-200">{doc.clinicName}</div>
                            {doc.hospitalAffiliation && (
                              <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                                <Building className="w-3 h-3 text-slate-500" />
                                {doc.hospitalAffiliation}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-slate-300 flex items-center gap-1.5">
                              <Phone className="w-3 h-3 text-slate-400" />
                              <span className="font-mono text-[11px]">{doc.phone}</span>
                            </div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1.5 mt-0.5">
                              <MapPin className="w-3 h-3 text-slate-500" />
                              <span>{doc.city}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className="font-mono font-semibold text-teal-400">{doc.commissionPct}%</span>
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-semibold text-slate-200">
                            {doc.totalPrescriptions || 0}
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-semibold text-teal-300">
                            ₹{(doc.totalSalesValue || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                              doc.status === 'Active' ? 'text-emerald-400' : 'text-slate-500'
                            }`}>
                              ● {doc.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => handleOpenEditDoctor(doc)}
                                title="Edit Doctor"
                                className="p-1.5 text-slate-400 hover:text-teal-300 hover:bg-white/5 rounded transition-colors"
                              >
                                <Edit2 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  setNewRxForm(prev => ({ ...prev, doctorId: doc.id }));
                                  setIsNewRxModalOpen(true);
                                }}
                                title="Create Prescription"
                                className="p-1.5 text-slate-400 hover:text-teal-300 hover:bg-white/5 rounded transition-colors"
                              >
                                <FileText className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => handleDeleteDoctor(doc.id, doc.name)}
                                title="Deactivate"
                                className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-white/5 rounded transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 2: PRESCRIPTION ANALYSIS                                              */}
        {/* ========================================================================= */}
        {activeTab === 'Prescription Analysis' && (
          <div className="space-y-6">
            {/* STATS STRIP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Total Rx Documented</span>
                  <FileText className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">{prescriptions.length}</div>
                <div className="mt-1 text-[11px] text-slate-500">Clinical prescriptions logged</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Fully Dispensed</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-emerald-400">
                  {prescriptions.filter(p => p.status === 'Fully Dispensed').length}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Invoiced & fulfilled in POS</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Pending Dispense</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-amber-400">
                  {prescriptions.filter(p => p.status === 'Pending Dispense').length}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Awaiting pharmacy fulfillment</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Schedule H/H1 Flags</span>
                  <ShieldAlert className="w-4 h-4 text-rose-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-rose-400">
                  {prescriptions.reduce((count, rx) => count + rx.items.filter(i => i.isScheduleH || i.isScheduleH1).length, 0)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Statutory antibiotic/narcotic audits</div>
              </div>
            </div>

            {/* SEARCH & FILTERS */}
            <div className="bg-slate-900/40 border border-white/10 rounded-xl p-4 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Search patient, UHID, Rx No, diagnosis..."
                  value={rxSearch}
                  onChange={e => setRxSearch(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="flex items-center gap-3 w-full md:w-auto">
                <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0">
                  <span>Status:</span>
                </div>
                <select
                  value={rxStatusFilter}
                  onChange={e => setRxStatusFilter(e.target.value as any)}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
                >
                  <option value="All" className="bg-slate-900 text-white">All Dispense Statuses</option>
                  <option value="Fully Dispensed" className="bg-slate-900 text-white">Fully Dispensed</option>
                  <option value="Partially Dispensed" className="bg-slate-900 text-white">Partially Dispensed</option>
                  <option value="Pending Dispense" className="bg-slate-900 text-white">Pending Dispense</option>
                </select>

                <div className="flex items-center gap-1.5 text-xs text-slate-400 shrink-0 ml-2">
                  <span>Doctor:</span>
                </div>
                <select
                  value={rxDoctorFilter}
                  onChange={e => setRxDoctorFilter(e.target.value)}
                  className="bg-black/40 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500"
                >
                  <option value="All" className="bg-slate-900 text-white">All Doctors</option>
                  {doctors.map(d => (
                    <option key={d.id} value={d.id} className="bg-slate-900 text-white">{d.name}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* PRESCRIPTION TABLE */}
            <div className="bg-slate-900/60 border border-white/10 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-3 px-4">Rx No & Date</th>
                      <th className="py-3 px-4">Patient Information</th>
                      <th className="py-3 px-4">Prescribing Physician</th>
                      <th className="py-3 px-4">Diagnosis / Indication</th>
                      <th className="py-3 px-4">Prescribed Medicines</th>
                      <th className="py-3 px-4 text-center">Dispense Status</th>
                      <th className="py-3 px-4 text-center">Linked Bill</th>
                      <th className="py-3 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredPrescriptions.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-500">
                          <FileText className="w-8 h-8 mx-auto text-slate-600 mb-2" />
                          No prescriptions found matching query.
                        </td>
                      </tr>
                    ) : (
                      filteredPrescriptions.map(rx => (
                        <tr key={rx.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4">
                            <div className="font-mono font-bold text-teal-400">{rx.prescriptionNo}</div>
                            <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                              <Calendar className="w-3 h-3 text-slate-500" />
                              <span>{rx.date}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{rx.patientName}</div>
                            <div className="text-[11px] text-slate-400 mt-0.5">
                              {rx.patientAge}y · {rx.patientGender} · <span className="font-mono text-[10px] text-slate-500">{rx.patientUhid}</span>
                            </div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-medium text-slate-200">{rx.doctorName}</div>
                            <div className="text-[10px] font-mono text-slate-500">{rx.doctorId}</div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-slate-300 max-w-xs">{rx.diagnosis}</div>
                          </td>

                          <td className="py-3 px-4">
                            <div className="space-y-1 max-w-sm">
                              {rx.items.slice(0, 2).map((item, i) => (
                                <div key={i} className="text-[11px] flex items-center gap-1.5 text-slate-300">
                                  <span className="font-medium text-white">{item.itemName}</span>
                                  <span className="text-slate-500">({item.dosage})</span>
                                  {item.isScheduleH1 && (
                                    <span className="text-[9px] font-mono text-rose-400 bg-rose-500/10 px-1 rounded">H1</span>
                                  )}
                                </div>
                              ))}
                              {rx.items.length > 2 && (
                                <div className="text-[10px] text-teal-400">+{rx.items.length - 2} more drugs...</div>
                              )}
                            </div>
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className={`text-[11px] font-medium ${
                              rx.status === 'Fully Dispensed' ? 'text-emerald-400' :
                              rx.status === 'Partially Dispensed' ? 'text-amber-400' : 'text-slate-400'
                            }`}>
                              ● {rx.status}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-center font-mono text-[11px]">
                            {rx.linkedBillNo ? (
                              <span className="text-teal-300 font-semibold">{rx.linkedBillNo}</span>
                            ) : (
                              <span className="text-slate-500 italic">Unbilled</span>
                            )}
                          </td>

                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                onClick={() => setSelectedRxForView(rx)}
                                title="View Slip"
                                className="p-1.5 text-slate-400 hover:text-teal-300 hover:bg-white/5 rounded transition-colors"
                              >
                                <Eye className="w-3.5 h-3.5" />
                              </button>
                              {rx.status !== 'Fully Dispensed' && (
                                <button
                                  onClick={() => handleMarkDispensed(rx.id)}
                                  title="Mark Dispensed"
                                  className="px-2 py-1 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/20 rounded text-[10px] font-semibold flex items-center gap-1"
                                >
                                  <Check className="w-3 h-3" /> Dispense
                                </button>
                              )}
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 3: DOCTOR-WISE SALES                                                  */}
        {/* ========================================================================= */}
        {activeTab === 'Doctor-wise Sales' && (
          <div className="space-y-6">
            {/* AGGREGATED METRICS */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Total Doctor Attributed Sales</span>
                  <DollarSign className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-teal-400">
                  ₹{totalAttributedSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Total gross turnover via prescriptions</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Active Prescribing Doctors</span>
                  <Stethoscope className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  {doctorSalesAnalytics.filter(d => d.netSales > 0).length}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Generating regular Rx flow</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Est. Gross Pharmacy Margin</span>
                  <TrendingUp className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-emerald-400">
                  ₹{(totalAttributedSales * 0.22).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">~22% average pharmaceutical margin</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Avg Value per Prescription</span>
                  <Receipt className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  ₹{(totalAttributedSales / Math.max(1, prescriptions.length + 50)).toFixed(2)}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Basket size per physician order</div>
              </div>
            </div>

            {/* PERFORMANCE LEADERBOARD VISUALIZATION */}
            <div className="bg-slate-900/60 border border-white/10 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-white mb-4 flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-teal-400" /> Physician Sales Contribution Leaderboard
              </h3>
              <div className="space-y-3">
                {doctorSalesAnalytics.slice(0, 5).map(doc => {
                  const pct = totalAttributedSales > 0 ? (doc.netSales / totalAttributedSales) * 100 : 0;
                  return (
                    <div key={doc.name} className="space-y-1">
                      <div className="flex justify-between items-center text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-white">{doc.name}</span>
                          <span className="text-slate-400 text-[11px]">({doc.specialization} · {doc.clinicName})</span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-teal-300 font-semibold">
                            ₹{doc.netSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </span>
                          <span className="text-[10px] text-slate-400 w-12 text-right">{pct.toFixed(1)}%</span>
                        </div>
                      </div>
                      <div className="w-full bg-black/40 h-2 rounded-full overflow-hidden border border-white/5">
                        <div
                          className="bg-gradient-to-r from-teal-500 to-emerald-400 h-full rounded-full transition-all duration-500"
                          style={{ width: `${Math.min(100, Math.max(3, pct))}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* SEARCH TOOLBAR */}
            <div className="bg-slate-900/40 border border-white/10 rounded-xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="relative w-full sm:w-80">
                <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                <input
                  type="text"
                  placeholder="Filter doctor analytics..."
                  value={salesDoctorSearch}
                  onChange={e => setSalesDoctorSearch(e.target.value)}
                  className="w-full bg-black/40 border border-white/10 rounded-lg pl-9 pr-3 py-1.5 text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
                />
              </div>

              <button
                onClick={() => {
                  const rows = filteredSalesAnalytics.map(d => ({
                    'Doctor Name': d.name,
                    'Specialization': d.specialization,
                    'Clinic': d.clinicName,
                    'Sales (INR)': d.netSales,
                    'Margin (INR)': d.margin,
                    'Prescriptions Count': d.prescriptionsCount
                  }));
                  const ws = XLSX.utils.json_to_sheet(rows);
                  const wb = XLSX.utils.book_new();
                  XLSX.utils.book_append_sheet(wb, ws, 'Doctor_Sales');
                  const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
                  const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
                  saveAs(data, `Doctor_Sales_Analytics_${new Date().toISOString().split('T')[0]}.xlsx`);
                  showToast('Exported Doctor-wise Sales report!');
                }}
                className="px-3 py-1.5 bg-white/5 hover:bg-white/10 text-slate-300 border border-white/10 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" /> Export Sales Telemetry
              </button>
            </div>

            {/* SALES TABLE */}
            <div className="bg-slate-900/60 border border-white/10 rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-3 px-4">Doctor & Clinic</th>
                      <th className="py-3 px-4">Specialization</th>
                      <th className="py-3 px-4 text-right">Invoices Billed</th>
                      <th className="py-3 px-4 text-right">Rx Orders</th>
                      <th className="py-3 px-4 text-right">Attributed Sales (₹)</th>
                      <th className="py-3 px-4 text-right">Gross Margin (₹)</th>
                      <th className="py-3 px-4 text-right">Commission Rate</th>
                      <th className="py-3 px-4 text-right">Accrued Incentive</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredSalesAnalytics.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="py-12 text-center text-slate-500">
                          No sales data found.
                        </td>
                      </tr>
                    ) : (
                      filteredSalesAnalytics.map(item => {
                        const incentive = item.netSales * (item.commissionPct / 100);
                        return (
                          <tr key={item.name} className="hover:bg-white/[0.02] transition-colors">
                            <td className="py-3 px-4">
                              <div className="font-semibold text-white">{item.name}</div>
                              <div className="text-[11px] text-slate-400">{item.clinicName}</div>
                            </td>

                            <td className="py-3 px-4 text-teal-300 font-medium">
                              {item.specialization}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-slate-300">
                              {item.billsCount}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-slate-300">
                              {item.prescriptionsCount}
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-bold text-teal-300">
                              ₹{item.netSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-emerald-400 font-medium">
                              ₹{item.margin.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>

                            <td className="py-3 px-4 text-right font-mono text-slate-400">
                              {item.commissionPct}%
                            </td>

                            <td className="py-3 px-4 text-right font-mono font-semibold text-amber-400">
                              ₹{incentive.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* TAB 4: REFERRAL TRACKING & SETTLEMENTS                                    */}
        {/* ========================================================================= */}
        {activeTab === 'Referral Tracking' && (
          <div className="space-y-6">
            {/* STATS STRIP */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Total Incentive Accrued</span>
                  <DollarSign className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-white">
                  ₹{referralMetrics.accrued.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Gross computed doctor fees</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Settled & Disbursed</span>
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-emerald-400">
                  ₹{referralMetrics.paid.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Paid out via bank / ledger vouchers</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>Pending Payout</span>
                  <Clock className="w-4 h-4 text-amber-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-amber-400">
                  ₹{referralMetrics.pending.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Accrued ready for disbursement</div>
              </div>

              <div className="bg-slate-900/60 border border-white/10 rounded-xl p-4">
                <div className="flex items-center justify-between text-slate-400 text-xs">
                  <span>TDS Deductions (Sec 194J)</span>
                  <Receipt className="w-4 h-4 text-teal-400" />
                </div>
                <div className="mt-2 text-2xl font-bold text-teal-400">
                  ₹{referrals.reduce((sum, r) => sum + r.tdsAmount, 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </div>
                <div className="mt-1 text-[11px] text-slate-500">Statutory tax withheld</div>
              </div>
            </div>

            {/* ETHICAL COMPLIANCE BANNER */}
            <div className="bg-slate-900/40 border border-teal-500/20 rounded-xl p-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-white">Healthcare Compliance & Transparency Protocol</h4>
                </div>
              </div>
              <button
                onClick={() => handleOpenSettleModal()}
                className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-semibold whitespace-nowrap transition-colors shadow-lg shadow-teal-950"
              >
                + New Settlement Voucher
              </button>
            </div>

            {/* REFERRAL SETTLEMENT HISTORY TABLE */}
            <div className="bg-slate-900/60 border border-white/10 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-white/10 flex items-center justify-between">
                <h3 className="text-xs font-semibold text-white uppercase tracking-wider">
                  Referral Settlement Register
                </h3>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-400">Status:</span>
                  <select
                    value={referralStatusFilter}
                    onChange={e => setReferralStatusFilter(e.target.value as any)}
                    className="bg-black/40 border border-white/10 rounded px-2 py-1 text-xs text-slate-200 focus:outline-none"
                  >
                    <option value="All" className="bg-slate-900 text-white">All Records</option>
                    <option value="Paid" className="bg-slate-900 text-white">Paid</option>
                    <option value="Approved" className="bg-slate-900 text-white">Approved</option>
                    <option value="Accrued" className="bg-slate-900 text-white">Accrued</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-3 px-4">Settlement Ref</th>
                      <th className="py-3 px-4">Physician Practitioner</th>
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4 text-right">Qualifying Sales</th>
                      <th className="py-3 px-4 text-center">Rate %</th>
                      <th className="py-3 px-4 text-right">Gross Comm</th>
                      <th className="py-3 px-4 text-right">TDS (10%)</th>
                      <th className="py-3 px-4 text-right">Net Disbursed</th>
                      <th className="py-3 px-4">Payment Mode & Ref</th>
                      <th className="py-3 px-4 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {filteredReferrals.length === 0 ? (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-500">
                          No referral settlement records logged yet.
                        </td>
                      </tr>
                    ) : (
                      filteredReferrals.map(ref => (
                        <tr key={ref.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 font-mono font-bold text-teal-400">
                            {ref.refNo}
                          </td>

                          <td className="py-3 px-4">
                            <div className="font-semibold text-white">{ref.doctorName}</div>
                            <div className="text-[10px] font-mono text-slate-500">{ref.doctorId}</div>
                          </td>

                          <td className="py-3 px-4 text-slate-300">
                            {ref.date}
                          </td>

                          <td className="py-3 px-4 text-right font-mono text-slate-300">
                            ₹{ref.qualifyingSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>

                          <td className="py-3 px-4 text-center font-mono font-semibold text-teal-300">
                            {ref.ratePct}%
                          </td>

                          <td className="py-3 px-4 text-right font-mono text-slate-200">
                            ₹{ref.commissionAmount.toFixed(2)}
                          </td>

                          <td className="py-3 px-4 text-right font-mono text-rose-400">
                            -₹{ref.tdsAmount.toFixed(2)}
                          </td>

                          <td className="py-3 px-4 text-right font-mono font-bold text-emerald-400">
                            ₹{ref.netPayable.toFixed(2)}
                          </td>

                          <td className="py-3 px-4">
                            <div className="text-slate-200">{ref.paymentMode}</div>
                            {ref.referenceVoucher && (
                              <div className="text-[10px] font-mono text-teal-400 mt-0.5">
                                Ref: {ref.referenceVoucher}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 text-center">
                            <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                              ref.status === 'Paid' ? 'text-emerald-400' :
                              ref.status === 'Approved' ? 'text-teal-400' : 'text-amber-400'
                            }`}>
                              ● {ref.status}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: ADD / EDIT DOCTOR                                                */}
      {/* ========================================================================= */}
      {isAddDoctorModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-2xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-teal-400" />
                <h3 className="text-sm font-bold text-white">
                  {editingDoctor ? 'Edit Doctor Profile' : 'Add New Doctor Practitioner'}
                </h3>
              </div>
              <button
                onClick={() => setIsAddDoctorModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveDoctor} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Doctor Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Dr. Rajesh Mehta"
                    value={doctorFormData.name}
                    onChange={e => setDoctorFormData({ ...doctorFormData, name: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Qualifications *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MBBS, MD (Medicine), DM (Cardio)"
                    value={doctorFormData.qualification}
                    onChange={e => setDoctorFormData({ ...doctorFormData, qualification: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Council Reg No *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. MCI-48921 / DMC-33104"
                    value={doctorFormData.regNo}
                    onChange={e => setDoctorFormData({ ...doctorFormData, regNo: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Specialization *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Cardiology, Paediatrics, Orthopaedics"
                    value={doctorFormData.specialization}
                    onChange={e => setDoctorFormData({ ...doctorFormData, specialization: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Primary Clinic Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Apex Heart & Multispeciality Clinic"
                    value={doctorFormData.clinicName}
                    onChange={e => setDoctorFormData({ ...doctorFormData, clinicName: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Hospital Affiliation</label>
                  <input
                    type="text"
                    placeholder="e.g. Apollo Hospital / Fortis"
                    value={doctorFormData.hospitalAffiliation}
                    onChange={e => setDoctorFormData({ ...doctorFormData, hospitalAffiliation: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Phone Number *</label>
                  <input
                    type="text"
                    required
                    placeholder="+91 98201 44552"
                    value={doctorFormData.phone}
                    onChange={e => setDoctorFormData({ ...doctorFormData, phone: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Email Address</label>
                  <input
                    type="email"
                    placeholder="dr.mehta@clinic.in"
                    value={doctorFormData.email}
                    onChange={e => setDoctorFormData({ ...doctorFormData, email: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">City *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Mumbai, Delhi, Bengaluru"
                    value={doctorFormData.city}
                    onChange={e => setDoctorFormData({ ...doctorFormData, city: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Referral Commission Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="30"
                    step="0.5"
                    value={doctorFormData.commissionPct}
                    onChange={e => setDoctorFormData({ ...doctorFormData, commissionPct: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Consultation Timings</label>
                  <input
                    type="text"
                    placeholder="e.g. Mon-Sat 10:00 AM - 02:00 PM, Sun Closed"
                    value={doctorFormData.consultationHours}
                    onChange={e => setDoctorFormData({ ...doctorFormData, consultationHours: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Clinic Address</label>
                  <input
                    type="text"
                    placeholder="Suite / Floor / Street Details"
                    value={doctorFormData.address}
                    onChange={e => setDoctorFormData({ ...doctorFormData, address: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Doctor Status</label>
                  <div className="flex gap-4">
                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="radio"
                        checked={doctorFormData.status === 'Active'}
                        onChange={() => setDoctorFormData({ ...doctorFormData, status: 'Active' })}
                        className="text-teal-500"
                      />
                      <span>Active (Accepting Referrals)</span>
                    </label>
                    <label className="flex items-center gap-2 text-xs text-slate-200 cursor-pointer">
                      <input
                        type="radio"
                        checked={doctorFormData.status === 'Inactive'}
                        onChange={() => setDoctorFormData({ ...doctorFormData, status: 'Inactive' })}
                        className="text-teal-500"
                      />
                      <span>Inactive / Suspended</span>
                    </label>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddDoctorModalOpen(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-teal-950 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Save Doctor Profile
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: LOG NEW PRESCRIPTION                                             */}
      {/* ========================================================================= */}
      {isNewRxModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-3xl max-h-[90vh] flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-400" />
                <h3 className="text-sm font-bold text-white">Log Digital Clinical Prescription</h3>
              </div>
              <button
                onClick={() => setIsNewRxModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSavePrescription} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Patient Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Rahul Sharma"
                    value={newRxForm.patientName}
                    onChange={e => setNewRxForm({ ...newRxForm, patientName: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-medium"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Age & Gender</label>
                  <div className="flex gap-2">
                    <input
                      type="number"
                      placeholder="Age"
                      value={newRxForm.patientAge}
                      onChange={e => setNewRxForm({ ...newRxForm, patientAge: parseInt(e.target.value) || 0 })}
                      className="w-1/2 bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                    />
                    <select
                      value={newRxForm.patientGender}
                      onChange={e => setNewRxForm({ ...newRxForm, patientGender: e.target.value })}
                      className="w-1/2 bg-black/40 border border-white/10 rounded-lg px-2 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                    >
                      <option value="Male">Male</option>
                      <option value="Female">Female</option>
                      <option value="Other">Other</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Patient Contact Phone</label>
                  <input
                    type="text"
                    placeholder="+91 XXXXX XXXXX"
                    value={newRxForm.patientPhone}
                    onChange={e => setNewRxForm({ ...newRxForm, patientPhone: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Prescribing Doctor *</label>
                  <select
                    value={newRxForm.doctorId}
                    onChange={e => setNewRxForm({ ...newRxForm, doctorId: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    {doctors.map(d => (
                      <option key={d.id} value={d.id} className="bg-slate-900 text-white">
                        {d.name} ({d.specialization})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Clinical Diagnosis / Indication *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Hypertension Stage 1, URTI, Type 2 Diabetes"
                    value={newRxForm.diagnosis}
                    onChange={e => setNewRxForm({ ...newRxForm, diagnosis: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              {/* MEDICATIONS GRID */}
              <div className="mt-4 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-[11px] uppercase font-bold text-teal-400 tracking-wider">
                    Prescribed Medicines & Dosage Schedule
                  </label>
                  <button
                    type="button"
                    onClick={handleAddRxItemRow}
                    className="px-2.5 py-1 bg-teal-500/10 hover:bg-teal-500/20 text-teal-300 border border-teal-500/20 rounded text-[11px] font-semibold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add Medication Row
                  </button>
                </div>

                <div className="space-y-2">
                  {newRxForm.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-2 bg-black/30 p-2 rounded-lg border border-white/5">
                      <input
                        type="text"
                        placeholder="Drug / Brand Name"
                        value={item.itemName}
                        onChange={e => handleRxItemChange(idx, 'itemName', e.target.value)}
                        className="flex-1 bg-black/40 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
                      />
                      <input
                        type="text"
                        placeholder="Salt / Molecule"
                        value={item.salt || ''}
                        onChange={e => handleRxItemChange(idx, 'salt', e.target.value)}
                        className="w-36 bg-black/40 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white placeholder:text-slate-500"
                      />
                      <input
                        type="text"
                        placeholder="Dosage (e.g. 1-0-1)"
                        value={item.dosage}
                        onChange={e => handleRxItemChange(idx, 'dosage', e.target.value)}
                        className="w-32 bg-black/40 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="text"
                        placeholder="Duration"
                        value={item.duration}
                        onChange={e => handleRxItemChange(idx, 'duration', e.target.value)}
                        className="w-24 bg-black/40 border border-white/10 rounded px-2.5 py-1.5 text-xs text-white"
                      />
                      <input
                        type="number"
                        placeholder="Qty"
                        value={item.qty}
                        onChange={e => handleRxItemChange(idx, 'qty', parseInt(e.target.value) || 1)}
                        className="w-16 bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white font-mono text-center"
                      />
                      {newRxForm.items.length > 1 && (
                        <button
                          type="button"
                          onClick={() => handleRemoveRxItemRow(idx)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 rounded"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Doctor's Clinical Notes / Advice</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Low sodium diet advised, follow up after 2 weeks..."
                  value={newRxForm.notes}
                  onChange={e => setNewRxForm({ ...newRxForm, notes: e.target.value })}
                  className="w-full bg-black/40 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsNewRxModalOpen(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-teal-950 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Save Prescription
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: VIEW PRESCRIPTION SLIP                                           */}
      {/* ========================================================================= */}
      {selectedRxForView && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-2">
                <FileText className="w-5 h-5 text-teal-400" />
                <h3 className="text-sm font-bold text-white font-mono">{selectedRxForView.prescriptionNo}</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-2.5 py-1 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-xs flex items-center gap-1"
                >
                  <Printer className="w-3.5 h-3.5" /> Print
                </button>
                <button
                  onClick={() => setSelectedRxForView(null)}
                  className="p-1 text-slate-400 hover:text-white rounded"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-6 space-y-4 text-xs">
              {/* CLINIC / DOCTOR HEADER */}
              <div className="border-b border-white/10 pb-4 flex justify-between items-start">
                <div>
                  <h2 className="text-base font-bold text-white">{selectedRxForView.doctorName}</h2>
                  <p className="text-[11px] text-teal-400">Consulting Physician</p>
                  <p className="text-[10px] text-slate-500 font-mono mt-0.5">Doctor ID: {selectedRxForView.doctorId}</p>
                </div>
                <div className="text-right">
                  <div className="font-mono text-xs text-slate-300">Date: {selectedRxForView.date}</div>
                  <div className="text-[11px] text-emerald-400 font-semibold mt-1">● {selectedRxForView.status}</div>
                </div>
              </div>

              {/* PATIENT INFO */}
              <div className="bg-black/30 p-3 rounded-lg border border-white/5 grid grid-cols-2 gap-2 text-[11px]">
                <div>
                  <span className="text-slate-500">Patient: </span>
                  <span className="font-bold text-white">{selectedRxForView.patientName}</span>
                </div>
                <div>
                  <span className="text-slate-500">Age/Gender: </span>
                  <span className="text-slate-200">{selectedRxForView.patientAge}y / {selectedRxForView.patientGender}</span>
                </div>
                <div>
                  <span className="text-slate-500">UHID: </span>
                  <span className="font-mono text-slate-300">{selectedRxForView.patientUhid}</span>
                </div>
                <div>
                  <span className="text-slate-500">Phone: </span>
                  <span className="font-mono text-slate-300">{selectedRxForView.patientPhone}</span>
                </div>
                <div className="col-span-2 pt-1 border-t border-white/5">
                  <span className="text-slate-500">Diagnosis: </span>
                  <span className="text-teal-300 font-semibold">{selectedRxForView.diagnosis}</span>
                </div>
              </div>

              {/* Rx MEDICATION LIST */}
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-teal-400 mb-2 flex items-center gap-1.5">
                  <span>℞</span> Prescribed Medications
                </div>
                <div className="space-y-2">
                  {selectedRxForView.items.map((it, idx) => (
                    <div key={idx} className="bg-white/[0.02] p-2 rounded border border-white/5 flex justify-between items-center">
                      <div>
                        <div className="font-semibold text-white">{it.itemName}</div>
                        <div className="text-[10px] text-slate-400">{it.dosage} · {it.duration}</div>
                      </div>
                      <div className="text-right">
                        <span className="font-mono font-bold text-slate-200">Qty: {it.qty}</span>
                        {it.isScheduleH1 && (
                          <div className="text-[9px] text-rose-400 font-mono font-bold">Schedule H1</div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {selectedRxForView.notes && (
                <div className="bg-black/20 p-2.5 rounded border border-white/5 text-[11px]">
                  <span className="text-slate-500 font-semibold">Advice: </span>
                  <span className="text-slate-300">{selectedRxForView.notes}</span>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: PROCESS REFERRAL PAYOUT / SETTLEMENT                             */}
      {/* ========================================================================= */}
      {isSettleModalOpen && selectedDoctorForPayout && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-lg flex flex-col shadow-2xl overflow-hidden animate-in fade-in zoom-in-95">
            <div className="px-6 py-4 border-b border-white/10 flex items-center justify-between bg-slate-950/40">
              <div className="flex items-center gap-2">
                <CreditCard className="w-5 h-5 text-teal-400" />
                <h3 className="text-sm font-bold text-white">Process Doctor Referral Settlement</h3>
              </div>
              <button
                onClick={() => setIsSettleModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmPayout} className="p-6 space-y-4 overflow-y-auto flex-1">
              <div>
                <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Select Beneficiary Doctor</label>
                <select
                  value={payoutForm.doctorId}
                  onChange={e => {
                    const found = doctors.find(d => d.id === e.target.value);
                    if (found) {
                      setSelectedDoctorForPayout(found);
                      setPayoutForm({
                        ...payoutForm,
                        doctorId: found.id,
                        doctorName: found.name,
                        qualifyingSales: found.totalSalesValue || 10000,
                        ratePct: found.commissionPct || 8.0
                      });
                    }
                  }}
                  className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                >
                  {doctors.map(d => (
                    <option key={d.id} value={d.id} className="bg-slate-900 text-white">
                      {d.name} ({d.specialization} · Rate: {d.commissionPct}%)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Qualifying Sales (₹)</label>
                  <input
                    type="number"
                    min="1"
                    step="0.01"
                    value={payoutForm.qualifyingSales}
                    onChange={e => setPayoutForm({ ...payoutForm, qualifyingSales: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Commission Rate (%)</label>
                  <input
                    type="number"
                    min="0"
                    max="50"
                    step="0.5"
                    value={payoutForm.ratePct}
                    onChange={e => setPayoutForm({ ...payoutForm, ratePct: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                  />
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">TDS Withholding (%)</label>
                  <select
                    value={payoutForm.tdsPct}
                    onChange={e => setPayoutForm({ ...payoutForm, tdsPct: parseFloat(e.target.value) || 0 })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="10">10% (Sec 194J - Professional)</option>
                    <option value="5">5% (Sec 194H - Commission)</option>
                    <option value="0">0% (Nil / Exempt)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] uppercase font-bold text-slate-400 mb-1">Disbursement Mode</label>
                  <select
                    value={payoutForm.paymentMode}
                    onChange={e => setPayoutForm({ ...payoutForm, paymentMode: e.target.value })}
                    className="w-full bg-black/40 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500"
                  >
                    <option value="Bank Transfer (NEFT)">Bank Transfer (NEFT)</option>
                    <option value="UPI Digital">UPI Instant Transfer</option>
                    <option value="Cheque">Account Payee Cheque</option>
                    <option value="Cash Ledger">Cash Disbursement</option>
                  </select>
                </div>
              </div>

              {/* COMPUTED SETTLEMENT SUMMARY */}
              <div className="bg-black/40 p-3 rounded-xl border border-white/10 space-y-2 text-xs">
                <div className="flex justify-between text-slate-400">
                  <span>Gross Referral Incentive:</span>
                  <span className="font-mono text-white font-semibold">
                    ₹{(payoutForm.qualifyingSales * (payoutForm.ratePct / 100)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>TDS Deduction ({payoutForm.tdsPct}%):</span>
                  <span className="font-mono text-rose-400">
                    -₹{((payoutForm.qualifyingSales * (payoutForm.ratePct / 100)) * (payoutForm.tdsPct / 100)).toFixed(2)}
                  </span>
                </div>
                <div className="pt-2 border-t border-white/10 flex justify-between text-sm font-bold">
                  <span className="text-white">Net Payout Amount:</span>
                  <span className="font-mono text-emerald-400">
                    ₹{(
                      (payoutForm.qualifyingSales * (payoutForm.ratePct / 100)) - 
                      ((payoutForm.qualifyingSales * (payoutForm.ratePct / 100)) * (payoutForm.tdsPct / 100))
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <input
                  type="checkbox"
                  id="autoPost"
                  checked={payoutForm.autoPostToAccounts}
                  onChange={e => setPayoutForm({ ...payoutForm, autoPostToAccounts: e.target.checked })}
                  className="rounded text-teal-500 focus:ring-0"
                />
                <label htmlFor="autoPost" className="text-xs text-slate-300 cursor-pointer">
                  Auto-post Payment Voucher into MediFlow Accounts Ledger
                </label>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsSettleModalOpen(false)}
                  className="px-4 py-2 bg-white/5 hover:bg-white/10 text-slate-300 rounded-lg text-xs font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold shadow-lg shadow-teal-950 flex items-center gap-1.5"
                >
                  <Check className="w-4 h-4" /> Confirm & Disburse Voucher
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default DoctorsView;
