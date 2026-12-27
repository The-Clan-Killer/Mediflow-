import React, { useState, useEffect, useRef } from 'react';
import { Building2, Plus, LayoutDashboard, LogIn, HardDrive, ChevronDown, Search, Check, ShieldAlert, Clock, X, UploadCloud, FileCode, CheckCircle2, AlertCircle, Database, RefreshCw, ArrowLeft, Sparkles, Trash2, AlertTriangle, Shield, Sun, Moon } from 'lucide-react';
import { getStoreData, updateStoreData, importCompanyBackup, deleteCompany } from '../lib/dataStore';

const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry"
];

export function StateSelect({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredStates = INDIAN_STATES.filter(state =>
    state.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <input type="hidden" name="state" value={value} />
      
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus-within:border-indigo-500 outline-none transition-colors flex items-center justify-between cursor-pointer"
      >
        <span className={value ? "text-white" : "text-slate-400"}>
          {value || "Select State..."}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-slate-950 border border-white/10 rounded-lg shadow-2xl max-h-60 flex flex-col p-2 space-y-1">
          <div className="flex items-center gap-2 px-2 py-1.5 border-b border-white/5 bg-black/30 rounded mb-1">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input 
              type="text" 
              placeholder="Search state..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-none text-xs text-white focus:outline-none placeholder-slate-500"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="overflow-y-auto max-h-40 space-y-0.5 custom-scrollbar pr-1">
            {filteredStates.length === 0 ? (
              <div className="text-center py-3 text-slate-500 text-xs">No states found</div>
            ) : (
              filteredStates.map(state => (
                <button
                  key={state}
                  type="button"
                  onClick={() => {
                    onChange(state);
                    setIsOpen(false);
                    setSearchQuery('');
                  }}
                  className={`w-full text-left px-3 py-2 rounded text-xs transition-colors flex items-center justify-between ${
                    value === state 
                      ? "bg-indigo-600/35 text-indigo-300 font-medium" 
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <span>{state}</span>
                  {value === state && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

const COUNTRIES_LIST = [
  "India",
  "United States",
  "United Kingdom",
  "United Arab Emirates",
  "Singapore",
  "Australia",
  "Canada",
  "Bangladesh",
  "Nepal",
  "Sri Lanka",
  "Maldives",
  "Saudi Arabia",
  "Germany",
  "France",
  "Japan"
];

export function CountrySelect({ value, onChange }: { value: string; onChange: (val: string) => void }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredCountries = COUNTRIES_LIST.filter(country =>
    country.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div ref={containerRef} className="relative w-full">
      <input type="hidden" name="country" value={value} />
      
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className="w-full bg-black/50 border border-white/10 rounded p-2.5 text-xs text-white focus-within:border-indigo-500 outline-none transition-colors flex items-center justify-between cursor-pointer"
      >
        <span className={value ? "text-white" : "text-slate-400"}>
          {value || "Select Country..."}
        </span>
        <ChevronDown className={`w-4 h-4 text-slate-400 transition-transform ${isOpen ? "rotate-180" : ""}`} />
      </div>

      {isOpen && (
        <div className="absolute left-0 right-0 z-50 mt-1 bg-slate-950 border border-white/10 rounded-lg shadow-2xl max-h-60 flex flex-col p-2 space-y-1">
          <div className="flex items-center gap-2 px-2 py-1.5 border-b border-white/5 bg-black/30 rounded mb-1">
            <Search className="w-3.5 h-3.5 text-slate-500 shrink-0" />
            <input 
              type="text" 
              placeholder="Search country..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-none text-xs text-white focus:outline-none placeholder-slate-500"
              autoFocus
              onClick={(e) => e.stopPropagation()}
            />
          </div>

          <div className="overflow-y-auto max-h-40 space-y-0.5 custom-scrollbar pr-1">
            {filteredCountries.length === 0 ? (
              <div className="text-center py-3 text-slate-500 text-xs">No countries found</div>
            ) : (
              filteredCountries.map(country => (
                <button
                  key={country}
                  type="button"
                  onClick={() => {
                    onChange(country);
                    setIsOpen(false);
                    setSearchQuery('');
                  }}
                  className={`w-full text-left px-3 py-2 rounded text-xs transition-colors flex items-center justify-between ${
                    value === country 
                      ? "bg-indigo-600/35 text-indigo-300 font-medium" 
                      : "text-slate-300 hover:bg-white/5"
                  }`}
                >
                  <span>{country}</span>
                  {value === country && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                </button>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export function CompanySelection({ onSelectCompany, onCancel }: { onSelectCompany: (id: string | null) => void, onCancel?: () => void }) {
  const [companies, setCompanies] = useState<any[]>([]);
  const [view, setView] = useState<'welcome' | 'select' | 'create' | 'restore'>('welcome');
  const [theme, setTheme] = useState<'dark' | 'light'>(() => (localStorage.getItem('LANDING_THEME') as 'dark' | 'light') || 'dark');
  const [selectedState, setSelectedState] = useState('');
  const [selectedCountry, setSelectedCountry] = useState('India');
  const [idleNotice, setIdleNotice] = useState<string | null>(null);

  // Delete Company Modal State
  const [companyToDelete, setCompanyToDelete] = useState<any | null>(null);
  const [confirmInput, setConfirmInput] = useState('');
  const [deleteNotification, setDeleteNotification] = useState<string | null>(null);

  // Search filter for select view
  const [searchQuery, setSearchQuery] = useState('');

  // Restore Backup States
  const [backupContent, setBackupContent] = useState('');
  const [backupFileName, setBackupFileName] = useState('');
  const [customCompanyName, setCustomCompanyName] = useState('');
  const [restoreStatus, setRestoreStatus] = useState<{ success?: boolean; error?: string; summary?: any } | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const reason = localStorage.getItem('IDLE_LOGOUT_REASON');
    if (reason) {
      setIdleNotice(reason);
      localStorage.removeItem('IDLE_LOGOUT_REASON');
    }

    let stored = getStoreData('COMPANIES');
    if (!stored || !Array.isArray(stored)) {
      stored = [];
    } else {
      stored = stored.filter((c: any) => c.id !== 'COMP-DEMO123' && !c.isDemo);
    }
    updateStoreData('COMPANIES', stored);
    setCompanies(stored);

    // Default to 'select' if companies exist, otherwise stay on 'welcome'
    if (stored.length > 0) {
      setView('select');
    } else {
      setView('welcome');
    }
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    setTheme(newTheme);
    localStorage.setItem('LANDING_THEME', newTheme);
  };

  const handleDeleteConfirm = () => {
    if (!companyToDelete) return;

    deleteCompany(companyToDelete.id);
    const updated = companies.filter(c => c.id !== companyToDelete.id);
    setCompanies(updated);

    setDeleteNotification(`Company "${companyToDelete.companyName}" was deleted.`);
    setCompanyToDelete(null);
    setConfirmInput('');

    if (updated.length === 0) {
      setView('welcome');
    }

    setTimeout(() => {
      setDeleteNotification(null);
    }, 4000);
  };

  const handleCreateCompany = (e: React.FormEvent) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    const data = Object.fromEntries(fd.entries());
    const companyId = 'COMP-' + Math.floor(100000 + Math.random() * 900000);
    const newCompany = {
      ...data,
      id: companyId,
      createdAt: new Date().toISOString()
    };
    
    const updatedCompanies = [...companies, newCompany];
    setCompanies(updatedCompanies);
    updateStoreData('COMPANIES', updatedCompanies);
    
    // Automatically select the new company
    onSelectCompany(companyId);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setBackupFileName(file.name);
    const defaultName = file.name.replace(/\.[^/.]+$/, '').replace(/_|-/g, ' ').toUpperCase();
    setCustomCompanyName(defaultName);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      setBackupContent(text || '');
      setRestoreStatus(null);
    };
    reader.readAsText(file);
  };

  const handleLoadSampleBackup = () => {
    const sampleData = {
      companyName: "Apex Healthcare Ltd",
      financialYear: "2026-27",
      mediflow_inventory_items: [
        { id: "ITEM-101", name: "Paracetamol 500mg", hsnCode: "3004", category: "Analgesic", gstRate: 12, unit: "STRIP", purchasePrice: 15, sellingPrice: 25 },
        { id: "ITEM-102", name: "Amoxicillin 250mg Capsule", hsnCode: "3004", category: "Antibiotics", gstRate: 12, unit: "STRIP", purchasePrice: 45, sellingPrice: 75 },
        { id: "ITEM-103", name: "Cetirizine 10mg", hsnCode: "3004", category: "Antihistamine", gstRate: 12, unit: "BOX", purchasePrice: 20, sellingPrice: 35 }
      ],
      mediflow_accounts: [
        { ledger: "Apollo Pharmacy Delhi", group: "Sundry Debtors", balance: 25000, type: "Dr" },
        { ledger: "Cipla Lifesciences", group: "Sundry Creditors", balance: 68000, type: "Cr" }
      ],
      mediflow_sales_bills: [
        { invoiceNo: "INV-2026-001", customerName: "Apollo Pharmacy Delhi", grandTotal: 12500, date: "2026-07-20" }
      ]
    };

    const text = JSON.stringify(sampleData, null, 2);
    setBackupContent(text);
    setBackupFileName("apex_healthcare_backup.json");
    setCustomCompanyName("Apex Healthcare Ltd");
    setRestoreStatus(null);
  };

  const handleRestoreBackup = () => {
    if (!backupContent.trim()) {
      setRestoreStatus({ error: "Please upload or paste backup data file first." });
      return;
    }

    setIsProcessing(true);
    setRestoreStatus(null);

    setTimeout(() => {
      try {
        const result = importCompanyBackup(backupContent, customCompanyName);
        
        let stored = getStoreData('COMPANIES') || [];
        setCompanies(stored);

        setRestoreStatus({
          success: true,
          summary: result
        });

        setTimeout(() => {
          onSelectCompany(result.companyId);
        }, 800);

      } catch (err: any) {
        setRestoreStatus({
          error: "Failed to parse backup file: " + (err.message || "Invalid JSON or XML format")
        });
      } finally {
        setIsProcessing(false);
      }
    }, 300);
  };

  const filteredCompanies = companies.filter(c => 
    c.companyName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.gstin?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    c.financialYear?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const isDark = theme === 'dark';

  return (
    <div className={`min-h-screen w-full font-sans flex flex-col justify-between overflow-x-hidden transition-colors duration-300 ${
      isDark ? 'bg-[#050811] text-slate-100' : 'bg-slate-50 text-slate-800'
    }`}>
      {/* Top Main Container: Split View */}
      <div className="flex-1 flex flex-col md:flex-row min-h-0 relative">

        {/* ================= LEFT SIDEBAR ================= */}
        <div className={`w-full md:w-80 lg:w-96 flex-shrink-0 p-6 flex flex-col justify-between relative overflow-hidden transition-all duration-300 ${
          isDark 
            ? 'bg-[#0a0f1d] border-b md:border-b-0 md:border-r border-white/10' 
            : 'bg-gradient-to-b from-[#0c4eb8] via-[#026cb6] to-[#00a896] text-white'
        }`}>
          {/* Subtle Background Graphic Motifs */}
          <div className="absolute top-10 -right-10 opacity-10 pointer-events-none">
            <svg width="240" height="240" viewBox="0 0 100 100" fill="currentColor">
              <path d="M40 10h20v30h30v20H60v30H40V60H10V40h30V10z" />
            </svg>
          </div>
          <div className="absolute bottom-0 left-0 right-0 h-32 opacity-20 pointer-events-none bg-no-repeat bg-bottom bg-cover" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1440 320'%3E%3Cpath fill='%2300f2fe' fill-opacity='1' d='M0,192L48,197.3C96,203,192,213,288,202.7C384,192,480,160,576,165.3C672,171,768,213,864,224C960,235,1056,213,1152,186.7C1248,160,1344,128,1392,112L1440,96L1440,320L1392,320C1344,320,1248,320,1152,320C1056,320,960,320,864,320C768,320,672,320,576,320C480,320,384,320,288,320C192,320,96,320,48,320L0,320Z'%3E%3C/path%3E%3C/svg%3E")`
          }} />

          {/* Top Brand Section */}
          <div className="relative z-10 mb-8">
            <div className="flex items-center gap-3">
              {/* Logo Symbol Icon */}
              <div className="w-12 h-12 rounded-2xl bg-gradient-to-tr from-cyan-500 to-blue-600 p-0.5 shadow-lg shadow-cyan-500/30 flex items-center justify-center shrink-0">
                <div className="w-full h-full bg-[#071328] rounded-[14px] flex items-center justify-center relative overflow-hidden">
                  <svg className="w-7 h-7 text-cyan-400" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7V2z" />
                    <path d="M4 12h3l1.5-3 2.5 6 2-4 1.5 1h3.5" fill="none" stroke="#00f2fe" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                  </svg>
                </div>
              </div>
              <div>
                <h1 className="text-xl font-extrabold tracking-tight flex items-center gap-1">
                  <span className={isDark ? "text-white" : "text-white"}>Mediflow</span>
                  <span className="text-cyan-400 font-black">ERP</span>
                </h1>
                <p className={`text-[11px] font-medium tracking-wide uppercase ${isDark ? "text-slate-400" : "text-blue-100"}`}>
                  Enterprise Resource Planning
                </p>
              </div>
            </div>
          </div>

          {/* Navigation Action Cards */}
          <div className="relative z-10 space-y-3.5 my-auto py-4">
            
            {/* 1. Create New Company Button */}
            <button
              onClick={() => setView('create')}
              className={`w-full p-4 rounded-2xl transition-all duration-200 flex items-center justify-between text-left group border ${
                view === 'create'
                  ? isDark 
                    ? 'bg-blue-900/40 border-cyan-400 shadow-lg shadow-cyan-500/20 text-white' 
                    : 'bg-white border-cyan-300 shadow-xl text-slate-900 ring-2 ring-cyan-400'
                  : isDark
                    ? 'bg-[#10192e] border-white/10 hover:border-cyan-500/40 hover:bg-[#162340] text-slate-200'
                    : 'bg-white/95 hover:bg-white text-slate-800 border-transparent shadow-md hover:shadow-lg'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center relative ${
                  isDark ? 'bg-cyan-500/15 border border-cyan-500/30 text-cyan-400' : 'bg-blue-50 text-blue-600 border border-blue-200'
                }`}>
                  <Building2 className="w-5 h-5" />
                  <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full flex items-center justify-center text-[10px] font-bold ${
                    isDark ? 'bg-cyan-400 text-black' : 'bg-blue-600 text-white'
                  }`}>
                    +
                  </div>
                </div>
                <div>
                  <span className="font-bold text-sm block">Create New</span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Company</span>
                </div>
              </div>
              <ChevronDown className="w-5 h-5 -rotate-90 opacity-60 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

            {/* 2. Load Company Button */}
            <button
              onClick={() => setView('restore')}
              className={`w-full p-4 rounded-2xl transition-all duration-200 flex items-center justify-between text-left group border ${
                view === 'restore'
                  ? isDark 
                    ? 'bg-blue-900/40 border-cyan-400 shadow-lg shadow-cyan-500/20 text-white' 
                    : 'bg-white border-cyan-300 shadow-xl text-slate-900 ring-2 ring-cyan-400'
                  : isDark
                    ? 'bg-[#10192e] border-white/10 hover:border-cyan-500/40 hover:bg-[#162340] text-slate-200'
                    : 'bg-white/95 hover:bg-white text-slate-800 border-transparent shadow-md hover:shadow-lg'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-teal-500/15 border border-teal-500/30 text-teal-400' : 'bg-teal-50 text-teal-600 border border-teal-200'
                }`}>
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm block">Load</span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Company</span>
                </div>
              </div>
              <ChevronDown className="w-5 h-5 -rotate-90 opacity-60 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

            {/* 3. Select Company Button */}
            <button
              onClick={() => setView('select')}
              className={`w-full p-4 rounded-2xl transition-all duration-200 flex items-center justify-between text-left group border ${
                view === 'select'
                  ? isDark 
                    ? 'bg-blue-900/40 border-cyan-400 shadow-lg shadow-cyan-500/20 text-white' 
                    : 'bg-white border-cyan-300 shadow-xl text-slate-900 ring-2 ring-cyan-400'
                  : isDark
                    ? 'bg-[#10192e] border-white/10 hover:border-cyan-500/40 hover:bg-[#162340] text-slate-200'
                    : 'bg-white/95 hover:bg-white text-slate-800 border-transparent shadow-md hover:shadow-lg'
              }`}
            >
              <div className="flex items-center gap-3.5">
                <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                  isDark ? 'bg-indigo-500/15 border border-indigo-500/30 text-indigo-400' : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                }`}>
                  <Building2 className="w-5 h-5" />
                </div>
                <div>
                  <span className="font-bold text-sm block">Select</span>
                  <span className={`text-xs ${isDark ? 'text-slate-400' : 'text-slate-500'}`}>Company</span>
                </div>
              </div>
              <ChevronDown className="w-5 h-5 -rotate-90 opacity-60 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
            </button>

          </div>

          {/* Bottom Sidebar Watermark Details */}
          <div className="relative z-10 pt-4 border-t border-white/10 flex items-center justify-between">
            <span className={`text-xs font-mono ${isDark ? 'text-slate-500' : 'text-blue-100'}`}>
              {companies.length} {companies.length === 1 ? 'Company' : 'Companies'} Registered
            </span>
            <button
              onClick={() => setView('welcome')}
              className={`text-xs font-semibold hover:underline flex items-center gap-1 ${
                isDark ? 'text-cyan-400' : 'text-white'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Welcome Stage
            </button>
          </div>

        </div>

        {/* ================= RIGHT MAIN STAGE ================= */}
        <div className={`flex-1 flex flex-col justify-center items-center p-6 md:p-12 relative overflow-y-auto ${
          isDark ? 'bg-[#050811]' : 'bg-slate-50'
        }`}>

          {/* Background Ambient Design (No dots) */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden select-none">
            {isDark ? (
              <>
                {/* Dark Theme Ambient Glow Orbs */}
                <div className="absolute -top-32 -right-32 w-[500px] h-[500px] bg-cyan-500/10 rounded-full blur-[110px]" />
                <div className="absolute -bottom-32 -left-32 w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[130px]" />
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-indigo-600/5 rounded-full blur-[140px]" />

                {/* Top Subtle Light Flare Line */}
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-cyan-500/25 to-transparent" />

                {/* Subtle Abstract Medical Pulse / Wave Overlay */}
                <svg className="absolute inset-0 w-full h-full text-cyan-400/5" preserveAspectRatio="none" viewBox="0 0 1200 800" fill="none">
                  <path d="M-100 600 C 200 400, 400 700, 700 450 C 1000 200, 1100 500, 1300 300" stroke="currentColor" strokeWidth="1.5" />
                  <path d="M-100 400 C 300 200, 500 500, 800 250 C 1000 100, 1150 350, 1300 150" stroke="currentColor" strokeWidth="1" strokeDasharray="6 6" />
                </svg>

                {/* Watermark Medical Symbol */}
                <div className="absolute bottom-12 right-12 opacity-[0.03] text-cyan-300 pointer-events-none transform rotate-12">
                  <svg width="320" height="320" viewBox="0 0 100 100" fill="currentColor">
                    <path d="M40 10h20v30h30v20H60v30H40V60H10V40h30V10z" />
                  </svg>
                </div>
              </>
            ) : (
              <>
                {/* Light Theme Ambient Background Accent */}
                <div className="absolute -top-32 -right-32 w-[450px] h-[450px] bg-blue-200/30 rounded-full blur-[100px]" />
                <div className="absolute -bottom-32 -left-32 w-[450px] h-[450px] bg-teal-200/30 rounded-full blur-[100px]" />
                <div className="absolute top-0 left-0 right-0 h-[1px] bg-gradient-to-r from-transparent via-blue-400/20 to-transparent" />
              </>
            )}
          </div>
          
          {/* Notifications / Alerts Overlay */}
          <div className="w-full max-w-2xl relative z-20 space-y-3 mb-6">
            {deleteNotification && (
              <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-xl p-4 flex items-center justify-between text-emerald-300 shadow-xl animate-fadeIn">
                <div className="flex items-center gap-2.5 text-xs font-semibold">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                  <span>{deleteNotification}</span>
                </div>
                <button onClick={() => setDeleteNotification(null)} className="text-emerald-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {idleNotice && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-4 flex items-start justify-between gap-3 text-amber-200 shadow-xl animate-fadeIn">
                <div className="flex items-start gap-3">
                  <div className="p-2 bg-amber-500/20 rounded-lg text-amber-400 shrink-0 mt-0.5">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="font-bold text-amber-300 text-sm">Auto Logout Activated</h4>
                    <p className="text-xs text-amber-200/90 mt-0.5 leading-relaxed">{idleNotice}</p>
                  </div>
                </div>
                <button onClick={() => setIdleNotice(null)} className="text-amber-400 hover:text-white">
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* VIEW 1: WELCOME HERO STAGE */}
          {view === 'welcome' && (
            <div className="flex flex-col items-center justify-center text-center my-auto py-12 relative z-10 animate-fadeIn max-w-lg w-full">
              {/* Giant Central 3D Medical Cross Logo */}
              <div className="relative mb-8 group cursor-pointer" onClick={() => setView(companies.length > 0 ? 'select' : 'create')}>
                <div className="absolute inset-0 bg-cyan-500/20 blur-3xl rounded-full transform group-hover:scale-125 transition-transform duration-500" />
                <div className="w-36 h-36 md:w-44 md:h-44 rounded-3xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 p-1 shadow-2xl shadow-cyan-500/30 flex items-center justify-center relative">
                  <div className={`w-full h-full rounded-[22px] flex items-center justify-center relative overflow-hidden ${
                    isDark ? 'bg-[#081024]' : 'bg-white'
                  }`}>
                    <svg className="w-24 h-24 text-cyan-400 filter drop-shadow-lg" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7V2z" />
                      <path d="M3 12h4l1.5-3 2.5 6 2-4 1.5 1h7" fill="none" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                  </div>
                </div>
              </div>

              {/* Central Title Header */}
              <h1 className="text-3xl md:text-5xl font-black tracking-tight mb-3">
                <span className={isDark ? "text-white" : "text-[#0f327a]"}>Mediflow </span>
                <span className="text-cyan-400">ERP</span>
              </h1>

              {/* Accent Line with Plus Badge */}
              <div className="flex items-center gap-3 my-3 w-48 mx-auto">
                <div className={`h-[1px] flex-1 ${isDark ? 'bg-gradient-to-r from-transparent to-cyan-500/50' : 'bg-gradient-to-r from-transparent to-cyan-600/50'}`} />
                <span className="text-cyan-400 font-bold text-lg">+</span>
                <div className={`h-[1px] flex-1 ${isDark ? 'bg-gradient-to-l from-transparent to-cyan-500/50' : 'bg-gradient-to-l from-transparent to-cyan-600/50'}`} />
              </div>

              {/* Tagline */}
              <p className={`text-lg md:text-xl font-medium mt-1 ${
                isDark ? 'text-slate-300' : 'text-slate-700'
              }`}>
                Welcome to <span className={isDark ? "text-cyan-300 font-bold" : "text-blue-700 font-bold"}>Mediflow ERP</span>
              </p>

              {/* Quick Action Prompt */}
              <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
                {companies.length > 0 ? (
                  <button
                    onClick={() => setView('select')}
                    className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-sm shadow-xl shadow-cyan-500/25 transition-all flex items-center gap-2"
                  >
                    <Building2 className="w-4 h-4" /> Select Existing Company ({companies.length})
                  </button>
                ) : (
                  <button
                    onClick={() => setView('create')}
                    className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-sm shadow-xl shadow-cyan-500/25 transition-all flex items-center gap-2"
                  >
                    <Plus className="w-4 h-4" /> Get Started — Create Company
                  </button>
                )}
              </div>
            </div>
          )}

          {/* VIEW 2: SELECT COMPANY LIST */}
          {view === 'select' && (
            <div className="w-full max-w-2xl relative z-10 animate-fadeIn my-auto py-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className={`text-2xl font-bold tracking-tight ${isDark ? 'text-white' : 'text-slate-900'}`}>
                    Select Registered Company
                  </h2>
                </div>
                <button
                  onClick={() => setView('create')}
                  className="px-3.5 py-2 bg-cyan-500/10 hover:bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-xl font-bold text-xs transition-all flex items-center gap-1.5"
                >
                  <Plus className="w-3.5 h-3.5" /> Add Company
                </button>
              </div>

              {/* Search Bar */}
              {companies.length > 0 && (
                <div className={`mb-4 flex items-center gap-2 px-3.5 py-2.5 rounded-xl border ${
                  isDark ? 'bg-[#0a101f] border-white/10 text-white' : 'bg-white border-slate-200 text-slate-800'
                }`}>
                  <Search className="w-4 h-4 text-slate-400 shrink-0" />
                  <input
                    type="text"
                    placeholder="Search company by name, GSTIN, or FY..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent border-none text-xs outline-none"
                  />
                  {searchQuery && (
                    <button onClick={() => setSearchQuery('')} className="text-slate-400 hover:text-white text-xs">
                      Clear
                    </button>
                  )}
                </div>
              )}

              {/* Companies Cards Container */}
              <div className="space-y-3 max-h-[480px] overflow-y-auto pr-1 custom-scrollbar">
                {companies.length === 0 ? (
                  <div className={`p-10 text-center rounded-2xl border ${
                    isDark ? 'bg-[#0a101f] border-white/10' : 'bg-white border-slate-200'
                  }`}>
                    <HardDrive className="w-12 h-12 text-slate-400 mx-auto mb-3" />
                    <p className={`text-sm mb-4 ${isDark ? 'text-slate-300' : 'text-slate-700'}`}>
                      No company profiles created yet.
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <button
                        onClick={() => setView('create')}
                        className="px-4 py-2 bg-cyan-600 text-white rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5"
                      >
                        <Plus className="w-4 h-4" /> Create Company
                      </button>
                      <button
                        onClick={() => setView('restore')}
                        className="px-4 py-2 bg-emerald-600 text-white rounded-xl font-bold text-xs shadow-lg flex items-center gap-1.5"
                      >
                        <UploadCloud className="w-4 h-4" /> Load Backup
                      </button>
                    </div>
                  </div>
                ) : filteredCompanies.length === 0 ? (
                  <div className="py-8 text-center text-slate-400 text-xs">
                    No companies matching "{searchQuery}"
                  </div>
                ) : (
                  filteredCompanies.map((c) => (
                    <div
                      key={c.id}
                      className={`p-4 rounded-2xl border transition-all duration-200 flex items-center justify-between group ${
                        isDark 
                          ? 'bg-[#0d1629] border-white/10 hover:border-cyan-500/50 hover:bg-[#121f3a]' 
                          : 'bg-white border-slate-200 hover:border-blue-400 shadow-sm hover:shadow-md'
                      }`}
                    >
                      <div
                        onClick={() => onSelectCompany(c.id)}
                        className="flex-1 cursor-pointer pr-4"
                      >
                        <div className="flex items-center gap-2">
                          <Building2 className={`w-4 h-4 ${isDark ? 'text-cyan-400' : 'text-blue-600'}`} />
                          <h3 className={`font-bold text-base transition-colors ${
                            isDark ? 'text-white group-hover:text-cyan-300' : 'text-slate-900 group-hover:text-blue-600'
                          }`}>
                            {c.companyName}
                          </h3>
                        </div>
                        <div className={`flex flex-wrap items-center gap-3 text-xs mt-1.5 ${
                          isDark ? 'text-slate-400' : 'text-slate-500'
                        }`}>
                          <span>FY: <strong className={isDark ? "text-slate-200" : "text-slate-800"}>{c.financialYear || '2026-27'}</strong></span>
                          <span>•</span>
                          <span>State: <strong className={isDark ? "text-slate-200" : "text-slate-800"}>{c.state || 'Maharashtra'}</strong></span>
                          {c.gstin && (
                            <>
                              <span>•</span>
                              <span className="font-mono text-[11px]">GSTIN: {c.gstin}</span>
                            </>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          onClick={() => {
                            setCompanyToDelete(c);
                            setConfirmInput('');
                          }}
                          className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors"
                          title="Delete Company"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                        <button
                          onClick={() => onSelectCompany(c.id)}
                          className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-xs shadow-md transition-all flex items-center gap-1.5"
                        >
                          <span>Open</span>
                          <LogIn className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* VIEW 3: CREATE NEW COMPANY FORM */}
          {view === 'create' && (
            <div className="w-full max-w-lg relative z-10 animate-fadeIn my-auto py-4">
              <div className={`p-6 md:p-8 rounded-3xl border shadow-2xl ${
                isDark ? 'bg-[#0a101f] border-white/10' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center gap-3 mb-6 border-b border-white/10 pb-4">
                  <div className="w-10 h-10 rounded-2xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Create New Company</h2>
                  </div>
                </div>

                <form onSubmit={handleCreateCompany} className="space-y-4">
                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}>Company Name *</label>
                    <input
                      name="companyName"
                      required
                      placeholder="e.g. Medilabs Pharma Pvt Ltd"
                      className={`w-full rounded-xl p-2.5 text-xs outline-none border transition-colors ${
                        isDark 
                          ? 'bg-black/50 border-white/10 text-white focus:border-cyan-400' 
                          : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                      }`}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div>
                      <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}>Country</label>
                      <CountrySelect value={selectedCountry} onChange={setSelectedCountry} />
                    </div>

                    <div>
                      <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                        isDark ? 'text-slate-400' : 'text-slate-600'
                      }`}>State</label>
                      <StateSelect value={selectedState} onChange={setSelectedState} />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}>Financial Year</label>
                    <select
                      name="financialYear"
                      className={`w-full rounded-xl p-2.5 text-xs outline-none border transition-colors ${
                        isDark 
                          ? 'bg-black/50 border-white/10 text-white focus:border-cyan-400' 
                          : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                      }`}
                    >
                      <option value="2026-27">2026-27 (1-Apr-2026 to 31-Mar-2027)</option>
                      <option value="2025-26">2025-26 (1-Apr-2025 to 31-Mar-2026)</option>
                    </select>
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}>GSTIN (Optional)</label>
                    <input
                      name="gstin"
                      placeholder="e.g. 27AAAAA0000A1Z5"
                      className={`w-full rounded-xl p-2.5 text-xs uppercase font-mono outline-none border transition-colors ${
                        isDark 
                          ? 'bg-black/50 border-white/10 text-white focus:border-cyan-400' 
                          : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                      }`}
                    />
                  </div>

                  <div>
                    <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                      isDark ? 'text-slate-400' : 'text-slate-600'
                    }`}>PAN Number (Optional)</label>
                    <input
                      name="panNumber"
                      placeholder="e.g. ABCDE1234F"
                      className={`w-full rounded-xl p-2.5 text-xs uppercase font-mono outline-none border transition-colors ${
                        isDark 
                          ? 'bg-black/50 border-white/10 text-white focus:border-cyan-400' 
                          : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-blue-500'
                      }`}
                    />
                  </div>

                  <div className="flex items-center justify-end gap-3 pt-4 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => setView(companies.length > 0 ? 'select' : 'welcome')}
                      className={`px-4 py-2.5 rounded-xl text-xs font-semibold ${
                        isDark ? 'text-slate-400 hover:text-white hover:bg-white/5' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 text-white rounded-xl font-bold text-xs shadow-lg flex items-center gap-2"
                    >
                      <Plus className="w-4 h-4" /> Create Company
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* VIEW 4: LOAD COMPANY / RESTORE BACKUP */}
          {view === 'restore' && (
            <div className="w-full max-w-xl relative z-10 animate-fadeIn my-auto py-4">
              <div className={`p-6 md:p-8 rounded-3xl border shadow-2xl space-y-5 ${
                isDark ? 'bg-[#0a101f] border-white/10' : 'bg-white border-slate-200'
              }`}>
                <div className="flex items-center justify-between border-b border-white/10 pb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-2xl bg-teal-500/20 text-teal-400 flex items-center justify-center">
                      <UploadCloud className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className={`text-xl font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>Load Company Data</h2>
                    </div>
                  </div>
                  <button
                    onClick={() => setView(companies.length > 0 ? 'select' : 'welcome')}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1 ${
                      isDark ? 'bg-white/5 text-slate-300 hover:bg-white/10' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                    }`}
                  >
                    <ArrowLeft className="w-3.5 h-3.5" /> Back
                  </button>
                </div>

                {/* Dropzone */}
                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1.5 ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}>Upload Backup File (.json / .xml)</label>
                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${
                      isDark 
                        ? 'border-white/15 hover:border-teal-400 hover:bg-teal-500/5' 
                        : 'border-slate-300 hover:border-teal-500 hover:bg-teal-50/50'
                    }`}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".json,.xml"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                    <Database className="w-8 h-8 text-teal-400 mx-auto mb-2" />
                    <p className={`text-sm font-semibold ${isDark ? 'text-white' : 'text-slate-900'}`}>
                      {backupFileName ? backupFileName : "Click to browse backup file or drop here"}
                    </p>
                    <p className="text-xs text-slate-400 mt-1">Supports Mediflow JSON backups and Tally/Standard XML schemas</p>
                  </div>
                </div>

                {/* Quick Demo Backup Button */}
                <div className="flex items-center justify-between text-xs">
                  <span className={isDark ? 'text-slate-400' : 'text-slate-500'}>Don't have a file ready?</span>
                  <button
                    type="button"
                    onClick={handleLoadSampleBackup}
                    className="text-teal-400 font-bold hover:underline flex items-center gap-1"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Load Sample Demo Backup
                  </button>
                </div>

                {/* Company Name */}
                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}>Company Name (To be created)</label>
                  <input
                    type="text"
                    value={customCompanyName}
                    onChange={(e) => setCustomCompanyName(e.target.value)}
                    placeholder="e.g. Apex Healthcare Ltd"
                    className={`w-full rounded-xl p-2.5 text-xs outline-none border ${
                      isDark 
                        ? 'bg-black/50 border-white/10 text-white focus:border-teal-400' 
                        : 'bg-slate-50 border-slate-200 text-slate-900 focus:border-teal-500'
                    }`}
                  />
                </div>

                {/* Preview textarea */}
                <div>
                  <label className={`block text-[11px] font-bold uppercase tracking-wider mb-1 ${
                    isDark ? 'text-slate-400' : 'text-slate-600'
                  }`}>Backup Raw Preview</label>
                  <textarea
                    value={backupContent}
                    onChange={(e) => {
                      setBackupContent(e.target.value);
                      setRestoreStatus(null);
                    }}
                    placeholder="Paste backup JSON or XML content directly here..."
                    rows={4}
                    className={`w-full rounded-xl p-3 text-[11px] font-mono outline-none border resize-none custom-scrollbar ${
                      isDark 
                        ? 'bg-black/60 border-white/10 text-teal-300 focus:border-teal-400' 
                        : 'bg-slate-900 border-slate-700 text-teal-300 focus:border-teal-500'
                    }`}
                  />
                </div>

                {/* Status messages */}
                {restoreStatus?.error && (
                  <div className="p-3 bg-rose-500/10 border border-rose-500/20 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
                    <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                    <span>{restoreStatus.error}</span>
                  </div>
                )}

                {restoreStatus?.success && (
                  <div className="p-3 bg-emerald-500/15 border border-emerald-500/30 rounded-xl space-y-2 text-emerald-200 text-xs animate-fadeIn">
                    <div className="flex items-center gap-2 font-bold text-emerald-300 text-sm">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      <span>Company Data Restored Successfully!</span>
                    </div>
                    <p className="text-[11px] text-emerald-400">Opening company workspace...</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setView(companies.length > 0 ? 'select' : 'welcome')}
                    className={`px-4 py-2 rounded-xl text-xs font-semibold ${
                      isDark ? 'text-slate-400 hover:text-white' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleRestoreBackup}
                    disabled={isProcessing || !backupContent.trim()}
                    className="px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-600 text-white rounded-xl font-bold text-xs shadow-lg disabled:opacity-50 flex items-center gap-2"
                  >
                    {isProcessing ? (
                      <>
                        <RefreshCw className="w-4 h-4 animate-spin" /> Processing...
                      </>
                    ) : (
                      <>
                        <UploadCloud className="w-4 h-4" /> Restore & Launch Company
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          )}

        </div>

      </div>

      {/* ================= BOTTOM FOOTER BAR ================= */}
      <div className={`p-4 border-t flex flex-wrap items-center justify-between text-xs px-6 relative z-20 transition-colors ${
        isDark 
          ? 'bg-[#04070f] border-white/10 text-slate-400' 
          : 'bg-white border-slate-200 text-slate-600'
      }`}>
        <div className="flex items-center gap-2 font-medium">
          <Shield className="w-4 h-4 text-cyan-400 shrink-0" />
          <span>Version 1.0.0</span>
          <span>|</span>
          <span>© 2026 Mediflow ERP. All rights reserved.</span>
        </div>

        {/* Theme Mode Toggle Button */}
        <button
          onClick={toggleTheme}
          className={`px-3 py-1.5 rounded-xl font-bold text-xs border transition-all flex items-center gap-2 ${
            isDark 
              ? 'bg-white/5 border-white/10 hover:bg-white/10 text-cyan-300' 
              : 'bg-slate-100 border-slate-300 hover:bg-slate-200 text-blue-700'
          }`}
          title="Switch Theme"
        >
          {isDark ? (
            <>
              <Sun className="w-3.5 h-3.5 text-amber-400" />
              <span>Light Theme</span>
            </>
          ) : (
            <>
              <Moon className="w-3.5 h-3.5 text-indigo-600" />
              <span>Dark Theme</span>
            </>
          )}
        </button>
      </div>

      {/* Delete Confirmation Modal */}
      {companyToDelete && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-[#0c1322] border border-rose-500/30 rounded-3xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-rose-500/20 text-rose-400 flex items-center justify-center shrink-0">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-bold text-white">Delete Company</h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Are you sure you want to delete <strong className="text-white">{companyToDelete.companyName}</strong>?
                </p>
              </div>
            </div>

            <div className="bg-rose-950/40 border border-rose-500/20 rounded-2xl p-3 text-xs text-rose-300 space-y-1">
              <p className="font-semibold">⚠️ Irreversible Action:</p>
              <p>All sales invoices, purchase logs, inventory batches, ledgers, and database records will be erased.</p>
            </div>

            <div className="space-y-1.5">
              <label className="block text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Type <span className="text-rose-400 font-mono select-all">"{companyToDelete.companyName}"</span> or <span className="text-rose-400 font-mono select-all">"DELETE"</span>:
              </label>
              <input
                type="text"
                value={confirmInput}
                onChange={(e) => setConfirmInput(e.target.value)}
                className="w-full bg-black/60 border border-white/10 rounded-xl p-2.5 text-xs text-white focus:border-rose-500 outline-none font-mono"
                autoFocus
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-white/10">
              <button
                type="button"
                onClick={() => {
                  setCompanyToDelete(null);
                  setConfirmInput('');
                }}
                className="px-4 py-2 text-slate-400 hover:text-white text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={
                  confirmInput.trim().toLowerCase() !== companyToDelete.companyName.trim().toLowerCase() &&
                  confirmInput.trim() !== 'DELETE'
                }
                className="px-4 py-2 bg-rose-600 hover:bg-rose-500 disabled:opacity-40 text-white rounded-xl text-xs font-bold shadow-lg flex items-center gap-1.5"
              >
                <Trash2 className="w-3.5 h-3.5" /> Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}

