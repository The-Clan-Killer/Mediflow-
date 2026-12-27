import React, { useState, useEffect, useMemo } from 'react';
import { 
  Upload, Download, FileCode, CheckCircle2, AlertCircle, AlertTriangle, Sparkles, 
  Copy, Check, RefreshCw, FileText, FileSpreadsheet, Layers, ArrowRight,
  Database, ShieldCheck, Eye, HelpCircle, Code2, Trash2, Edit3, Save, X,
  RotateCcw, Search, Filter, Sliders, ExternalLink, ChevronDown, ChevronRight,
  ArrowUpRight, Landmark, ShoppingCart, Receipt, UserCheck, BookOpen, Clock
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { 
  ImportCategory, 
  SoftwarePreset, 
  FileFormat, 
  StagingBatchSummary, 
  StagingVoucherRecord, 
  StagingMasterRecord, 
  StagingBankRecord,
  ImportAuditLog,
  parseXmlAccountingFile, 
  parseSpreadsheetAccountingData, 
  commitImportBatch, 
  rollbackImportBatch, 
  downloadAccountingTemplate,
  validateGstin,
  cleanNumber,
  normalizeDate
} from '../../../lib/accountingImportEngine';
import { KEYS, getStoreData, updateStoreData } from '../../../lib/dataStore';

interface AccountingImportSystemProps {
  triggerToast: (msg: string) => void;
  defaultCategory?: ImportCategory;
  onNavigateToAccounts?: () => void;
}

export function AccountingImportSystem({
  triggerToast,
  defaultCategory = 'VOUCHERS',
  onNavigateToAccounts
}: AccountingImportSystemProps) {
  // Navigation & Category state
  const [activeTab, setActiveTab] = useState<'IMPORT' | 'AUDIT_TRAIL' | 'TEMPLATES'>('IMPORT');
  const [category, setCategory] = useState<ImportCategory>(defaultCategory);
  const [softwarePreset, setSoftwarePreset] = useState<SoftwarePreset>('TALLY_PRIME');

  // Input & Parse state
  const [rawText, setRawText] = useState<string>('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [isParsing, setIsParsing] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [activeBatch, setActiveBatch] = useState<StagingBatchSummary | null>(null);

  // Staging Filters & Edits
  const [filterStatus, setFilterStatus] = useState<'ALL' | 'VALID' | 'WARNING' | 'ERROR'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [editingRowId, setEditingRowId] = useState<string | null>(null);
  const [editFormData, setEditFormData] = useState<any>({});
  const [isCommitting, setIsCommitting] = useState<boolean>(false);

  // Audit Logs state
  const [auditLogs, setAuditLogs] = useState<ImportAuditLog[]>([]);

  useEffect(() => {
    loadAuditLogs();
  }, []);

  const loadAuditLogs = () => {
    const logs = getStoreData(KEYS.IMPORTED_LOGS) || [];
    setAuditLogs(Array.isArray(logs) ? logs : []);
  };

  // -------------------------------------------------------------
  // File Upload & Parsing Handlers
  // -------------------------------------------------------------

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    processFile(file);
  };

  const processFile = (file: File) => {
    setFileName(file.name);
    setIsParsing(true);

    const fNameLower = file.name.toLowerCase();

    if (fNameLower.endsWith('.xml')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          setRawText(content);
          const parsed = parseXmlAccountingFile(content, softwarePreset);
          parsed.fileName = file.name;
          setActiveBatch(parsed);
          triggerToast(`Parsed ${parsed.totalRows} XML records from ${file.name}!`);
        } catch (err: any) {
          triggerToast(`XML Parse Error: ${err.message}`);
        } finally {
          setIsParsing(false);
        }
      };
      reader.readAsText(file);
    } else if (fNameLower.endsWith('.xlsx') || fNameLower.endsWith('.xls') || fNameLower.endsWith('.csv')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.SheetNames[0];
          const rows: any[] = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheet]);
          
          const format: FileFormat = fNameLower.endsWith('.csv') ? 'CSV' : 'XLSX';
          const parsed = parseSpreadsheetAccountingData(rows, category, softwarePreset, file.name, format);
          setActiveBatch(parsed);
          triggerToast(`Parsed ${parsed.totalRows} spreadsheet rows from ${file.name}!`);
        } catch (err: any) {
          triggerToast(`Spreadsheet Error: ${err.message}`);
        } finally {
          setIsParsing(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fNameLower.endsWith('.json')) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const content = event.target?.result as string;
          const parsedJson = JSON.parse(content);
          const rows = Array.isArray(parsedJson) ? parsedJson : (parsedJson.data || [parsedJson]);
          const parsed = parseSpreadsheetAccountingData(rows, category, softwarePreset, file.name, 'JSON');
          setActiveBatch(parsed);
          triggerToast(`Parsed ${parsed.totalRows} JSON entries!`);
        } catch (err: any) {
          triggerToast(`JSON Parse Error: ${err.message}`);
        } finally {
          setIsParsing(false);
        }
      };
      reader.readAsText(file);
    } else {
      triggerToast('Unsupported file format. Please upload .xlsx, .csv, .xml, or .json.');
      setIsParsing(false);
    }
  };

  // Quick Demo Data Ingestion
  const handleLoadDemoDataset = () => {
    setIsParsing(true);
    setTimeout(() => {
      if (category === 'VOUCHERS') {
        const demoXml = `<?xml version="1.0" encoding="UTF-8"?>
<Transactions>
  <Voucher>
    <VoucherType>Sales</VoucherType>
    <VoucherNo>SL-2026-DEMO-01</VoucherNo>
    <Date>2026-07-20</Date>
    <PartyName>Apollo Central Pharmacy</PartyName>
    <PartyGstin>27AAAAA5555M1Z9</PartyGstin>
    <Amount>24500.00</Amount>
    <PaymentMode>Bank</PaymentMode>
    <Narration>Bulk seasonal antibiotic procurement batch</Narration>
    <LineItem>
      <ItemName>Amoxicillin 500mg Caps</ItemName>
      <BatchNo>AMX-771</BatchNo>
      <Qty>100</Qty>
      <Rate>150.00</Rate>
      <GstRate>12</GstRate>
      <Total>16800.00</Total>
    </LineItem>
    <LineItem>
      <ItemName>Azithromycin 500mg Tabs</ItemName>
      <BatchNo>AZI-902</BatchNo>
      <Qty>50</Qty>
      <Rate>137.50</Rate>
      <GstRate>12</GstRate>
      <Total>7700.00</Total>
    </LineItem>
  </Voucher>
  <Voucher>
    <VoucherType>Purchase</VoucherType>
    <VoucherNo>PUR-2026-DEMO-99</VoucherNo>
    <Date>2026-07-21</Date>
    <PartyName>Cipla Healthcare Distributors</PartyName>
    <PartyGstin>27BBBBB4444N2Z8</PartyGstin>
    <Amount>36000.00</Amount>
    <PaymentMode>Credit</PaymentMode>
    <Narration>Monsoon emergency stock inward consignment</Narration>
    <LineItem>
      <ItemName>Paracetamol 650mg Tabs</ItemName>
      <BatchNo>PCM-884</BatchNo>
      <Qty>400</Qty>
      <Rate>80.36</Rate>
      <GstRate>12</GstRate>
      <Total>36000.00</Total>
    </LineItem>
  </Voucher>
  <Voucher>
    <VoucherType>Payment</VoucherType>
    <VoucherNo>PAY-2026-DEMO-44</VoucherNo>
    <Date>2026-07-22</Date>
    <PartyName>Cipla Healthcare Distributors</PartyName>
    <Amount>30000.00</Amount>
    <PaymentMode>Bank</PaymentMode>
    <Narration>Part payment via RTGS settlement</Narration>
  </Voucher>
</Transactions>`;
        const parsed = parseXmlAccountingFile(demoXml, 'TALLY_PRIME');
        parsed.fileName = 'Sample_Tally_Vouchers.xml';
        setActiveBatch(parsed);
      } else if (category === 'MASTERS') {
        const demoRows = [
          { Name: 'Fortis Healthcare Hospital', Group: 'Sundry Debtors', Phone: '022-28192000', GSTIN: '27AAAAA5555M1Z9', OpeningBalance: 75000, BalanceType: 'Dr' },
          { Name: 'Sun Pharmaceutical Ltd', Group: 'Sundry Creditors', Phone: '022-66442000', GSTIN: '27BBBBB4444N2Z8', OpeningBalance: 52000, BalanceType: 'Cr' },
          { Name: 'Cefixime 200mg Tablets', Group: 'Antibiotics', Unit: 'STRIP', PurchasePrice: 90, MRP: 135, GST: 12, HSN: '30049099', OpeningQty: 250 },
          { Name: 'Montelukast 10mg Tablets', Group: 'Respiratory', Unit: 'STRIP', PurchasePrice: 65, MRP: 98, GST: 12, HSN: '30049099', OpeningQty: 180 }
        ];
        const parsed = parseSpreadsheetAccountingData(demoRows, 'MASTERS', 'MEDIFLOW_STANDARD', 'Demo_Pharma_Masters.xlsx', 'XLSX');
        setActiveBatch(parsed);
      } else {
        const demoBank = [
          { Date: '2026-07-20', RefNo: 'CMS-99201', Description: 'UPI Collection / Apollo OTC Client', Withdrawal: 0, Deposit: 24500, Balance: 485000 },
          { Date: '2026-07-21', RefNo: 'RTGS-11829', Description: 'RTGS To Sun Pharma Creditor Settlement', Withdrawal: 30000, Deposit: 0, Balance: 455000 },
          { Date: '2026-07-22', RefNo: 'CHQ-88219', Description: 'Hospital Retainer Consultation Fee', Withdrawal: 0, Deposit: 12000, Balance: 467000 }
        ];
        const parsed = parseSpreadsheetAccountingData(demoBank, 'BANK_STATEMENT', 'MEDIFLOW_STANDARD', 'Demo_HDFC_Bank_Statement.csv', 'CSV');
        setActiveBatch(parsed);
      }
      setIsParsing(false);
      triggerToast('Loaded realistic pharmaceutical sample dataset into staging!');
    }, 400);
  };

  // -------------------------------------------------------------
  // Staging Inline Editing & Remediation
  // -------------------------------------------------------------

  const handleStartEditRow = (row: any) => {
    setEditingRowId(row.stagingId);
    setEditFormData({ ...row });
  };

  const handleCancelEdit = () => {
    setEditingRowId(null);
    setEditFormData({});
  };

  const handleSaveEditRow = () => {
    if (!activeBatch || !editingRowId) return;

    if (activeBatch.category === 'VOUCHERS') {
      const updatedVouchers = activeBatch.vouchers.map(v => {
        if (v.stagingId !== editingRowId) return v;
        const errors: string[] = [];
        const warnings: string[] = [];

        const amt = cleanNumber(editFormData.amount);
        if (amt <= 0) errors.push('Amount must be positive');
        if (!editFormData.dr_ledger || !editFormData.cr_ledger) errors.push('Both ledgers required');
        if (editFormData.dr_ledger === editFormData.cr_ledger) errors.push('Debit and Credit ledgers cannot match');

        if (editFormData.party_gstin) {
          const gVal = validateGstin(editFormData.party_gstin);
          if (!gVal.isValid) warnings.push(gVal.message || 'Invalid GSTIN');
        }

        return {
          ...v,
          voucher_no: editFormData.voucher_no || v.voucher_no,
          voucher_type: editFormData.voucher_type || v.voucher_type,
          date: normalizeDate(editFormData.date),
          dr_ledger: editFormData.dr_ledger || v.dr_ledger,
          cr_ledger: editFormData.cr_ledger || v.cr_ledger,
          amount: amt,
          party_gstin: editFormData.party_gstin || undefined,
          narration: editFormData.narration || v.narration,
          status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
          errors,
          warnings,
          isEdited: true
        } as StagingVoucherRecord;
      });

      // Recalculate summary metrics
      const validV = updatedVouchers.filter(v => v.status !== 'ERROR');
      setActiveBatch({
        ...activeBatch,
        vouchers: updatedVouchers,
        validRows: validV.length,
        errorRows: updatedVouchers.length - validV.length,
        financialMetrics: {
          ...activeBatch.financialMetrics,
          totalDebits: validV.reduce((s, v) => s + v.amount, 0),
          totalCredits: validV.reduce((s, v) => s + v.amount, 0),
          grossInvoicedVolume: validV
            .filter(v => v.voucher_type === 'Sales (F8)' || v.voucher_type === 'Purchase (F9)')
            .reduce((s, v) => s + v.amount, 0)
        }
      });
    }

    setEditingRowId(null);
    triggerToast('Row corrections updated in staging table!');
  };

  const handleDeleteStagingRow = (stagingId: string) => {
    if (!activeBatch) return;
    if (activeBatch.category === 'VOUCHERS') {
      const remaining = activeBatch.vouchers.filter(v => v.stagingId !== stagingId);
      const validV = remaining.filter(v => v.status !== 'ERROR');
      setActiveBatch({
        ...activeBatch,
        vouchers: remaining,
        totalRows: remaining.length,
        validRows: validV.length,
        errorRows: remaining.length - validV.length,
        financialMetrics: {
          ...activeBatch.financialMetrics,
          totalDebits: validV.reduce((s, v) => s + v.amount, 0),
          totalCredits: validV.reduce((s, v) => s + v.amount, 0)
        }
      });
    } else if (activeBatch.category === 'MASTERS') {
      const remaining = activeBatch.masters.filter(m => m.stagingId !== stagingId);
      setActiveBatch({
        ...activeBatch,
        masters: remaining,
        totalRows: remaining.length,
        validRows: remaining.filter(m => m.status !== 'ERROR').length
      });
    } else {
      const remaining = activeBatch.bankTxns.filter(b => b.stagingId !== stagingId);
      setActiveBatch({
        ...activeBatch,
        bankTxns: remaining,
        totalRows: remaining.length,
        validRows: remaining.filter(b => b.status !== 'ERROR').length
      });
    }
    triggerToast('Record removed from staging batch.');
  };

  // Quick Auto-Fix Actions
  const handleAutoFixDates = () => {
    if (!activeBatch || activeBatch.category !== 'VOUCHERS') return;
    const fixed = activeBatch.vouchers.map(v => ({
      ...v,
      date: normalizeDate(v.date),
      isEdited: true
    }));
    setActiveBatch({ ...activeBatch, vouchers: fixed });
    triggerToast('Standardized all date strings to statutory YYYY-MM-DD!');
  };

  const handleAutoFixMissingLedgers = () => {
    if (!activeBatch || activeBatch.category !== 'VOUCHERS') return;
    const fixed = activeBatch.vouchers.map(v => {
      let dr = v.dr_ledger;
      let cr = v.cr_ledger;
      if (!dr) dr = v.voucher_type === 'Sales (F8)' ? 'Retail OTC Customer' : 'Cash Account';
      if (!cr) cr = v.voucher_type === 'Purchase (F9)' ? 'Pharma Supplier' : 'Sales Account';
      const errors = v.errors.filter(e => !e.includes('ledgers required'));
      return {
        ...v,
        dr_ledger: dr,
        cr_ledger: cr,
        errors,
        status: errors.length > 0 ? 'ERROR' : (v.warnings.length > 0 ? 'WARNING' : 'VALID'),
        isEdited: true
      };
    });
    setActiveBatch({
      ...activeBatch,
      vouchers: fixed,
      validRows: fixed.filter(v => v.status !== 'ERROR').length,
      errorRows: fixed.filter(v => v.status === 'ERROR').length
    });
    triggerToast('Resolved missing ledger accounts with default standard heads!');
  };

  // -------------------------------------------------------------
  // Transactional Commit Execution
  // -------------------------------------------------------------

  const handleCommitBatch = () => {
    if (!activeBatch) return;
    if (activeBatch.validRows === 0) {
      triggerToast('No valid records found in staging. Fix errors before committing.');
      return;
    }

    setIsCommitting(true);
    setTimeout(() => {
      try {
        const result = commitImportBatch(activeBatch, `Imported from ${activeBatch.fileName}`);
        triggerToast(result.message);
        loadAuditLogs();
        setActiveBatch(null);
        setFileName(null);
        setRawText('');
      } catch (err: any) {
        triggerToast(`Commit Failed: ${err.message}`);
      } finally {
        setIsCommitting(false);
      }
    }, 600);
  };

  // Rollback Action
  const handleRollbackBatch = (batchId: string) => {
    if (!window.confirm(`Are you sure you want to rollback batch ${batchId}? This will reverse all posted vouchers, invoices, and inventory modifications.`)) {
      return;
    }

    const res = rollbackImportBatch(batchId);
    triggerToast(res.message);
    loadAuditLogs();
  };

  // Filtered Rows for View
  const filteredVouchers = useMemo(() => {
    if (!activeBatch || activeBatch.category !== 'VOUCHERS') return [];
    return activeBatch.vouchers.filter(v => {
      if (filterStatus === 'VALID' && v.status !== 'VALID') return false;
      if (filterStatus === 'WARNING' && v.status !== 'WARNING') return false;
      if (filterStatus === 'ERROR' && v.status !== 'ERROR') return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return (
          v.voucher_no.toLowerCase().includes(q) ||
          v.dr_ledger.toLowerCase().includes(q) ||
          v.cr_ledger.toLowerCase().includes(q) ||
          (v.party_gstin && v.party_gstin.toLowerCase().includes(q))
        );
      }
      return true;
    });
  }, [activeBatch, filterStatus, searchQuery]);

  const filteredMasters = useMemo(() => {
    if (!activeBatch || activeBatch.category !== 'MASTERS') return [];
    return activeBatch.masters.filter(m => {
      if (filterStatus === 'VALID' && m.status !== 'VALID') return false;
      if (filterStatus === 'WARNING' && m.status !== 'WARNING') return false;
      if (filterStatus === 'ERROR' && m.status !== 'ERROR') return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return m.name.toLowerCase().includes(q) || m.group_or_category.toLowerCase().includes(q);
      }
      return true;
    });
  }, [activeBatch, filterStatus, searchQuery]);

  const filteredBank = useMemo(() => {
    if (!activeBatch || activeBatch.category !== 'BANK_STATEMENT') return [];
    return activeBatch.bankTxns.filter(b => {
      if (filterStatus === 'VALID' && b.status !== 'VALID') return false;
      if (filterStatus === 'WARNING' && b.status !== 'WARNING') return false;
      if (filterStatus === 'ERROR' && b.status !== 'ERROR') return false;
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        return b.ref_no.toLowerCase().includes(q) || b.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [activeBatch, filterStatus, searchQuery]);

  // -------------------------------------------------------------
  // RENDER UI
  // -------------------------------------------------------------

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 text-slate-100 overflow-hidden font-sans">
      
      {/* Top Header Banner */}
      <div className="border-b border-white/10 bg-slate-900/80 px-6 py-4 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 shrink-0 shadow-md">
        <div>
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-500/10 rounded-xl border border-indigo-500/30 text-indigo-400">
              <Database className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-black font-mono tracking-tight text-white">
                  Accounting Import System
                </h1>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 uppercase tracking-widest font-mono">
                  v3.8 Enterprise
                </span>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 uppercase tracking-widest font-mono">
                  Double-Entry Enforced
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Ingest Tally Prime XML, Marg ERP, Busy, Excel & CSV files with atomic multi-store synchronization & 1-click rollback.
              </p>
            </div>
          </div>
        </div>

        {/* Top Actions & Sub-Navigation */}
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10">
            <button
              onClick={() => setActiveTab('IMPORT')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'IMPORT' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Upload className="w-3.5 h-3.5" />
              Import Hub
            </button>
            <button
              onClick={() => setActiveTab('AUDIT_TRAIL')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'AUDIT_TRAIL' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Clock className="w-3.5 h-3.5" />
              Audit Trail ({auditLogs.length})
            </button>
            <button
              onClick={() => setActiveTab('TEMPLATES')}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                activeTab === 'TEMPLATES' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-white'
              }`}
            >
              <Download className="w-3.5 h-3.5" />
              Templates
            </button>
          </div>

          {onNavigateToAccounts && (
            <button
              onClick={onNavigateToAccounts}
              className="px-3 py-1.5 bg-slate-900 hover:bg-slate-800 text-slate-300 hover:text-white border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center gap-1.5"
            >
              <ArrowRight className="w-3.5 h-3.5 text-indigo-400" />
              Accounts VEGE
            </button>
          )}
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">

        {/* TAB 1: IMPORT & STAGING HUB */}
        {activeTab === 'IMPORT' && (
          <div className="space-y-6">
            
            {/* Sourcing Profile & Category Selector Bar */}
            <div className="bg-slate-900/60 border border-white/10 rounded-2xl p-5 shadow-lg flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-mono font-bold uppercase text-slate-400">Import Target:</span>
                <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10">
                  <button
                    onClick={() => { setCategory('VOUCHERS'); setActiveBatch(null); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                      category === 'VOUCHERS' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    Vouchers (Sales/Purch/JV)
                  </button>
                  <button
                    onClick={() => { setCategory('MASTERS'); setActiveBatch(null); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                      category === 'MASTERS' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <BookOpen className="w-3.5 h-3.5" />
                    Masters (Ledgers & Stock)
                  </button>
                  <button
                    onClick={() => { setCategory('BANK_STATEMENT'); setActiveBatch(null); }}
                    className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold transition-all flex items-center gap-1.5 ${
                      category === 'BANK_STATEMENT' ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    <Landmark className="w-3.5 h-3.5" />
                    Bank Statement (BRS)
                  </button>
                </div>
              </div>

              {/* Software Source Profile */}
              <div className="flex items-center gap-3">
                <span className="text-xs font-mono font-bold uppercase text-slate-400">Software Source:</span>
                <select
                  value={softwarePreset}
                  onChange={e => setSoftwarePreset(e.target.value as SoftwarePreset)}
                  className="bg-slate-950 border border-white/10 text-xs font-mono text-white rounded-xl px-3 py-1.5 focus:border-indigo-500 outline-none"
                >
                  <option value="TALLY_PRIME">Tally Prime / ERP 9 (Standard XML & DayBook)</option>
                  <option value="MARG_ERP">Marg ERP 9+ (Pharma Register CSV/Excel)</option>
                  <option value="BUSY">Busy Accounting Software</option>
                  <option value="QUICKBOOKS">QuickBooks / Zoho Books (Standard CSV)</option>
                  <option value="MEDIFLOW_STANDARD">MediFlow Universal Standard (Excel/CSV)</option>
                  <option value="CUSTOM">Custom Schema Mapper</option>
                </select>

                <button
                  onClick={handleLoadDemoDataset}
                  className="px-3 py-1.5 bg-indigo-500/10 hover:bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-mono font-bold rounded-xl transition-all flex items-center gap-1.5"
                >
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Load Demo Data
                </button>
              </div>
            </div>

            {/* DRAG AND DROP ZONE */}
            {!activeBatch && (
              <div
                onDragOver={e => { e.preventDefault(); setIsDragging(true); }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={e => {
                  e.preventDefault();
                  setIsDragging(false);
                  const f = e.dataTransfer.files?.[0];
                  if (f) processFile(f);
                }}
                className={`border-2 border-dashed rounded-2xl p-10 flex flex-col items-center justify-center text-center transition-all bg-slate-900/40 relative ${
                  isDragging ? 'border-indigo-500 bg-indigo-950/20 scale-[0.99]' : 'border-white/10 hover:border-white/20'
                }`}
              >
                <input
                  type="file"
                  id="acc-import-file-input"
                  accept=".xml,.xlsx,.xls,.csv,.json,.txt"
                  className="hidden"
                  onChange={handleFileUpload}
                />
                <label htmlFor="acc-import-file-input" className="cursor-pointer flex flex-col items-center justify-center space-y-3 w-full h-full">
                  <div className="p-4 bg-indigo-500/10 rounded-2xl border border-indigo-500/20 text-indigo-400">
                    <Upload className="w-8 h-8" />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-white font-mono">
                      Drag & Drop Accounting File Here
                    </h3>
                    <p className="text-xs text-slate-400 mt-1">
                      or <span className="text-indigo-400 font-bold underline">browse files</span> from your computer
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-3 text-[10px] font-mono text-slate-400 bg-slate-950/60 px-4 py-2 rounded-xl border border-white/5">
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      XML (Tally Prime / Schema)
                    </span>
                    <span className="text-white/20">|</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />
                      Excel (.xlsx, .xls)
                    </span>
                    <span className="text-white/20">|</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-cyan-400" />
                      CSV & Semicolon Delimited
                    </span>
                    <span className="text-white/20">|</span>
                    <span className="flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-amber-400" />
                      JSON Interchange
                    </span>
                  </div>
                </label>
              </div>
            )}

            {/* STAGING WORKSPACE: DISPLAYED WHEN DATA IS PARSED */}
            {activeBatch && (
              <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 shadow-2xl space-y-6">
                
                {/* Batch Header & Metrics Strip */}
                <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 pb-6 border-b border-white/10">
                  <div className="space-y-1">
                    <div className="flex items-center gap-3">
                      <span className="px-2.5 py-0.5 rounded-md text-[10px] font-mono font-bold bg-indigo-500/20 text-indigo-400 border border-indigo-500/40">
                        {activeBatch.batchId}
                      </span>
                      <h2 className="text-base font-bold text-white font-mono flex items-center gap-2">
                        {activeBatch.fileName}
                      </h2>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-white/5 text-slate-300">
                        {activeBatch.fileFormat} • {activeBatch.softwarePreset}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 font-mono">
                      Staging preview loaded at {new Date(activeBatch.importedAt).toLocaleTimeString()}. Review validation status before committing.
                    </p>
                  </div>

                  {/* Summary Metric Counters */}
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="bg-slate-950 px-3 py-2 rounded-xl border border-white/10">
                      <span className="block text-[9px] font-mono uppercase text-slate-500">Total Rows</span>
                      <span className="text-sm font-mono font-bold text-white">{activeBatch.totalRows}</span>
                    </div>
                    <div className="bg-slate-950 px-3 py-2 rounded-xl border border-emerald-500/20">
                      <span className="block text-[9px] font-mono uppercase text-emerald-500">Valid</span>
                      <span className="text-sm font-mono font-bold text-emerald-400">{activeBatch.validRows}</span>
                    </div>
                    {activeBatch.warningRows > 0 && (
                      <div className="bg-slate-950 px-3 py-2 rounded-xl border border-amber-500/20">
                        <span className="block text-[9px] font-mono uppercase text-amber-500">Warnings</span>
                        <span className="text-sm font-mono font-bold text-amber-400">{activeBatch.warningRows}</span>
                      </div>
                    )}
                    {activeBatch.errorRows > 0 && (
                      <div className="bg-slate-950 px-3 py-2 rounded-xl border border-rose-500/20">
                        <span className="block text-[9px] font-mono uppercase text-rose-500">Errors</span>
                        <span className="text-sm font-mono font-bold text-rose-400">{activeBatch.errorRows}</span>
                      </div>
                    )}
                    {activeBatch.category === 'VOUCHERS' && (
                      <div className="bg-slate-950 px-3 py-2 rounded-xl border border-indigo-500/20">
                        <span className="block text-[9px] font-mono uppercase text-indigo-400">Total Volume</span>
                        <span className="text-sm font-mono font-bold text-indigo-300">
                          ₹{activeBatch.financialMetrics.totalDebits.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </span>
                      </div>
                    )}

                    <button
                      onClick={() => { setActiveBatch(null); setFileName(null); }}
                      className="p-2 hover:bg-white/10 rounded-xl text-slate-400 hover:text-white transition-colors"
                      title="Clear Staging"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Staging Control Toolbar & Filters */}
                <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                  {/* Filter Status Tabs */}
                  <div className="flex items-center gap-2">
                    <div className="flex bg-slate-950 p-1 rounded-xl border border-white/10">
                      <button
                        onClick={() => setFilterStatus('ALL')}
                        className={`px-3 py-1 rounded-lg text-xs font-mono font-bold ${
                          filterStatus === 'ALL' ? 'bg-white/10 text-white' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        All ({activeBatch.totalRows})
                      </button>
                      <button
                        onClick={() => setFilterStatus('VALID')}
                        className={`px-3 py-1 rounded-lg text-xs font-mono font-bold ${
                          filterStatus === 'VALID' ? 'bg-emerald-500/20 text-emerald-400' : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        Valid ({activeBatch.validRows})
                      </button>
                      {activeBatch.warningRows > 0 && (
                        <button
                          onClick={() => setFilterStatus('WARNING')}
                          className={`px-3 py-1 rounded-lg text-xs font-mono font-bold ${
                            filterStatus === 'WARNING' ? 'bg-amber-500/20 text-amber-400' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Warnings ({activeBatch.warningRows})
                        </button>
                      )}
                      {activeBatch.errorRows > 0 && (
                        <button
                          onClick={() => setFilterStatus('ERROR')}
                          className={`px-3 py-1 rounded-lg text-xs font-mono font-bold ${
                            filterStatus === 'ERROR' ? 'bg-rose-500/20 text-rose-400' : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          Errors ({activeBatch.errorRows})
                        </button>
                      )}
                    </div>

                    {/* Search */}
                    <div className="relative">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-500" />
                      <input
                        type="text"
                        placeholder="Filter rows..."
                        value={searchQuery}
                        onChange={e => setSearchQuery(e.target.value)}
                        className="pl-8 pr-3 py-1.5 bg-slate-950 border border-white/10 rounded-xl text-xs font-mono text-white focus:border-indigo-500 outline-none w-48"
                      />
                    </div>
                  </div>

                  {/* Auto-Fix & Commit Buttons */}
                  <div className="flex flex-wrap items-center gap-2">
                    {activeBatch.category === 'VOUCHERS' && (
                      <>
                        <button
                          onClick={handleAutoFixDates}
                          className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-900 border border-white/10 text-[11px] font-mono text-slate-300 rounded-xl flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3 text-cyan-400" />
                          Fix Dates
                        </button>
                        <button
                          onClick={handleAutoFixMissingLedgers}
                          className="px-2.5 py-1.5 bg-slate-950 hover:bg-slate-900 border border-white/10 text-[11px] font-mono text-slate-300 rounded-xl flex items-center gap-1"
                        >
                          <Sliders className="w-3 h-3 text-emerald-400" />
                          Auto-Resolve Ledgers
                        </button>
                      </>
                    )}

                    <button
                      onClick={handleCommitBatch}
                      disabled={isCommitting || activeBatch.validRows === 0}
                      className={`px-4 py-1.5 rounded-xl text-xs font-mono font-bold transition-all flex items-center gap-2 shadow-lg ${
                        activeBatch.validRows > 0 && !isCommitting
                          ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-900/30 cursor-pointer'
                          : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                      }`}
                    >
                      {isCommitting ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Posting Journals...</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="w-3.5 h-3.5" />
                          <span>Commit {activeBatch.validRows} Records to ERP</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* TABLE 1: VOUCHERS TABLE */}
                {activeBatch.category === 'VOUCHERS' && (
                  <div className="border border-white/10 rounded-xl overflow-x-auto bg-slate-950 max-h-[500px]">
                    <table className="w-full text-left text-xs font-mono text-slate-300 border-collapse">
                      <thead className="bg-slate-900/90 sticky top-0 border-b border-white/10 text-[10px] uppercase text-slate-400 tracking-wider">
                        <tr>
                          <th className="p-3">Status</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Voucher No</th>
                          <th className="p-3">Debit Ledger (Dr)</th>
                          <th className="p-3">Credit Ledger (Cr)</th>
                          <th className="p-3 text-right">Amount (₹)</th>
                          <th className="p-3">GSTIN</th>
                          <th className="p-3">Items</th>
                          <th className="p-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredVouchers.map((v, i) => {
                          const isEditing = editingRowId === v.stagingId;

                          return (
                            <tr key={v.stagingId} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                              {/* Status Badge */}
                              <td className="p-3 whitespace-nowrap">
                                {v.status === 'VALID' ? (
                                  <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold flex items-center gap-1 w-max">
                                    <Check className="w-3 h-3" /> Valid
                                  </span>
                                ) : v.status === 'WARNING' ? (
                                  <span className="px-2 py-0.5 rounded bg-amber-500/10 text-amber-400 border border-amber-500/20 text-[10px] font-bold flex items-center gap-1 w-max" title={v.warnings.join('; ')}>
                                    <AlertTriangle className="w-3 h-3" /> Warning
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold flex items-center gap-1 w-max" title={v.errors.join('; ')}>
                                    <AlertCircle className="w-3 h-3" /> Error
                                  </span>
                                )}
                              </td>

                              {/* Date */}
                              <td className="p-3 whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="date"
                                    value={editFormData.date}
                                    onChange={e => setEditFormData({ ...editFormData, date: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono"
                                  />
                                ) : (
                                  v.date
                                )}
                              </td>

                              {/* Type */}
                              <td className="p-3 whitespace-nowrap">
                                {isEditing ? (
                                  <select
                                    value={editFormData.voucher_type}
                                    onChange={e => setEditFormData({ ...editFormData, voucher_type: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono"
                                  >
                                    <option value="Sales (F8)">Sales (F8)</option>
                                    <option value="Purchase (F9)">Purchase (F9)</option>
                                    <option value="Payment (F5)">Payment (F5)</option>
                                    <option value="Receipt (F6)">Receipt (F6)</option>
                                    <option value="Journal (F7)">Journal (F7)</option>
                                    <option value="Contra (F4)">Contra (F4)</option>
                                    <option value="Credit Note">Credit Note</option>
                                    <option value="Debit Note">Debit Note</option>
                                  </select>
                                ) : (
                                  <span className="px-1.5 py-0.5 rounded bg-white/10 text-slate-200 text-[10px]">
                                    {v.voucher_type}
                                  </span>
                                )}
                              </td>

                              {/* Voucher No */}
                              <td className="p-3 font-bold text-white whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editFormData.voucher_no}
                                    onChange={e => setEditFormData({ ...editFormData, voucher_no: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono"
                                  />
                                ) : (
                                  v.voucher_no
                                )}
                              </td>

                              {/* Dr Ledger */}
                              <td className="p-3 whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editFormData.dr_ledger}
                                    onChange={e => setEditFormData({ ...editFormData, dr_ledger: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono w-36"
                                  />
                                ) : (
                                  <span className="text-emerald-300">{v.dr_ledger}</span>
                                )}
                              </td>

                              {/* Cr Ledger */}
                              <td className="p-3 whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editFormData.cr_ledger}
                                    onChange={e => setEditFormData({ ...editFormData, cr_ledger: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono w-36"
                                  />
                                ) : (
                                  <span className="text-indigo-300">{v.cr_ledger}</span>
                                )}
                              </td>

                              {/* Amount */}
                              <td className="p-3 text-right font-bold text-white whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="number"
                                    value={editFormData.amount}
                                    onChange={e => setEditFormData({ ...editFormData, amount: e.target.value })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono w-24 text-right"
                                  />
                                ) : (
                                  `₹${v.amount.toLocaleString(undefined, { minimumFractionDigits: 2 })}`
                                )}
                              </td>

                              {/* GSTIN */}
                              <td className="p-3 whitespace-nowrap">
                                {isEditing ? (
                                  <input
                                    type="text"
                                    value={editFormData.party_gstin || ''}
                                    onChange={e => setEditFormData({ ...editFormData, party_gstin: e.target.value.toUpperCase() })}
                                    className="bg-slate-900 border border-white/20 rounded px-2 py-1 text-white text-xs font-mono w-32 uppercase"
                                  />
                                ) : (
                                  v.party_gstin ? (
                                    <span className="text-slate-400 text-[10px]">{v.party_gstin}</span>
                                  ) : (
                                    <span className="text-slate-600">-</span>
                                  )
                                )}
                              </td>

                              {/* Line Items Count */}
                              <td className="p-3 whitespace-nowrap">
                                {v.line_items.length > 0 ? (
                                  <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px]">
                                    {v.line_items.length} items
                                  </span>
                                ) : (
                                  <span className="text-slate-600 text-[10px]">Direct JV</span>
                                )}
                              </td>

                              {/* Actions */}
                              <td className="p-3 text-center whitespace-nowrap">
                                {isEditing ? (
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      onClick={handleSaveEditRow}
                                      className="p-1 bg-emerald-500/20 hover:bg-emerald-500 text-emerald-400 hover:text-white rounded"
                                      title="Save"
                                    >
                                      <Save className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={handleCancelEdit}
                                      className="p-1 bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white rounded"
                                      title="Cancel"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="flex items-center justify-center gap-1.5">
                                    <button
                                      onClick={() => handleStartEditRow(v)}
                                      className="p-1 hover:bg-white/10 text-indigo-400 rounded"
                                      title="Edit Record"
                                    >
                                      <Edit3 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      onClick={() => handleDeleteStagingRow(v.stagingId)}
                                      className="p-1 hover:bg-white/10 text-rose-400 rounded"
                                      title="Delete Record"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* TABLE 2: MASTERS TABLE */}
                {activeBatch.category === 'MASTERS' && (
                  <div className="border border-white/10 rounded-xl overflow-x-auto bg-slate-950 max-h-[500px]">
                    <table className="w-full text-left text-xs font-mono text-slate-300 border-collapse">
                      <thead className="bg-slate-900/90 sticky top-0 border-b border-white/10 text-[10px] uppercase text-slate-400 tracking-wider">
                        <tr>
                          <th className="p-3">Status</th>
                          <th className="p-3">Type</th>
                          <th className="p-3">Name</th>
                          <th className="p-3">Group / Category</th>
                          <th className="p-3 text-right">Opening Balance</th>
                          <th className="p-3">GSTIN / Tax ID</th>
                          <th className="p-3">Contact</th>
                          <th className="p-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredMasters.map(m => (
                          <tr key={m.stagingId} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 whitespace-nowrap">
                              {m.status === 'VALID' ? (
                                <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                                  Valid
                                </span>
                              ) : (
                                <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold">
                                  Error
                                </span>
                              )}
                            </td>
                            <td className="p-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-indigo-500/10 text-indigo-400 text-[10px]">
                                {m.master_type}
                              </span>
                            </td>
                            <td className="p-3 font-bold text-white whitespace-nowrap">{m.name}</td>
                            <td className="p-3 text-slate-400 whitespace-nowrap">{m.group_or_category}</td>
                            <td className="p-3 text-right font-bold text-white whitespace-nowrap">
                              ₹{(m.opening_balance || 0).toLocaleString()} {m.balance_type || 'Dr'}
                            </td>
                            <td className="p-3 text-slate-400 whitespace-nowrap">{m.gstin || '-'}</td>
                            <td className="p-3 text-slate-400 whitespace-nowrap">{m.phone || '-'}</td>
                            <td className="p-3 text-center whitespace-nowrap">
                              <button
                                onClick={() => handleDeleteStagingRow(m.stagingId)}
                                className="p-1 hover:bg-white/10 text-rose-400 rounded"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* TABLE 3: BANK STATEMENTS TABLE */}
                {activeBatch.category === 'BANK_STATEMENT' && (
                  <div className="border border-white/10 rounded-xl overflow-x-auto bg-slate-950 max-h-[500px]">
                    <table className="w-full text-left text-xs font-mono text-slate-300 border-collapse">
                      <thead className="bg-slate-900/90 sticky top-0 border-b border-white/10 text-[10px] uppercase text-slate-400 tracking-wider">
                        <tr>
                          <th className="p-3">Status</th>
                          <th className="p-3">Date</th>
                          <th className="p-3">Ref / Cheque No</th>
                          <th className="p-3">Description / Narration</th>
                          <th className="p-3 text-right">Withdrawal (Dr)</th>
                          <th className="p-3 text-right">Deposit (Cr)</th>
                          <th className="p-3 text-right">Balance</th>
                          <th className="p-3 text-center">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredBank.map(b => (
                          <tr key={b.stagingId} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                            <td className="p-3 whitespace-nowrap">
                              <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 text-[10px] font-bold">
                                Valid
                              </span>
                            </td>
                            <td className="p-3 whitespace-nowrap">{b.date}</td>
                            <td className="p-3 font-bold text-white whitespace-nowrap">{b.ref_no}</td>
                            <td className="p-3 text-slate-300 whitespace-nowrap">{b.description}</td>
                            <td className="p-3 text-right text-rose-400 whitespace-nowrap">
                              {b.withdrawal > 0 ? `₹${b.withdrawal.toLocaleString()}` : '-'}
                            </td>
                            <td className="p-3 text-right text-emerald-400 whitespace-nowrap">
                              {b.deposit > 0 ? `₹${b.deposit.toLocaleString()}` : '-'}
                            </td>
                            <td className="p-3 text-right font-bold text-white whitespace-nowrap">
                              ₹{b.balance.toLocaleString()}
                            </td>
                            <td className="p-3 text-center whitespace-nowrap">
                              <button
                                onClick={() => handleDeleteStagingRow(b.stagingId)}
                                className="p-1 hover:bg-white/10 text-rose-400 rounded"
                                title="Delete"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* TAB 2: AUDIT TRAIL & ROLLBACK HISTORY */}
        {activeTab === 'AUDIT_TRAIL' && (
          <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 shadow-xl space-y-6">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-4 border-b border-white/10">
              <div>
                <h3 className="text-base font-bold text-white font-mono flex items-center gap-2">
                  <Clock className="w-4 h-4 text-indigo-400" />
                  Import Audit Trail & Rollback History
                </h3>
              </div>

              <button
                onClick={loadAuditLogs}
                className="px-3 py-1.5 bg-slate-950 hover:bg-slate-900 border border-white/10 text-xs font-mono text-slate-300 rounded-xl flex items-center gap-1.5"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Refresh Log
              </button>
            </div>

            {auditLogs.length === 0 ? (
              <div className="text-center py-12 text-slate-500 font-mono text-xs">
                No import batches committed yet. Upload your first dataset from the Import Hub.
              </div>
            ) : (
              <div className="border border-white/10 rounded-xl overflow-hidden bg-slate-950">
                <table className="w-full text-left text-xs font-mono text-slate-300 border-collapse">
                  <thead className="bg-slate-900/90 border-b border-white/10 text-[10px] uppercase text-slate-400 tracking-wider">
                    <tr>
                      <th className="p-3">Batch ID</th>
                      <th className="p-3">Timestamp</th>
                      <th className="p-3">File Name</th>
                      <th className="p-3">Category</th>
                      <th className="p-3 text-right">Committed Records</th>
                      <th className="p-3 text-right">Gross Financial Volume</th>
                      <th className="p-3">Status</th>
                      <th className="p-3 text-center">Safety Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogs.map((log) => (
                      <tr key={log.batchId} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                        <td className="p-3 font-bold text-indigo-400 whitespace-nowrap">{log.batchId}</td>
                        <td className="p-3 text-slate-400 whitespace-nowrap">
                          {new Date(log.importedAt).toLocaleString()}
                        </td>
                        <td className="p-3 text-white whitespace-nowrap">{log.fileName}</td>
                        <td className="p-3 whitespace-nowrap">
                          <span className="px-2 py-0.5 rounded bg-white/10 text-slate-300 text-[10px]">
                            {log.category}
                          </span>
                        </td>
                        <td className="p-3 text-right font-bold text-white whitespace-nowrap">
                          {log.committedRecords} rows
                        </td>
                        <td className="p-3 text-right font-bold text-emerald-400 whitespace-nowrap">
                          ₹{log.grossAmount.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                        </td>
                        <td className="p-3 whitespace-nowrap">
                          {log.status === 'COMMITTED' ? (
                            <span className="px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
                              COMMITTED
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded bg-rose-500/10 text-rose-400 border border-rose-500/20 text-[10px] font-bold">
                              ROLLED BACK
                            </span>
                          )}
                        </td>
                        <td className="p-3 text-center whitespace-nowrap">
                          {log.status === 'COMMITTED' ? (
                            <button
                              onClick={() => handleRollbackBatch(log.batchId)}
                              className="px-2.5 py-1 bg-rose-600/10 hover:bg-rose-600 text-rose-400 hover:text-white border border-rose-500/30 text-[10px] font-bold rounded-lg transition-all flex items-center gap-1 mx-auto"
                              title="Reverse Batch"
                            >
                              <RotateCcw className="w-3 h-3" />
                              Rollback
                            </button>
                          ) : (
                            <span className="text-[10px] text-slate-600 font-mono">Reversed</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DOWNLOADABLE SCHEMAS & TEMPLATES */}
        {activeTab === 'TEMPLATES' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Box 1: Vouchers */}
            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-xl">
              <div className="space-y-3">
                <div className="p-3 bg-indigo-500/10 rounded-xl w-max text-indigo-400">
                  <Receipt className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white font-mono uppercase">
                  Transaction Vouchers
                </h3>
              </div>

              <div className="space-y-2 pt-4 border-t border-white/5">
                <button
                  onClick={() => downloadAccountingTemplate('VOUCHERS', 'xlsx', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-indigo-600/10 hover:bg-indigo-600 text-indigo-400 hover:text-white border border-indigo-500/30 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Download Excel (.xlsx)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('VOUCHERS', 'csv', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-slate-300 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Download CSV (.csv)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('VOUCHERS', 'xml', 'TALLY_PRIME')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-emerald-400 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Download Tally Prime XML
                </button>
              </div>
            </div>

            {/* Box 2: Masters */}
            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-xl">
              <div className="space-y-3">
                <div className="p-3 bg-emerald-500/10 rounded-xl w-max text-emerald-400">
                  <BookOpen className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white font-mono uppercase">
                  Master Catalogues
                </h3>
              </div>

              <div className="space-y-2 pt-4 border-t border-white/5">
                <button
                  onClick={() => downloadAccountingTemplate('MASTERS', 'xlsx', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-emerald-600/10 hover:bg-emerald-600 text-emerald-400 hover:text-white border border-emerald-500/30 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Download Excel (.xlsx)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('MASTERS', 'csv', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-slate-300 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Download CSV (.csv)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('MASTERS', 'xml', 'TALLY_PRIME')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-emerald-400 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Download Tally Prime XML
                </button>
              </div>
            </div>

            {/* Box 3: Bank Statements */}
            <div className="bg-slate-900/80 border border-white/10 rounded-2xl p-6 flex flex-col justify-between space-y-6 shadow-xl">
              <div className="space-y-3">
                <div className="p-3 bg-cyan-500/10 rounded-xl w-max text-cyan-400">
                  <Landmark className="w-6 h-6" />
                </div>
                <h3 className="text-base font-bold text-white font-mono uppercase">
                  Bank Statements (BRS)
                </h3>
              </div>

              <div className="space-y-2 pt-4 border-t border-white/5">
                <button
                  onClick={() => downloadAccountingTemplate('BANK_STATEMENT', 'xlsx', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-cyan-600/10 hover:bg-cyan-600 text-cyan-400 hover:text-white border border-cyan-500/30 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  Download Excel (.xlsx)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('BANK_STATEMENT', 'csv', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-slate-300 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileText className="w-3.5 h-3.5" />
                  Download CSV (.csv)
                </button>
                <button
                  onClick={() => downloadAccountingTemplate('BANK_STATEMENT', 'xml', 'MEDIFLOW_STANDARD')}
                  className="w-full py-2 bg-slate-950 hover:bg-white/5 text-cyan-400 border border-white/10 text-xs font-mono font-bold rounded-xl transition-all flex items-center justify-center gap-2"
                >
                  <FileCode className="w-3.5 h-3.5" />
                  Download XML (.xml)
                </button>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
