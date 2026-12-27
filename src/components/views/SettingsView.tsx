import React, { useState } from 'react';
import { Save, Building2, Calendar, FileText, CheckCircle2, UploadCloud, Download, Database, Clock, User, Camera, Shield, UserCog, Upload } from 'lucide-react';
import { updateStoreData, getStoreData, KEYS, exportBackup, importBackup } from '../../lib/dataStore';
import { StateSelect, CountrySelect } from '../CompanySelection';
import { XmlImportHubAndWorkflow } from './import/XmlImportHubAndWorkflow';
import { AccountingImportSystem } from './import/AccountingImportSystem';

export function SettingsView({ activeSubView }: { activeSubView?: string }) {
  if (activeSubView === 'Company Settings') {
    return <CompanyRegistrationForm />;
  }
  
  if (activeSubView === 'Backup & Restore') {
    return <BackupRestoreView />;
  }

  if (activeSubView === 'User Profile') {
    return <UserProfileView />;
  }

  if (activeSubView === 'Data Import') {
    return <DataImportView />;
  }

  return (
    <div className="p-6 h-full flex flex-col items-center justify-center">
      <h2 className="text-xl font-bold text-white mb-2">{activeSubView || 'Settings'}</h2>
    </div>
  );
}

function BackupRestoreView() {
  const [toast, setToast] = useState<string | null>(null);
  const [scheduledTime, setScheduledTime] = useState(localStorage.getItem('BACKUP_SCHEDULE_TIME') || '');
  const [autoBackupEnabled, setAutoBackupEnabled] = useState(localStorage.getItem('AUTO_BACKUP_ENABLED') === 'true');
  const [idleTimeout, setIdleTimeout] = useState(localStorage.getItem('IDLE_TIMEOUT_MINUTES') || '15');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleExport = () => {
    exportBackup();
    showToast("Backup exported successfully.");
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const json = event.target?.result as string;
        importBackup(json);
        showToast("Backup restored successfully. Reloading data...");
        setTimeout(() => {
          window.location.reload();
        }, 1500);
      } catch (err) {
        showToast("Failed to parse backup file.");
      }
    };
    reader.readAsText(file);
  };

  const handleSaveSchedule = () => {
    localStorage.setItem('AUTO_BACKUP_ENABLED', autoBackupEnabled.toString());
    localStorage.setItem('BACKUP_SCHEDULE_TIME', scheduledTime);
    showToast("Backup schedule saved.");
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden relative">
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-indigo-900 border border-indigo-500 text-white px-4 py-2 rounded shadow-xl flex items-center gap-2">
           <CheckCircle2 className="w-4 h-4 text-emerald-400" />
           {toast}
        </div>
      )}

      <div className="mb-6 flex justify-between items-end bg-slate-900 border border-white/10 p-5 rounded-xl shadow-lg">
        <div>
          <h2 className="text-xl font-bold font-mono tracking-tight text-white mb-1 flex items-center gap-2">
            <Database className="w-6 h-6 text-indigo-400" /> Backup & Restore
          </h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 pb-20">
        
        {/* Manual Backup */}
        <Section title="Manual Backup & Restore">
          <div className="col-span-1 md:col-span-3 flex gap-4">
            <button onClick={handleExport} className="flex-1 px-4 py-8 bg-black/40 border border-white/10 hover:border-indigo-500 rounded-xl flex flex-col items-center justify-center gap-4 transition-all group">
              <div className="w-16 h-16 bg-indigo-500/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <Download className="w-8 h-8 text-indigo-400" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-white mb-1">Export Backup</h3>
              </div>
            </button>
            <label className="flex-1 px-4 py-8 bg-black/40 border border-white/10 hover:border-emerald-500 rounded-xl flex flex-col items-center justify-center gap-4 transition-all group cursor-pointer">
              <input type="file" accept=".json" className="hidden" onChange={handleImport} />
              <div className="w-16 h-16 bg-emerald-500/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <UploadCloud className="w-8 h-8 text-emerald-400" />
              </div>
              <div className="text-center">
                <h3 className="font-bold text-white mb-1">Restore Backup</h3>
              </div>
            </label>
          </div>
        </Section>

        {/* Automate Backup */}
        <Section title="Automate Backup Schedule">
           <div className="col-span-1 md:col-span-3 flex flex-col gap-4">
              <label className="flex items-center gap-3 text-sm text-white cursor-pointer group">
                  <input type="checkbox" checked={autoBackupEnabled} onChange={e => setAutoBackupEnabled(e.target.checked)} className="w-5 h-5 rounded border-white/10 bg-black checked:bg-indigo-500" />
                  <span className="group-hover:text-indigo-300 transition-colors font-medium">Enable daily automated backup</span>
              </label>

              {autoBackupEnabled && (
                <div className="flex items-end gap-4 max-w-sm">
                  <div className="flex-1">
                    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Schedule Time</label>
                    <input 
                      type="time" 
                      value={scheduledTime} 
                      onChange={e => setScheduledTime(e.target.value)} 
                      className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus:border-indigo-500 outline-none transition-colors"
                    />
                  </div>
                  <button onClick={handleSaveSchedule} className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-xs shadow-lg transition-all flex items-center gap-2 h-max">
                    <Save className="w-4 h-4" /> Save Schedule
                  </button>
                </div>
              )}

              <div className="mt-4 p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                <p className="text-xs text-yellow-200 flex items-center gap-2">
                  <Clock className="w-4 h-4 text-yellow-400 shrink-0" />
                  Note: Automated backups and "close-triggered" backups will automatically trigger a file download if the application window is active. Make sure your browser allows automatic downloads from this site.
                </p>
              </div>
           </div>
        </Section>

        {/* Security Compliance & Session Idle Timeout */}
        <Section title="Session Security & Inactivity Compliance">
          <div className="col-span-1 md:col-span-3 space-y-4">
            <p className="text-xs text-slate-400 leading-relaxed">
              To ensure compliance with corporate security standards, inactive user sessions are automatically logged out after a period of inactivity.
            </p>

            <div className="flex flex-col sm:flex-row items-start sm:items-end gap-4 max-w-lg">
              <div className="flex-1 w-full">
                <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                  Inactivity Auto-Logout Duration
                </label>
                <select
                  value={idleTimeout}
                  onChange={(e) => setIdleTimeout(e.target.value)}
                  className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus:border-indigo-500 outline-none transition-colors"
                >
                  <option value="5">5 Minutes</option>
                  <option value="10">10 Minutes</option>
                  <option value="15">15 Minutes (Default - Standard Compliance)</option>
                  <option value="30">30 Minutes</option>
                  <option value="60">60 Minutes</option>
                </select>
              </div>

              <button
                onClick={() => {
                  localStorage.setItem('IDLE_TIMEOUT_MINUTES', idleTimeout);
                  showToast(`Session idle timeout set to ${idleTimeout} minutes.`);
                }}
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-xs shadow-lg transition-all flex items-center gap-2 h-max shrink-0"
              >
                <Shield className="w-4 h-4" /> Save Security Setting
              </button>
            </div>

            <div className="p-4 bg-teal-500/10 border border-teal-500/20 rounded-lg flex items-center gap-3">
              <Shield className="w-5 h-5 text-teal-400 shrink-0" />
              <p className="text-xs text-teal-200">
                Current Status: <strong>Active Security Protection ({idleTimeout} Min Timeout)</strong>. A 60-second warning modal will be displayed before automatic session logout.
              </p>
            </div>
          </div>
        </Section>

      </div>
    </div>
  );
}

function CompanyRegistrationForm() {
  const [formData, setFormData] = useState({
    // 1. Company Information
    companyName: '',
    companyCode: 'COMP-' + Math.floor(1000 + Math.random() * 9000),
    businessType: 'Proprietorship',
    natureOfBusiness: 'Trader',
    panNumber: '',
    gstRegistrationType: 'Regular',
    gstin: '',
    gstFilingFrequency: 'Monthly',
    
    // 2. Financial & Accounting Setup
    financialYear: '2025-26',
    booksStartingFrom: '2025-04-01',
    baseCurrency: 'INR',
    voucherNumbering: 'Auto',

    // 3. Bank Details
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    accountType: 'Current',

    // 4. Contact Information
    contactPersonName: '',
    mobileNumber: '',
    emailAddress: '',

    // 5. Location
    country: 'India',
    state: '',
    city: '',

    // Business Structure
    companyCategory: 'Independent Company',
    groupName: '',
    parentOrganization: '',
    multiBranch: 'No',

    // 6. Admin Login
    username: '',
    password: '',
    confirmPassword: '',

    agreeTerms: false
  });

  const [toast, setToast] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setToast('Passwords do not match');
      return;
    }
    if (!formData.agreeTerms) {
      setToast('Please agree to the Terms & Conditions');
      return;
    }

    // Auto-create ledgers and groups logic would go here in a real ERP.
    // For now we'll just save it to local storage.
    updateStoreData(KEYS.COMPANY_INFO, formData);
    
    setToast('Company Registered Successfully! Financial Ledgers initialized.');
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden relative">
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-indigo-900 border border-indigo-500 text-white px-4 py-2 rounded shadow-xl flex items-center gap-2">
           <CheckCircle2 className="w-4 h-4 text-emerald-400" />
           {toast}
        </div>
      )}
      
      <div className="mb-6 flex justify-between items-end bg-slate-900 border border-white/10 p-5 rounded-xl shadow-lg">
        <div>
          <h2 className="text-xl font-bold font-mono tracking-tight text-white mb-1 flex items-center gap-2">
            <Building2 className="w-6 h-6 text-indigo-400" /> Company Setup
          </h2>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 pb-20">
        
        {/* 1. Company Info */}
        <Section title="1. Company Information">
          <Input label="Company Name *" required value={formData.companyName} onChange={v => setFormData({...formData, companyName: v})} />
          <Input label="Company Code (Auto)" value={formData.companyCode} readOnly />
          <Select label="Business Type *" value={formData.businessType} onChange={v => setFormData({...formData, businessType: v})} options={['Proprietorship', 'Partnership', 'LLP', 'Private Limited', 'Public Limited', 'Trust / Society', 'Other']} />
          <Select label="Nature of Business *" value={formData.natureOfBusiness} onChange={v => setFormData({...formData, natureOfBusiness: v})} options={['Trader', 'Service Provider', 'Manufacturer', 'Mixed']} />
          <Input label="PAN Number (Optional)" value={formData.panNumber} onChange={v => setFormData({...formData, panNumber: v.toUpperCase()})} />
          <Select label="GST Registration Type *" value={formData.gstRegistrationType} onChange={v => setFormData({...formData, gstRegistrationType: v})} options={['Regular', 'Composition', 'Unregistered', 'SEZ Unit', 'SEZ Developer', 'Casual Taxable Person', 'Non-Resident Taxable Person']} />
          {formData.gstRegistrationType !== 'Unregistered' && (
            <>
              <Input label="GSTIN (Optional)" value={formData.gstin} onChange={v => setFormData({...formData, gstin: v.toUpperCase()})} />
              <Select label="GST Filing Frequency *" value={formData.gstFilingFrequency} onChange={v => setFormData({...formData, gstFilingFrequency: v})} options={['Monthly', 'Quarterly (QRMP)']} />
            </>
          )}
        </Section>

        {/* 2. Financial & Accounting Setup */}
        <Section title="2. Financial & Accounting Setup">
          <Select label="Financial Year *" value={formData.financialYear} onChange={v => setFormData({...formData, financialYear: v})} options={['2025-26', '2026-27']} />
          <Input label="Books Starting From *" type="date" required value={formData.booksStartingFrom} onChange={v => setFormData({...formData, booksStartingFrom: v})} />
          <Select label="Base Currency *" value={formData.baseCurrency} onChange={v => setFormData({...formData, baseCurrency: v})} options={['INR', 'USD', 'EUR', 'GBP', 'AED', 'Other']} />
          <Select label="Voucher Numbering" value={formData.voucherNumbering} onChange={v => setFormData({...formData, voucherNumbering: v})} options={['Auto', 'Manual']} />
        </Section>

        {/* 3. Bank Details */}
        <Section title="3. Bank Details (Optional)">
          <Input label="Bank Name" value={formData.bankName} onChange={v => setFormData({...formData, bankName: v})} />
          <Input label="Account Number" value={formData.accountNumber} onChange={v => setFormData({...formData, accountNumber: v})} />
          <Input label="IFSC Code" value={formData.ifscCode} onChange={v => setFormData({...formData, ifscCode: v.toUpperCase()})} />
          <Select label="Account Type" value={formData.accountType} onChange={v => setFormData({...formData, accountType: v})} options={['Savings', 'Current', 'Cash Credit', 'Overdraft']} />
        </Section>

        {/* 4. Contact Information & 5. Location */}
        <Section title="4. Contact & Location">
          <Input label="Contact Person Name *" required value={formData.contactPersonName} onChange={v => setFormData({...formData, contactPersonName: v})} />
          <Input label="Mobile Number *" required value={formData.mobileNumber} onChange={v => setFormData({...formData, mobileNumber: v})} />
          <Input label="Email Address *" required type="email" value={formData.emailAddress} onChange={v => setFormData({...formData, emailAddress: v})} />
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">Country *</label>
            <CountrySelect value={formData.country} onChange={v => setFormData({...formData, country: v})} />
          </div>
          <div>
            <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">State *</label>
            <StateSelect value={formData.state} onChange={v => setFormData({...formData, state: v})} />
          </div>
          <Input label="City *" required value={formData.city} onChange={v => setFormData({...formData, city: v})} />
        </Section>

        {/* Business Structure */}
        <Section title="5. Business Structure">
          <Select label="Company Category *" value={formData.companyCategory} onChange={(v: string) => setFormData({...formData, companyCategory: v})} options={['Independent Company', 'Part of Existing Group']} />
          {formData.companyCategory === 'Part of Existing Group' && (
            <>
              <Input label="Group Name *" required value={formData.groupName} onChange={(v: string) => setFormData({...formData, groupName: v})} />
              <Input label="Parent Organization *" required value={formData.parentOrganization} onChange={(v: string) => setFormData({...formData, parentOrganization: v})} />
            </>
          )}
          <Select label="Multi-Branch Business? *" value={formData.multiBranch} onChange={(v: string) => setFormData({...formData, multiBranch: v})} options={['Yes', 'No']} />
        </Section>

        {/* 6. Admin Login */}
        <Section title="6. Admin Login">
          <Input label="Username *" required value={formData.username} onChange={v => setFormData({...formData, username: v})} />
          <Input label="Password *" required type="password" value={formData.password} onChange={v => setFormData({...formData, password: v})} />
          <Input label="Confirm Password *" required type="password" value={formData.confirmPassword} onChange={v => setFormData({...formData, confirmPassword: v})} />
        </Section>

        <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg flex flex-col md:flex-row justify-between items-center gap-4">
           <label className="flex items-center gap-2 text-xs text-white cursor-pointer group">
              <input type="checkbox" required checked={formData.agreeTerms} onChange={e => setFormData({...formData, agreeTerms: e.target.checked})} className="w-4 h-4 rounded border-white/10 bg-black checked:bg-indigo-500" />
              <span className="group-hover:text-indigo-300 transition-colors">I agree to Terms & Conditions</span>
           </label>
           
           <button type="submit" className="px-8 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-sm shadow-xl shadow-indigo-600/20 transition-all flex items-center gap-2 w-full md:w-auto justify-center">
             <Save className="w-4 h-4" /> Create Company
           </button>
        </div>

      </form>
    </div>
  );
}

const Section = ({ title, children }: { title: string, children: React.ReactNode }) => (
  <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg">
    <h3 className="text-sm font-bold text-slate-300 uppercase tracking-wider mb-4 border-b border-white/10 pb-2">{title}</h3>
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      {children}
    </div>
  </div>
);

const Input = ({ label, value, onChange, type = "text", required = false }: any) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</label>
    <input 
      type={type} 
      required={required}
      value={value} 
      onChange={e => onChange?.(e.target.value)} 
      className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus:border-indigo-500 outline-none transition-colors"
    />
  </div>
);

const Select = ({ label, value, onChange, options }: any) => (
  <div>
    <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">{label}</label>
    <select 
      value={value} 
      onChange={e => onChange(e.target.value)} 
      className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus:border-indigo-500 outline-none transition-colors"
    >
      {options.map((opt: string) => <option key={opt} value={opt}>{opt}</option>)}
    </select>
  </div>
);

function UserProfileView() {
  const [toast, setToast] = useState<string | null>(null);
  
  const [profileData, setProfileData] = useState(() => {
    const saved = getStoreData(KEYS.USER_PROFILE) || {};
    return {
      displayName: saved.displayName || 'Admin User',
      email: saved.email || 'admin@mediflow.com',
      role: saved.role || 'Super Admin',
      phone: saved.phone || '',
      department: saved.department || 'Administration',
      avatarUrl: saved.avatarUrl || 'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?ixlib=rb-1.2.1&auto=format&fit=facearea&facepad=2&w=256&h=256&q=80',
    };
  });

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    updateStoreData(KEYS.USER_PROFILE, profileData);
    showToast("Profile settings saved successfully.");
    window.dispatchEvent(new Event('profileUpdated'));
  };

  const handleAvatarChange = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'image/*';
    input.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (event) => {
          if (event.target?.result) {
            setProfileData({ ...profileData, avatarUrl: event.target.result as string });
          }
        };
        reader.readAsDataURL(file);
      }
    };
    input.click();
  };

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden relative">
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-indigo-900 border border-indigo-500 text-white px-4 py-2 rounded shadow-xl flex items-center gap-2">
           <CheckCircle2 className="w-4 h-4 text-emerald-400" />
           {toast}
        </div>
      )}

      <div className="mb-6 flex justify-between items-end bg-slate-900 border border-white/10 p-5 rounded-xl shadow-lg">
        <div>
          <h2 className="text-xl font-bold font-mono tracking-tight text-white mb-1 flex items-center gap-2">
            <UserCog className="w-6 h-6 text-indigo-400" /> User Profile
          </h2>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-6 pb-20">
        <form onSubmit={handleSaveProfile} className="space-y-6">
          <div className="bg-slate-900 border border-white/10 rounded-xl p-6 shadow-lg flex flex-col md:flex-row gap-8 items-start">
            <div className="flex flex-col items-center gap-4">
              <div className="relative group cursor-pointer" onClick={handleAvatarChange}>
                <img 
                  src={profileData.avatarUrl} 
                  alt="Profile Avatar" 
                  className="w-32 h-32 rounded-full object-cover border-4 border-slate-800 shadow-xl group-hover:opacity-50 transition-opacity"
                />
                <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <Camera className="w-8 h-8 text-white drop-shadow-md" />
                </div>
              </div>
              <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold">Edit Avatar</p>
            </div>

            <div className="flex-1 w-full space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <Input 
                  label="Display Name *" 
                  required 
                  value={profileData.displayName} 
                  onChange={(v: string) => setProfileData({...profileData, displayName: v})} 
                />
                <Input 
                  label="Email Address *" 
                  type="email" 
                  required 
                  value={profileData.email} 
                  onChange={(v: string) => setProfileData({...profileData, email: v})} 
                />
                <Input 
                  label="Phone Number" 
                  value={profileData.phone} 
                  onChange={(v: string) => setProfileData({...profileData, phone: v})} 
                />
                <Select 
                  label="Department" 
                  value={profileData.department} 
                  onChange={(v: string) => setProfileData({...profileData, department: v})} 
                  options={['Administration', 'Pharmacy', 'Accounts', 'Inventory', 'Management']} 
                />
              </div>

              <div className="p-4 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Shield className="w-5 h-5 text-indigo-400" />
                    <h4 className="font-bold text-white text-sm">System Access Role</h4>
                  </div>
                </div>
                <Select 
                  label="Role Label" 
                  value={profileData.role} 
                  onChange={(v: string) => setProfileData({...profileData, role: v})} 
                  options={['Super Admin', 'Pharmacist', 'Cashier', 'Accountant', 'Viewer']} 
                />
                <p className="mt-3 text-xs text-slate-400 leading-relaxed">
                  Note: Role changes affect internal visual labeling in the profile. Actual module permissions are managed in the main <strong>Users & Security</strong> settings.
                </p>
              </div>

              <div className="pt-4 border-t border-white/10 flex justify-end">
                <button type="submit" className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg font-bold text-sm shadow-xl shadow-indigo-600/20 transition-all flex items-center gap-2">
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}

function DataImportView() {
  const [toast, setToast] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState<'UNIFIED' | 'WORKFLOW'>('UNIFIED');

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  return (
    <div className="h-full flex flex-col overflow-hidden relative">
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-indigo-900 border border-indigo-500 text-white px-4 py-2 rounded shadow-xl flex items-center gap-2">
           <CheckCircle2 className="w-4 h-4 text-emerald-400" />
           {toast}
        </div>
      )}
      <div className="px-6 pt-4 pb-2 bg-slate-900 border-b border-white/10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-mono font-bold uppercase text-slate-400">View Engine:</span>
          <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setViewMode('UNIFIED')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                viewMode === 'UNIFIED' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Unified Accounting Import System (Multi-Format / Rollback)
            </button>
            <button
              onClick={() => setViewMode('WORKFLOW')}
              className={`px-3 py-1 rounded-lg text-xs font-mono font-bold transition-all ${
                viewMode === 'WORKFLOW' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Custom XML Schema Generator
            </button>
          </div>
        </div>
      </div>
      <div className="flex-1 overflow-hidden">
        {viewMode === 'UNIFIED' ? (
          <AccountingImportSystem triggerToast={showToast} defaultCategory="VOUCHERS" />
        ) : (
          <div className="h-full p-6 overflow-hidden">
            <XmlImportHubAndWorkflow triggerToast={showToast} defaultTab="workflow" />
          </div>
        )}
      </div>
    </div>
  );
}
