import React, { useState, useEffect, useRef, useMemo } from 'react';
import * as XLSX from 'xlsx';
import { 
  FolderTree, 
  Plus, 
  Edit, 
  Trash2, 
  Search, 
  Save, 
  FolderOpen, 
  SlidersHorizontal, 
  CheckCircle, 
  CheckCircle2,
  Layers, 
  Sparkles,
  UserPlus2,
  ListOrdered,
  FileSpreadsheet,
  UploadCloud,
  Download,
  Tag,
  BookOpen,
  Info,
  Check,
  X,
  Percent,
  Filter,
  Building2,
  Landmark,
  ShieldCheck,
  AlertCircle,
  ArrowRight,
  Clock,
  CreditCard,
  Wallet,
  Phone,
  Mail,
  MapPin,
  RotateCcw,
  FileText,
  ChevronDown,
  Hash,
  ExternalLink,
  Copy,
  Receipt,
  Users,
  Compass,
  ArrowUpRight
} from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';

// Tally Prime Standard Ledger Groups
const TALLY_GROUPS = {
  "Assets": [
    "Bank Accounts",
    "Cash-in-hand",
    "Sundry Debtors",
    "Current Assets",
    "Fixed Assets",
    "Stock-in-hand"
  ],
  "Liabilities": [
    "Capital Account",
    "Loans (Liability)",
    "Sundry Creditors",
    "Current Liabilities",
    "Duties & Taxes",
    "Provisions"
  ],
  "Income": [
    "Sales Accounts",
    "Direct Incomes",
    "Indirect Incomes"
  ],
  "Expenses": [
    "Purchase Accounts",
    "Direct Expenses",
    "Indirect Expenses"
  ]
};

const ALL_GROUP_LIST = Object.values(TALLY_GROUPS).flat();

const STATES_LIST = [
  "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chhattisgarh", "Goa", "Gujarat",
  "Haryana", "Himachal Pradesh", "Jharkhand", "Karnataka", "Kerala", "Madhya Pradesh",
  "Maharashtra", "Manipur", "Meghalaya", "Mizoram", "Nagaland", "Odisha", "Punjab",
  "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal", "Delhi"
];

const STATE_GST_MAP: Record<string, string> = {
  '01': 'Jammu & Kashmir',
  '02': 'Himachal Pradesh',
  '03': 'Punjab',
  '04': 'Chandigarh',
  '05': 'Uttarakhand',
  '06': 'Haryana',
  '07': 'Delhi',
  '08': 'Rajasthan',
  '09': 'Uttar Pradesh',
  '10': 'Bihar',
  '11': 'Sikkim',
  '12': 'Arunachal Pradesh',
  '13': 'Nagaland',
  '14': 'Manipur',
  '15': 'Mizoram',
  '16': 'Tripura',
  '17': 'Meghalaya',
  '18': 'Assam',
  '19': 'West Bengal',
  '20': 'Jharkhand',
  '21': 'Odisha',
  '22': 'Chhattisgarh',
  '23': 'Madhya Pradesh',
  '24': 'Gujarat',
  '27': 'Maharashtra',
  '29': 'Karnataka',
  '30': 'Goa',
  '32': 'Kerala',
  '33': 'Tamil Nadu',
  '36': 'Telangana',
  '37': 'Andhra Pradesh'
};

const NATURE_PRESETS = [
  {
    id: 'Customer (Debtor)',
    label: 'Customer / Debtor',
    icon: Users,
    group: 'Sundry Debtors',
    type: 'Dr',
    desc: 'Receivable from parties for medicine & retail health sales',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  {
    id: 'Vendor (Creditor)',
    label: 'Vendor / Creditor',
    icon: Building2,
    group: 'Sundry Creditors',
    type: 'Cr',
    desc: 'Payable to pharma suppliers, distributors & stockists',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30'
  },
  {
    id: 'Bank Account',
    label: 'Bank Account',
    icon: Landmark,
    group: 'Bank Accounts',
    type: 'Dr',
    desc: 'Current/Savings accounts for deposits, RTGS & cheques',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  },
  {
    id: 'Cash in Hand',
    label: 'Cash in Hand',
    icon: Wallet,
    group: 'Cash-in-hand',
    type: 'Dr',
    desc: 'Counter cash, cash drawer & petty cash floats',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
  },
  {
    id: 'Operating Expense',
    label: 'Operating Expense',
    icon: CreditCard,
    group: 'Indirect Expenses',
    type: 'Dr',
    desc: 'Rent, electricity, software licenses & clinic overheads',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30'
  },
  {
    id: 'Direct Expense',
    label: 'Direct Expense',
    icon: Tag,
    group: 'Direct Expenses',
    type: 'Dr',
    desc: 'Freight, cold-storage, transport & dispensing supplies',
    badgeClass: 'bg-orange-500/15 text-orange-300 border-orange-500/30'
  },
  {
    id: 'Sales Revenue',
    label: 'Sales Revenue',
    icon: Sparkles,
    group: 'Sales Accounts',
    type: 'Cr',
    desc: 'Income from pharmacy dispensing, retail & institutions',
    badgeClass: 'bg-teal-500/15 text-teal-300 border-teal-500/30'
  },
  {
    id: 'Duties & Taxes',
    label: 'Duties & Taxes',
    icon: Percent,
    group: 'Duties & Taxes',
    type: 'Cr',
    desc: 'Statutory GST liabilities, CGST, SGST & IGST accounts',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30'
  }
];

export function MasterView({ activeSubView: parentActiveSubView }: { activeSubView?: string }) {
  const [activeTab, setActiveTab] = useState(parentActiveSubView || 'Ledger Creation');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    if (parentActiveSubView) {
      setActiveTab(parentActiveSubView);
    }
  }, [parentActiveSubView]);

  const loadAccounts = () => {
    setAccounts(getStoreData(KEYS.ACCOUNTS) || []);
  };

  useEffect(() => {
    loadAccounts();
    window.addEventListener('storage', loadAccounts);
    window.addEventListener('mediflow-data-update', loadAccounts);
    return () => {
      window.removeEventListener('storage', loadAccounts);
      window.removeEventListener('mediflow-data-update', loadAccounts);
    };
  }, []);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3500);
  };

  // Keyboard navigation hotkeys for master tabs
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.altKey && e.key === '1') {
        e.preventDefault();
        setActiveTab('Ledger Creation');
      } else if (e.altKey && e.key === '2') {
        e.preventDefault();
        setActiveTab('Ledger Alteration');
      } else if (e.altKey && e.key === '3') {
        e.preventDefault();
        setActiveTab('Chart of Accounts');
      } else if (e.altKey && e.key === '4') {
        e.preventDefault();
        setActiveTab('Multiple Ledger Creation');
      } else if (e.altKey && e.key === '5') {
        e.preventDefault();
        setActiveTab('HSN/SAC Master');
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="h-full flex flex-col p-4 sm:p-6 overflow-hidden relative select-none">
      {/* Toast Overlay */}
      {toast && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 z-50 bg-teal-950/95 border border-teal-500/60 text-teal-200 font-semibold px-5 py-3 rounded-xl shadow-2xl flex items-center gap-2.5 text-sm backdrop-blur-xl animate-in fade-in slide-in-from-top-4">
          <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {/* Redesigned Header Command Panel */}
      <div className="mb-4 bg-[#0a1222]/90 border border-white/10 p-4 sm:p-5 rounded-2xl shadow-xl shrink-0 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 backdrop-blur-md">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl bg-teal-500/15 border border-teal-500/30 flex items-center justify-center text-teal-300 shadow-sm">
            <FolderTree className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
              Central Accounting Masters
            </h2>
          </div>
        </div>

        {/* Tab selection */}
        <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-xl p-1 shrink-0 overflow-x-auto max-w-full">
          {[
            { id: 'Ledger Creation', label: 'Create Ledger', shortcut: 'Alt+1', icon: Plus },
            { id: 'Ledger Alteration', label: 'Alter Ledger', shortcut: 'Alt+2', icon: Edit },
            { id: 'Chart of Accounts', label: 'Chart of Accounts', shortcut: 'Alt+3', icon: Layers },
            { id: 'Multiple Ledger Creation', label: 'Multi Ledger Create', shortcut: 'Alt+4', icon: ListOrdered },
            { id: 'HSN/SAC Master', label: 'HSN/SAC Master', shortcut: 'Alt+5', icon: Search }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
                activeTab === tab.id 
                  ? 'bg-teal-500/20 border border-teal-500/40 text-teal-300 shadow-sm' 
                  : 'text-slate-400 hover:text-white hover:bg-white/5 border border-transparent'
              }`}
            >
              <tab.icon className={`w-3.5 h-3.5 ${activeTab === tab.id ? 'text-teal-400' : 'text-slate-500'}`} />
              <span>{tab.label}</span>
              <span className={`text-[9px] font-mono px-1 py-0.2 rounded border ${
                activeTab === tab.id ? 'bg-teal-500/20 border-teal-500/30 text-teal-300' : 'bg-white/5 border-white/10 text-slate-500'
              }`}>
                {tab.shortcut}
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Main Workspace Frame */}
      <div className="flex-1 min-h-0 bg-[#060b14] border border-white/10 rounded-2xl flex flex-col shadow-2xl overflow-hidden">
        {activeTab === 'Ledger Creation' && (
          <LedgerCreatorSection 
            accounts={accounts}
            onCreated={() => { loadAccounts(); triggerToast("Ledger master created successfully!"); }}
            onNavigateTab={tab => setActiveTab(tab)}
          />
        )}
        {activeTab === 'Ledger Alteration' && (
          <LedgerAlterationSection accounts={accounts} onUpdated={() => { loadAccounts(); triggerToast("Ledger information updated!"); }} onDeleted={() => { loadAccounts(); triggerToast("Ledger deleted successfully."); }} />
        )}
        {activeTab === 'Chart of Accounts' && (
          <ChartOfAccountsSection accounts={accounts} />
        )}
        {activeTab === 'Multiple Ledger Creation' && (
          <MultipleLedgerSection onSaved={() => { loadAccounts(); triggerToast("Batch ledgers saved successfully!"); }} />
        )}
        {activeTab === 'HSN/SAC Master' && (
          <HsnSacMasterSection triggerToast={triggerToast} />
        )}
      </div>
    </div>
  );
}

// 1. REDESIGNED LEDGER CREATION SECTION
function LedgerCreatorSection({ 
  onCreated,
  onNavigateTab,
  accounts = []
}: { 
  onCreated: () => void;
  onNavigateTab?: (tab: string) => void;
  accounts?: any[];
}) {
  const [formData, setFormData] = useState({
    code: '',
    ledger: '',
    alias: '',
    group: 'Sundry Debtors',
    balance: 0,
    type: 'Dr',
    
    // Bank specific fields (if group is Bank Accounts)
    bankName: '',
    accountNumber: '',
    ifscCode: '',
    branch: '',

    // Credit terms (if Debtors/Creditors)
    creditLimit: '',
    creditPeriodDays: '',

    // Mailing details
    address: '',
    state: 'Maharashtra',
    pin: '',
    mobile: '',
    email: '',

    // Tax Details
    panNumber: '',
    registrationType: 'Regular',
    gstin: ''
  });

  const [activeNaturePreset, setActiveNaturePreset] = useState<string>('Customer (Debtor)');
  const [duplicateWarning, setDuplicateWarning] = useState<string | null>(null);

  // Auto-generate next code
  useEffect(() => {
    if (!formData.code) {
      const existing = getStoreData(KEYS.ACCOUNTS) || accounts || [];
      const nextNum = existing.length + 1;
      setFormData(prev => ({
        ...prev,
        code: `LED-${String(nextNum).padStart(6, '0')}`
      }));
    }
  }, [accounts]);

  // Duplicate name check in real time
  useEffect(() => {
    if (!formData.ledger.trim()) {
      setDuplicateWarning(null);
      return;
    }
    const existing = getStoreData(KEYS.ACCOUNTS) || accounts || [];
    const found = existing.some((a: any) => a.ledger && a.ledger.trim().toLowerCase() === formData.ledger.trim().toLowerCase());
    if (found) {
      setDuplicateWarning(`"${formData.ledger.trim()}" already exists in core Chart of Accounts.`);
    } else {
      setDuplicateWarning(null);
    }
  }, [formData.ledger, accounts]);

  // Fast nature preset applicator
  const handleApplyPreset = (preset: typeof NATURE_PRESETS[0]) => {
    setActiveNaturePreset(preset.id);
    setFormData(prev => ({
      ...prev,
      group: preset.group,
      type: preset.type
    }));
  };

  // Smart GSTIN input handler: auto extracts PAN and State
  const handleGstinChange = (raw: string) => {
    const val = raw.toUpperCase().slice(0, 15);
    let updatedPan = formData.panNumber;
    let updatedState = formData.state;

    // First 2 digits -> State code
    if (val.length >= 2) {
      const stCode = val.slice(0, 2);
      if (STATE_GST_MAP[stCode]) {
        updatedState = STATE_GST_MAP[stCode];
      }
    }

    // Digits 3 to 12 -> 10-digit PAN
    if (val.length >= 12) {
      const panPart = val.slice(2, 12);
      if (/^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(panPart)) {
        updatedPan = panPart;
      }
    }

    setFormData(prev => ({
      ...prev,
      gstin: val,
      panNumber: updatedPan,
      state: updatedState
    }));
  };

  // Auto generate alias from name initials
  const handleGenerateAlias = () => {
    if (!formData.ledger.trim()) return;
    const parts = formData.ledger.trim().split(/\s+/);
    if (parts.length === 1) {
      setFormData(prev => ({ ...prev, alias: parts[0].slice(0, 4).toUpperCase() }));
    } else {
      const gen = parts.map(p => p[0]).join('').toUpperCase().slice(0, 5);
      setFormData(prev => ({ ...prev, alias: gen }));
    }
  };

  // Keyboard shortcut listener for F2 / Ctrl+S (Save) and Esc (Reset)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey && e.key.toLowerCase() === 's') || e.key === 'F2') {
        e.preventDefault();
        saveRecord();
      } else if (e.key === 'Escape') {
        e.preventDefault();
        handleReset();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [formData]);

  const handleReset = () => {
    const existing = getStoreData(KEYS.ACCOUNTS) || accounts || [];
    setFormData({
      code: `LED-${String(existing.length + 1).padStart(6, '0')}`,
      ledger: '',
      alias: '',
      group: 'Sundry Debtors',
      balance: 0,
      type: 'Dr',
      bankName: '',
      accountNumber: '',
      ifscCode: '',
      branch: '',
      creditLimit: '',
      creditPeriodDays: '',
      address: '',
      state: 'Maharashtra',
      pin: '',
      mobile: '',
      email: '',
      panNumber: '',
      registrationType: 'Regular',
      gstin: ''
    });
    setActiveNaturePreset('Customer (Debtor)');
  };

  const saveRecord = () => {
    if (!formData.ledger.trim()) {
      alert("Please specify a valid Ledger Name.");
      return;
    }

    const existing = getStoreData(KEYS.ACCOUNTS) || [];
    const index = existing.findIndex((a: any) => a.ledger && a.ledger.toLowerCase() === formData.ledger.trim().toLowerCase());
    
    if (index >= 0) {
      alert(`A ledger named "${formData.ledger.trim()}" already exists in core system tables.`);
      return;
    }

    const newRecord = {
      ...formData,
      ledger: formData.ledger.trim(),
      code: formData.code.trim() || `LED-${String(existing.length + 1).padStart(6, '0')}`,
      balance: Number(formData.balance) || 0
    };

    updateStoreData(KEYS.ACCOUNTS, [...existing, newRecord]);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    handleReset();
    onCreated();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    saveRecord();
  };

  // Hierarchy derivation
  const getGroupCategory = (groupName: string) => {
    for (const [cat, grps] of Object.entries(TALLY_GROUPS)) {
      if (grps.includes(groupName)) return cat;
    }
    return 'Assets';
  };

  const groupCategory = useMemo(() => getGroupCategory(formData.group), [formData.group]);

  const isBankGroup = formData.group === 'Bank Accounts';
  const isDebtorOrCreditor = formData.group === 'Sundry Debtors' || formData.group === 'Sundry Creditors';

  return (
    <form onSubmit={handleSubmit} className="flex-1 flex flex-col justify-between overflow-hidden">
      {/* Top Nature Presets Strip */}
      <div className="bg-[#0b1328]/80 border-b border-white/10 px-5 py-3 shrink-0 flex items-center justify-between gap-3 overflow-x-auto custom-scrollbar">
        <div className="flex items-center gap-2 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-teal-400 flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Fast Presets:
          </span>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto">
          {NATURE_PRESETS.map(preset => {
            const isSelected = formData.group === preset.group;
            const Icon = preset.icon;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => handleApplyPreset(preset)}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? `${preset.badgeClass} ring-1 ring-teal-400/30 font-bold shadow-sm`
                    : 'bg-black/30 border-white/10 text-slate-400 hover:text-white hover:bg-white/5'
                }`}
                title={preset.desc}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main 2-Column Responsive Workspace */}
      <div className="flex-1 overflow-y-auto p-5 space-y-5 custom-scrollbar">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          {/* ============================================================== */}
          {/* LEFT: 3 DIRECTORY CARDS (8 COLS)                               */}
          {/* ============================================================== */}
          <div className="xl:col-span-8 space-y-5">
            {/* Card 1: Accounting Directory */}
            <div className="bg-[#0a1222]/90 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-teal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Accounting Directory & Classification
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-500/10 text-teal-300 border border-teal-500/30">
                  Category: {groupCategory}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Ledger Code */}
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Ledger ID / Code</span>
                    <span className="text-[10px] text-teal-400 font-mono font-normal">Auto-Assigned</span>
                  </label>
                  <div className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-black/40 px-3 py-2">
                    <Hash className="w-3.5 h-3.5 text-slate-500" />
                    <input 
                      type="text"
                      value={formData.code}
                      onChange={e => setFormData({ ...formData, code: e.target.value })}
                      placeholder="LED-000125"
                      className="w-full bg-transparent text-xs font-mono font-bold text-teal-300 outline-none"
                    />
                  </div>
                </div>

                {/* Ledger Name */}
                <div className="md:col-span-8">
                  <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Ledger Name *</span>
                    {duplicateWarning ? (
                      <span className="text-[10px] text-rose-400 font-bold flex items-center gap-1">
                        <AlertCircle className="w-3 h-3" /> Duplicate Name
                      </span>
                    ) : (
                      <span className="text-[10px] text-slate-500 font-normal">Required</span>
                    )}
                  </label>
                  <input 
                    type="text"
                    required
                    value={formData.ledger}
                    onChange={e => setFormData({ ...formData, ledger: e.target.value })}
                    placeholder="e.g. Apex Health Clinic Pvt Ltd"
                    className={`w-full rounded-xl px-3.5 py-2 text-xs font-semibold text-white outline-none transition-all ${
                      duplicateWarning
                        ? 'bg-rose-950/20 border border-rose-500/60 focus:border-rose-400'
                        : 'bg-black/40 border border-white/15 focus:border-teal-500'
                    }`}
                  />
                  {duplicateWarning && (
                    <p className="text-[10px] text-rose-400 mt-1 font-mono">{duplicateWarning}</p>
                  )}
                </div>

                {/* Alias / Short Code */}
                <div className="md:col-span-4">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Alias / Short Code</span>
                    <button
                      type="button"
                      onClick={handleGenerateAlias}
                      className="text-[10px] text-teal-400 hover:underline cursor-pointer"
                    >
                      Generate
                    </button>
                  </label>
                  <input 
                    type="text"
                    value={formData.alias}
                    onChange={e => setFormData({ ...formData, alias: e.target.value })}
                    placeholder="e.g. AHC"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs text-white uppercase font-mono outline-none focus:border-teal-500"
                  />
                </div>

                {/* Under Group (Parent) */}
                <div className="md:col-span-8">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Under Group (Parent) *</span>
                    <span className="text-[10px] text-slate-500 font-mono">Tally Prime Standard Hierarchy</span>
                  </label>
                  <select 
                    value={formData.group}
                    onChange={e => {
                      const newGrp = e.target.value;
                      const cat = getGroupCategory(newGrp);
                      const defaultType = (cat === 'Assets' || cat === 'Expenses') ? 'Dr' : 'Cr';
                      setFormData({ ...formData, group: newGrp, type: defaultType });
                    }}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-teal-500 cursor-pointer"
                  >
                    {Object.entries(TALLY_GROUPS).map(([category, grps]) => (
                      <optgroup key={category} label={`── ${category.toUpperCase()} ──`} className="bg-slate-900 text-teal-300 text-xs font-bold">
                        {grps.map(g => (
                          <option key={g} value={g} className="bg-slate-950 text-white text-xs font-normal">
                            {g}
                          </option>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>

                {/* Opening Balance (₹) and Dr/Cr */}
                <div className="md:col-span-8">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Opening Balance (₹)</span>
                    <span className="text-[10px] font-mono text-slate-400">
                      {formData.balance > 0 ? `₹${Number(formData.balance).toLocaleString('en-IN', { minimumFractionDigits: 2 })} ${formData.type}` : 'Zero Opening'}
                    </span>
                  </label>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <span className="absolute left-3 top-2 text-xs font-mono font-bold text-slate-500">₹</span>
                      <input 
                        type="number"
                        min="0"
                        step="0.01"
                        value={formData.balance || ''}
                        onChange={e => setFormData({ ...formData, balance: parseFloat(e.target.value) || 0 })}
                        placeholder="0.00"
                        className="w-full rounded-xl border border-white/15 bg-black/40 pl-7 pr-3 py-2 text-xs font-mono font-bold text-white outline-none focus:border-teal-500"
                      />
                    </div>

                    <div className="flex rounded-xl border border-white/15 overflow-hidden p-0.5 bg-black/40">
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'Dr' })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          formData.type === 'Dr'
                            ? 'bg-[#2b141e] text-rose-300 border border-rose-800/40 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Dr (Debit)
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, type: 'Cr' })}
                        className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer ${
                          formData.type === 'Cr'
                            ? 'bg-[#0c2a2e] text-teal-300 border border-teal-700/50 shadow-sm'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Cr (Credit)
                      </button>
                    </div>
                  </div>
                </div>

                {/* Balance Note */}
                <div className="md:col-span-4 flex items-end">
                  <div className="w-full p-2.5 rounded-xl border border-white/5 bg-white/[0.02] text-[11px] text-slate-400 leading-tight">
                    <span className="text-slate-300 font-bold block mb-0.5">Balance Classification:</span>
                    {formData.type === 'Dr' ? 'Debtor / Asset balance carried into opening book.' : 'Creditor / Liability balance carried into opening book.'}
                  </div>
                </div>
              </div>

              {/* Dynamic Bank Subsection */}
              {isBankGroup && (
                <div className="mt-4 pt-4 border-t border-white/10 space-y-3 bg-sky-950/20 p-4 rounded-xl border border-sky-500/20 animate-in fade-in">
                  <div className="flex items-center gap-2 text-xs font-bold text-sky-300">
                    <Landmark className="w-4 h-4" /> Banking Master Parameters
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Bank Name</label>
                      <input 
                        type="text"
                        value={formData.bankName}
                        onChange={e => setFormData({ ...formData, bankName: e.target.value })}
                        placeholder="e.g. Bank of Baroda"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Account Number</label>
                      <input 
                        type="text"
                        value={formData.accountNumber}
                        onChange={e => setFormData({ ...formData, accountNumber: e.target.value })}
                        placeholder="e.g. 05880200001234"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">IFSC Code</label>
                      <input 
                        type="text"
                        value={formData.ifscCode}
                        onChange={e => setFormData({ ...formData, ifscCode: e.target.value.toUpperCase() })}
                        placeholder="BARB0ANDHER"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono uppercase outline-none focus:border-sky-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Branch Name</label>
                      <input 
                        type="text"
                        value={formData.branch}
                        onChange={e => setFormData({ ...formData, branch: e.target.value })}
                        placeholder="e.g. Andheri East"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white outline-none focus:border-sky-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Dynamic Credit Terms Subsection */}
              {isDebtorOrCreditor && (
                <div className="mt-4 pt-4 border-t border-white/10 space-y-3 bg-teal-950/20 p-4 rounded-xl border border-teal-500/20 animate-in fade-in">
                  <div className="flex items-center gap-2 text-xs font-bold text-teal-300">
                    <CreditCard className="w-4 h-4" /> Credit Control & Payment Terms
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Credit Limit (₹)</label>
                      <input 
                        type="number"
                        value={formData.creditLimit}
                        onChange={e => setFormData({ ...formData, creditLimit: e.target.value })}
                        placeholder="e.g. 500000"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-teal-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">Default Credit Period (Days)</label>
                      <input 
                        type="number"
                        value={formData.creditPeriodDays}
                        onChange={e => setFormData({ ...formData, creditPeriodDays: e.target.value })}
                        placeholder="e.g. 30"
                        className="w-full bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white font-mono outline-none focus:border-teal-400"
                      />
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Card 2: Mailing & Communication Details */}
            <div className="bg-[#0a1222]/90 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Mailing & Communication Details
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Postal & Dispatch Address</span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* Full Address */}
                <div className="md:col-span-12">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5">
                    Street Address / Premises
                  </label>
                  <textarea 
                    rows={2}
                    value={formData.address}
                    onChange={e => setFormData({ ...formData, address: e.target.value })}
                    placeholder="Shop No. 4, Medical Enclave, S.V. Road..."
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-teal-500 resize-none transition-colors"
                  />
                </div>

                {/* State */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5">
                    State & GST Jurisdiction
                  </label>
                  <select 
                    value={formData.state}
                    onChange={e => setFormData({ ...formData, state: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3 py-2 text-xs font-semibold text-white outline-none focus:border-teal-500 cursor-pointer"
                  >
                    {STATES_LIST.map(st => (
                      <option key={st} value={st} className="bg-slate-950 text-white">
                        {st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* PIN Code */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5">
                    PIN / Postal Code
                  </label>
                  <input 
                    type="text"
                    maxLength={6}
                    value={formData.pin}
                    onChange={e => setFormData({ ...formData, pin: e.target.value.replace(/\D/g, '') })}
                    placeholder="e.g. 400058"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-mono text-white outline-none focus:border-teal-500"
                  />
                </div>

                {/* Phone / Mobile */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center gap-1.5">
                    <Phone className="w-3 h-3 text-slate-500" />
                    <span>Contact Phone / Mobile</span>
                  </label>
                  <input 
                    type="text"
                    value={formData.mobile}
                    onChange={e => setFormData({ ...formData, mobile: e.target.value })}
                    placeholder="+91 98201 44552"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-mono text-white outline-none focus:border-teal-500"
                  />
                </div>

                {/* Email Address */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center gap-1.5">
                    <Mail className="w-3 h-3 text-slate-500" />
                    <span>Email Address</span>
                  </label>
                  <input 
                    type="email"
                    value={formData.email}
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="accounts@apexhealth.in"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs text-white outline-none focus:border-teal-500"
                  />
                </div>
              </div>
            </div>

            {/* Card 3: Statutory & GST Compliance */}
            <div className="bg-[#0a1222]/90 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-amber-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Statutory & GST Compliance
                  </h3>
                </div>
                <span className="text-[11px] font-mono text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded">
                  GSTIN & PAN Engine
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                {/* GST Registration Type */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5">
                    GST Registration Type
                  </label>
                  <select 
                    value={formData.registrationType}
                    onChange={e => setFormData({ ...formData, registrationType: e.target.value })}
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-semibold text-white outline-none focus:border-teal-500 cursor-pointer"
                  >
                    <option value="Regular">Regular (Taxable)</option>
                    <option value="Composition">Composition Scheme</option>
                    <option value="Unregistered">Unregistered</option>
                    <option value="Consumer">Consumer / Retail Patient</option>
                    <option value="Overseas">Overseas / SEZ Entity</option>
                  </select>
                </div>

                {/* Income Tax PAN Number */}
                <div className="md:col-span-6">
                  <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                    <span>Income Tax PAN Number</span>
                    {formData.panNumber && formData.panNumber.length === 10 && (
                      <span className="text-[10px] text-emerald-400 font-mono flex items-center gap-1 font-bold">
                        <Check className="w-3 h-3" /> Valid 10-char PAN
                      </span>
                    )}
                  </label>
                  <input 
                    type="text"
                    maxLength={10}
                    value={formData.panNumber}
                    onChange={e => setFormData({ ...formData, panNumber: e.target.value.toUpperCase().slice(0, 10) })}
                    placeholder="ABCDE1234F"
                    className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-mono font-bold text-white uppercase outline-none focus:border-teal-500"
                  />
                </div>

                {/* GSTIN / Unique Tax ID */}
                {formData.registrationType !== 'Unregistered' && formData.registrationType !== 'Consumer' && (
                  <div className="md:col-span-12">
                    <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-tight mb-1.5 flex items-center justify-between">
                      <span>GSTIN / Unique Tax Identification Number *</span>
                      <span className="text-[10px] text-teal-400 font-mono">
                        Auto-extracts PAN & Syncs State
                      </span>
                    </label>
                    <div className="flex items-center gap-2">
                      <input 
                        type="text"
                        maxLength={15}
                        value={formData.gstin}
                        onChange={e => handleGstinChange(e.target.value)}
                        placeholder="27ABCDE1234F1Z1"
                        className="w-full rounded-xl border border-white/15 bg-black/40 px-3.5 py-2 text-xs font-mono font-bold text-white uppercase outline-none focus:border-teal-500"
                      />
                      {formData.gstin.length === 15 && (
                        <div className="px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 text-xs font-mono font-bold shrink-0 flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> 15-Digit GSTIN
                        </div>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-1 font-mono">
                      Format: 2 State digits + 10 PAN chars + 1 Entity + Z + 1 Checksum digit.
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* ============================================================== */}
          {/* RIGHT: LIVE INSPECTOR & PREVIEW PANEL (4 COLS)                 */}
          {/* ============================================================== */}
          <div className="xl:col-span-4 space-y-5">
            {/* Live Ledger Profile Card */}
            <div className="bg-[#0a1222]/90 border border-white/10 rounded-2xl p-5 space-y-4 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-3">
                <div className="flex items-center gap-2">
                  <Layers className="w-4 h-4 text-teal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                    Live Master Card Preview
                  </h3>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  Ready
                </span>
              </div>

              {/* Master Card Visual Box */}
              <div className="rounded-xl border border-white/10 bg-gradient-to-b from-white/[0.04] to-transparent p-4 space-y-3">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-[10px] font-mono text-teal-300 font-bold">
                      {formData.code || 'LED-000125'}
                    </div>
                    <div className="text-sm font-bold text-white leading-tight mt-0.5">
                      {formData.ledger || 'Untitled Ledger Account'}
                    </div>
                    {formData.alias && (
                      <div className="text-[10px] font-mono text-slate-400 mt-0.5">
                        Alias: <span className="text-slate-200">{formData.alias}</span>
                      </div>
                    )}
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-white/5 border border-white/10 text-slate-300">
                    {formData.group}
                  </span>
                </div>

                {/* Big Opening Balance */}
                <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                  <span className="text-[11px] text-slate-400 font-medium">Opening Balance:</span>
                  <div className="font-mono text-sm font-bold flex items-center gap-1.5">
                    <span className="text-white">
                      ₹{Number(formData.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </span>
                    <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                      formData.type === 'Dr'
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                        : 'bg-teal-500/20 text-teal-300 border border-teal-500/30'
                    }`}>
                      {formData.type}
                    </span>
                  </div>
                </div>

                {/* Accounting Path */}
                <div className="p-2 rounded-lg bg-black/40 border border-white/5 text-[10px] font-mono text-slate-400 space-y-1">
                  <div className="text-slate-500 font-bold uppercase tracking-wider">Hierarchy Path:</div>
                  <div className="text-teal-300 truncate">
                    {groupCategory} &gt; {formData.group} &gt; {formData.ledger || 'New Account'}
                  </div>
                </div>

                {/* Statutory Badges */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-400">GSTIN:</span>
                    <span className="text-slate-200 font-bold">{formData.gstin || 'Not Registered'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-400">PAN:</span>
                    <span className="text-slate-200 font-bold">{formData.panNumber || 'Not Specified'}</span>
                  </div>
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span className="text-slate-400">State:</span>
                    <span className="text-slate-200 font-bold">{formData.state}</span>
                  </div>
                </div>
              </div>

              {/* Master Readiness Checklist */}
              <div className="space-y-2 pt-2">
                <div className="text-[11px] font-bold text-slate-300 uppercase tracking-tight">
                  Readiness Verification:
                </div>
                <div className="space-y-1 text-xs">
                  <div className="flex items-center gap-2">
                    {formData.ledger.trim() ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-600" />
                    )}
                    <span className={formData.ledger.trim() ? 'text-slate-200' : 'text-slate-500'}>
                      Ledger Name provided
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {!duplicateWarning && formData.ledger.trim() ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-600" />
                    )}
                    <span className={!duplicateWarning && formData.ledger.trim() ? 'text-slate-200' : 'text-slate-500'}>
                      Unique in Chart of Accounts
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {formData.group ? (
                      <CheckCircle2 className="w-3.5 h-3.5 text-teal-400" />
                    ) : (
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-600" />
                    )}
                    <span className={formData.group ? 'text-slate-200' : 'text-slate-500'}>
                      Parent Account Group assigned
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* Recent Ledgers Quick Directory */}
            <div className="bg-[#0a1222]/90 border border-white/10 rounded-2xl p-5 space-y-3 shadow-xl">
              <div className="flex items-center justify-between border-b border-white/10 pb-2.5">
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-slate-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-300">
                    Recent Master Ledgers
                  </h3>
                </div>
                {onNavigateTab && (
                  <button
                    type="button"
                    onClick={() => onNavigateTab('Ledger Alteration')}
                    className="text-[10px] text-teal-400 hover:underline cursor-pointer flex items-center gap-1 font-semibold"
                  >
                    View All <ArrowUpRight className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="space-y-1.5 divide-y divide-white/5 max-h-52 overflow-y-auto custom-scrollbar">
                {(accounts.slice(-4).reverse()).map((acc: any, i: number) => (
                  <div key={acc.ledger || i} className="pt-1.5 first:pt-0 flex items-center justify-between text-xs">
                    <div className="min-w-0 pr-2">
                      <div className="font-semibold text-white truncate text-xs">{acc.ledger}</div>
                      <div className="text-[10px] text-slate-400 font-mono truncate">{acc.group}</div>
                    </div>
                    <div className="text-right font-mono text-xs font-bold text-teal-300 shrink-0">
                      ₹{Number(acc.balance || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })} {acc.type || 'Dr'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Command Bar */}
      <div className="bg-[#0a1222] border-t border-white/10 px-6 py-3.5 shrink-0 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-teal-400 animate-pulse" />
            <span className="text-xs font-medium text-slate-300">
              {formData.ledger.trim() 
                ? duplicateWarning 
                  ? 'Resolve duplicate name before saving.' 
                  : 'Ready to write to database master tables.'
                : 'Enter Ledger Name to save.'
              }
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <button 
            type="button" 
            onClick={handleReset}
            className="px-4 py-2 text-slate-400 hover:text-white text-xs font-bold transition-all cursor-pointer rounded-xl hover:bg-white/5 border border-transparent"
          >
            Reset Fields (Esc)
          </button>

          <button 
            type="submit" 
            disabled={!formData.ledger.trim() || !!duplicateWarning}
            className={`px-6 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider flex items-center gap-2 transition-all cursor-pointer shadow-lg ${
              !formData.ledger.trim() || !!duplicateWarning
                ? 'bg-slate-800 text-slate-500 border border-white/5 cursor-not-allowed'
                : 'bg-teal-500 hover:bg-teal-400 text-black shadow-teal-500/20 active:scale-95'
            }`}
          >
            <Save className="w-4 h-4" /> Save Master Record (F2)
          </button>
        </div>
      </div>
    </form>
  );
}

// 2. LEDGER ALTERATION
function LedgerAlterationSection({ 
  accounts, 
  onUpdated, 
  onDeleted 
}: { 
  accounts: any[], 
  onUpdated: () => void, 
  onDeleted: () => void 
}) {
  const [selectedLedger, setSelectedLedger] = useState<any | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Alteration edit form state
  const [formData, setFormData] = useState<any>(null);

  const filtered = accounts.filter(a => 
    a.ledger.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (a.group && a.group.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  const startAlteration = (ledger: any) => {
    setSelectedLedger(ledger);
    setFormData({
      ledger: ledger.ledger,
      alias: ledger.alias || '',
      group: ledger.group || 'Sundry Debtors',
      balance: ledger.balance || 0,
      type: ledger.type || 'Dr',
      address: ledger.address || '',
      state: ledger.state || 'Maharashtra',
      pin: ledger.pin || '',
      mobile: ledger.mobile || '',
      email: ledger.email || '',
      panNumber: ledger.panNumber || '',
      registrationType: ledger.registrationType || 'Regular',
      gstin: ledger.gstin || ''
    });
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.ledger.trim()) return;

    const existing = getStoreData(KEYS.ACCOUNTS) || [];
    const index = existing.findIndex((a: any) => a.ledger === selectedLedger.ledger);
    
    if (index >= 0) {
      existing[index] = {
        ...existing[index],
        ...formData,
        ledger: formData.ledger.trim(),
        balance: Number(formData.balance) || 0
      };
      updateStoreData(KEYS.ACCOUNTS, existing);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
      setSelectedLedger(null);
      setFormData(null);
      onUpdated();
    }
  };

  const handleDelete = () => {
    const isProtected = ['Cash Account'].includes(selectedLedger.ledger);
    if (isProtected) {
      alert("This is a core system ledger account required by reporting modules and cannot be removed.");
      return;
    }

    if (window.confirm(`Are you sure you want to permanently delete Ledger Master: "${selectedLedger.ledger}"? This cannot be undone.`)) {
      const existing = getStoreData(KEYS.ACCOUNTS) || [];
      const filteredAccs = existing.filter((a: any) => a.ledger !== selectedLedger.ledger);
      updateStoreData(KEYS.ACCOUNTS, filteredAccs);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
      setSelectedLedger(null);
      setFormData(null);
      onDeleted();
    }
  };

  if (selectedLedger && formData) {
    return (
      <form onSubmit={handleUpdate} className="flex-1 overflow-y-auto p-6 flex flex-col justify-between">
        <div className="space-y-6">
          <div className="flex justify-between items-center pb-3 border-b border-white/5">
            <h3 className="text-sm font-bold text-slate-300 uppercase tracking-widest flex items-center gap-2">
              <Edit className="w-4 h-4 text-teal-400" /> Alter Ledger: {selectedLedger.ledger}
            </h3>
            <button 
              type="button" 
              onClick={() => { setSelectedLedger(null); setFormData(null); }}
              className="text-xs text-slate-400 hover:text-white transition-colors"
            >
              ← Back to List
            </button>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Direct fields */}
            <div className="bg-slate-900 border border-white/10 p-5 rounded-xl space-y-4">
              <h4 className="text-[11px] font-bold text-teal-400 uppercase tracking-wider">Accounting Information</h4>
              
              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Ledger Name *</label>
                <input 
                  type="text" 
                  required 
                  value={formData.ledger} 
                  onChange={e => setFormData({...formData, ledger: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Alias / Code</label>
                <input 
                  type="text"
                  value={formData.alias} 
                  onChange={e => setFormData({...formData, alias: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Under Group *</label>
                <select 
                  value={formData.group} 
                  onChange={e => setFormData({...formData, group: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none"
                >
                  {Object.entries(TALLY_GROUPS).map(([category, grps]) => (
                    <optgroup key={category} label={category}>
                      {grps.map(g => (
                        <option key={g} value={g}>{g}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>

              <div className="flex gap-3">
                <div className="flex-1">
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Opening Bal (₹)</label>
                  <input 
                    type="number" 
                    value={formData.balance || ''} 
                    onChange={e => setFormData({...formData, balance: Number(e.target.value)})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white font-mono outline-none"
                  />
                </div>
                <div className="w-24">
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Dr/Cr</label>
                  <select 
                    value={formData.type} 
                    onChange={e => setFormData({...formData, type: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none"
                  >
                    <option value="Dr">Dr</option>
                    <option value="Cr">Cr</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Mailing */}
            <div className="bg-slate-900 border border-white/10 p-5 rounded-xl space-y-4">
              <h4 className="text-[11px] font-bold text-indigo-400 uppercase tracking-wider">Mailing Details</h4>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">Address</label>
                <textarea 
                  value={formData.address} 
                  onChange={e => setFormData({...formData, address: e.target.value})}
                  rows={2}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none resize-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">State</label>
                  <select 
                    value={formData.state} 
                    onChange={e => setFormData({...formData, state: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded p-2 text-xs text-white outline-none"
                  >
                    {STATES_LIST.map(st => (
                      <option key={st} value={st} className="bg-slate-900 text-white">{st}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">PIN Code</label>
                  <input 
                    type="text"
                    maxLength={6}
                    value={formData.pin} 
                    onChange={e => setFormData({...formData, pin: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-xs text-white font-mono outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Mobile</label>
                  <input 
                    type="text"
                    value={formData.mobile} 
                    onChange={e => setFormData({...formData, mobile: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">Email</label>
                  <input 
                    type="email"
                    value={formData.email} 
                    onChange={e => setFormData({...formData, email: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-xs text-white outline-none"
                  />
                </div>
              </div>
            </div>

            {/* Statutory */}
            <div className="bg-slate-900 border border-white/10 p-5 rounded-xl space-y-4">
              <h4 className="text-[11px] font-bold text-amber-500 uppercase tracking-wider">Statutory / PAN / GST</h4>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">PAN Number</label>
                <input 
                  type="text"
                  maxLength={10}
                  value={formData.panNumber} 
                  onChange={e => setFormData({...formData, panNumber: e.target.value.toUpperCase()})}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white uppercase font-mono outline-none"
                />
              </div>

              <div>
                <label className="block text-xs text-slate-400 font-semibold mb-1">GST Registration Type</label>
                <select 
                  value={formData.registrationType} 
                  onChange={e => setFormData({...formData, registrationType: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white outline-none"
                >
                  <option value="Regular">Regular</option>
                  <option value="Composition">Composition</option>
                  <option value="Unregistered">Unregistered</option>
                  <option value="Consumer">Consumer</option>
                </select>
              </div>

              {formData.registrationType !== 'Unregistered' && formData.registrationType !== 'Consumer' && (
                <div>
                  <label className="block text-xs text-slate-400 font-semibold mb-1">GSTIN/UIN</label>
                  <input 
                    type="text"
                    maxLength={15}
                    value={formData.gstin} 
                    onChange={e => setFormData({...formData, gstin: e.target.value.toUpperCase()})}
                    className="w-full bg-black/60 border border-white/10 focus:border-teal-500 rounded px-3 py-2 text-sm text-white uppercase font-mono outline-none"
                  />
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="flex justify-between items-center pt-6 border-t border-white/15">
          <button 
            type="button" 
            onClick={handleDelete}
            className="flex items-center gap-1.5 px-4 py-2 bg-rose-500/10 border border-rose-500/20 text-rose-400 hover:bg-rose-500 hover:text-white rounded-lg text-xs font-bold transition-all"
          >
            <Trash2 className="w-4 h-4" /> Delete Master Ledger
          </button>

          <div className="flex gap-2">
            <button 
              type="button" 
              onClick={() => { setSelectedLedger(null); setFormData(null); }}
              className="px-4 py-2 text-slate-400 hover:text-white text-xs font-bold transition-colors"
            >
              Cancel
            </button>
            <button 
              type="submit" 
              className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold uppercase rounded-lg shadow transition-colors"
            >
              Update Ledger
            </button>
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
      <div className="p-4 border-b border-white/10 flex flex-col md:flex-row justify-between items-center bg-slate-900 border-t border-t-white/5 gap-3 shrink-0">
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search master accounts by name or group..." 
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-black border border-white/10 rounded-lg text-xs text-white focus:border-teal-500 outline-none"
          />
        </div>
        <p className="text-xs text-slate-400">Total Ledgers Registered: <strong className="text-teal-400">{filtered.length}</strong></p>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {filtered.length === 0 ? (
          <div className="p-12 text-center text-slate-500 font-medium">
             No ledger accounts match your keyword search.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((acc, idx) => (
              <div 
                key={idx} 
                onClick={() => startAlteration(acc)}
                className="bg-slate-900 hover:bg-slate-800 border border-white/10 hover:border-teal-500/40 p-4 rounded-xl cursor-pointer transition-all duration-150 flex flex-col justify-between group shadow"
              >
                <div>
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-sm text-slate-200 group-hover:text-teal-400 transition-colors truncate pr-2" title={acc.ledger}>{acc.ledger}</h4>
                    <span className="bg-white/10 px-2 py-0.5 rounded text-[9px] font-mono text-slate-400 uppercase tracking-wider shrink-0">{acc.group || 'Ledger'}</span>
                  </div>
                  {acc.alias && <p className="text-xs text-slate-500">Short: {acc.alias}</p>}
                </div>

                <div className="mt-4 pt-3 border-t border-white/5 flex justify-between items-center">
                  <span className="text-xs text-slate-400">Opening Bal:</span>
                  <div className="flex items-center gap-1.5 font-mono text-xs">
                     <span className="text-slate-200 font-bold">₹{(acc.balance || 0).toLocaleString()}</span>
                     <span className={`px-1 rounded text-[10px] font-black ${acc.type === 'Dr' ? 'bg-rose-500/10 text-rose-400' : 'bg-emerald-500/10 text-emerald-400'}`}>{acc.type}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// 3. CHART OF ACCOUNTS (Hierarchy view)
function ChartOfAccountsSection({ accounts }: { accounts: any[] }) {
  const [expandedCats, setExpandedCats] = useState<Record<string, boolean>>({
    "Assets": true,
    "Liabilities": true,
    "Income": true,
    "Expenses": true
  });

  const toggleCategory = (cat: string) => {
    setExpandedCats(prev => ({ ...prev, [cat]: !prev[cat] }));
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 overflow-y-auto p-6 scrollbar-thin">
      <div className="max-w-4xl mx-auto w-full space-y-6 pb-12">
        <div className="flex justify-between items-center border-b border-white/10 pb-4">
          <div>
            <h3 className="text-md font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <FolderOpen className="w-5 h-5 text-amber-500" /> Tally Prime Accounting Hierarchy
            </h3>
          </div>
          <div className="flex gap-2">
            <button 
              onClick={() => setExpandedCats({ "Assets": true, "Liabilities": true, "Income": true, "Expenses": true })} 
              className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] uppercase font-bold text-slate-300 transition-colors"
            >
              Expand All
            </button>
            <button 
              onClick={() => setExpandedCats({ "Assets": false, "Liabilities": false, "Income": false, "Expenses": false })} 
              className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-[10px] uppercase font-bold text-slate-300 transition-colors"
            >
              Collapse All
            </button>
          </div>
        </div>

        <div className="space-y-4">
          {Object.entries(TALLY_GROUPS).map(([category, groups]) => {
            const isExpanded = expandedCats[category];
            // Compute Category total balance (for mock aesthetic)
            return (
              <div key={category} className="bg-slate-900 border border-white/10 rounded-xl overflow-hidden shadow-md">
                <button
                  onClick={() => toggleCategory(category)}
                  className="w-full text-left p-4 bg-slate-900/80 hover:bg-slate-800/80 flex items-center justify-between border-b border-white/5 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <span className={`w-3 h-3 rounded-full ${
                      category === 'Assets' ? 'bg-teal-500' :
                      category === 'Liabilities' ? 'bg-indigo-500' :
                      category === 'Income' ? 'bg-emerald-500' : 'bg-rose-500'
                    }`} />
                    <span className="font-bold text-xs uppercase tracking-widest text-slate-200">{category}</span>
                  </div>
                  <span className="text-[10px] font-bold text-slate-500 uppercase">
                    {isExpanded ? 'Hide Groups' : 'Show Groups'}
                  </span>
                </button>

                {isExpanded && (
                  <div className="p-4 space-y-4 bg-black/10">
                    {groups.map(groupName => {
                      const groupLedgers = accounts.filter(a => a.group === groupName);
                      return (
                        <div key={groupName} className="border-l border-white/10 pl-4 py-1 ml-2">
                          <div className="flex justify-between items-center mb-1">
                            <span className="text-xs font-bold text-slate-300 uppercase tracking-wide">{groupName}</span>
                            <span className="text-[10px] text-slate-500">({groupLedgers.length} ledger{groupLedgers.length !== 1 ? 's' : ''})</span>
                          </div>
                          
                          {groupLedgers.length === 0 ? (
                            <div className="text-[10px] text-slate-600 italic py-1 pl-3">No active ledgers mapped under this group.</div>
                          ) : (
                            <div className="space-y-1.5 mt-1.5 pl-3">
                              {groupLedgers.map((acc, keyIdx) => (
                                <div key={keyIdx} className="flex justify-between items-center text-xs py-1 hover:bg-white/5 rounded px-2 transition-colors">
                                  <div className="flex items-center gap-2">
                                    <span className="w-1.5 h-1.5 rounded-full bg-slate-600" />
                                    <span className="text-slate-400 font-medium">{acc.ledger}</span>
                                    {acc.alias && <span className="text-[10px] text-slate-600 font-mono">({acc.alias})</span>}
                                  </div>
                                  <div className="font-mono text-[11px] text-slate-500 flex items-center gap-1">
                                    <span>₹{(acc.balance || 0).toLocaleString()}</span>
                                    <span className={`px-1 rounded text-[9px] font-black ${acc.type === 'Dr' ? 'text-rose-400' : 'text-emerald-400'}`}>{acc.type}</span>
                                  </div>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

// 4. MULTIPLE LEDGER CREATION
function MultipleLedgerSection({ onSaved }: { onSaved: () => void }) {
  const [defaultGroup, setDefaultGroup] = useState('Sundry Debtors');
  
  const createEmptyRow = (grp = defaultGroup) => ({
    ledger: '',
    alias: '',
    group: grp,
    balance: '',
    type: 'Dr',
    address: '',
    state: '',
    pin: '',
    mobile: '',
    email: '',
    panNumber: '',
    registrationType: 'Regular',
    gstin: ''
  });

  const [rows, setRows] = useState<any[]>([
    createEmptyRow('Sundry Debtors'),
    createEmptyRow('Sundry Debtors'),
    createEmptyRow('Sundry Debtors'),
    createEmptyRow('Sundry Debtors'),
    createEmptyRow('Sundry Debtors')
  ]);

  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [isImportExpanded, setIsImportExpanded] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sampleCSV = `Ledger Name,Alias,Under Group,Opening Balance,Dr/Cr,Address,State,Pin Code,Mobile,Email,PAN Number,Registration Type,GSTIN
Apollo Clinic Delhi,ACD,Sundry Debtors,12500,Dr,Connaught Place,Delhi,110001,9876543210,apollo@example.com,ABCDE1234F,Regular,07ABCDE1234F1Z5
Cipla Biotech Mumbai,CB,Sundry Creditors,45000,Cr,Bandra East,Maharashtra,400051,9876543211,cipla@example.com,BCDEF2345G,Regular,27BCDEF2345G1Z6
General Cash,CASH,Cash-in-hand,18500,Dr,Main Cash Vault,Maharashtra,400035,,,,,,
HDFC Salary Bank,HDFC,Bank Accounts,750000,Dr,Fort Branch,Maharashtra,400001,0221234567,hdfc@example.com,,,`;

  const sampleJSON = `[
  {
    "ledger": "Apollo Clinic Delhi",
    "alias": "ACD",
    "group": "Sundry Debtors",
    "balance": 12500,
    "type": "Dr",
    "address": "Connaught Place",
    "state": "Delhi",
    "pin": "110001",
    "mobile": "9876543210",
    "email": "apollo@example.com",
    "panNumber": "ABCDE1234F",
    "registrationType": "Regular",
    "gstin": "07ABCDE1234F1Z5"
  },
  {
    "ledger": "Cipla Biotech Mumbai",
    "alias": "CB",
    "group": "Sundry Creditors",
    "balance": 45000,
    "type": "Cr",
    "address": "Bandra East",
    "state": "Maharashtra",
    "pin": "400051",
    "mobile": "9876543211",
    "email": "cipla@example.com",
    "panNumber": "BCDEF2345G",
    "registrationType": "Regular",
    "gstin": "27BCDEF2345G1Z6"
  }
]`;

  const sampleXML = `<?xml version="1.0" encoding="UTF-8"?>
<Masters>
  <Ledgers>
    <Ledger>
      <Name>Apollo Clinic Delhi</Name>
      <Group>Sundry Debtors</Group>
      <OpeningBalance>12500</OpeningBalance>
      <Type>Dr</Type>
      <Phone>9876543210</Phone>
      <Gstin>07ABCDE1234F1Z5</Gstin>
    </Ledger>
    <Ledger>
      <Name>Cipla Biotech Mumbai</Name>
      <Group>Sundry Creditors</Group>
      <OpeningBalance>45000</OpeningBalance>
      <Type>Cr</Type>
      <Phone>9876543211</Phone>
      <Gstin>27BCDEF2345G1Z6</Gstin>
    </Ledger>
  </Ledgers>
</Masters>`;

  const handleDefaultGroupChange = (newGroup: string) => {
    setDefaultGroup(newGroup);
    setRows(rows.map(row => ({
      ...row,
      group: newGroup
    })));
  };

  const handleRowChange = (idx: number, field: string, value: any) => {
    const updated = [...rows];
    updated[idx] = {
      ...updated[idx],
      [field]: value
    };
    setRows(updated);
  };

  const addMoreRows = () => {
    setRows([
      ...rows,
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup)
    ]);
  };

  // 1. Download beautiful auto-generated Excel template via SheetJS 
  const downloadSampleExcel = () => {
    try {
      const data = [
        ["Ledger Name", "Alias", "Under Group", "Opening Balance", "Dr/Cr", "Address", "State", "Pin Code", "Mobile", "Email", "PAN Number", "Registration Type", "GSTIN"],
        ["Apollo Clinic Delhi", "ACD", "Sundry Debtors", 12500, "Dr", "Connaught Place", "Delhi", "110001", "9876543210", "apollo@example.com", "ABCDE1234F", "Regular", "07ABCDE1234F1Z5"],
        ["Cipla Biotech Mumbai", "CB", "Sundry Creditors", 45000, "Cr", "Bandra East", "Maharashtra", "400051", "9876543211", "cipla@example.com", "BCDEF2345G", "Regular", "27BCDEF2345G1Z6"],
        ["General Cash Drawer", "CASH", "Cash-in-hand", 18500, "Dr", "Main Cash Vault", "Maharashtra", "400035", "", "", "", "Unregistered", ""],
        ["HDFC Salary Bank", "HDFC", "Bank Accounts", 750000, "Dr", "Fort Branch", "Maharashtra", "400001", "0221234567", "hdfc@example.com", "", "Regular", ""]
      ];

      const worksheet = XLSX.utils.aoa_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, "Mediflow Ledgers");
      XLSX.writeFile(workbook, "mediflow_ledger_import_template.xlsx");
    } catch (err: any) {
      setImportError("Failed to generate and download sample file: " + err.message);
    }
  };

  // 2. Parse selected local Excel or CSV file instantly
  const handleExcelFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImportError(null);
    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const bstr = evt.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert worksheet to custom JSON format (array of arrays)
        const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        if (jsonData.length <= 1) {
          throw new Error("Columns/Headers not detected. Make sure row 1 has headers.");
        }

        // Search for expected headers
        const headers = jsonData[0].map(h => String(h || '').trim().toLowerCase());
        const ledgerIdx = headers.findIndex(h => h.includes('ledger') || h.includes('name'));
        const aliasIdx = headers.findIndex(h => h.includes('alias') || h.includes('short'));
        const groupIdx = headers.findIndex(h => h.includes('group') || h.includes('under') || h.includes('category'));
        const balIdx = headers.findIndex(h => h.includes('bal') || h.includes('amount') || h.includes('open'));
        const typeIdx = headers.findIndex(h => h.includes('type') || h.includes('dr') || h.includes('cr'));
        const addrIdx = headers.findIndex(h => h.includes('adr') || h.includes('address'));
        const stateIdx = headers.findIndex(h => h.includes('state') || h.includes('region'));
        const pinIdx = headers.findIndex(h => h.includes('pin') || h.includes('zip') || h.includes('postal'));
        const mobIdx = headers.findIndex(h => h.includes('mob') || h.includes('phone') || h.includes('contact'));
        const emailIdx = headers.findIndex(h => h.includes('email') || h.includes('mail'));
        const panIdx = headers.findIndex(h => h.includes('pan') || h.includes('tax'));
        const regTypeIdx = headers.findIndex(h => h.includes('reg') || h.includes('registration type') || h.includes('gst type'));
        const gstinIdx = headers.findIndex(h => h.includes('gstin') || h.includes('gst'));

        if (ledgerIdx === -1) {
          throw new Error("Could not detect any column starting with 'Ledger' or 'Name' in row 1 headers.");
        }

        const importedRows: any[] = [];
        for (let i = 1; i < jsonData.length; i++) {
          const rowData = jsonData[i];
          if (!rowData || rowData.length === 0) continue;

          const ledgerName = String(rowData[ledgerIdx] || '').trim();
          if (!ledgerName) continue; // skip row if ledger name is blank

          let rawGroup = groupIdx !== -1 && rowData[groupIdx] ? String(rowData[groupIdx]).trim() : defaultGroup;
          let matchedGroup = rawGroup;
          const found = ALL_GROUP_LIST.find(g => g.toLowerCase() === rawGroup.toLowerCase());
          if (found) matchedGroup = found;

          const rawBal = balIdx !== -1 && rowData[balIdx] !== undefined ? String(rowData[balIdx]).trim() : '';
          const rawType = typeIdx !== -1 && rowData[typeIdx] ? String(rowData[typeIdx]).trim() : 'Dr';
          
          const rawAlias = aliasIdx !== -1 && rowData[aliasIdx] ? String(rowData[aliasIdx]).trim() : '';
          const rawAddr = addrIdx !== -1 && rowData[addrIdx] ? String(rowData[addrIdx]).trim() : '';
          const rawState = stateIdx !== -1 && rowData[stateIdx] ? String(rowData[stateIdx]).trim() : '';
          const rawPin = pinIdx !== -1 && rowData[pinIdx] !== undefined ? String(rowData[pinIdx]).trim() : '';
          const rawMob = mobIdx !== -1 && rowData[mobIdx] !== undefined ? String(rowData[mobIdx]).trim() : '';
          const rawEmail = emailIdx !== -1 && rowData[emailIdx] ? String(rowData[emailIdx]).trim() : '';
          const rawPan = panIdx !== -1 && rowData[panIdx] ? String(rowData[panIdx]).trim() : '';
          const rawRegType = regTypeIdx !== -1 && rowData[regTypeIdx] ? String(rowData[regTypeIdx]).trim() : 'Regular';
          const rawGstin = gstinIdx !== -1 && rowData[gstinIdx] ? String(rowData[gstinIdx]).trim() : '';

          importedRows.push({
            ledger: ledgerName,
            alias: rawAlias,
            group: matchedGroup,
            balance: rawBal,
            type: rawType.toLowerCase().startsWith('c') ? 'Cr' : 'Dr',
            address: rawAddr,
            state: rawState,
            pin: rawPin,
            mobile: rawMob,
            email: rawEmail,
            panNumber: rawPan,
            registrationType: ['Regular', 'Unregistered', 'Composition', 'Consumer'].includes(rawRegType) ? rawRegType : 'Regular',
            gstin: rawGstin
          });
        }

        if (importedRows.length === 0) {
          throw new Error("No data records could be extracted from your Excel file sheets.");
        }

        // Set rows in live worksheet State
        setRows(importedRows);
        setImportError(null);
        alert(`Success! Imported ${importedRows.length} ledger rows from "${file.name}" into your live spreadsheet table. Review below and save.`);
        if (fileInputRef.current) fileInputRef.current.value = ''; // Reset input selection
      } catch (err: any) {
        setImportError(err.message || "Failed to parse spreadsheet file structure.");
      }
    };
    reader.onerror = () => {
      setImportError("Error reading file.");
    };
    reader.readAsBinaryString(file);
  };

  const handleImportTextParse = () => {
    setImportError(null);
    const text = importText.trim();
    if (!text) {
      setImportError("Please paste some data in the area below first.");
      return;
    }

    try {
      let importedRows: any[] = [];

      if (text.startsWith('<')) {
        // Parse XML
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(text, 'text/xml');
        const ledgerNodes = xmlDoc.getElementsByTagName('Ledger');
        for (let i = 0; i < ledgerNodes.length; i++) {
          const node = ledgerNodes[i];
          const getVal = (t: string) => node.getElementsByTagName(t)[0]?.textContent?.trim() || '';
          const name = getVal('Name') || getVal('LedgerName') || getVal('Ledger');
          if (name) {
            let matchedGroup = getVal('Group') || defaultGroup;
            const found = ALL_GROUP_LIST.find(g => g.toLowerCase() === matchedGroup.toLowerCase());
            if (found) matchedGroup = found;
            importedRows.push({
              ledger: name,
              alias: getVal('Alias'),
              group: matchedGroup,
              balance: getVal('OpeningBalance') || getVal('Balance') || '0',
              type: getVal('Type').toLowerCase().startsWith('c') ? 'Cr' : 'Dr',
              address: getVal('Address'),
              state: getVal('State'),
              pin: getVal('Pin'),
              mobile: getVal('Phone') || getVal('Mobile'),
              email: getVal('Email'),
              panNumber: getVal('Pan'),
              registrationType: 'Regular',
              gstin: getVal('Gstin')
            });
          }
        }
      } else if (text.startsWith('[') && text.endsWith(']')) {
        // Parse JSON
        const parsed = JSON.parse(text);
        if (!Array.isArray(parsed)) {
          throw new Error("JSON must be an array of objects.");
        }
        importedRows = parsed.map(item => {
          if (!item.ledger && !item.ledgerName) {
            throw new Error("Each ledger item must have an identifying master 'ledger' name field.");
          }
          
          let matchedGroup = item.group || item.underMasterGroup || defaultGroup;
          const found = ALL_GROUP_LIST.find(g => g.toLowerCase() === matchedGroup.toLowerCase());
          if (found) matchedGroup = found;

          return {
            ledger: String(item.ledger || item.ledgerName || '').trim(),
            alias: String(item.alias || '').trim(),
            group: matchedGroup,
            balance: item.balance !== undefined ? String(item.balance) : '',
            type: item.type === 'Cr' || item.type === 'cr' || String(item.type || '').toLowerCase().includes('cr') ? 'Cr' : 'Dr',
            address: String(item.address || '').trim(),
            state: String(item.state || '').trim(),
            pin: String(item.pin || item.pincode || '').trim(),
            mobile: String(item.mobile || item.phone || '').trim(),
            email: String(item.email || '').trim(),
            panNumber: String(item.panNumber || item.pan || '').trim(),
            registrationType: String(item.registrationType || item.regType || 'Regular').trim(),
            gstin: String(item.gstin || item.gst || '').trim()
          };
        });
      } else {
        // Parse CSV/TSV
        const lines = text.split('\n');
        if (lines.length > 0) {
          const firstLine = lines[0];
          let parts: string[] = [];
          if (firstLine.includes('\t')) {
            parts = firstLine.split('\t');
          } else if (firstLine.includes(',')) {
            parts = firstLine.split(',');
          } else {
            parts = [firstLine];
          }

          const isHeader = parts.some(p => {
            const val = p.toLowerCase();
            return val.includes('ledger') || val.includes('group') || val.includes('balance') || val.includes('name');
          });

          let startIndex = 0;
          let ledgerIdx = 0, aliasIdx = -1, groupIdx = 1, balIdx = 2, typeIdx = 3;
          let addrIdx = -1, stateIdx = -1, pinIdx = -1, mobIdx = -1, emailIdx = -1, panIdx = -1, regTypeIdx = -1, gstinIdx = -1;

          if (isHeader) {
            startIndex = 1;
            const headers = parts.map(h => h.trim().toLowerCase());
            ledgerIdx = headers.findIndex(h => h.includes('ledger') || h.includes('name'));
            aliasIdx = headers.findIndex(h => h.includes('alias') || h.includes('short'));
            groupIdx = headers.findIndex(h => h.includes('group') || h.includes('under') || h.includes('category'));
            balIdx = headers.findIndex(h => h.includes('bal') || h.includes('amount') || h.includes('open'));
            typeIdx = headers.findIndex(h => h.includes('type') || h.includes('dr') || h.includes('cr'));
            addrIdx = headers.findIndex(h => h.includes('adr') || h.includes('address'));
            stateIdx = headers.findIndex(h => h.includes('state') || h.includes('region'));
            pinIdx = headers.findIndex(h => h.includes('pin') || h.includes('zip') || h.includes('postal'));
            mobIdx = headers.findIndex(h => h.includes('mob') || h.includes('phone') || h.includes('contact'));
            emailIdx = headers.findIndex(h => h.includes('email') || h.includes('mail'));
            panIdx = headers.findIndex(h => h.includes('pan') || h.includes('tax'));
            regTypeIdx = headers.findIndex(h => h.includes('reg') || h.includes('registration type') || h.includes('gst type'));
            gstinIdx = headers.findIndex(h => h.includes('gstin') || h.includes('gst'));
          }

          for (let i = startIndex; i < lines.length; i++) {
            const line = lines[i];
            if (!line.trim()) continue;

            let rowParts: string[] = [];
            if (line.includes('\t')) {
              rowParts = line.split('\t');
            } else if (line.includes(',')) {
              rowParts = line.split(',');
            } else {
              rowParts = [line];
            }

            const rawName = ledgerIdx !== -1 ? rowParts[ledgerIdx]?.trim() : '';
            if (!rawName) continue;

            // Skip headers in case they duplicate
            if (i === 0 && (rawName.toLowerCase() === 'ledger name' || rawName.toLowerCase() === 'ledger' || rawName.toLowerCase() === 'name')) {
              continue;
            }

            let rawGroup = groupIdx !== -1 && rowParts[groupIdx] ? rowParts[groupIdx].trim() : defaultGroup;
            const matchedGroup = ALL_GROUP_LIST.find(g => g.toLowerCase() === rawGroup.toLowerCase()) || rawGroup;

            const rawBal = balIdx !== -1 && rowParts[balIdx] ? rowParts[balIdx].trim() : '';
            const rawType = typeIdx !== -1 && rowParts[typeIdx] ? rowParts[typeIdx].trim() : 'Dr';

            const rawAlias = aliasIdx !== -1 && rowParts[aliasIdx] ? rowParts[aliasIdx]?.trim() : '';
            const rawAddr = addrIdx !== -1 && rowParts[addrIdx] ? rowParts[addrIdx]?.trim() : '';
            const rawState = stateIdx !== -1 && rowParts[stateIdx] ? rowParts[stateIdx]?.trim() : '';
            const rawPin = pinIdx !== -1 && rowParts[pinIdx] ? rowParts[pinIdx]?.trim() : '';
            const rawMob = mobIdx !== -1 && rowParts[mobIdx] ? rowParts[mobIdx]?.trim() : '';
            const rawEmail = emailIdx !== -1 && rowParts[emailIdx] ? rowParts[emailIdx]?.trim() : '';
            const rawPan = panIdx !== -1 && rowParts[panIdx] ? rowParts[panIdx]?.trim() : '';
            const rawRegType = regTypeIdx !== -1 && rowParts[regTypeIdx] ? rowParts[regTypeIdx]?.trim() : 'Regular';
            const rawGstin = gstinIdx !== -1 && rowParts[gstinIdx] ? rowParts[gstinIdx]?.trim() : '';

            importedRows.push({
              ledger: rawName,
              alias: rawAlias,
              group: matchedGroup,
              balance: rawBal,
              type: rawType.toLowerCase().startsWith('c') ? 'Cr' : 'Dr',
              address: rawAddr,
              state: rawState,
              pin: rawPin,
              mobile: rawMob,
              email: rawEmail,
              panNumber: rawPan,
              registrationType: ['Regular', 'Unregistered', 'Composition', 'Consumer'].includes(rawRegType) ? rawRegType : 'Regular',
              gstin: rawGstin
            });
          }
        }
      }

      if (importedRows.length === 0) {
        throw new Error("Could not detect any valid ledgers. Check headers and layout.");
      }

      setRows(importedRows);
      setImportText('');
      setImportError(null);
      alert(`Success! Imported ${importedRows.length} ledger rows into your live spreadsheet below. Please inspect and click "Bulk Register Ledgers" to save.`);
    } catch (e: any) {
      setImportError(e.message || "Parsing error. Check format details.");
    }
  };

  const loadSampleFeed = (format: 'csv' | 'json' | 'xml') => {
    setImportText(format === 'xml' ? sampleXML : (format === 'csv' ? sampleCSV : sampleJSON));
    setImportError(null);
  };

  const handleBulkSave = () => {
    const validRows = rows.filter(r => r.ledger.trim() !== '');
    if (validRows.length === 0) {
      alert("Please enter at least one valid ledger name to proceed.");
      return;
    }

    const existingAccs = getStoreData(KEYS.ACCOUNTS) || [];
    const duplicateList: string[] = [];

    const parsedNew = validRows.map(r => {
      if (existingAccs.some((ea: any) => ea.ledger.toLowerCase() === r.ledger.trim().toLowerCase())) {
        duplicateList.push(r.ledger.trim());
      }
      return {
        ledger: r.ledger.trim(),
        group: r.group,
        balance: Number(r.balance) || 0,
        type: r.type,
        alias: (r.alias || '').trim(),
        address: (r.address || '').trim(),
        state: (r.state || 'Maharashtra').trim(),
        pin: (r.pin || '').trim(),
        mobile: (r.mobile || '').trim(),
        email: (r.email || '').trim(),
        panNumber: (r.panNumber || '').trim(),
        registrationType: r.registrationType || 'Regular',
        gstin: (r.gstin || '').trim()
      };
    });

    if (duplicateList.length > 0) {
      alert(`The following ledgers already exist in your company registers: \n${duplicateList.join(", ")}\nPlease rename or remove duplicates.`);
      return;
    }

    updateStoreData(KEYS.ACCOUNTS, [...existingAccs, ...parsedNew]);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));

    setRows([
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup),
      createEmptyRow(defaultGroup)
    ]);

    onSaved();
  };

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950 p-6 overflow-hidden">
      
      {/* Import Panel Collapsible header */}
      <div className="bg-slate-900 border border-white/10 rounded-xl p-4 mb-4 shrink-0 transition-all">
        <div className="flex justify-between items-center cursor-pointer" onClick={() => setIsImportExpanded(!isImportExpanded)}>
          <div>
            <h4 className="text-xs font-bold text-teal-400 uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4" /> Quick Bulk Import / Feed Ledgers
            </h4>
          </div>
          <button className="text-xs font-bold bg-white/5 border border-white/10 hover:bg-white/10 text-slate-200 px-3 py-1 rounded transition-colors select-none">
            {isImportExpanded ? 'Collapse' : 'Expand / Open Samples'}
          </button>
        </div>

        {isImportExpanded && (
          <div className="mt-4 pt-4 border-t border-white/10 grid grid-cols-1 lg:grid-cols-12 gap-5 animate-fade-in">
            {/* OPTION A: Local File Uploader & Template Downloader */}
            <div className="lg:col-span-5 space-y-4 border-r border-white/5 pr-0 lg:pr-5">
              <div>
                <span className="text-[10px] font-bold text-teal-400 uppercase tracking-widest block mb-2">Option 1: Upload Excel / CSV Template</span>
                
                <div 
                  onClick={() => fileInputRef.current?.click()}
                  className="group relative border border-dashed border-teal-500/30 hover:border-teal-500/60 bg-teal-500/[0.02] hover:bg-teal-500/[0.04] rounded-xl p-5 text-center cursor-pointer transition-all flex flex-col items-center justify-center min-h-[110px]"
                >
                  <input 
                    type="file" 
                    ref={fileInputRef}
                    onChange={handleExcelFileUpload}
                    accept=".xlsx, .xls, .csv" 
                    className="hidden" 
                  />
                  <UploadCloud className="w-8 h-8 text-teal-400/65 group-hover:text-teal-400 mb-2 transition-transform group-hover:-translate-y-0.5" />
                  <p className="text-[11px] text-slate-300 font-semibold group-hover:text-white">Click to choose Excel / CSV File</p>
                  <p className="text-[9px] text-slate-500 mt-1">Supports standard Excel formats .xlsx, .xls and .csv</p>
                </div>
              </div>

              <div className="bg-black/40 border border-white/5 p-3 rounded-lg flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="w-5 h-5 text-teal-400 shrink-0" />
                  <div>
                    <h5 className="text-[10px] font-bold text-white uppercase tracking-wider">Comprehensive Excel template</h5>
                    <p className="text-[9px] text-slate-400">Prefilled with all mailing, PAN, and GSTIN columns.</p>
                  </div>
                </div>
                <button 
                  type="button"
                  onClick={downloadSampleExcel}
                  className="flex items-center gap-1.5 px-2.5 py-1 bg-teal-600/25 hover:bg-teal-600/40 text-teal-300 border border-teal-500/20 hover:border-teal-500/40 rounded text-[10px] font-bold uppercase tracking-wider transition-colors"
                >
                  <Download className="w-3 h-3" /> Get .xlsx
                </button>
              </div>

              <div className="p-3 bg-slate-950/60 rounded-lg space-y-1 text-[9px] text-slate-400 leading-relaxed">
                <span className="font-bold text-white text-[10px] block">Excel Upload Instructions:</span>
                <p>• Make sure the first row contains column headers like <span className="text-teal-300">"Ledger Name"</span>, <span className="text-teal-300">"Alias"</span>, <span className="text-teal-300">"Under Group"</span>, etc.</p>
                <p>• Correct matching to Tally groups (e.g. "Sundry Debtors", "Cash-in-hand") occurs automatically.</p>
              </div>
            </div>

            {/* OPTION B: Raw text copy-paste clipboard feed */}
            <div className="lg:col-span-7 flex flex-col min-h-[180px] space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest">Option 2: Copy-Paste Clipboard Data</span>
                {importError && (
                  <p className="text-[10px] bg-red-500/10 border border-red-500/20 text-red-400 px-2.5 py-0.5 rounded font-bold animate-pulse">
                    {importError}
                  </p>
                )}
              </div>

              <div className="flex gap-2 mb-1">
                <span className="text-[9px] text-slate-400 inline-flex items-center">Load Pre-built Samples:</span>
                <button 
                  type="button"
                  onClick={() => loadSampleFeed('csv')}
                  className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] font-semibold rounded border border-white/10 transition-colors"
                >
                  CSV Feed Sample
                </button>
                <button 
                  type="button"
                  onClick={() => loadSampleFeed('json')}
                  className="px-2 py-0.5 bg-white/5 hover:bg-white/10 text-slate-300 text-[10px] font-semibold rounded border border-white/10 transition-colors"
                >
                  JSON Feed Sample
                </button>
                <button 
                  type="button"
                  onClick={() => loadSampleFeed('xml')}
                  className="px-2 py-0.5 bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[10px] font-semibold rounded border border-emerald-500/30 transition-colors"
                >
                  XML Schema Sample
                </button>
              </div>

              <textarea 
                value={importText}
                onChange={e => setImportText(e.target.value)}
                placeholder="Paste tab-separated rows from Google Sheets/Excel, CSV columns, or raw JSON array list right here..."
                className="w-full flex-1 min-h-[105px] bg-black/75 border border-white/10 rounded-lg p-2.5 font-mono text-[11px] text-slate-300 focus:border-indigo-500 outline-none resize-none custom-scrollbar"
              />

              <div className="flex justify-end gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => { setImportText(''); setImportError(null); }}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 text-slate-300 rounded text-[11px] font-semibold"
                >
                  Clear
                </button>
                <button
                  type="button"
                  onClick={handleImportTextParse}
                  className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded text-[11px] font-bold tracking-wider uppercase transition-colors shadow-lg shadow-indigo-500/10"
                >
                  Parse Clipboard Text
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Configuration Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-900 border border-white/10 p-4 rounded-xl mb-4 shrink-0">
        <div>
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Spreadsheet Live Worksheet</h4>
        </div>
        <select 
          value={defaultGroup} 
          onChange={e => handleDefaultGroupChange(e.target.value)}
          className="bg-black/60 border border-white/10 rounded px-3 py-1.5 text-xs text-white font-semibold outline-none focus:border-teal-500 cursor-pointer min-w-[200px]"
        >
          {ALL_GROUP_LIST.map(g => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
      </div>

      {/* Sheet Grid Table wrapper */}
      <div className="flex-1 min-h-0 overflow-auto border border-white/10 rounded-xl bg-slate-900/50 mb-4 shadow custom-scrollbar">
        <table className="min-w-[2200px] text-left text-sm text-slate-300 border-collapse table-fixed">
          <colgroup>
            <col className="w-[55px]" />
            <col className="w-[220px]" />
            <col className="w-[110px]" />
            <col className="w-[200px]" />
            <col className="w-[120px]" />
            <col className="w-[85px]" />
            <col className="w-[240px]" />
            <col className="w-[140px]" />
            <col className="w-[100px]" />
            <col className="w-[130px]" />
            <col className="w-[180px]" />
            <col className="w-[130px]" />
            <col className="w-[130px]" />
            <col className="w-[170px]" />
          </colgroup>
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur-md z-10">
              <th className="p-3 text-center">S.No</th>
              <th className="p-3">Name of Ledger</th>
              <th className="p-3">Alias</th>
              <th className="p-3">Under Group (Default applied)</th>
              <th className="p-3 text-right">Opening Bal</th>
              <th className="p-3 text-center">Dr/Cr</th>
              <th className="p-3">Address</th>
              <th className="p-3">State</th>
              <th className="p-3">Pin Code</th>
              <th className="p-3">Mobile No</th>
              <th className="p-3">Email ID</th>
              <th className="p-3">PAN Number</th>
              <th className="p-3">GST Type</th>
              <th className="p-3">GSTIN</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx} className="border-b border-white/5 hover:bg-white/5 focus-within:bg-teal-500/5 transition-colors">
                <td className="p-3 text-center text-slate-600 font-mono text-xs">{idx + 1}</td>
                
                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.ledger}
                    placeholder="Enter ledger name..." 
                    onChange={e => handleRowChange(idx, 'ledger', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.alias || ''}
                    placeholder="Alias..." 
                    onChange={e => handleRowChange(idx, 'alias', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                </td>

                <td className="p-2">
                  <select 
                    value={row.group} 
                    onChange={e => handleRowChange(idx, 'group', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white outline-none cursor-pointer"
                  >
                    {ALL_GROUP_LIST.map(g => (
                      <option key={g} value={g}>{g}</option>
                    ))}
                  </select>
                </td>

                <td className="p-2 text-right">
                  <input 
                    type="number" 
                    value={row.balance}
                    min="0"
                    placeholder="0"
                    onChange={e => handleRowChange(idx, 'balance', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 text-right font-mono rounded px-2.5 py-1.5 text-xs text-white outline-none animate-none"
                  />
                </td>

                <td className="p-2">
                  <select 
                    value={row.type} 
                    onChange={e => handleRowChange(idx, 'type', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white text-center outline-none cursor-pointer"
                  >
                    <option value="Dr">Dr</option>
                    <option value="Cr">Cr</option>
                  </select>
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.address || ''}
                    placeholder="Address detail..." 
                    onChange={e => handleRowChange(idx, 'address', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.state || ''}
                    placeholder="State (e.g. Maharashtra)" 
                    onChange={e => handleRowChange(idx, 'state', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.pin || ''}
                    placeholder="Pin Code..." 
                    onChange={e => handleRowChange(idx, 'pin', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none font-mono"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.mobile || ''}
                    placeholder="Mobile number..." 
                    onChange={e => handleRowChange(idx, 'mobile', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none font-mono"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="email" 
                    value={row.email || ''}
                    placeholder="Email address..." 
                    onChange={e => handleRowChange(idx, 'email', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none"
                  />
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.panNumber || ''}
                    placeholder="PAN card No..." 
                    onChange={e => handleRowChange(idx, 'panNumber', e.target.value.toUpperCase())}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none font-mono uppercase"
                  />
                </td>

                <td className="p-2">
                  <select 
                    value={row.registrationType || 'Regular'} 
                    onChange={e => handleRowChange(idx, 'registrationType', e.target.value)}
                    className="w-full bg-black/40 border border-white/10 rounded px-2 py-1.5 text-xs text-white outline-none cursor-pointer"
                  >
                    <option value="Regular">Regular</option>
                    <option value="Unregistered">Unregistered</option>
                    <option value="Composition">Composition</option>
                    <option value="Consumer">Consumer</option>
                  </select>
                </td>

                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.gstin || ''}
                    placeholder="15-digit GSTIN..." 
                    onChange={e => handleRowChange(idx, 'gstin', e.target.value.toUpperCase())}
                    className="w-full bg-black/40 border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none font-mono uppercase"
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Row Control Buttons */}
      <div className="flex justify-between items-center pt-2 shrink-0">
        <button 
          onClick={addMoreRows}
          className="px-4 py-2 border border-white/10 hover:border-white/25 text-white hover:bg-white/5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5"
        >
          <Plus className="w-4 h-4 text-teal-400" /> Add More Empty Rows
        </button>

        <button 
          type="button"
          onClick={handleBulkSave}
          className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-indigo-500/15 transition-all"
        >
          <Save className="w-4 h-4" /> Bulk Register Ledgers
        </button>
      </div>
    </div>
  );
}

// 5. HSN/SAC MASTER SEARCH & EXPLORER
export function HsnSacMasterSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [hsnList, setHsnList] = useState<any[]>([]);
  const [query, setQuery] = useState('');
  const [suggestions, setSuggestions] = useState<any[]>([]);
  const [showDropdown, setShowDropdown] = useState(false);
  const [selectedCode, setSelectedCode] = useState<any>(null);
  const [focusIdx, setFocusIdx] = useState(-1);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // Filters for Autocomplete and Explorer Grid
  const [autocompleteFilter, setAutocompleteFilter] = useState<'ALL' | 'HSN' | 'SAC'>('ALL');
  const [explorerSearch, setExplorerSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'ALL' | 'HSN' | 'SAC'>('ALL');
  const [chapterFilter, setChapterFilter] = useState('ALL');

  // Form for New Code
  const [newCodeForm, setNewCodeForm] = useState({
    hsn_code: '',
    description: '',
    chapter: '',
    type: 'HSN' as 'HSN' | 'SAC',
    cgst: 6,
    sgst: 6,
    igst: 12,
    cess: 0
  });

  const loadHsnData = () => {
    const list = getStoreData(KEYS.HSN_MASTER) || [];
    setHsnList(list);
  };

  useEffect(() => {
    loadHsnData();
    window.addEventListener('storage', loadHsnData);
    window.addEventListener('mediflow-data-update', loadHsnData);
    return () => {
      window.removeEventListener('storage', loadHsnData);
      window.removeEventListener('mediflow-data-update', loadHsnData);
    };
  }, []);

  // Handle autocomplete search
  useEffect(() => {
    if (!query.trim()) {
      setSuggestions([]);
      return;
    }

    // Don't show suggestions if query matches selectedCode exactly
    if (selectedCode && query === `${selectedCode.hsn_code || selectedCode.hsn} - ${selectedCode.description || selectedCode.description}`) {
      setSuggestions([]);
      return;
    }

    const trimmed = query.trim().toLowerCase();
    const filtered = hsnList.filter(item => {
      // Filter by type
      if (autocompleteFilter !== 'ALL' && item.type !== autocompleteFilter) {
        return false;
      }
      const codeStr = (item.hsn_code || item.hsn || '').toLowerCase();
      const descStr = (item.description || item.name || '').toLowerCase();
      return codeStr.includes(trimmed) || descStr.includes(trimmed);
    });

    setSuggestions(filtered.slice(0, 10)); // Top 10 matches
    setFocusIdx(-1);
  }, [query, hsnList, selectedCode, autocompleteFilter]);

  // Click outside autocomplete dropdown
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const selectItem = (item: any) => {
    setSelectedCode(item);
    setQuery(`${item.hsn_code || item.hsn} - ${item.description || item.name}`);
    setShowDropdown(false);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!showDropdown || suggestions.length === 0) return;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setFocusIdx(prev => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setFocusIdx(prev => (prev - 1 + suggestions.length) % suggestions.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (focusIdx >= 0 && focusIdx < suggestions.length) {
        selectItem(suggestions[focusIdx]);
      }
    } else if (e.key === 'Escape') {
      setShowDropdown(false);
    }
  };

  const handleAddCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCodeForm.hsn_code || !newCodeForm.description) {
      alert('Please fill out code and description.');
      return;
    }

    let chapter = newCodeForm.chapter.trim();
    if (!chapter) {
      chapter = newCodeForm.hsn_code.slice(0, 2) || '00';
    }

    const newRecord = {
      ...newCodeForm,
      hsn_code: newCodeForm.hsn_code.trim(),
      hsn: newCodeForm.hsn_code.trim(), // Legacy compatibility
      description: newCodeForm.description.trim(),
      name: newCodeForm.description.trim(), // Legacy compatibility
      chapter,
      cgst: Number(newCodeForm.cgst) || 0,
      sgst: Number(newCodeForm.sgst) || 0,
      igst: Number(newCodeForm.igst) || 0,
      cess: Number(newCodeForm.cess) || 0
    };

    const isDuplicate = hsnList.some(item => (item.hsn_code || item.hsn) === newRecord.hsn_code);
    if (isDuplicate) {
      alert(`Code ${newRecord.hsn_code} is already registered in the hsn_master database.`);
      return;
    }

    const updated = [...hsnList, newRecord];
    updateStoreData(KEYS.HSN_MASTER, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));

    setNewCodeForm({
      hsn_code: '',
      description: '',
      chapter: '',
      type: 'HSN',
      cgst: 6,
      sgst: 6,
      igst: 12,
      cess: 0
    });
    
    triggerToast(`HSN/SAC ${newRecord.hsn_code} registered in master table!`);
    setSelectedCode(newRecord); 
    setQuery(`${newRecord.hsn_code} - ${newRecord.description}`);
  };

  const handleDeleteCode = (codeToDelete: string) => {
    if (window.confirm(`Are you sure you want to delete ${codeToDelete} from the master table?`)) {
      const updated = hsnList.filter(item => (item.hsn_code || item.hsn) !== codeToDelete);
      updateStoreData(KEYS.HSN_MASTER, updated);
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));
      triggerToast(`HSN/SAC code ${codeToDelete} removed from master.`);
      if (selectedCode && (selectedCode.hsn_code || selectedCode.hsn) === codeToDelete) {
        setSelectedCode(null);
        setQuery('');
      }
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    triggerToast(`Copied code "${text}" to clipboard!`);
  };

  // Filter Explorer List
  const filteredExplorer = hsnList.filter(item => {
    const code = (item.hsn_code || item.hsn || '');
    const desc = (item.description || item.name || '');
    const matchesSearch = code.toLowerCase().includes(explorerSearch.toLowerCase()) || 
                          desc.toLowerCase().includes(explorerSearch.toLowerCase());
    
    const matchesType = typeFilter === 'ALL' || item.type === typeFilter;
    const matchesChapter = chapterFilter === 'ALL' || item.chapter === chapterFilter;

    return matchesSearch && matchesType && matchesChapter;
  });

  // Unique chapters
  const uniqueChapters = Array.from(new Set(hsnList.map(item => item.chapter).filter(Boolean))).sort();

  return (
    <div className="flex-1 flex flex-col lg:flex-row min-h-0 bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-white/10 overflow-y-auto lg:overflow-hidden">
      {/* Search and Details Section (Left Pane) */}
      <div className="w-full lg:w-1/2 p-6 flex flex-col space-y-6 overflow-y-auto custom-scrollbar">
        
        {/* Autocomplete Search Block */}
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-slate-900/40 p-3 rounded-xl border border-white/5">
            <div className="flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-teal-400 animate-pulse" />
              <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono">HSN & SAC Autocomplete Lookup</h3>
            </div>
            
            <div className="flex items-center gap-1.5 shrink-0 bg-slate-950 border border-white/10 rounded-lg px-2.5 py-1">
              <span className="text-[10px] font-mono font-bold text-slate-500 uppercase">View:</span>
              <select
                value={autocompleteFilter}
                onChange={e => {
                  setAutocompleteFilter(e.target.value as any);
                  setSelectedCode(null);
                  setQuery('');
                }}
                className="bg-transparent text-xs font-bold text-teal-400 outline-none cursor-pointer pr-1"
              >
                <option value="ALL" className="bg-slate-900 text-white font-semibold">All (HSN & SAC)</option>
                <option value="HSN" className="bg-slate-900 text-white font-semibold">HSN Only (Goods)</option>
                <option value="SAC" className="bg-slate-900 text-white font-semibold">SAC Only (Services)</option>
              </select>
            </div>
          </div>

          <div ref={dropdownRef} className="relative w-full">
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3.5 top-3.5 text-slate-400" />
              <input 
                type="text"
                value={query}
                onKeyDown={handleKeyDown}
                onFocus={() => setShowDropdown(true)}
                onChange={e => {
                  setQuery(e.target.value);
                  setShowDropdown(true);
                  if (selectedCode && e.target.value !== `${selectedCode.hsn_code || selectedCode.hsn} - ${selectedCode.description || selectedCode.name}`) {
                    setSelectedCode(null);
                  }
                }}
                placeholder={
                  autocompleteFilter === 'HSN' 
                    ? "Search only HSN codes or description keywords..."
                    : autocompleteFilter === 'SAC'
                    ? "Search only SAC codes or description keywords..."
                    : "Type HSN/SAC code or keywords (e.g. Paracetamol, Hospital...)"
                }
                className="w-full bg-slate-900 border border-white/10 hover:border-white/20 focus:border-teal-500 rounded-xl pl-11 pr-10 py-3 text-sm text-white font-semibold outline-none transition-all placeholder-slate-500"
              />
              {query && (
                <button 
                  onClick={() => { setQuery(''); setSelectedCode(null); setSuggestions([]); }}
                  className="absolute right-3.5 top-3.5 text-slate-400 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* Suggestions Dropdown */}
            {showDropdown && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 mt-1.5 z-50 bg-slate-900/95 border border-white/10 backdrop-blur-md rounded-xl max-h-64 overflow-y-auto shadow-2xl divide-y divide-white/5">
                {suggestions.map((item, idx) => {
                  const code = item.hsn_code || item.hsn;
                  const desc = item.description || item.name;
                  return (
                    <div 
                      key={idx}
                      onClick={() => selectItem(item)}
                      className={`p-3.5 cursor-pointer text-xs transition-colors flex items-center justify-between ${
                        idx === focusIdx ? 'bg-teal-500/15 text-white' : 'hover:bg-white/5 text-slate-300'
                      }`}
                    >
                      <div className="flex flex-col space-y-1 pr-4 truncate">
                        <span className="font-mono font-bold text-teal-400 tracking-wider text-xs">
                          {code}
                        </span>
                        <span className="text-slate-300 font-medium truncate" title={desc}>
                          {desc}
                        </span>
                      </div>
                      <span className={`px-2 py-0.5 rounded text-[9px] font-bold shrink-0 ${
                        item.type === 'SAC' ? 'bg-indigo-500/10 text-indigo-400' : 'bg-teal-500/10 text-teal-400'
                      }`}>
                        {item.type || 'HSN'}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Selected Code Details Card */}
        <div className="flex-1 min-h-[220px]">
          {selectedCode ? (
            <div className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-5 shadow-lg relative overflow-hidden animate-fade-in">
              {/* Card Accent Glow */}
              <div className={`absolute top-0 right-0 w-32 h-32 blur-3xl opacity-10 pointer-events-none rounded-full ${
                selectedCode.type === 'SAC' ? 'bg-indigo-500' : 'bg-teal-500'
              }`} />

              <div className="flex justify-between items-start">
                <div className="space-y-1">
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                    selectedCode.type === 'SAC' ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/20' : 'bg-teal-600/20 text-teal-400 border border-teal-500/20'
                  }`}>
                    <Tag className="w-3 h-3" />
                    {selectedCode.type === 'SAC' ? 'Services Accounting Code (SAC)' : 'Harmonized System Code (HSN)'}
                  </span>
                  <div className="flex items-center gap-2 mt-1">
                    <h2 className="text-2xl font-bold font-mono text-white tracking-wider">
                      {selectedCode.hsn_code || selectedCode.hsn}
                    </h2>
                    <button 
                      onClick={() => copyToClipboard(selectedCode.hsn_code || selectedCode.hsn)}
                      className="p-1 hover:bg-white/5 rounded text-slate-500 hover:text-white transition-colors"
                      title="Copy code"
                    >
                      <Plus className="w-3.5 h-3.5 rotate-45" /> {/* plus rotated is a clean close/copy target icon */}
                    </button>
                  </div>
                </div>

                <div className="text-right">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Chapter Group</span>
                  <span className="text-sm font-black text-slate-300 font-mono">Chapter {selectedCode.chapter || '99'}</span>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Official Description</label>
                <p className="text-slate-200 font-semibold text-sm leading-relaxed">
                  {selectedCode.description || selectedCode.name}
                </p>
              </div>

              {/* Tax Slab Visual Stack */}
              <div className="space-y-2 pt-2 border-t border-white/5">
                <div className="flex justify-between items-center">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Statutory Tax Tariff</span>
                  <span className="text-xs font-mono font-bold text-teal-400">Total GST: {selectedCode.igst || 0}%</span>
                </div>

                <div className="grid grid-cols-4 gap-2 text-center">
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block">CGST</span>
                    <span className="text-xs font-mono font-bold text-white">{selectedCode.cgst || 0}%</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block">SGST</span>
                    <span className="text-xs font-mono font-bold text-white">{selectedCode.sgst || 0}%</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block">IGST</span>
                    <span className="text-xs font-mono font-bold text-white">{selectedCode.igst || 0}%</span>
                  </div>
                  <div className="bg-slate-950 p-2.5 rounded-lg border border-white/5">
                    <span className="text-[9px] font-bold uppercase text-slate-500 block">Cess</span>
                    <span className="text-xs font-mono font-bold text-white">{selectedCode.cess || 0}%</span>
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="border border-dashed border-white/10 rounded-xl p-8 text-center flex flex-col items-center justify-center h-full text-slate-500 bg-white/[0.01]">
              <Search className="w-10 h-10 text-slate-600 mb-3" />
              <p className="text-sm font-bold text-slate-400">Search and Select an HSN/SAC Code</p>
              <p className="text-xs text-slate-500 mt-1 max-w-xs leading-relaxed">
                Use the autocomplete box above to query the central table by numerical code or description keywords for instantaneous lookup.
              </p>
            </div>
          )}
        </div>

        {/* Register Custom Tariff Panel */}
        <form onSubmit={handleAddCode} className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-4 shadow-md shrink-0">
          <div className="flex items-center gap-2 pb-2 border-b border-white/5">
            <Plus className="w-4 h-4 text-teal-400" />
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono">Register Custom Master Code</h4>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Code Type</label>
              <select 
                value={newCodeForm.type}
                onChange={e => setNewCodeForm({...newCodeForm, type: e.target.value as 'HSN' | 'SAC'})}
                className="w-full bg-black border border-white/10 focus:border-teal-500 rounded p-2 text-xs text-white outline-none cursor-pointer font-semibold"
              >
                <option value="HSN">HSN (Goods)</option>
                <option value="SAC">SAC (Services)</option>
              </select>
            </div>

            <div>
              <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">System Code *</label>
              <input 
                type="text"
                required
                maxLength={8}
                value={newCodeForm.hsn_code}
                onChange={e => setNewCodeForm({...newCodeForm, hsn_code: e.target.value.replace(/\D/g, '')})}
                placeholder="6 or 8-digit numeric"
                className="w-full bg-black border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white font-mono outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Tariff / Item Description *</label>
            <input 
              type="text"
              required
              value={newCodeForm.description}
              onChange={e => setNewCodeForm({...newCodeForm, description: e.target.value})}
              placeholder="Official billing description details..."
              className="w-full bg-black border border-white/10 focus:border-teal-500 rounded px-2.5 py-1.5 text-xs text-white outline-none font-semibold"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">Chapter No</label>
              <input 
                type="text"
                maxLength={2}
                value={newCodeForm.chapter}
                onChange={e => setNewCodeForm({...newCodeForm, chapter: e.target.value.replace(/\D/g, '')})}
                placeholder="First 2-dig"
                className="w-full bg-black border border-white/10 focus:border-teal-500 rounded p-1.5 text-xs text-center text-white font-mono outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">CGST Rate</label>
              <div className="relative">
                <input 
                  type="number"
                  required
                  min={0}
                  max={28}
                  step={0.1}
                  value={newCodeForm.cgst}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setNewCodeForm({...newCodeForm, cgst: val, sgst: val, igst: val * 2});
                  }}
                  className="w-full bg-black border border-white/10 focus:border-teal-500 rounded p-1.5 text-xs text-right text-white font-mono outline-none pr-5"
                />
                <span className="absolute right-1 top-1.5 text-[9px] font-bold text-slate-500">%</span>
              </div>
            </div>

            <div>
              <label className="block text-[10px] font-semibold text-slate-400 mb-0.5">IGST Rate</label>
              <div className="relative">
                <input 
                  type="number"
                  required
                  min={0}
                  max={28}
                  step={0.1}
                  value={newCodeForm.igst}
                  onChange={e => {
                    const val = Number(e.target.value);
                    setNewCodeForm({...newCodeForm, igst: val, cgst: val / 2, sgst: val / 2});
                  }}
                  className="w-full bg-black border border-white/10 focus:border-teal-500 rounded p-1.5 text-xs text-right text-white font-mono outline-none pr-5"
                />
                <span className="absolute right-1 top-1.5 text-[9px] font-bold text-slate-500">%</span>
              </div>
            </div>
          </div>

          <button 
            type="submit"
            className="w-full bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs uppercase tracking-wider py-2 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-md shadow-teal-500/5"
          >
            <Save className="w-3.5 h-3.5" /> Save Tariff to Database
          </button>
        </form>
      </div>

      {/* Complete Database Table Explorer (Right Pane) */}
      <div className="flex-1 p-6 flex flex-col min-h-0 overflow-hidden">
        <div className="space-y-4 mb-4 shrink-0">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono flex items-center gap-2">
              <FolderOpen className="w-4 h-4 text-indigo-400" /> Database Table Explorer (hsn_master)
            </h3>
            <span className="bg-slate-900 border border-white/5 px-2.5 py-1 rounded text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider">
              Total Records: {filteredExplorer.length}
            </span>
          </div>

          {/* Table Toolbar & Filters */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
              <input 
                type="text"
                value={explorerSearch}
                onChange={e => setExplorerSearch(e.target.value)}
                placeholder="Search table by code..."
                className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-500 font-medium"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select 
                value={typeFilter}
                onChange={e => setTypeFilter(e.target.value as any)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-medium outline-none cursor-pointer"
              >
                <option value="ALL">All Types (HSN & SAC)</option>
                <option value="HSN">HSN Only (Goods)</option>
                <option value="SAC">SAC Only (Services)</option>
              </select>
            </div>

            <div className="flex items-center gap-2">
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500 shrink-0" />
              <select 
                value={chapterFilter}
                onChange={e => setChapterFilter(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-medium outline-none cursor-pointer"
              >
                <option value="ALL">All Chapters</option>
                {uniqueChapters.map(chap => (
                  <option key={chap} value={chap}>Chapter {chap}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Explorer Table Grid */}
        <div className="flex-1 min-h-0 overflow-auto border border-white/10 rounded-xl bg-slate-900/50 shadow custom-scrollbar">
          {filteredExplorer.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <Info className="w-8 h-8 text-slate-600 mb-2" />
              <p className="text-sm font-semibold text-slate-400">No Master Tariff Records Found</p>
              <p className="text-xs text-slate-500 mt-1">Adjust your filters or query to find items.</p>
            </div>
          ) : (
            <table className="w-full text-left text-xs text-slate-300 border-collapse">
              <thead className="bg-slate-900 border-b border-white/10 sticky top-0 z-10">
                <tr className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">
                  <th className="p-3 w-16">Type</th>
                  <th className="p-3 w-28">Code</th>
                  <th className="p-3">Tariff Name / Description</th>
                  <th className="p-3 w-16 text-center">IGST</th>
                  <th className="p-3 w-16 text-center">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredExplorer.map((item, idx) => {
                  const code = item.hsn_code || item.hsn;
                  const desc = item.description || item.name;
                  const isSelected = selectedCode && (selectedCode.hsn_code || selectedCode.hsn) === code;
                  return (
                    <tr 
                      key={idx} 
                      className={`hover:bg-white/5 transition-colors cursor-pointer ${
                        isSelected ? 'bg-teal-500/10 hover:bg-teal-500/15' : ''
                      }`}
                      onClick={() => selectItem(item)}
                    >
                      <td className="p-3">
                        <span className={`px-2 py-0.5 rounded text-[8px] font-black ${
                          item.type === 'SAC' ? 'bg-indigo-500/15 text-indigo-400' : 'bg-teal-500/15 text-teal-400'
                        }`}>
                          {item.type || 'HSN'}
                        </span>
                      </td>
                      <td className="p-3 font-mono font-bold text-slate-100 tracking-wider">
                        {code}
                      </td>
                      <td className="p-3 font-medium text-slate-300 truncate max-w-xs" title={desc}>
                        {desc}
                      </td>
                      <td className="p-3 text-center font-mono font-bold text-teal-400">
                        {item.igst || 0}%
                      </td>
                      <td className="p-3 text-center" onClick={e => e.stopPropagation()}>
                        <button 
                          onClick={() => handleDeleteCode(code)}
                          className="p-1 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded transition-colors"
                          title="Delete from database table"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

