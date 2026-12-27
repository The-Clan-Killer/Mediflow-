import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import {
  Receipt,
  Landmark,
  Calendar,
  Settings,
  Plus,
  Trash2,
  Search,
  X,
  Check,
  CheckCircle2,
  ChevronDown,
  BookOpen,
  Printer,
  Save,
  Building2,
  Sparkles,
  AlertTriangle,
  ShieldCheck,
  Bell,
  Sun,
  ArrowRight,
  Info,
  Maximize2,
  Minimize2,
  Layers,
  FileText,
  RotateCcw,
  Zap,
  ExternalLink,
  Wallet
} from 'lucide-react';

import {
  VoucherType,
  GridRow,
  CompleteVoucher,
  LedgerAccount
} from './vegeTypes';

import { InlineLedgerModal } from './InlineLedgerModal';
import { VoucherPrintModal } from './VoucherPrintModal';
import { VoucherRegisterModal } from './VoucherRegisterModal';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';

interface VoucherEntryGridEngineProps {
  initialVoucherType?: VoucherType | string;
  onSaveSuccess?: (voucher: CompleteVoucher) => void;
  onNavigateAccounts?: (subView: string) => void;
  className?: string;
}

interface VoucherConfigItem {
  tag: string;
  label: string;
  desc: string;
  prefix: string;
  badgeClass: string;
}

const VOUCHER_CONFIG: Record<VoucherType, VoucherConfigItem> = {
  Receipt: {
    tag: 'REC',
    label: 'Receipt Voucher',
    desc: 'Record money received from customers, parties or other sources.',
    prefix: 'REC-2026',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
  },
  Payment: {
    tag: 'PAY',
    label: 'Payment Voucher',
    desc: 'Record money paid to vendors, suppliers, expenses or statutory dues.',
    prefix: 'PAY-2026',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40'
  },
  Journal: {
    tag: 'JRN',
    label: 'Journal Voucher',
    desc: 'Record non-cash adjustments, provisions, and inter-ledger transfers.',
    prefix: 'JRN-2026',
    badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-500/40'
  },
  Contra: {
    tag: 'CTR',
    label: 'Contra Voucher',
    desc: 'Record cash deposits, cash withdrawals and inter-bank transfers.',
    prefix: 'CTR-2026',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40'
  },
  Sales: {
    tag: 'SAL',
    label: 'Sales Accounting Voucher',
    desc: 'Record credit and cash customer sales ledger transactions.',
    prefix: 'SAL-2026',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40'
  },
  Purchase: {
    tag: 'PUR',
    label: 'Purchase Accounting Voucher',
    desc: 'Record supplier purchases and raw stock inventory invoices.',
    prefix: 'PUR-2026',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40'
  },
  'Credit Note': {
    tag: 'CRN',
    label: 'Credit Note Voucher',
    desc: 'Record sales returns, customer discounts or credit adjustments.',
    prefix: 'CRN-2026',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
  },
  'Debit Note': {
    tag: 'DBN',
    label: 'Debit Note Voucher',
    desc: 'Record purchase returns, price adjustments or supplier debits.',
    prefix: 'DBN-2026',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40'
  },
  'Sales Return': {
    tag: 'SRT',
    label: 'Sales Return Voucher',
    desc: 'Record customer sales returns and goods credit adjustment.',
    prefix: 'SRT-2026',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
  },
  'Purchase Return': {
    tag: 'PRT',
    label: 'Purchase Return Voucher',
    desc: 'Record purchase returns and supplier debit adjustments.',
    prefix: 'PRT-2026',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40'
  },
  'Stock Journal': {
    tag: 'STK',
    label: 'Stock Journal Voucher',
    desc: 'Record stock transfer and manufacturing consumption.',
    prefix: 'STK-2026',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40'
  },
  'Physical Journal': {
    tag: 'PHY',
    label: 'Physical Journal Voucher',
    desc: 'Record physical stock count verification adjustments.',
    prefix: 'PHY-2026',
    badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40'
  }
};

export const VoucherEntryGridEngine: React.FC<VoucherEntryGridEngineProps> = ({
  initialVoucherType = 'Receipt',
  onSaveSuccess,
  onNavigateAccounts,
  className = ''
}) => {
  // 1. Voucher Header state
  const [voucherType, setVoucherType] = useState<VoucherType>('Receipt');
  const [voucherNo, setVoucherNo] = useState<string>('REC-2026-001');
  const [voucherDate, setVoucherDate] = useState<string>('2026-10-09');
  const [financialPeriod, setFinancialPeriod] = useState<string>('Oct 2026');
  const [selectedPrimaryAccount, setSelectedPrimaryAccount] = useState<string>('Bank of Baroda');
  const [globalNarration, setGlobalNarration] = useState<string>(
    'Received from ABC Medical towards Invoice No. INV-90412'
  );

  // Stepper state: 1: Entry, 2: Validate, 3: Save, 4: Completed
  const [currentStep, setCurrentStep] = useState<number>(1);

  // 2. Ledgers master list
  const [ledgers, setLedgers] = useState<LedgerAccount[]>([]);

  // 3. Grid rows state
  const [rows, setRows] = useState<GridRow[]>([
    {
      id: 'row-1',
      type: 'Dr',
      ledgerName: 'Bank of Baroda',
      debitAmount: 125000,
      creditAmount: 0
    },
    {
      id: 'row-2',
      type: 'Cr',
      ledgerName: 'ABC Medical Pvt Ltd',
      debitAmount: 0,
      creditAmount: 125000
    },
    {
      id: 'row-3',
      type: 'Cr',
      ledgerName: '',
      debitAmount: 0,
      creditAmount: 0
    }
  ]);

  // Active / selected row for right inspector
  const [selectedRowIndex, setSelectedRowIndex] = useState<number>(0);
  const [isLedgerDetailsOpen, setIsLedgerDetailsOpen] = useState<boolean>(true);
  const [detailsTab, setDetailsTab] = useState<'Recent Transactions' | 'Other Info'>('Recent Transactions');

  // Autocomplete state
  const [autocompleteQuery, setAutocompleteQuery] = useState<string>('');
  const [autocompleteRowIdx, setAutocompleteRowIdx] = useState<number | null>(null);

  // Modals & UI states
  const [isInlineLedgerOpen, setIsInlineLedgerOpen] = useState(false);
  const [inlineLedgerInitialName, setInlineLedgerInitialName] = useState('');
  const [savedVoucherForPrint, setSavedVoucherForPrint] = useState<CompleteVoucher | null>(null);
  const [isRegisterOpen, setIsRegisterOpen] = useState(false);
  const [isFullScreen, setIsFullScreen] = useState(false);
  const [isMoreActionsOpen, setIsMoreActionsOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  // Load ledgers on mount
  const loadLedgers = useCallback(() => {
    const raw = getStoreData(KEYS.ACCOUNTS);
    if (Array.isArray(raw) && raw.length > 0) {
      setLedgers(raw);
    } else {
      const defaults: LedgerAccount[] = [
        { ledger: 'Bank of Baroda', code: 'LED-000125', group: 'Bank Accounts', balance: 1245800.0, uncleared: 235000.0, type: 'Dr' },
        { ledger: 'ABC Medical Pvt Ltd', code: 'LED-000568', group: 'Sundry Debtors', balance: 125000.0, type: 'Dr' },
        { ledger: 'Cash Account', code: 'LED-000001', group: 'Cash-in-hand', balance: 150000.0, type: 'Dr' },
        { ledger: 'HDFC Bank', code: 'LED-000045', group: 'Bank Accounts', balance: 500000.0, type: 'Dr' },
        { ledger: 'Sales Account', code: 'LED-000090', group: 'Sales Accounts', balance: 345000.0, type: 'Cr' },
        { ledger: 'Purchase Account', code: 'LED-000091', group: 'Purchase Accounts', balance: 180000.0, type: 'Dr' },
        { ledger: 'Sun Pharma Distribution Ltd', code: 'LED-000320', group: 'Sundry Creditors', balance: 450000.0, type: 'Cr' }
      ];
      setLedgers(defaults);
      updateStoreData(KEYS.ACCOUNTS, defaults);
    }
  }, []);

  useEffect(() => {
    loadLedgers();
    window.addEventListener('storage', loadLedgers);
    window.addEventListener('mediflow-data-update', loadLedgers);

    return () => {
      window.removeEventListener('storage', loadLedgers);
      window.removeEventListener('mediflow-data-update', loadLedgers);
    };
  }, [loadLedgers]);

  // Sync initial voucher type when props change
  useEffect(() => {
    if (initialVoucherType) {
      const safeType = (initialVoucherType in VOUCHER_CONFIG ? initialVoucherType : 'Receipt') as VoucherType;
      setVoucherType(safeType);
      generateVoucherNumber(safeType);
    }
  }, [initialVoucherType]);

  const generateVoucherNumber = (type: VoucherType | string) => {
    const safeType = (type in VOUCHER_CONFIG ? type : 'Receipt') as VoucherType;
    const txns = getStoreData(KEYS.TRANSACTIONS) || [];
    const count = txns.filter((t: any) => t.voucherType === safeType || t.type === safeType).length + 1;
    const conf = VOUCHER_CONFIG[safeType];
    setVoucherNo(`${conf.prefix}-${String(count).padStart(3, '0')}`);
  };

  const handleSwitchVoucherType = (type: VoucherType) => {
    setVoucherType(type);
    generateVoucherNumber(type);
    setIsMoreActionsOpen(false);

    if (type === 'Receipt') {
      setRows([
        { id: 'row-1', type: 'Dr', ledgerName: selectedPrimaryAccount, debitAmount: 125000, creditAmount: 0 },
        { id: 'row-2', type: 'Cr', ledgerName: 'ABC Medical Pvt Ltd', debitAmount: 0, creditAmount: 125000 },
        { id: 'row-3', type: 'Cr', ledgerName: '', debitAmount: 0, creditAmount: 0 }
      ]);
    } else if (type === 'Payment') {
      setRows([
        { id: 'row-1', type: 'Dr', ledgerName: 'Sun Pharma Distribution Ltd', debitAmount: 45000, creditAmount: 0 },
        { id: 'row-2', type: 'Cr', ledgerName: selectedPrimaryAccount, debitAmount: 0, creditAmount: 45000 }
      ]);
    } else if (type === 'Contra') {
      setRows([
        { id: 'row-1', type: 'Dr', ledgerName: 'Bank of Baroda', debitAmount: 25000, creditAmount: 0 },
        { id: 'row-2', type: 'Cr', ledgerName: 'Cash Account', debitAmount: 0, creditAmount: 25000 }
      ]);
    }
  };

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  // Helper to get selected ledger in right drawer
  const activeRow = rows[selectedRowIndex] || rows[0];
  const activeLedgerName = activeRow?.ledgerName || selectedPrimaryAccount;

  const activeLedgerInfo = useMemo(() => {
    const found = ledgers.find(l => l.ledger.toLowerCase() === activeLedgerName.toLowerCase());
    if (found) return found;
    return {
      ledger: activeLedgerName || 'Bank of Baroda',
      code: 'LED-000125',
      group: 'Bank Accounts',
      balance: 1245800.0,
      uncleared: 235000.0,
      type: 'Dr' as const,
      gstin: '27AAAAA1111A1Z1',
      panNumber: 'ABCDE1234F',
      state: 'Maharashtra (27)',
      mobile: '+91 98201 44552'
    };
  }, [ledgers, activeLedgerName]);

  // Primary Account Bank details
  const primaryAccountInfo = useMemo(() => {
    const found = ledgers.find(l => l.ledger.toLowerCase() === selectedPrimaryAccount.toLowerCase());
    if (found) return found;
    return {
      ledger: 'Bank of Baroda',
      code: 'LED-000125',
      group: 'Bank Accounts',
      balance: 1245800.0,
      uncleared: 235000.0,
      type: 'Dr' as const
    };
  }, [ledgers, selectedPrimaryAccount]);

  // Totals calculations
  const totalDebit = useMemo(() => {
    return rows.reduce((acc, r) => acc + (Number(r.debitAmount) || 0), 0);
  }, [rows]);

  const totalCredit = useMemo(() => {
    return rows.reduce((acc, r) => acc + (Number(r.creditAmount) || 0), 0);
  }, [rows]);

  const difference = useMemo(() => {
    return Math.abs(totalDebit - totalCredit);
  }, [totalDebit, totalCredit]);

  const isBalanced = useMemo(() => {
    return totalDebit > 0 && totalCredit > 0 && difference < 0.01;
  }, [totalDebit, totalCredit, difference]);

  // Stepper update
  useEffect(() => {
    if (isBalanced) {
      setCurrentStep(2); // Validate
    } else {
      setCurrentStep(1); // Entry
    }
  }, [isBalanced]);

  // Add row action
  const handleAddRow = () => {
    const diff = totalDebit - totalCredit;
    const defaultType: 'Dr' | 'Cr' = diff > 0 ? 'Cr' : 'Dr';
    const needed = Math.abs(diff);

    const newRow: GridRow = {
      id: `row-${rows.length + 1}-${Date.now()}`,
      type: defaultType,
      ledgerName: '',
      debitAmount: defaultType === 'Dr' ? needed : 0,
      creditAmount: defaultType === 'Cr' ? needed : 0
    };
    setRows(prev => [...prev, newRow]);
    setSelectedRowIndex(rows.length);
  };

  // Delete row
  const handleDeleteRow = (index: number) => {
    if (rows.length <= 1) {
      showToast('A voucher requires at least one ledger line.');
      return;
    }
    setRows(prev => prev.filter((_, i) => i !== index));
    if (selectedRowIndex >= rows.length - 1) {
      setSelectedRowIndex(Math.max(0, rows.length - 2));
    }
  };

  // Toggle row type Dr <-> Cr
  const handleToggleType = (index: number) => {
    setRows(prev => {
      const updated = [...prev];
      const target = { ...updated[index] };
      const currentAmt = target.type === 'Dr' ? target.debitAmount : target.creditAmount;
      const nextType: 'Dr' | 'Cr' = target.type === 'Dr' ? 'Cr' : 'Dr';
      target.type = nextType;
      if (nextType === 'Dr') {
        target.debitAmount = currentAmt;
        target.creditAmount = 0;
      } else {
        target.creditAmount = currentAmt;
        target.debitAmount = 0;
      }
      updated[index] = target;
      return updated;
    });
  };

  // Update unified amount
  const handleUpdateRowAmount = (index: number, val: string) => {
    const num = parseFloat(val) || 0;
    setRows(prev => {
      const updated = [...prev];
      const target = { ...updated[index] };
      if (target.type === 'Dr') {
        target.debitAmount = num;
        target.creditAmount = 0;
      } else {
        target.creditAmount = num;
        target.debitAmount = 0;
      }
      updated[index] = target;
      return updated;
    });
  };

  // Update row values
  const handleUpdateRow = (index: number, field: keyof GridRow, value: any) => {
    setRows(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  // Filtered ledgers for autocomplete
  const filteredLedgers = useMemo(() => {
    if (!autocompleteQuery.trim()) return ledgers;
    const q = autocompleteQuery.toLowerCase().trim();
    return ledgers.filter(
      l =>
        l.ledger.toLowerCase().includes(q) ||
        l.group.toLowerCase().includes(q) ||
        (l.code && l.code.toLowerCase().includes(q))
    );
  }, [ledgers, autocompleteQuery]);

  // Save Voucher action
  const handleSaveVoucher = (isNew: boolean = false) => {
    if (!isBalanced) {
      showToast(`Cannot save: Debit (₹${totalDebit.toLocaleString()}) and Credit (₹${totalCredit.toLocaleString()}) must match!`);
      return;
    }

    const validRows = rows.filter(r => r.ledgerName && (r.debitAmount > 0 || r.creditAmount > 0));
    if (validRows.length < 2) {
      showToast('A valid double-entry voucher requires at least two ledger lines.');
      return;
    }

    setCurrentStep(3); // Save

    const completeVoucher: CompleteVoucher = {
      id: voucherNo,
      voucherType,
      voucherNo,
      voucherDate,
      rows: validRows,
      totalDebit,
      totalCredit,
      globalNarration,
      createdAt: new Date().toISOString()
    };

    // 1. Post to TRANSACTIONS
    const txns = getStoreData(KEYS.TRANSACTIONS) || [];
    updateStoreData(KEYS.TRANSACTIONS, [completeVoucher, ...txns]);

    // 2. Update LEDGER BALANCES in ACCOUNTS
    const currentAccs: LedgerAccount[] = getStoreData(KEYS.ACCOUNTS) || ledgers;
    const updatedAccs = currentAccs.map(acc => {
      let bal = Number(acc.balance) || 0;
      let balType = acc.type || 'Dr';

      validRows.forEach(r => {
        if (r.ledgerName.toLowerCase() === acc.ledger.toLowerCase()) {
          const dr = Number(r.debitAmount) || 0;
          const cr = Number(r.creditAmount) || 0;
          if (balType === 'Dr') {
            bal += dr - cr;
          } else {
            bal += cr - dr;
          }
          if (bal < 0) {
            bal = Math.abs(bal);
            balType = balType === 'Dr' ? 'Cr' : 'Dr';
          }
        }
      });

      return { ...acc, balance: bal, type: balType };
    });

    updateStoreData(KEYS.ACCOUNTS, updatedAccs);
    setLedgers(updatedAccs);
    window.dispatchEvent(new Event('mediflow-data-update'));

    setCurrentStep(4); // Completed
    showToast(`Voucher ${voucherNo} posted & ledger balances updated!`);

    if (onSaveSuccess) {
      onSaveSuccess(completeVoucher);
    }

    if (isNew) {
      const nextNum = parseInt(voucherNo.split('-')[2] || '1', 10) + 1;
      const conf = VOUCHER_CONFIG[voucherType];
      setVoucherNo(`${conf.prefix}-${String(nextNum).padStart(3, '0')}`);
      setRows([
        { id: 'row-1', type: 'Dr', ledgerName: selectedPrimaryAccount, debitAmount: 0, creditAmount: 125000, narration: '' },
        { id: 'row-2', type: 'Cr', ledgerName: '', debitAmount: 0, creditAmount: 0, narration: '' },
        { id: 'row-3', type: 'Cr', ledgerName: '', debitAmount: 0, creditAmount: 0, narration: '' }
      ]);
      setGlobalNarration('');
      setCurrentStep(1);
    }
  };

  // Keyboard shortcut listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F2') {
        e.preventDefault();
        const el = document.getElementById('voucher-date-input');
        if (el) el.focus();
      } else if (e.key === 'F3') {
        e.preventDefault();
        const el = document.getElementById('ledger-input-0');
        if (el) el.focus();
      } else if (e.key === 'F4') {
        e.preventDefault();
        const el = document.getElementById('narration-input');
        if (el) el.focus();
      } else if (e.key === 'F5') {
        e.preventDefault();
        handleAddRow();
      } else if (e.key === 'F6' || (e.ctrlKey && (e.key === 'a' || e.key === 'A'))) {
        e.preventDefault();
        handleSaveVoucher(false);
      } else if (e.key === 'F7') {
        e.preventDefault();
        setSavedVoucherForPrint({
          id: voucherNo,
          voucherType,
          voucherNo,
          voucherDate,
          rows,
          totalDebit,
          totalCredit,
          globalNarration,
          createdAt: new Date().toISOString()
        });
      } else if (e.key === 'F8') {
        e.preventDefault();
        handleSaveVoucher(true);
      } else if (e.key === 'Escape') {
        setIsMoreActionsOpen(false);
        setAutocompleteRowIdx(null);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [voucherNo, voucherType, voucherDate, rows, totalDebit, totalCredit, globalNarration, isBalanced]);

  const activeConfig = VOUCHER_CONFIG[voucherType];

  return (
    <div
      className={`flex flex-col text-slate-100 bg-[#060b14] h-full overflow-hidden select-none font-sans ${className} ${
        isFullScreen ? 'fixed inset-0 z-50 p-4 bg-[#050912]' : ''
      }`}
    >
      {/* ============================================================== */}
      {/* ACTION TOOLBAR                                                 */}
      {/* F2 Date | F3 Party | F4 Narration | F5 Add Line | F6 Save      */}
      {/* | F7 Print | More Actions                                      */}
      {/* ============================================================== */}
      <div className="h-11 px-5 border-b border-white/10 flex items-center justify-between shrink-0 bg-[#081120]">
        <div className="flex items-center gap-2 overflow-x-auto py-1 custom-scrollbar">
          <button
            onClick={() => {
              const el = document.getElementById('voucher-date-input');
              if (el) el.focus();
            }}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-mono text-[10px]">F2</span> Date
          </button>
          <button
            onClick={() => {
              const el = document.getElementById('ledger-input-0');
              if (el) el.focus();
            }}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-mono text-[10px]">F3</span> Party
          </button>
          <button
            onClick={() => {
              const el = document.getElementById('narration-input');
              if (el) el.focus();
            }}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-mono text-[10px]">F4</span> Narration
          </button>
          <button
            onClick={handleAddRow}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-mono text-[10px]">F5</span> Add Line
          </button>
          <button
            onClick={() => handleSaveVoucher(false)}
            className="px-3.5 py-1 bg-[#00d2b4] hover:bg-[#00baa0] text-slate-950 font-bold rounded-lg text-xs flex items-center gap-1.5 transition-all shadow-md shadow-teal-500/20 cursor-pointer"
          >
            <span className="opacity-70 font-mono text-[10px]">F6</span> Save
          </button>
          <button
            onClick={() => {
              setSavedVoucherForPrint({
                id: voucherNo,
                voucherType,
                voucherNo,
                voucherDate,
                rows,
                totalDebit,
                totalCredit,
                globalNarration,
                createdAt: new Date().toISOString()
              });
            }}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span className="text-slate-500 font-mono text-[10px]">F7</span> Print
          </button>
        </div>

        {/* More Actions Dropdown */}
        <div className="relative">
          <button
            onClick={() => setIsMoreActionsOpen(!isMoreActionsOpen)}
            className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <span>More Actions</span>
            <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
          </button>

          {isMoreActionsOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsMoreActionsOpen(false)} />
              <div className="absolute right-0 mt-2 w-60 bg-slate-900 border border-white/15 rounded-xl shadow-2xl z-50 py-1 divide-y divide-white/5 animate-in fade-in slide-in-from-top-2">
                <div className="p-2">
                  <p className="text-[10px] uppercase font-bold text-slate-500 px-2 py-1">Switch Voucher Type</p>
                  {(Object.keys(VOUCHER_CONFIG) as VoucherType[]).map(vt => (
                    <button
                      key={vt}
                      onClick={() => handleSwitchVoucherType(vt)}
                      className={`w-full text-left px-2 py-1.5 text-xs rounded-lg flex items-center justify-between cursor-pointer ${
                        voucherType === vt ? 'bg-teal-500/20 text-teal-300 font-bold' : 'text-slate-300 hover:bg-white/5'
                      }`}
                    >
                      <span>{VOUCHER_CONFIG[vt].label}</span>
                      <span className="text-[9px] font-mono px-1 rounded bg-black/40">{VOUCHER_CONFIG[vt].tag}</span>
                    </button>
                  ))}
                </div>
                <div className="p-1">
                  <button
                    onClick={() => {
                      setIsRegisterOpen(true);
                      setIsMoreActionsOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    <BookOpen className="w-3.5 h-3.5 text-teal-400" />
                    <span>Open Day Book Register</span>
                  </button>
                  {onNavigateAccounts && (
                    <>
                      <button
                        onClick={() => {
                          onNavigateAccounts('Ledger Accounts');
                          setIsMoreActionsOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                      >
                        <Wallet className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Ledger Accounts Master</span>
                      </button>
                      <button
                        onClick={() => {
                          onNavigateAccounts('Chart of Accounts');
                          setIsMoreActionsOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                      >
                        <Building2 className="w-3.5 h-3.5 text-cyan-400" />
                        <span>Chart of Accounts</span>
                      </button>
                      <button
                        onClick={() => {
                          onNavigateAccounts('Import Vouchers/Masters');
                          setIsMoreActionsOpen(false);
                        }}
                        className="w-full text-left px-2 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                        <span>Import Vouchers / Masters</span>
                      </button>
                    </>
                  )}
                  <button
                    onClick={() => {
                      setIsFullScreen(!isFullScreen);
                      setIsMoreActionsOpen(false);
                    }}
                    className="w-full text-left px-2 py-1.5 text-xs rounded-lg text-slate-300 hover:bg-white/5 flex items-center gap-2 cursor-pointer"
                  >
                    {isFullScreen ? <Minimize2 className="w-3.5 h-3.5 text-amber-400" /> : <Maximize2 className="w-3.5 h-3.5 text-teal-400" />}
                    <span>{isFullScreen ? 'Exit Full Screen' : 'Toggle Full Screen Mode'}</span>
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      {/* TOAST FEEDBACK BANNER */}
      {toastMsg && (
        <div className="absolute top-14 left-1/2 -translate-x-1/2 z-50 bg-teal-950/95 border border-teal-500/50 text-teal-200 px-5 py-2.5 rounded-xl text-xs font-mono font-bold shadow-2xl flex items-center gap-2 animate-in fade-in slide-in-from-top-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400" />
          <span>{toastMsg}</span>
        </div>
      )}

      {/* ============================================================== */}
      {/* SCROLLABLE VIEWPORT BODY                                       */}
      {/* ============================================================== */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4 custom-scrollbar">
        {/* ============================================================== */}
        {/* 3. VOUCHER HEADER                                              */}
        {/* [Receipt Icon] Receipt Voucher [REC]      1 Entry → 2 Validate */}
        {/*               Record money received...    → 3 Save             */}
        {/* ============================================================== */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-teal-500/10 border border-teal-500/20 flex items-center justify-center text-teal-400 shrink-0">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-bold text-white tracking-tight">{activeConfig.label}</h1>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-teal-500/10 border border-teal-500/30 text-teal-300">
                  {activeConfig.tag}
                </span>
              </div>
            </div>
          </div>

          {/* Stepper: 1 Entry → 2 Validate → 3 Save */}
          <div className="flex items-center gap-2 sm:gap-3 text-xs">
            <div className="flex items-center gap-1.5 text-teal-400 font-bold">
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  currentStep >= 1 ? 'bg-[#00d2b4] text-slate-950' : 'bg-slate-800 text-slate-400 border border-white/10'
                }`}
              >
                1
              </span>
              <span>Entry</span>
            </div>
            <div className="w-8 h-[1px] bg-white/20" />
            <div
              className={`flex items-center gap-1.5 font-medium ${
                currentStep >= 2 ? 'text-teal-400' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  currentStep >= 2 ? 'bg-[#00d2b4] text-slate-950' : 'bg-slate-800 text-slate-400 border border-white/10'
                }`}
              >
                2
              </span>
              <span>Validate</span>
            </div>
            <div className="w-8 h-[1px] bg-white/20" />
            <div
              className={`flex items-center gap-1.5 font-medium ${
                currentStep >= 3 ? 'text-teal-400' : 'text-slate-400'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                  currentStep >= 3 ? 'bg-[#00d2b4] text-slate-950' : 'bg-slate-800 text-slate-400 border border-white/10'
                }`}
              >
                3
              </span>
              <span>Save</span>
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 4. VOUCHER DETAILS                                             */}
        {/* Voucher No.    Voucher Date    Financial Period    Primary Acc */}
        {/* [REC-2026-001] [09-10-2026]    [Oct 2026 ▼]        [Bank ▼]    */}
        {/*                                        Balance: ₹12,45,800 Dr  */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 bg-[#0a1222]/80 border border-white/10 rounded-2xl p-4">
          {/* Voucher No. */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">Voucher No.</label>
            <div className="flex rounded-lg overflow-hidden border border-white/15 bg-black/40 focus-within:border-teal-500">
              <input
                type="text"
                value={voucherNo}
                onChange={e => setVoucherNo(e.target.value)}
                className="w-full bg-transparent px-3 py-2 text-xs font-mono font-bold text-white focus:outline-none"
              />
              <button
                onClick={() => generateVoucherNumber(voucherType)}
                className="px-2.5 border-l border-white/10 text-slate-400 hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
                title="Voucher Auto-Sequence Rule Active"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Voucher Date */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">Voucher Date</label>
            <div className="flex rounded-lg overflow-hidden border border-white/15 bg-black/40 focus-within:border-teal-500">
              <input
                id="voucher-date-input"
                type="date"
                value={voucherDate}
                onChange={e => setVoucherDate(e.target.value)}
                className="w-full bg-transparent px-3 py-2 text-xs font-mono text-white focus:outline-none"
              />
              <div className="px-2.5 border-l border-white/10 text-slate-400 flex items-center">
                <Calendar className="w-3.5 h-3.5" />
              </div>
            </div>
          </div>

          {/* Financial Period */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">Financial Period</label>
            <div className="flex items-center justify-between rounded-lg border border-white/15 bg-black/40 px-3 py-2 text-xs text-white">
              <div className="flex items-center gap-2">
                <span className="font-semibold">{financialPeriod}</span>
                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300">Open</span>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
            </div>
          </div>

          {/* Primary Account (Bank/Cash) */}
          <div className="space-y-1.5">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">Primary Account (Bank/Cash)</label>
            <div className="flex items-center gap-2 rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-white focus-within:border-teal-500">
              <Landmark className="w-4 h-4 text-teal-400 shrink-0" />
              <select
                value={selectedPrimaryAccount}
                onChange={e => setSelectedPrimaryAccount(e.target.value)}
                className="w-full bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
              >
                {ledgers
                  .filter(l => l.group.includes('Bank') || l.group.includes('Cash'))
                  .map(l => (
                    <option key={l.ledger} value={l.ledger} className="bg-slate-900 text-white">
                      {l.ledger} ({l.code || 'LED-000125'})
                    </option>
                  ))}
              </select>
            </div>
            <div className="text-[11px] font-mono text-emerald-400 font-bold pt-0.5">
              Balance: ₹{(primaryAccountInfo.balance || 1245800).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
              {primaryAccountInfo.type}
            </div>
          </div>
        </div>

        {/* ============================================================== */}
        {/* 5. MAIN WORKSPACE & LEDGER DETAILS PANEL                       */}
        {/* LEDGER ENTRIES                           LEDGER DETAILS PANEL  */}
        {/* Dr = To Bank/Cash | Cr = From Party      Selected Ledger       */}
        {/* [+ Add Line (F5)]                        Bank of Baroda        */}
        {/* # | Type | Ledger | Debit | Credit | ..  Current Bal / Uncl    */}
        {/* NARRATION                                Recent Transactions   */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: MAIN WORKSPACE - LEDGER ENTRIES GRID */}
          <div
            className={`${
              isLedgerDetailsOpen ? 'lg:col-span-8' : 'lg:col-span-12'
            } bg-[#0a1222]/80 border border-white/10 rounded-2xl p-5 space-y-4 flex flex-col transition-all`}
          >
            {/* Table Header Row */}
            <div className="flex items-center justify-between">
              <div>
                <span className="text-sm font-bold text-white uppercase tracking-tight">Ledger Entries</span>
                <span className="text-xs text-slate-400 ml-2 font-normal">
                  (Dr = To Bank/Cash | Cr = From Party/Account)
                </span>
              </div>
              <button
                onClick={handleAddRow}
                className="px-3 py-1.5 bg-teal-500/15 hover:bg-teal-500/25 border border-teal-500/30 text-teal-300 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer shadow-sm"
              >
                <Plus className="w-3.5 h-3.5" /> Add Line (F5)
              </button>
            </div>

            {/* Grid Table */}
            <div className="border border-white/10 rounded-xl overflow-hidden bg-black/30">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white/5 border-b border-white/10 text-slate-400 uppercase text-[10px] tracking-wider font-semibold">
                      <th className="py-2.5 px-3 text-center w-12">#</th>
                      <th className="py-2.5 px-3 w-32">Type</th>
                      <th className="py-2.5 px-3 min-w-[240px]">Ledger Account</th>
                      <th className="py-2.5 px-4 text-right w-48">Amount (₹)</th>
                      <th className="py-2.5 px-3 text-center w-16">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {rows.map((row, idx) => {
                      const isDr = row.type === 'Dr';
                      const isRowSelected = selectedRowIndex === idx;

                      return (
                        <tr
                          key={row.id}
                          onClick={() => setSelectedRowIndex(idx)}
                          className={`transition-colors cursor-pointer ${
                            isRowSelected ? 'bg-white/[0.04]' : 'hover:bg-white/[0.02]'
                          }`}
                        >
                          {/* Row Index */}
                          <td className="py-2.5 px-3 text-center font-mono text-slate-500 text-xs">
                            {idx + 1}
                          </td>

                          {/* Type: By (Dr) / To (Cr) Button */}
                          <td className="py-2.5 px-3">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleToggleType(idx);
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold flex items-center justify-between w-26 border cursor-pointer transition-all ${
                                isDr
                                  ? 'bg-[#2b141e] text-rose-300 border-rose-800/40 hover:bg-[#3d1a29]'
                                  : 'bg-[#0c2a2e] text-teal-300 border-teal-700/50 hover:bg-[#12393e]'
                              }`}
                            >
                              <span>{isDr ? 'By (Dr)' : 'To (Cr)'}</span>
                              <ChevronDown className="w-3 h-3 opacity-60" />
                            </button>
                          </td>

                          {/* Ledger Account Input & Selector */}
                          <td className="py-2.5 px-3">
                            <div className="relative">
                              <div className="flex items-center gap-2 rounded-lg border border-white/10 bg-black/40 px-2.5 py-1.5 focus-within:border-teal-500">
                                <div className="flex-1 min-w-0">
                                  {row.ledgerName ? (
                                    <div className="flex items-center justify-between">
                                      <div className="min-w-0">
                                        <div className="text-white font-semibold text-xs truncate">{row.ledgerName}</div>
                                        <div className="text-[10px] text-slate-400 font-mono">
                                          {ledgers.find(l => l.ledger === row.ledgerName)?.code || 'LED-000125'} ·{' '}
                                          {ledgers.find(l => l.ledger === row.ledgerName)?.group || 'Bank Accounts'}
                                        </div>
                                      </div>
                                      <button
                                        type="button"
                                        onClick={e => {
                                          e.stopPropagation();
                                          handleUpdateRow(idx, 'ledgerName', '');
                                          setAutocompleteRowIdx(idx);
                                          setAutocompleteQuery('');
                                        }}
                                        className="text-slate-500 hover:text-white p-0.5 ml-1"
                                      >
                                        <X className="w-3 h-3" />
                                      </button>
                                    </div>
                                  ) : (
                                    <input
                                      id={`ledger-input-${idx}`}
                                      type="text"
                                      placeholder="Type or select ledger account..."
                                      value={autocompleteRowIdx === idx ? autocompleteQuery : ''}
                                      onFocus={() => {
                                        setAutocompleteRowIdx(idx);
                                        setAutocompleteQuery('');
                                      }}
                                      onChange={e => {
                                        setAutocompleteRowIdx(idx);
                                        setAutocompleteQuery(e.target.value);
                                      }}
                                      className="w-full bg-transparent text-xs text-white placeholder:text-slate-500 focus:outline-none"
                                    />
                                  )}
                                </div>
                                {!row.ledgerName && (
                                  <button
                                    type="button"
                                    onClick={e => {
                                      e.stopPropagation();
                                      setAutocompleteRowIdx(autocompleteRowIdx === idx ? null : idx);
                                      setAutocompleteQuery('');
                                    }}
                                    className="text-slate-400 hover:text-teal-400 p-0.5"
                                  >
                                    <Search className="w-3.5 h-3.5" />
                                  </button>
                                )}
                              </div>

                              {/* Autocomplete Dropdown popup */}
                              {autocompleteRowIdx === idx && (
                                <>
                                  <div className="fixed inset-0 z-30" onClick={() => setAutocompleteRowIdx(null)} />
                                  <div className="absolute left-0 top-full mt-1 w-80 bg-slate-900/95 backdrop-blur-xl border border-white/20 rounded-xl shadow-2xl z-40 max-h-64 overflow-y-auto divide-y divide-white/5 animate-in fade-in zoom-in-95 custom-scrollbar">
                                    <div className="p-2 border-b border-white/10 flex justify-between items-center text-[10px] font-bold uppercase text-slate-400">
                                      <span>Select Ledger Account</span>
                                      <button
                                        onClick={() => {
                                          setIsInlineLedgerOpen(true);
                                          setAutocompleteRowIdx(null);
                                        }}
                                        className="text-teal-400 hover:underline cursor-pointer"
                                      >
                                        + New (Alt+C)
                                      </button>
                                    </div>
                                    <div className="p-1">
                                      {filteredLedgers.map(l => (
                                        <button
                                          key={l.ledger}
                                          onClick={() => {
                                            handleUpdateRow(idx, 'ledgerName', l.ledger);
                                            setAutocompleteRowIdx(null);
                                          }}
                                          className="w-full text-left p-2 rounded-lg hover:bg-white/10 transition-colors flex items-center justify-between cursor-pointer"
                                        >
                                          <div>
                                            <div className="font-semibold text-white text-xs">{l.ledger}</div>
                                            <div className="text-[10px] text-slate-400 font-mono">
                                              {l.code || 'LED-000000'} · {l.group}
                                            </div>
                                          </div>
                                          <div className="text-right font-mono text-[11px] text-teal-300 font-bold">
                                            ₹{l.balance.toLocaleString('en-IN', { minimumFractionDigits: 2 })} {l.type}
                                          </div>
                                        </button>
                                      ))}
                                    </div>
                                  </div>
                                </>
                              )}
                            </div>
                          </td>

                          {/* Unified Amount (₹) */}
                          <td className="py-2.5 px-4">
                            <div className="relative flex items-center">
                              <input
                                type="number"
                                min="0"
                                step="0.01"
                                value={(isDr ? row.debitAmount : row.creditAmount) || ''}
                                onChange={e => handleUpdateRowAmount(idx, e.target.value)}
                                placeholder="0.00"
                                className={`w-full rounded-lg pr-10 pl-3 py-1.5 text-xs font-mono font-bold text-right focus:outline-none transition-all ${
                                  (isDr ? row.debitAmount : row.creditAmount) > 0
                                    ? isDr
                                      ? 'bg-rose-950/20 border border-rose-500/50 text-white shadow-[0_0_8px_rgba(244,63,94,0.1)]'
                                      : 'bg-teal-950/30 border border-teal-500/60 text-white shadow-[0_0_10px_rgba(20,184,166,0.15)]'
                                    : 'bg-black/30 border border-white/10 text-slate-400'
                                }`}
                              />
                              <span
                                className={`absolute right-2.5 text-[10px] font-mono font-bold uppercase pointer-events-none ${
                                  isDr ? 'text-rose-400' : 'text-teal-400'
                                }`}
                              >
                                {isDr ? 'Dr' : 'Cr'}
                              </span>
                            </div>
                          </td>

                          {/* Actions: Delete */}
                          <td className="py-2.5 px-3 text-center">
                            <button
                              type="button"
                              onClick={e => {
                                e.stopPropagation();
                                handleDeleteRow(idx);
                              }}
                              className="text-slate-500 hover:text-rose-400 p-1 transition-colors cursor-pointer"
                              title="Delete line"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Narration Box below entries */}
            <div className="pt-2">
              <div className="flex items-center justify-between text-[11px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                <span>Narration</span>
                <span className="font-mono text-[10px] text-slate-500">{globalNarration.length}/500</span>
              </div>
              <input
                id="narration-input"
                type="text"
                placeholder="Enter overall voucher narration..."
                value={globalNarration}
                onChange={e => setGlobalNarration(e.target.value)}
                className="w-full bg-black/40 border border-white/15 rounded-xl px-4 py-2 text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* RIGHT: LEDGER DETAILS PANEL */}
          {isLedgerDetailsOpen && (
            <div className="lg:col-span-4 bg-[#0a1222]/80 border border-white/10 rounded-2xl p-5 space-y-4 flex flex-col justify-between">
              <div className="space-y-4">
                {/* Header */}
                <div className="flex items-center justify-between border-b border-white/10 pb-3">
                  <div className="flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-teal-400" />
                    <h3 className="text-sm font-bold text-white tracking-tight">Ledger Details</h3>
                  </div>
                  <button
                    onClick={() => setIsLedgerDetailsOpen(false)}
                    className="text-slate-500 hover:text-white p-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                    title="Close Details Panel"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Selected Ledger Profile Card */}
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-400 block mb-1">Selected Ledger</span>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/20 border border-teal-500/40 text-teal-300 font-bold text-sm flex items-center justify-center shrink-0">
                      {activeLedgerInfo.ledger.substring(0, 2).toUpperCase()}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-white leading-tight">{activeLedgerInfo.ledger}</h4>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                        Ledger ID: {activeLedgerInfo.code || 'LED-000125'}
                      </p>
                      <p className="text-[11px] text-slate-400">Group: {activeLedgerInfo.group}</p>
                    </div>
                  </div>
                </div>

                {/* Key Metrics */}
                <div className="space-y-2 py-2 border-y border-white/10 text-xs">
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Current Balance</span>
                    <span className="font-mono font-bold text-teal-400">
                      ₹{(activeLedgerInfo.balance || 1245800).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                      {activeLedgerInfo.type}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Uncleared Balance</span>
                    <span className="font-mono font-bold text-teal-400">
                      ₹{(activeLedgerInfo.uncleared || 235000).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                      {activeLedgerInfo.type}
                    </span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Currency</span>
                    <span className="font-mono text-slate-200">INR</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400">Status</span>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-400">
                      Active
                    </span>
                  </div>
                </div>

                {/* Tabs */}
                <div className="flex items-center gap-4 text-xs font-semibold border-b border-white/10 pb-1">
                  <button
                    onClick={() => setDetailsTab('Recent Transactions')}
                    className={`pb-1 transition-colors relative cursor-pointer ${
                      detailsTab === 'Recent Transactions'
                        ? 'text-teal-400 border-b-2 border-teal-400'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Recent Transactions
                  </button>
                  <button
                    onClick={() => setDetailsTab('Other Info')}
                    className={`pb-1 transition-colors relative cursor-pointer ${
                      detailsTab === 'Other Info'
                        ? 'text-teal-400 border-b-2 border-teal-400'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Other Info
                  </button>
                </div>

                {/* Mini Table or Other Info */}
                {detailsTab === 'Recent Transactions' ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="text-slate-500 text-[10px] uppercase font-mono">
                          <th className="py-1">Date</th>
                          <th className="py-1">Particulars</th>
                          <th className="py-1 text-right">Amount (₹)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                        <tr>
                          <td className="py-1.5 text-slate-400">05-10-2026</td>
                          <td className="py-1.5 text-slate-200 truncate max-w-[100px]">Payment to Supplier</td>
                          <td className="py-1.5 text-right text-teal-400 font-bold">25,000.00 Dr</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-slate-400">03-10-2026</td>
                          <td className="py-1.5 text-slate-200 truncate max-w-[100px]">Receipt from ABC...</td>
                          <td className="py-1.5 text-right text-emerald-400 font-bold">1,25,000.00 Cr</td>
                        </tr>
                        <tr>
                          <td className="py-1.5 text-slate-400">01-10-2026</td>
                          <td className="py-1.5 text-slate-200 truncate max-w-[100px]">Bank Charges</td>
                          <td className="py-1.5 text-right text-teal-400 font-bold">500.00 Dr</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="space-y-1.5 text-[11px] text-slate-300 py-1">
                    <div className="flex justify-between">
                      <span className="text-slate-500">GSTIN:</span> <span>27AAAAA1111A1Z1</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">PAN:</span> <span>ABCDE1234F</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">State:</span> <span>Maharashtra (27)</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Contact:</span> <span>+91 98201 44552</span>
                    </div>
                  </div>
                )}
              </div>

              {/* Footer View All Link */}
              <div className="pt-2 border-t border-white/10 text-right">
                <button
                  onClick={() => setIsRegisterOpen(true)}
                  className="text-xs font-semibold text-teal-400 hover:text-teal-300 flex items-center justify-end gap-1 ml-auto cursor-pointer"
                >
                  <span>View All Transactions</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          )}
        </div>

        {/* ============================================================== */}
        {/* 6. BOTTOM SUMMARY                                              */}
        {/* ACCOUNT SUMMARY          VOUCHER TOTALS         VALIDATION & ACT */}
        {/* Bank of Baroda           Total Debit: ₹1,25,000 ✓ Ready to save  */}
        {/* Current Book Balance     Total Credit: ₹1,25,00 [Save (F6)]      */}
        {/* ₹12,45,800 Dr            Diff: ₹0.00 | Balanced [Save & New (F8)] */}
        {/*                                                 [Cancel (Esc)]   */}
        {/* ============================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-5 pt-2">
          {/* Card 1: ACCOUNT SUMMARY */}
          <div className="md:col-span-4 bg-[#0a1222]/80 border border-white/10 rounded-2xl p-4 flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-teal-500/10 border border-teal-500/30 flex items-center justify-center text-teal-400 shrink-0">
              <Landmark className="w-5 h-5" />
            </div>
            <div>
              <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">
                Account Summary (Before Posting)
              </div>
              <div className="text-sm font-bold text-white mt-0.5">
                {primaryAccountInfo.ledger} ({primaryAccountInfo.code || 'LED-000125'})
              </div>
              <div className="text-xs font-mono text-teal-400 font-bold flex items-center gap-1 mt-0.5">
                <span>Current Book Balance</span>
                <span>
                  ₹{(primaryAccountInfo.balance || 1245800).toLocaleString('en-IN', { minimumFractionDigits: 2 })}{' '}
                  {primaryAccountInfo.type}
                </span>
                <Info className="w-3 h-3 text-slate-500" />
              </div>
            </div>
          </div>

          {/* Card 2: VOUCHER TOTALS */}
          <div className="md:col-span-4 bg-[#0a1222]/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between">
            <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Voucher Totals</div>
            <div className="space-y-1 text-xs font-mono">
              <div className="flex justify-between">
                <span className="text-slate-400">Total Debit:</span>
                <span className="font-bold text-white">
                  ₹{totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Total Credit:</span>
                <span className="font-bold text-white">
                  ₹{totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
            <div className="pt-2 border-t border-white/10 flex justify-between items-center text-xs font-mono">
              <span className="text-slate-400">
                Difference: <strong className="text-white">₹{difference.toFixed(2)}</strong>
              </span>
              {isBalanced ? (
                <span className="text-emerald-400 font-bold flex items-center gap-1 text-[11px]">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Balanced
                </span>
              ) : (
                <span className="text-rose-400 font-bold flex items-center gap-1 text-[11px]">
                  <AlertTriangle className="w-3.5 h-3.5" /> Unbalanced
                </span>
              )}
            </div>
          </div>

          {/* Card 3: VALIDATION & ACTIONS */}
          <div className="md:col-span-4 bg-[#0a1222]/80 border border-white/10 rounded-2xl p-4 flex flex-col justify-between space-y-3">
            <div className="flex items-center gap-2.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
                  isBalanced
                    ? 'bg-emerald-500/20 border border-emerald-500/40 text-emerald-400'
                    : 'bg-rose-500/20 border border-rose-500/40 text-rose-400'
                }`}
              >
                {isBalanced ? <Check className="w-4 h-4 stroke-[3]" /> : <AlertTriangle className="w-4 h-4" />}
              </div>
              <div>
                <h4 className="text-xs font-bold text-white">
                  {isBalanced ? '✓ Voucher is ready to save' : 'Voucher is unbalanced'}
                </h4>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => handleSaveVoucher(false)}
                disabled={!isBalanced}
                className="flex-1 py-2 bg-[#00d2b4] hover:bg-[#00baa0] text-slate-950 font-bold text-xs rounded-xl flex items-center justify-center gap-1.5 shadow-lg shadow-teal-500/20 cursor-pointer transition-all disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Save className="w-3.5 h-3.5" /> Save (F6)
              </button>
              <button
                onClick={() => handleSaveVoucher(true)}
                disabled={!isBalanced}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-200 border border-white/10 rounded-xl text-xs font-semibold cursor-pointer transition-colors whitespace-nowrap disabled:opacity-40 disabled:cursor-not-allowed"
              >
                Save & New (F8)
              </button>
              <button
                onClick={() => {
                  setRows([
                    { id: 'row-1', type: 'Dr', ledgerName: selectedPrimaryAccount, debitAmount: 0, creditAmount: 125000, narration: '' },
                    { id: 'row-2', type: 'Cr', ledgerName: '', debitAmount: 0, creditAmount: 0, narration: '' },
                    { id: 'row-3', type: 'Cr', ledgerName: '', debitAmount: 0, creditAmount: 0, narration: '' }
                  ]);
                  setGlobalNarration('');
                  showToast('Voucher entry reset.');
                }}
                className="px-3 py-2 bg-white/5 hover:bg-white/10 text-slate-400 hover:text-white border border-white/10 rounded-xl text-xs font-semibold cursor-pointer transition-colors"
              >
                Cancel (Esc)
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ============================================================== */}
      {/* 7. MODALS (Inline Ledger, Print, Day Book, GST)               */}
      {/* ============================================================== */}
      <InlineLedgerModal
        isOpen={isInlineLedgerOpen}
        initialName={inlineLedgerInitialName}
        onClose={() => {
          setIsInlineLedgerOpen(false);
          setInlineLedgerInitialName('');
        }}
        onLedgerCreated={newLedgerName => {
          loadLedgers();
          if (autocompleteRowIdx !== null) {
            handleUpdateRow(autocompleteRowIdx, 'ledgerName', newLedgerName);
          }
          showToast(`Master ledger "${newLedgerName}" created!`);
        }}
      />

      <VoucherPrintModal
        voucher={savedVoucherForPrint}
        onClose={() => setSavedVoucherForPrint(null)}
      />

      <VoucherRegisterModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onPrintVoucher={v => setSavedVoucherForPrint(v)}
      />
    </div>
  );
};
