import React, { useState, useEffect } from 'react';
import { DataGrid } from '../DataGrid';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { 
  Users, 
  FileText, 
  Download, 
  Plus, 
  Save, 
  Activity, 
  Upload, 
  CheckSquare, 
  ShieldCheck, 
  HeartPulse,
  UserPlus,
  BookmarkCheck,
  X,
  CreditCard,
  Phone
} from 'lucide-react';

export function CustomersView({ activeSubView }: { activeSubView?: string }) {
  const [customers, setCustomers] = useState<any[]>([]);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadCustomers = () => {
    const liveC = getStoreData(KEYS.CUSTOMERS);
    setCustomers(liveC || []);
  };

  useEffect(() => {
    loadCustomers();
    window.addEventListener('storage', loadCustomers);
    window.addEventListener('mediflow-data-update', loadCustomers);
    return () => {
      window.removeEventListener('storage', loadCustomers);
      window.removeEventListener('mediflow-data-update', loadCustomers);
    };
  }, []);

  const [quickFormData, setQuickFormData] = useState({
    name: '',
    phone: '',
    gstin: '',
    credit_limit: 30000,
    patientCategory: 'General'
  });

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickFormData.name.trim()) return;

    const newC = {
      name: quickFormData.name.trim(),
      phone: quickFormData.phone || 'N/A',
      gstin: quickFormData.gstin || 'Unregistered',
      credit_limit: Number(quickFormData.credit_limit) || 30000,
      outstanding: 0.00,
      uhid: 'UHID-' + Math.floor(10000000 + Math.random() * 90000000),
      patientCategory: quickFormData.patientCategory
    };

    const updated = [...customers, newC];
    updateStoreData(KEYS.CUSTOMERS, updated);

    // Auto-create ledger account for this debtor
    const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
    if (!existingAccounts.some((a: any) => a.ledger === newC.name)) {
      existingAccounts.push({
        ledger: newC.name,
        group: 'Sundry Debtors',
        balance: 0.00,
        type: 'Dr',
        gstin: newC.gstin !== 'Unregistered' ? newC.gstin : ''
      });
      updateStoreData(KEYS.ACCOUNTS, existingAccounts);
    }

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setIsQuickAddOpen(false);
    setQuickFormData({ name: '', phone: '', gstin: '', credit_limit: 30000, patientCategory: 'General' });
    showToast(`Customer "${newC.name}" created and synced to Ledger Accounts!`);
  };

  if (activeSubView === 'Patient Registration') {
    return <PatientRegistrationForm onSaveSuccess={() => {
      loadCustomers();
      showToast("Patient Registered successfully & ledger accounts created!");
    }} />;
  }

  const columns = [
    { key: 'name', header: 'Customer/Patient Name', render: (val: string, row: any) => (
      <div>
        <span className="font-bold text-white block">{val}</span>
        {row.uhid && <span className="text-[10px] text-slate-500 font-mono block">{row.uhid}</span>}
      </div>
    )},
    { key: 'phone', header: 'Contact Mobile', render: (val: string) => <span className="font-mono text-slate-300">{val}</span> },
    { key: 'patientCategory', header: 'Category Type', render: (val: string) => (
      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
        val === 'VIP' ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' :
        val === 'Corporate' ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20' :
        'bg-slate-500/10 text-slate-400 border border-slate-500/20'
      }`}>{val || 'General'}</span>
    )},
    { key: 'gstin', header: 'Tax Details / Aadhaar', render: (val: string) => <span className="text-xs text-slate-400 font-mono">{val || 'Unregistered'}</span> },
    { key: 'credit_limit', header: 'Approved Credit Limit', render: (val: number) => <span className="font-mono text-slate-300">₹{Number(val || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}</span> },
    { key: 'outstanding', header: 'Outstanding Receivable', render: (val: number) => (
      <span className={`font-mono font-bold ${val > 0 ? 'text-rose-400' : 'text-slate-500'}`}>
        ₹{Number(val || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
      </span>
    )},
  ];

  return (
    <div className="h-full relative flex flex-col min-h-0">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-teal-900 border border-teal-500 text-white px-5 py-2.5 rounded-lg text-sm z-50 shadow-xl flex items-center gap-2 animate-bounce">
          <BookmarkCheck className="w-5 h-5 text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto">
        <DataGrid 
          title={`Patients & Credit Customers Registry`} 
          desc="Manage customer ledger files, credit authorizations, demographics, and outstanding invoices." 
          columns={columns} 
          data={customers} 
          actionLabel="Add Quick Customer" 
          onActionClick={() => setIsOpenAddModal(true)}
          searchPlaceholder="Search patients, phone, category or outstanding..."
        />
      </div>

      {/* Modern Quick Add Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[250] flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-fade-in">
            <div className="p-4 bg-slate-950 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                <UserPlus className="w-4 h-4" />
                Add Credit Customer
              </span>
              <button 
                onClick={() => setIsQuickAddOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <form onSubmit={handleQuickAddSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Customer / Patient Name *</label>
                <input 
                  required 
                  type="text" 
                  value={quickFormData.name} 
                  onChange={e => setQuickFormData({...quickFormData, name: e.target.value})}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-teal-500 outline-none transition-colors"
                  placeholder="e.g. Anand Mahindra"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Mobile No *</label>
                  <input 
                    required 
                    type="tel" 
                    maxLength={10}
                    value={quickFormData.phone} 
                    onChange={e => setQuickFormData({...quickFormData, phone: e.target.value})}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-teal-500 outline-none transition-colors"
                    placeholder="9998887770"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Client Category</label>
                  <select 
                    value={quickFormData.patientCategory} 
                    onChange={e => setQuickFormData({...quickFormData, patientCategory: e.target.value})}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:border-teal-500 outline-none cursor-pointer"
                  >
                    <option value="General">General</option>
                    <option value="VIP">VIP</option>
                    <option value="Corporate">Corporate</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">GSTIN Number (Optional)</label>
                <input 
                  type="text" 
                  maxLength={15}
                  value={quickFormData.gstin} 
                  onChange={e => setQuickFormData({...quickFormData, gstin: e.target.value.toUpperCase()})}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-teal-500 outline-none transition-colors uppercase font-mono"
                  placeholder="27ABCDE1234F1Z0"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Approved Credit Limit (₹)</label>
                <input 
                  type="number" 
                  value={quickFormData.credit_limit} 
                  onChange={e => setQuickFormData({...quickFormData, credit_limit: parseFloat(e.target.value) || 0})}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-slate-100 focus:border-teal-500 outline-none transition-colors font-mono"
                />
              </div>

              <button 
                type="submit"
                className="w-full mt-2 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm rounded-lg shadow-lg shadow-teal-900/20 flex items-center justify-center gap-2 cursor-pointer transition-colors"
              >
                <Save className="w-4 h-4" />
                <span>Save Debtor Profile</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );

  // Quick fallback proxy to render modal
  function setIsOpenAddModal(open: boolean) {
    setIsQuickAddOpen(open);
  }
}

function PatientRegistrationForm({ onSaveSuccess }: { onSaveSuccess: () => void }) {
  const [formData, setFormData] = useState({
    patientId: 'PT-' + Math.floor(100000 + Math.random() * 900000),
    regDate: new Date().toISOString().split('T')[0],
    regType: 'New Patient',
    department: 'General Medicine',
    consultingDoctor: '',
    
    firstName: '', middleName: '', lastName: '', gender: 'Male', dob: '', age: '',
    maritalStatus: 'Single', bloodGroup: 'O+', nationality: 'Indian', religion: '',
    occupation: '', aadhaar: '', passport: '',
    
    mobile: '', altMobile: '', email: '', emergencyContactName: '',
    emergencyRelationship: '', emergencyContactNumber: '',

    permHouseNo: '', permStreet: '', permArea: '', permCity: '', permState: '', permCountry: 'India', permPin: '',
    sameAsPerm: false,
    currHouseNo: '', currStreet: '', currArea: '', currCity: '', currState: '', currCountry: 'India', currPin: '',

    hasInsurance: 'No', insuranceProvider: '', policyNumber: '', policyHolderName: '',
    policyExpiry: '', coverageAmount: '', corporateTieUp: '', tpa: '',

    medicalConditions: [] as string[],
    pastSurgeries: '', hospitalizationHistory: '', familyMedicalHistory: '', chronicIllness: '',
    drugAllergies: '', foodAllergies: '', otherAllergies: '',

    medications: [{ name: '', dosage: '', frequency: '', duration: '' }],

    smoking: 'Never', alcohol: 'Never', tobacco: 'No', physicalActivity: 'Moderate', diet: 'Vegetarian',

    reasonForVisit: '', symptoms: '', referredBy: '', referralDetails: '', priority: 'Normal',

    height: '', weight: '', bmi: '', bp: '', pulse: '', temp: '', spo2: '',

    consentPrivacy: false, consentTreatment: false, consentInsurance: false, consentCommunication: false, consentEmr: false,

    guarantorName: '', guarantorRel: '', guarantorContact: '', guarantorAddress: '', guarantorId: '',

    branch: 'Main Hospital', executive: 'Front Desk', counter: 'Counter 1', unit: 'Outpatient', 
    uhid: 'UHID-' + Math.floor(10000000 + Math.random() * 90000000), patientCategory: 'General',
    paymentCategory: 'Cash', registrationFee: '500', invoiceNo: 'INV-' + Math.floor(1000 + Math.random() * 9000),
    status: 'Active'
  });

  const handleMedChange = (index: number, field: string, value: string) => {
    const newMeds = [...formData.medications];
    newMeds[index] = { ...newMeds[index], [field]: value };
    setFormData({ ...formData, medications: newMeds });
  };

  const addMed = () => setFormData({ ...formData, medications: [...formData.medications, { name: '', dosage: '', frequency: '', duration: '' }] });
  
  const toggleCondition = (cond: string) => {
    setFormData(prev => ({
      ...prev,
      medicalConditions: prev.medicalConditions.includes(cond)
        ? prev.medicalConditions.filter(c => c !== cond)
        : [...prev.medicalConditions, cond]
    }));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.firstName.trim() || !formData.lastName.trim() || !formData.mobile.trim()) {
      alert("Please fill in required fields: Patient First Name, Last Name, and Mobile Number.");
      return;
    }

    const fullName = `${formData.firstName} ${formData.middleName ? formData.middleName + ' ' : ''}${formData.lastName}`;

    const newPatient = {
      name: fullName,
      phone: formData.mobile,
      gstin: formData.aadhaar ? `AADHAAR-${formData.aadhaar.slice(-4)}` : 'Unregistered',
      credit_limit: 50000,
      outstanding: parseFloat(formData.registrationFee) || 0.00,
      uhid: formData.uhid,
      patientCategory: formData.patientCategory,
      status: formData.status,
      // Metadata fields for deep inspections
      ...formData
    };

    // Save Customer Profile
    const existing = getStoreData(KEYS.CUSTOMERS) || [];
    updateStoreData(KEYS.CUSTOMERS, [newPatient, ...existing]);

    // Save corresponding Ledger accounts live!
    const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
    if (!existingAccounts.some((a: any) => a.ledger === newPatient.name)) {
      existingAccounts.push({
        ledger: newPatient.name,
        group: 'Sundry Debtors',
        balance: newPatient.outstanding,
        type: 'Dr',
        gstin: newPatient.gstin !== 'Unregistered' ? newPatient.gstin : ''
      });
      // Also credit the 'Registration Income' ledger or the general ledger equivalent
      const regInc = existingAccounts.find((a: any) => a.ledger === 'Consultation Revenue' || a.ledger === 'Sales Account');
      if (regInc) {
        regInc.balance = Number((regInc.balance + newPatient.outstanding).toFixed(2));
      }
      updateStoreData(KEYS.ACCOUNTS, existingAccounts);
    }

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    onSaveSuccess();
    
    // Smooth scroll back to top or toggle view
    window.scrollTo({ top: 0, behavior: 'smooth' });
    alert(`Success! Saved patient "${fullName}" with UHID "${formData.uhid}". Financial ledger balances have been automatically created and debited under Chart of Accounts.`);
  };

  const conditions = [
    'Diabetes', 'Hypertension', 'Asthma', 'Heart Disease', 'Kidney Disease', 
    'Liver Disease', 'Thyroid Disorder', 'Cancer', 'Epilepsy', 'Other'
  ];

  return (
    <form onSubmit={handleSubmit} className="h-full flex flex-col p-6 overflow-hidden">
      <div className="mb-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-[#0b0f19] border border-white/10 p-5 rounded-xl shadow-lg shrink-0">
        <div>
           <span className="text-[9px] text-rose-400 font-bold uppercase tracking-widest block font-mono">Workflow Live</span>
           <h2 className="text-xl font-bold font-mono tracking-tight text-white mb-1 flex items-center gap-2">
             <HeartPulse className="w-6 h-6 text-rose-500" /> Patient Registration Form (ERP)
           </h2>
        </div>
        <button 
          type="submit" 
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-sm shadow-xl shadow-indigo-600/20 transition-all flex items-center gap-2 cursor-pointer"
        >
          <Save className="w-4.5 h-4.5" /> Save Registration & sync Ledger
        </button>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 pb-20">
        
        {/* 1. Registration Details */}
        <Section title="1. Patient Registration Details">
          <Input label="Patient ID" value={formData.patientId} readOnly />
          <Input label="Registration Date" value={formData.regDate} readOnly />
          <Select label="Registration Type" value={formData.regType} onChange={(v: string) => setFormData({...formData, regType: v})} options={['New Patient', 'Returning Patient', 'Emergency Patient', 'Referral Patient']} />
          <Select label="Department" value={formData.department} onChange={(v: string) => setFormData({...formData, department: v})} options={['General Medicine', 'Pediatrics', 'Orthopedics', 'Cardiology', 'Gynecology', 'Dermatology', 'ENT', 'Ophthalmology', 'Other']} />
          <Input label="Consulting Doctor" value={formData.consultingDoctor} onChange={(v: string) => setFormData({...formData, consultingDoctor: v})} placeholder="Dr. Sameer" />
        </Section>

        {/* 2. Personal Info */}
        <Section title="2. Personal Information">
          <Input label="First Name *" value={formData.firstName} onChange={(v: string) => setFormData({...formData, firstName: v})} placeholder="e.g. Ramesh" />
          <Input label="Middle Name" value={formData.middleName} onChange={(v: string) => setFormData({...formData, middleName: v})} />
          <Input label="Last Name *" value={formData.lastName} onChange={(v: string) => setFormData({...formData, lastName: v})} placeholder="e.g. Kumar" />
          <Select label="Gender" value={formData.gender} onChange={(v: string) => setFormData({...formData, gender: v})} options={['Male', 'Female', 'Other']} />
          <Input label="Date of Birth" type="date" value={formData.dob} onChange={(v: string) => setFormData({...formData, dob: v})} />
          <Input label="Age" type="number" value={formData.age} onChange={(v: string) => setFormData({...formData, age: v})} />
          <Select label="Marital Status" value={formData.maritalStatus} onChange={(v: string) => setFormData({...formData, maritalStatus: v})} options={['Single', 'Married', 'Divorced', 'Widowed']} />
          <Select label="Blood Group" value={formData.bloodGroup} onChange={(v: string) => setFormData({...formData, bloodGroup: v})} options={['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']} />
          <Input label="Nationality" value={formData.nationality} onChange={(v: string) => setFormData({...formData, nationality: v})} />
          <Input label="Religion" value={formData.religion} onChange={(v: string) => setFormData({...formData, religion: v})} />
          <Input label="Occupation" value={formData.occupation} onChange={(v: string) => setFormData({...formData, occupation: v})} />
          <Input label="Aadhaar / National ID" value={formData.aadhaar} onChange={(v: string) => setFormData({...formData, aadhaar: v})} placeholder="12-digit UID" />
        </Section>

        {/* 3. Contact */}
        <Section title="3. Contact Information">
          <Input label="Mobile Number *" value={formData.mobile} onChange={(v: string) => setFormData({...formData, mobile: v})} placeholder="Enter 10 digit number" />
          <Input label="Alt Mobile Number" value={formData.altMobile} onChange={(v: string) => setFormData({...formData, altMobile: v})} />
          <Input label="Email Address" type="email" value={formData.email} onChange={(v: string) => setFormData({...formData, email: v})} />
          <Input label="Emergency Contact Person" value={formData.emergencyContactName} onChange={(v: string) => setFormData({...formData, emergencyContactName: v})} />
          <Input label="Relationship" value={formData.emergencyRelationship} onChange={(v: string) => setFormData({...formData, emergencyRelationship: v})} />
          <Input label="Emergency Number" value={formData.emergencyContactNumber} onChange={(v: string) => setFormData({...formData, emergencyContactNumber: v})} />
        </Section>

        {/* 4. Address */}
        <Section title="4. Permanent Address">
          <Input label="House No." value={formData.permHouseNo} onChange={(v: string) => setFormData({...formData, permHouseNo: v})} />
          <Input label="Street" value={formData.permStreet} onChange={(v: string) => setFormData({...formData, permStreet: v})} />
          <Input label="Area" value={formData.permArea} onChange={(v: string) => setFormData({...formData, permArea: v})} />
          <Input label="City" value={formData.permCity} onChange={(v: string) => setFormData({...formData, permCity: v})} />
          <Input label="State" value={formData.permState} onChange={(v: string) => setFormData({...formData, permState: v})} />
          <Input label="PIN Code" value={formData.permPin} onChange={(v: string) => setFormData({...formData, permPin: v})} />
        </Section>

        {/* 5. Insurance */}
        <Section title="5. Insurance Information">
          <Select label="Insurance Available?" value={formData.hasInsurance} onChange={(v: string) => setFormData({...formData, hasInsurance: v})} options={['No', 'Yes']} />
          {formData.hasInsurance === 'Yes' && (
            <>
              <Input label="Provider" value={formData.insuranceProvider} onChange={(v: string) => setFormData({...formData, insuranceProvider: v})} />
              <Input label="Policy Number" value={formData.policyNumber} onChange={(v: string) => setFormData({...formData, policyNumber: v})} />
              <Input label="Holder Name" value={formData.policyHolderName} onChange={(v: string) => setFormData({...formData, policyHolderName: v})} />
              <Input label="Expiry Date" type="date" value={formData.policyExpiry} onChange={(v: string) => setFormData({...formData, policyExpiry: v})} />
              <Input label="Coverage Amount" type="number" value={formData.coverageAmount} onChange={(v: string) => setFormData({...formData, coverageAmount: v})} />
              <Input label="Corporate Tie-up" value={formData.corporateTieUp} onChange={(v: string) => setFormData({...formData, corporateTieUp: v})} />
            </>
          )}
        </Section>

        {/* 6. Medical History */}
        <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">6. Medical History</h3>
          <div className="mb-4">
            <label className="block text-xs font-semibold text-slate-400 mb-2">Existing Medical Conditions</label>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
              {conditions.map(cond => (
                <label key={cond} className="flex items-center gap-2 text-xs text-white cursor-pointer hover:bg-white/5 p-1 rounded">
                  <input type="checkbox" checked={formData.medicalConditions.includes(cond)} onChange={() => toggleCondition(cond)} className="rounded border-white/10 bg-black cursor-pointer" />
                  {cond}
                </label>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Input label="Past Surgeries" value={formData.pastSurgeries} onChange={(v: string) => setFormData({...formData, pastSurgeries: v})} />
            <Input label="Hospitalization History" value={formData.hospitalizationHistory} onChange={(v: string) => setFormData({...formData, hospitalizationHistory: v})} />
            <Input label="Drug Allergies" value={formData.drugAllergies} onChange={(v: string) => setFormData({...formData, drugAllergies: v})} />
            <Input label="Food Allergies" value={formData.foodAllergies} onChange={(v: string) => setFormData({...formData, foodAllergies: v})} />
          </div>
        </div>

        {/* 7. Current Medication */}
        <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg">
          <div className="flex justify-between items-center border-b border-white/10 pb-2 mb-4">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider">7. Current Medication Details</h3>
            <button type="button" onClick={addMed} className="text-xs font-bold bg-white/15 hover:bg-white/25 text-white px-3 py-1 rounded cursor-pointer transition-colors">+ Add Medication Row</button>
          </div>
          <div className="space-y-2">
            {formData.medications.map((m, i) => (
              <div key={i} className="flex gap-2 items-center">
                <input placeholder="Medicine Name" value={m.name} onChange={e => handleMedChange(i, 'name', e.target.value)} className="flex-1 bg-black border border-white/10 rounded p-2 text-xs text-white outline-none focus:border-teal-500" />
                <input placeholder="Dosage" value={m.dosage} onChange={e => handleMedChange(i, 'dosage', e.target.value)} className="w-24 bg-black border border-white/10 rounded p-2 text-xs text-white outline-none focus:border-teal-500" />
                <input placeholder="Frequency" value={m.frequency} onChange={e => handleMedChange(i, 'frequency', e.target.value)} className="w-24 bg-black border border-white/10 rounded p-2 text-xs text-white outline-none focus:border-teal-500" />
                <input placeholder="Duration" value={m.duration} onChange={e => handleMedChange(i, 'duration', e.target.value)} className="w-24 bg-black border border-white/10 rounded p-2 text-xs text-white outline-none focus:border-teal-500" />
              </div>
            ))}
          </div>
        </div>

        {/* 8. Lifestyle */}
        <Section title="8. Lifestyle Information">
          <Select label="Smoking" value={formData.smoking} onChange={(v: string) => setFormData({...formData, smoking: v})} options={['Never', 'Former Smoker', 'Current Smoker']} />
          <Select label="Alcohol Consumption" value={formData.alcohol} onChange={(v: string) => setFormData({...formData, alcohol: v})} options={['Never', 'Occasionally', 'Regularly']} />
          <Select label="Tobacco Use" value={formData.tobacco} onChange={(v: string) => setFormData({...formData, tobacco: v})} options={['Yes', 'No']} />
          <Select label="Physical Activity" value={formData.physicalActivity} onChange={(v: string) => setFormData({...formData, physicalActivity: v})} options={['Sedentary', 'Moderate', 'Active']} />
          <Select label="Dietary Preference" value={formData.diet} onChange={(v: string) => setFormData({...formData, diet: v})} options={['Vegetarian', 'Non-Vegetarian', 'Vegan', 'Other']} />
        </Section>

        {/* 9. Visit Info */}
        <Section title="9. Visit Information">
          <Input label="Reason for Visit" value={formData.reasonForVisit} onChange={(v: string) => setFormData({...formData, reasonForVisit: v})} />
          <Input label="Symptoms" value={formData.symptoms} onChange={(v: string) => setFormData({...formData, symptoms: v})} />
          <Select label="Referred By" value={formData.referredBy} onChange={(v: string) => setFormData({...formData, referredBy: v})} options={['Doctor', 'Hospital', 'Friend/Family', 'Online', 'Walk-In']} />
          <Select label="Priority Level" value={formData.priority} onChange={(v: string) => setFormData({...formData, priority: v})} options={['Normal', 'Urgent', 'Emergency']} />
        </Section>

        {/* 10. Vitals */}
        <Section title="10. Vital Signs (Optional)">
          <Input label="Height (cm)" type="number" value={formData.height} onChange={(v: string) => setFormData({...formData, height: v})} />
          <Input label="Weight (kg)" type="number" value={formData.weight} onChange={(v: string) => setFormData({...formData, weight: v})} />
          <Input label="Blood Pressure" value={formData.bp} onChange={(v: string) => setFormData({...formData, bp: v})} placeholder="e.g. 120/80" />
          <Input label="Pulse Rate" type="number" value={formData.pulse} onChange={(v: string) => setFormData({...formData, pulse: v})} />
          <Input label="Temperature (°F/°C)" value={formData.temp} onChange={(v: string) => setFormData({...formData, temp: v})} />
          <Input label="SpO2 (%)" type="number" value={formData.spo2} onChange={(v: string) => setFormData({...formData, spo2: v})} />
        </Section>

        {/* 11. Consent */}
        <div className="bg-slate-900 border border-white/10 p-6 rounded-xl shadow-lg">
          <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">11. Consent & Legal Declarations</h3>
          <div className="space-y-3">
            <Checkbox label="I consent to the collection and processing of my personal and medical data." checked={formData.consentPrivacy} onChange={(v: boolean) => setFormData({...formData, consentPrivacy: v})} />
            <Checkbox label="I authorize medical examination and treatment." checked={formData.consentTreatment} onChange={(v: boolean) => setFormData({...formData, consentTreatment: v})} />
            <Checkbox label="I authorize verification of my insurance details." checked={formData.consentInsurance} onChange={(v: boolean) => setFormData({...formData, consentInsurance: v})} />
            <Checkbox label="I agree to receive SMS, Email, and WhatsApp notifications." checked={formData.consentCommunication} onChange={(v: boolean) => setFormData({...formData, consentCommunication: v})} />
            <Checkbox label="I agree to maintain my records electronically." checked={formData.consentEmr} onChange={(v: boolean) => setFormData({...formData, consentEmr: v})} />
          </div>
        </div>

        {/* 14. ERP Admin */}
        <Section title="14. ERP Administrative Section">
          <Input label="UHID" value={formData.uhid} readOnly />
          <Select label="Patient Category" value={formData.patientCategory} onChange={(v: string) => setFormData({...formData, patientCategory: v})} options={['General', 'Corporate', 'Insurance', 'Government Scheme', 'VIP']} />
          <Select label="Payment Category" value={formData.paymentCategory} onChange={(v: string) => setFormData({...formData, paymentCategory: v})} options={['Cash', 'Card', 'UPI', 'Insurance', 'Credit']} />
          <Input label="Registration & Consulting Fee (₹)" value={formData.registrationFee} onChange={(v: string) => setFormData({...formData, registrationFee: v})} />
          <Input label="Invoice Number" value={formData.invoiceNo} readOnly />
          <Select label="Status" value={formData.status} onChange={(v: string) => setFormData({...formData, status: v})} options={['Active', 'Pending Verification', 'Inactive']} />
        </Section>
        
        {/* Document Upload Simulation */}
        <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg flex flex-col items-center justify-center border-dashed">
             <Upload className="w-8 h-8 text-slate-500 mb-2" />
             <p className="text-white font-medium text-sm">Upload Intake Documents (13. Documents Upload)</p>
             <p className="text-xs text-slate-400">Drag & drop Aadhaar copy, Doctor prescriptions, or Medical policies</p>
        </div>

      </div>
    </form>
  );
}

// Helpers
const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg">
    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">{title}</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {children}
    </div>
  </div>
);

const Input = ({ label, value, onChange, type = "text", readOnly = false, placeholder = "" }: any) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</label>
    <input 
      type={type} 
      value={value} 
      onChange={e => onChange?.(e.target.value)} 
      readOnly={readOnly}
      placeholder={placeholder}
      className={`w-full border border-white/10 rounded p-2 text-xs text-white focus:border-indigo-500 outline-none ${readOnly ? 'bg-white/5 text-slate-400 cursor-not-allowed' : 'bg-black/50'}`}
    />
  </div>
);

const Select = ({ label, value, onChange, options }: any) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</label>
    <select 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full bg-black/50 border border-white/10 rounded p-2 text-xs text-white focus:border-indigo-500 outline-none"
    >
      {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

const Checkbox = ({ label, checked, onChange }: any) => (
  <label className="flex items-start gap-2 text-xs text-white cursor-pointer hover:bg-white/5 p-2 rounded border border-transparent hover:border-white/5 transition-colors">
    <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked)} className="rounded border-white/10 bg-black mt-0.5 cursor-pointer" />
    <span className="flex-1 leading-relaxed">{label}</span>
  </label>
);
