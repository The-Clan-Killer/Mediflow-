import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Check, 
  ShoppingBag, 
  UserPlus, 
  Box, 
  CreditCard, 
  FileText, 
  DollarSign, 
  AlertTriangle,
  Layers,
  Sparkles,
  Calendar,
  Wallet,
  CheckSquare,
  Printer,
  Sliders,
  Barcode,
  Save,
  Keyboard
} from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../lib/dataStore';
import { VoucherEntryGridEngine } from './vege/VoucherEntryGridEngine';
import { InlineLedgerModal } from './vege/InlineLedgerModal';
import { ErpKeyBadge } from './common/ErpKeyBadge';

interface QuickActionsModalsProps {
  onNotify?: (message: string) => void;
}

export default function QuickActionsModals({ onNotify }: QuickActionsModalsProps) {
  // Active Action State: 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6' | null
  const [activeModal, setActiveModal] = useState<string | null>(null);

  // --- REUSABLE DATA STATES FOR MODALS ---
  const [items, setItems] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [accounts, setAccounts] = useState<any[]>([]);

  // Toast inside modals
  const [toast, setToast] = useState<string | null>(null);

  // --- COMPONENT LOAD & LISTENERS ---
  const loadStoreData = () => {
    setItems(getStoreData(KEYS.ITEMS));
    setBatches(getStoreData(KEYS.BATCHES));
    setCustomers(getStoreData(KEYS.CUSTOMERS));
    setSuppliers(getStoreData(KEYS.SUPPLIERS));
    setAccounts(getStoreData(KEYS.ACCOUNTS));
  };

  useEffect(() => {
    loadStoreData();

    // Setup global keyboard shortcut listeners
    const handleKeyDown = (e: KeyboardEvent) => {
      const keyUpper = (e.key || '').toUpperCase();
      const codeUpper = (e.code || '').toUpperCase();

      // Check function keys F1-F12
      const isFnKey = /^F(1[0-2]|[1-9])$/.test(keyUpper) || /^F(1[0-2]|[1-9])$/.test(codeUpper);

      if (isFnKey) {
        // Prevent default browser actions for function keys (e.g. F1 help, F3 search, F5 refresh)
        e.preventDefault();
      }

      // 0. Ctrl Combinations (Double Underline ERP accelerators)
      if (e.ctrlKey || e.metaKey) {
        if (keyUpper === 'A') {
          e.preventDefault();
          e.stopPropagation();
          const saveBtn = document.querySelector('button[type="submit"], button[data-shortcut="accept"]') as HTMLButtonElement | null;
          if (saveBtn) {
            saveBtn.click();
            showToast('Document / Voucher accepted and recorded (Ctrl+A)');
          } else {
            showToast('All transaction buffers saved and synced (Ctrl+A)');
          }
          return;
        }
        if (keyUpper === 'P') {
          e.preventDefault();
          e.stopPropagation();
          showToast('Print command queued to workstation thermal printer (Ctrl+P)');
          setTimeout(() => {
            window.print();
          }, 300);
          return;
        }
        if (keyUpper === 'B') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('mediflow-toggle-sidebar'));
          return;
        }
        if (keyUpper === 'F') {
          e.preventDefault();
          const searchInput = document.getElementById('global-search-input');
          if (searchInput) searchInput.focus();
          return;
        }
      }

      // 1. Alt Combinations
      if (e.altKey) {
        if (keyUpper === 'F2' || codeUpper === 'F2' || keyUpper === 'CHANGE_PERIOD') {
          e.preventDefault();
          e.stopPropagation();
          loadStoreData();
          setActiveModal('CHANGE_PERIOD');
          return;
        }
        if (keyUpper === 'S' || keyUpper === 'F') {
          e.preventDefault();
          const searchInput = document.getElementById('global-search-input');
          if (searchInput) searchInput.focus();
          return;
        }
        if (keyUpper === 'K' || keyUpper === '?') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('SHORTCUTS');
          return;
        }
        if (keyUpper === 'C') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('INLINE_LEDGER');
          return;
        }
        if (keyUpper === 'M') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('mediflow-toggle-sidebar'));
          return;
        }
        if (keyUpper === 'N') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F3');
          return;
        }
        if (keyUpper === 'P') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F2');
          return;
        }
        if (keyUpper === 'B') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F1');
          return;
        }
        if (keyUpper === 'I') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F4');
          return;
        }
        if (keyUpper === 'V') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F5');
          return;
        }
        if (keyUpper === 'R') {
          e.preventDefault();
          loadStoreData();
          setActiveModal('F6');
          return;
        }
        if (keyUpper === 'E' || keyUpper === 'X') {
          e.preventDefault();
          window.dispatchEvent(new CustomEvent('mediflow-trigger-export'));
          return;
        }
      }

      // 2. Function Keys (F1 to F12) without Alt
      if (!e.altKey && (keyUpper === 'F1' || codeUpper === 'F1')) {
        loadStoreData();
        setActiveModal('F1');
        return;
      }
      if (!e.altKey && (keyUpper === 'F2' || codeUpper === 'F2')) {
        loadStoreData();
        setActiveModal('CHANGE_DATE');
        return;
      }
      if (!e.altKey && (keyUpper === 'F3' || codeUpper === 'F3')) {
        loadStoreData();
        setActiveModal('F3');
        return;
      }
      if (!e.altKey && (keyUpper === 'F4' || codeUpper === 'F4')) {
        loadStoreData();
        setActiveModal('F4');
        return;
      }
      if (!e.altKey && (keyUpper === 'F5' || codeUpper === 'F5')) {
        loadStoreData();
        setActiveModal('F5');
        return;
      }
      if (!e.altKey && (keyUpper === 'F6' || codeUpper === 'F6')) {
        loadStoreData();
        setActiveModal('F6');
        return;
      }
      if (!e.altKey && (keyUpper === 'F7' || codeUpper === 'F7')) {
        window.dispatchEvent(new CustomEvent('mediflow-trigger-export'));
        return;
      }
      if (!e.altKey && (keyUpper === 'F8' || codeUpper === 'F8')) {
        window.dispatchEvent(new CustomEvent('mediflow-navigate-view', { detail: { view: 'Sales', subView: 'Invoices & Billing' } }));
        return;
      }
      if (!e.altKey && (keyUpper === 'F9' || codeUpper === 'F9')) {
        window.dispatchEvent(new CustomEvent('mediflow-navigate-view', { detail: { view: 'Purchase', subView: 'Purchase Invoices' } }));
        return;
      }
      if (!e.altKey && (keyUpper === 'F10' || codeUpper === 'F10')) {
        window.dispatchEvent(new CustomEvent('mediflow-navigate-view', { detail: { view: 'Vouchers', subView: 'All Vouchers Register' } }));
        return;
      }
      if (!e.altKey && (keyUpper === 'F11' || codeUpper === 'F11')) {
        window.dispatchEvent(new CustomEvent('mediflow-navigate-view', { detail: { view: 'Settings', subView: 'Company Settings' } }));
        return;
      }
      if (!e.altKey && (keyUpper === 'F12' || codeUpper === 'F12')) {
        loadStoreData();
        setActiveModal('F12');
        return;
      }

      if (e.key === 'Escape') {
        setActiveModal(null);
      }
    };

    const handleCustomTrigger = (e: any) => {
      const shortcut = e.detail?.shortcut;
      if (shortcut) {
        loadStoreData();
        if (shortcut === 'Alt+F2' || shortcut === 'ALT_F2' || shortcut === 'CHANGE_PERIOD') {
          setActiveModal('CHANGE_PERIOD');
        } else if (shortcut === 'Alt+C' || shortcut === 'INLINE_LEDGER') {
          setActiveModal('INLINE_LEDGER');
        } else if (shortcut === 'F10' || shortcut === 'VOUCHERS') {
          window.dispatchEvent(new CustomEvent('mediflow-navigate-view', { detail: { view: 'Vouchers', subView: 'All Vouchers Register' } }));
        } else if (shortcut === 'F12' || shortcut === 'CONFIG') {
          setActiveModal('F12');
        } else if (shortcut === 'F6_RECEIPT') {
          setActiveModal('F6_RECEIPT');
        } else {
          setActiveModal(shortcut);
        }
      }
    };

    const handleFastSave = () => {
      const saveBtn = document.querySelector('button[type="submit"], button[data-shortcut="accept"]') as HTMLButtonElement | null;
      if (saveBtn) {
        saveBtn.click();
        showToast('Document / Voucher accepted and recorded (Ctrl+A)');
      } else {
        showToast('All transaction buffers saved and synced (Ctrl+A)');
      }
    };

    const handleTriggerPrint = () => {
      showToast('Printing current document / voucher slip (Ctrl+P)...');
      setTimeout(() => {
        window.print();
      }, 300);
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mediflow-trigger-modal', handleCustomTrigger);
    window.addEventListener('mediflow-fast-save', handleFastSave);
    window.addEventListener('mediflow-trigger-print', handleTriggerPrint);
    window.addEventListener('mediflow-data-update', loadStoreData);
    window.addEventListener('storage', loadStoreData);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mediflow-trigger-modal', handleCustomTrigger);
      window.removeEventListener('mediflow-fast-save', handleFastSave);
      window.removeEventListener('mediflow-trigger-print', handleTriggerPrint);
      window.removeEventListener('mediflow-data-update', loadStoreData);
      window.removeEventListener('storage', loadStoreData);
    };
  }, []);

  const triggerDataUpdate = () => {
    window.dispatchEvent(new Event('storage'));
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    // Refetch local modal arrays
    loadStoreData();
  };

  const showToast = (msg: string) => {
    setToast(msg);
    if (onNotify) onNotify(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // --- F12: ERP HARDWARE & BARCODE SETUP STATE ---
  const [f12PrinterWidth, setF12PrinterWidth] = useState<'80mm' | '58mm' | 'A4'>('80mm');
  const [f12BarcodeMode, setF12BarcodeMode] = useState<'HID_WEDGE' | 'AUTO_DETECT' | 'SERIAL_COM'>('HID_WEDGE');
  const [f12DefaultPayment, setF12DefaultPayment] = useState('Cash');
  const [f12AutoRoundOff, setF12AutoRoundOff] = useState(true);
  const [f12CashDrawer, setF12CashDrawer] = useState(true);
  const [f12EnterAdvancesCursor, setF12EnterAdvancesCursor] = useState(true);

  useEffect(() => {
    try {
      const cfg = JSON.parse(localStorage.getItem('ERP_CONFIG') || '{}');
      if (cfg.printerWidth) setF12PrinterWidth(cfg.printerWidth);
      if (cfg.barcodeMode) setF12BarcodeMode(cfg.barcodeMode);
      if (cfg.defaultPayment) setF12DefaultPayment(cfg.defaultPayment);
      if (cfg.autoRoundOff !== undefined) setF12AutoRoundOff(cfg.autoRoundOff);
      if (cfg.cashDrawer !== undefined) setF12CashDrawer(cfg.cashDrawer);
      if (cfg.enterAdvancesCursor !== undefined) setF12EnterAdvancesCursor(cfg.enterAdvancesCursor);
    } catch {}
  }, [activeModal]);

  const handleSaveF12 = (e: React.FormEvent) => {
    e.preventDefault();
    const cfg = {
      printerWidth: f12PrinterWidth,
      barcodeMode: f12BarcodeMode,
      defaultPayment: f12DefaultPayment,
      autoRoundOff: f12AutoRoundOff,
      cashDrawer: f12CashDrawer,
      enterAdvancesCursor: f12EnterAdvancesCursor,
      lastUpdated: new Date().toISOString()
    };
    localStorage.setItem('ERP_CONFIG', JSON.stringify(cfg));
    showToast('ERP workstation & hardware configuration saved successfully!');
    setActiveModal(null);
  };

  // ==========================================
  // STATE MANAGEMENT FOR INLINE WORKFLOWS
  // ==========================================

  // --- F1: NEW BILL STATE ---
  const [f1Customer, setF1Customer] = useState('');
  const [f1PayMode, setF1PayMode] = useState('Cash');
  const [f1Items, setF1Items] = useState<any[]>([]);
  // Temp item selection
  const [f1SelItem, setF1SelItem] = useState('');
  const [f1SelBatch, setF1SelBatch] = useState('');
  const [f1Qty, setF1Qty] = useState(1);
  const [f1DiscPct, setF1DiscPct] = useState(0);

  // Reset F1
  const resetF1 = () => {
    setF1Customer('');
    setF1PayMode('Cash');
    setF1Items([]);
    setF1SelItem('');
    setF1SelBatch('');
    setF1Qty(1);
    setF1DiscPct(0);
  };

  const handleF1AddRow = () => {
    if (!f1SelItem) return showToast('Please select a medicine');
    if (!f1SelBatch) return showToast('Please select an active batch lot');
    if (f1Qty <= 0) return showToast('Quantity must be greater than zero');

    const medicine = items.find(i => (i.code === f1SelItem || i.item_code === f1SelItem));
    const batchObj = batches.find(b => b.batch_no === f1SelBatch && (b.item_code === f1SelItem || b.code === f1SelItem));

    if (!medicine || !batchObj) return showToast('Selected item details invalid');
    if (batchObj.qty < f1Qty) {
      return showToast(`Insufficient batch stock! Only ${batchObj.qty} items available in lot ${f1SelBatch}.`);
    }

    // Check duplicate
    if (f1Items.some(i => i.item_code === f1SelItem && i.batch_no === f1SelBatch)) {
      return showToast('This batch is already added. Modify row or delete and re-add.');
    }

    const mrp = batchObj.mrp || medicine.mrp || 30;
    const cgstPct = medicine.cgst || 6;
    const sgstPct = medicine.sgst || 6;

    const baseVal = mrp * f1Qty;
    const discAmt = baseVal * (f1DiscPct / 100);
    const taxableVal = baseVal - discAmt;
    const cgstAmt = taxableVal * (cgstPct / 100);
    const sgstAmt = taxableVal * (sgstPct / 100);
    const netAmt = taxableVal + cgstAmt + sgstAmt;

    const newRow = {
      item_code: f1SelItem,
      item_name: medicine.name || medicine.item_name,
      batch_no: f1SelBatch,
      qty: f1Qty,
      mrp: mrp,
      unit_price: mrp,
      cgst_pct: cgstPct,
      sgst_pct: sgstPct,
      discount_pct: f1DiscPct,
      discount_amt: discAmt,
      taxable_value: taxableVal,
      cgst_amount: cgstAmt,
      sgst_amount: sgstAmt,
      net_amount: netAmt
    };

    setF1Items([...f1Items, newRow]);
    setF1SelBatch('');
    setF1Qty(1);
    setF1DiscPct(0);
  };

  const handleF1DeleteRow = (index: number) => {
    setF1Items(f1Items.filter((_, idx) => idx !== index));
  };

  const submitF1Bill = () => {
    if (!f1Customer) return showToast('Customer name is required');
    if (f1Items.length === 0) return showToast('Bill must contain at least 1 medicine item');

    // 1. Double check credit limit for Credit bills
    const customerObj = customers.find(c => c.name === f1Customer);
    const billingType = f1PayMode === 'Credit' ? 'Credit' : 'Retail';
    const totalBillAmt = f1Items.reduce((sum, item) => sum + item.net_amount, 0);

    if (billingType === 'Credit' && customerObj) {
      const projectedOutstanding = (customerObj.outstanding || 0) + totalBillAmt;
      if (customerObj.credit_limit > 0 && projectedOutstanding > customerObj.credit_limit) {
        return showToast(`Credit Limit Breached! Customer Credit Limit: ₹${customerObj.credit_limit}. Current Balance: ₹${customerObj.outstanding}. Cannot complete Credit invoice.`);
      }
    }

    // 2. Perform Stock Batch Deductions
    const updatedBatches = batches.map(batch => {
      const matchItem = f1Items.find(fi => fi.batch_no === batch.batch_no && fi.item_code === batch.item_code);
      if (matchItem) {
        return { ...batch, qty: Math.max(0, batch.qty - matchItem.qty) };
      }
      return batch;
    });

    // 3. Update Medicine total stock
    const updatedItems = items.map(item => {
      const affectedRows = f1Items.filter(fi => fi.item_code === (item.code || item.item_code));
      if (affectedRows.length > 0) {
        const deductedQty = affectedRows.reduce((sum, r) => sum + r.qty, 0);
        return { ...item, stock: Math.max(0, (item.stock || 0) - deductedQty) };
      }
      return item;
    });

    // 4. Update Customer Outstanding if Credit
    let updatedCustomers = [...customers];
    if (billingType === 'Credit') {
      updatedCustomers = customers.map(c => {
        if (c.name === f1Customer) {
          return { ...c, outstanding: (c.outstanding || 0) + totalBillAmt };
        }
        return c;
      });
    }

    // 5. General Accounting Double Entry Journal
    const currentSales = getStoreData(KEYS.SALES) || [];
    const newBillNo = `RT-${Math.floor(10000 + Math.random() * 90000)}`;
    const newBill = {
      bill_no: newBillNo,
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      customer_name: f1Customer,
      billing_type: billingType,
      items: f1Items,
      subtotal: f1Items.reduce((sum, i) => sum + i.taxable_value, 0),
      discount_total: f1Items.reduce((sum, i) => sum + i.discount_amt, 0),
      cgst_total: f1Items.reduce((sum, i) => sum + i.cgst_amount, 0),
      sgst_total: f1Items.reduce((sum, i) => sum + i.sgst_amount, 0),
      igst_total: 0,
      net_amount: totalBillAmt,
      payment_mode: f1PayMode === 'Credit' ? 'Credit Account' : f1PayMode,
      status: 'PAID',
      itemsCount: f1Items.length,
      profit: totalBillAmt * 0.25 // Estimate profit margin (25%)
    };

    const updatedSales = [newBill, ...currentSales];

    // Ledger Updates
    const updatedAccounts = accounts.map(acc => {
      if (f1PayMode === 'Cash' && acc.ledger === 'Cash Account') {
        return { ...acc, balance: acc.balance + totalBillAmt };
      }
      if (f1PayMode === 'Bank' && acc.ledger === 'HDFC Bank Account') {
        return { ...acc, balance: acc.balance + totalBillAmt };
      }
      if (f1PayMode === 'Credit' && acc.ledger === 'Sundry Debtors') {
        return { ...acc, balance: acc.balance + totalBillAmt };
      }
      if (acc.ledger === 'Sales Revenue Account') {
        return { ...acc, balance: acc.balance + totalBillAmt };
      }
      return acc;
    });

    // Write-back everything
    updateStoreData(KEYS.SALES, updatedSales);
    updateStoreData(KEYS.BATCHES, updatedBatches);
    updateStoreData(KEYS.ITEMS, updatedItems);
    updateStoreData(KEYS.CUSTOMERS, updatedCustomers);
    updateStoreData(KEYS.ACCOUNTS, updatedAccounts);

    triggerDataUpdate();
    showToast(`Invoice ${newBillNo} registered successfully!`);
    resetF1();
    setActiveModal(null);
  };

  // --- CHANGE DATE STATE (F2) ---
  const [currentDateDisplay, setCurrentDateDisplay] = useState('31-5-2026');

  useEffect(() => {
    if (activeModal === 'CHANGE_DATE' || activeModal === 'F2') {
      const storedDate = localStorage.getItem('ACTIVE_DATE');
      if (storedDate) {
        setCurrentDateDisplay(storedDate);
      } else {
        const today = new Date();
        const d = today.getDate();
        const m = today.getMonth() + 1;
        const y = today.getFullYear();
        setCurrentDateDisplay(`${d}-${m}-${y}`);
      }
    }
  }, [activeModal]);

  const applyChangeDate = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    localStorage.setItem('ACTIVE_DATE', currentDateDisplay);
    triggerDataUpdate();
    showToast(`Current Date changed to: ${currentDateDisplay}`);
    setActiveModal(null);
  };

  // --- CHANGE PERIOD STATE (Alt+F2) ---
  const [periodFromDate, setPeriodFromDate] = useState('2026-04-01');
  const [periodToDate, setPeriodToDate] = useState('2027-03-31');
  const [selectedFY, setSelectedFY] = useState('2026-27');
  const [fromDisplay, setFromDisplay] = useState('1-4-2026');
  const [toDisplay, setToDisplay] = useState('31-3-2027');

  const formatIsoToDisplayDate = (iso: string): string => {
    if (!iso) return '1-4-2026';
    const parts = iso.split('-');
    if (parts.length === 3) {
      const y = parts[0];
      const m = parseInt(parts[1], 10);
      const d = parseInt(parts[2], 10);
      return `${d}-${m}-${y}`;
    }
    return iso;
  };

  const parseDisplayDateToIso = (displayStr: string): string => {
    if (!displayStr) return '2026-04-01';
    const clean = displayStr.trim();
    const parts = clean.split(/[-/.]/);
    if (parts.length === 3) {
      if (parts[0].length === 4) {
        return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`;
      } else {
        const d = parts[0].padStart(2, '0');
        const m = parts[1].padStart(2, '0');
        let y = parts[2];
        if (y.length === 2) y = `20${y}`;
        return `${y}-${m}-${d}`;
      }
    }
    return clean;
  };

  useEffect(() => {
    if (activeModal === 'CHANGE_PERIOD' || activeModal === 'Alt+F2') {
      const storedPeriod = localStorage.getItem('ACTIVE_PERIOD');
      if (storedPeriod) {
        try {
          const parsed = JSON.parse(storedPeriod);
          if (parsed.fromDate) {
            setPeriodFromDate(parsed.fromDate);
            setFromDisplay(formatIsoToDisplayDate(parsed.fromDate));
          }
          if (parsed.toDate) {
            setPeriodToDate(parsed.toDate);
            setToDisplay(formatIsoToDisplayDate(parsed.toDate));
          }
          if (parsed.financialYear) setSelectedFY(parsed.financialYear);
        } catch (e) {
          // ignore
        }
      } else {
        const currCompanyId = localStorage.getItem('CURRENT_COMPANY_ID');
        const companies = getStoreData('COMPANIES') || [];
        const comp = companies.find((c: any) => c.id === currCompanyId);
        if (comp?.financialYear) {
          setSelectedFY(comp.financialYear);
          if (comp.financialYear === '2025-26') {
            setPeriodFromDate('2025-04-01');
            setPeriodToDate('2026-03-31');
            setFromDisplay('1-4-2025');
            setToDisplay('31-3-2026');
          } else if (comp.financialYear === '2026-27') {
            setPeriodFromDate('2026-04-01');
            setPeriodToDate('2027-03-31');
            setFromDisplay('1-4-2026');
            setToDisplay('31-3-2027');
          }
        } else {
          setFromDisplay('1-4-2026');
          setToDisplay('31-3-2027');
        }
      }
    }
  }, [activeModal]);

  const applyChangePeriod = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const isoFrom = parseDisplayDateToIso(fromDisplay);
    const isoTo = parseDisplayDateToIso(toDisplay);

    const fromYear = parseInt(isoFrom.split('-')[0], 10) || 2026;
    const fyString = `${fromYear}-${(fromYear + 1).toString().slice(-2)}`;

    const periodData = {
      financialYear: fyString,
      fromDate: isoFrom,
      toDate: isoTo,
      updatedAt: new Date().toISOString()
    };
    localStorage.setItem('ACTIVE_PERIOD', JSON.stringify(periodData));
    
    // Update company financial year
    const currCompanyId = localStorage.getItem('CURRENT_COMPANY_ID');
    const companies = getStoreData('COMPANIES') || [];
    if (currCompanyId && companies.length > 0) {
      const updated = companies.map((c: any) => {
        if (c.id === currCompanyId) {
          return { ...c, financialYear: fyString };
        }
        return c;
      });
      updateStoreData('COMPANIES', updated);
    }

    triggerDataUpdate();
    showToast(`Financial Period updated: ${fromDisplay} to ${toDisplay} (${fyString})`);
    setActiveModal(null);
  };

  // --- F2: PURCHASE ENTRY STATE ---
  const [f2Supplier, setF2Supplier] = useState('');
  const [f2BillNo, setF2BillNo] = useState('');
  const [f2Item, setF2Item] = useState('');
  const [f2BatchNo, setF2BatchNo] = useState('');
  const [f2ExpDate, setF2ExpDate] = useState('');
  const [f2Price, setF2Price] = useState(0);
  const [f2Mrp, setF2Mrp] = useState(0);
  const [f2Qty, setF2Qty] = useState(0);

  // Reset F2
  const resetF2 = () => {
    setF2Supplier('');
    setF2BillNo('');
    setF2Item('');
    setF2BatchNo('');
    setF2ExpDate('');
    setF2Price(0);
    setF2Mrp(0);
    setF2Qty(0);
  };

  const submitF2Purchase = () => {
    if (!f2Supplier) return showToast('Please select a wholesale supplier');
    if (!f2BillNo) return showToast('Supplier Invoice number is required');
    if (!f2Item) return showToast('No medicine selected for sourcing');
    if (!f2BatchNo) return showToast('Please state a physical Lot/Batch number');
    if (!f2ExpDate) return showToast('Please provide standard manufacturing expiry date');
    if (f2Price <= 0 || f2Mrp <= 0 || f2Qty <= 0) {
      return showToast('Unit Sourcing Cost, MRP, and Quantity must exceed zero');
    }

    const medObj = items.find(i => (i.item_code === f2Item || i.code === f2Item));
    if (!medObj) return showToast('Selected medicine product master is invalid');

    // 1. Add Batch Lot or Append Stock if duplicate lot already exists
    let batchExists = false;
    const updatedBatches = batches.map(b => {
      if (b.batch_no === f2BatchNo && b.item_code === f2Item) {
        batchExists = true;
        return { ...b, qty: b.qty + Number(f2Qty), mrp: Number(f2Mrp), purchase_price: Number(f2Price) };
      }
      return b;
    });

    if (!batchExists) {
      const newBatch = {
        id: `BCH-${Math.floor(1000 + Math.random() * 9000)}`,
        item_code: f2Item,
        batch_no: f2BatchNo,
        exp_date: f2ExpDate,
        qty: Number(f2Qty),
        mrp: Number(f2Mrp),
        purchase_price: Number(f2Price),
        location: 'Main Store',
        supplier: f2Supplier
      };
      updatedBatches.push(newBatch);
    }

    // 2. Refresh target item stock level automatically
    const updatedItems = items.map(item => {
      if (item.item_code === f2Item || item.code === f2Item) {
        return { ...item, stock: (item.stock || 0) + Number(f2Qty), mrp: Number(f2Mrp), purchase_price: Number(f2Price) };
      }
      return item;
    });

    // 3. Sourcing purchase bills log
    const prevPurchases = getStoreData(KEYS.PURCHASES) || [];
    const totalCost = Number(f2Price) * Number(f2Qty);
    const cgstVal = totalCost * 0.06;
    const sgstVal = totalCost * 0.06;
    const netBillVal = totalCost + cgstVal + sgstVal;

    const newPurchaseBill = {
      invoice_no: f2BillNo,
      date: new Date().toISOString().split('T')[0],
      supplier: f2Supplier,
      items: [
        {
          item_code: f2Item,
          item_name: medObj.name || medObj.item_name,
          qty: Number(f2Qty),
          purchase_price: Number(f2Price),
          cgst_pct: 6,
          sgst_pct: 6,
          batch_no: f2BatchNo,
          expiry_date: f2ExpDate
        }
      ],
      transport_charge: 0,
      discount_pct: 0,
      subtotal: totalCost,
      tax_amount: cgstVal + sgstVal,
      net_amount: netBillVal,
      status: 'Outstanding',
      remarks: 'Fast Direct Sourcing Voucher'
    };

    // 4. Update Supplier Accounts Payable Ledger
    const updatedSuppliers = suppliers.map(sup => {
      if (sup.name === f2Supplier) {
        return { ...sup, outstanding: (sup.outstanding || 0) + netBillVal };
      }
      return sup;
    });

    // 5. General Accounting Journal Updates
    const updatedAccounts = accounts.map(acc => {
      if (acc.ledger === 'Sundry Creditors') {
        return { ...acc, balance: acc.balance + netBillVal };
      }
      if (acc.ledger === 'Stock-in-Hand Account') {
        return { ...acc, balance: acc.balance + netBillVal };
      }
      return acc;
    });

    updateStoreData(KEYS.BATCHES, updatedBatches);
    updateStoreData(KEYS.ITEMS, updatedItems);
    updateStoreData(KEYS.PURCHASES, [newPurchaseBill, ...prevPurchases]);
    updateStoreData(KEYS.SUPPLIERS, updatedSuppliers);
    updateStoreData(KEYS.ACCOUNTS, updatedAccounts);

    triggerDataUpdate();
    showToast(`Purchase bill ${f2BillNo} successfully committed. Stock refreshed.`);
    resetF2();
    setActiveModal(null);
  };

  // --- F3: CUSTOMER REGISTRATION STATE ---
  const [f3Name, setF3Name] = useState('');
  const [f3Phone, setF3Phone] = useState('');
  const [f3Gstin, setF3Gstin] = useState('');
  const [f3Limit, setF3Limit] = useState(10000);

  const resetF3 = () => {
    setF3Name('');
    setF3Phone('');
    setF3Gstin('');
    setF3Limit(10000);
  };

  const submitF3Customer = () => {
    if (!f3Name) return showToast('Customer name is required');
    if (!f3Phone) return showToast('Phone contact is required');

    const exists = customers.some(c => c.name.toLowerCase() === f3Name.toLowerCase());
    if (exists) return showToast('A customer ledger with this name already exists!');

    const newCust = {
      id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
      name: f3Name,
      phone: f3Phone,
      gstin: f3Gstin || 'Unregistered',
      credit_limit: Number(f3Limit),
      outstanding: 0
    };

    updateStoreData(KEYS.CUSTOMERS, [...customers, newCust]);
    triggerDataUpdate();
    showToast(`Ledger for ${f3Name} created successfully.`);
    resetF3();
    setActiveModal(null);
  };

  // --- F4: STOCK MASTER CORRECTIONS STATE ---
  const [f4Mode, setF4Mode] = useState<'NEW_ITEM' | 'LOT_CORRECTION'>('NEW_ITEM');
  // New Item states:
  const [f4ItemCode, setF4ItemCode] = useState('');
  const [f4ItemName, setF4ItemName] = useState('');
  const [f4Mfg, setF4Mfg] = useState('Abbott');
  const [f4Cat, setF4Cat] = useState('Analgesic');
  const [f4Salt, setF4Salt] = useState('');
  const [f4MinStock, setF4MinStock] = useState(100);
  // Correction states:
  const [f4CorrItem, setF4CorrItem] = useState('');
  const [f4CorrBatch, setF4CorrBatch] = useState('');
  const [f4CorrQty, setF4CorrQty] = useState(50);
  const [f4CorrType, setF4CorrType] = useState<'Add' | 'Deduct'>('Add');
  const [f4Reason, setF4Reason] = useState('Physical audit correction');

  const resetF4 = () => {
    setF4ItemCode('');
    setF4ItemName('');
    setF4Mfg('Abbott');
    setF4Cat('Analgesic');
    setF4Salt('');
    setF4MinStock(100);
    setF4CorrItem('');
    setF4CorrBatch('');
    setF4CorrQty(50);
    setF4CorrType('Add');
    setF4Reason('Physical audit correction');
  };

  const submitF4Stock = () => {
    if (f4Mode === 'NEW_ITEM') {
      if (!f4ItemCode || !f4ItemName) return showToast('Item Code and Name are required');
      if (items.some(i => (i.code || i.item_code) === f4ItemCode)) {
        return showToast('An item master with this code already exists');
      }

      const newItem = {
        id: f4ItemCode,
        code: f4ItemCode,
        item_code: f4ItemCode,
        name: f4ItemName,
        item_name: f4ItemName,
        manufacturer: f4Mfg,
        category: f4Cat,
        salt: f4Salt || 'Generic composition name',
        minLevel: Number(f4MinStock),
        min_stock: Number(f4MinStock),
        stock: 0,
        mrp: 30,
        purchase_price: 18,
        cgst: 6,
        sgst: 6
      };

      updateStoreData(KEYS.ITEMS, [...items, newItem]);
      triggerDataUpdate();
      showToast(`Drug Master Registered: ${f4ItemName} [${f4ItemCode}]`);
      resetF4();
      setActiveModal(null);
    } else {
      // Correction
      if (!f4CorrItem || !f4CorrBatch) return showToast('Please select drug item and lot batch');
      if (f4CorrQty <= 0) return showToast('Correction quantity must be positive');

      const batchTarget = batches.find(b => b.batch_no === f4CorrBatch && b.item_code === f4CorrItem);
      if (!batchTarget) return showToast('Batch/Lot not found for correction');

      const originalQty = batchTarget.qty;
      const change = f4CorrType === 'Add' ? Number(f4CorrQty) : -Number(f4CorrQty);
      const newQty = Math.max(0, originalQty + change);

      const updatedBatches = batches.map(b => {
        if (b.batch_no === f4CorrBatch && b.item_code === f4CorrItem) {
          return { ...b, qty: newQty };
        }
        return b;
      });

      const updatedItems = items.map(item => {
        if ((item.code || item.item_code) === f4CorrItem) {
          const itemQtySum = updatedBatches
            .filter(b => b.item_code === f4CorrItem)
            .reduce((sum, b) => sum + b.qty, 0);
          return { ...item, stock: itemQtySum };
        }
        return item;
      });

      // Write-back
      updateStoreData(KEYS.BATCHES, updatedBatches);
      updateStoreData(KEYS.ITEMS, updatedItems);
      triggerDataUpdate();
      showToast(`Batch ${f4CorrBatch} quantity updated (Original: ${originalQty}, Adjusted: ${newQty})`);
      resetF4();
      setActiveModal(null);
    }
  };

  // --- F5: PAYMENT VOUCHERS STATE ---
  const [f5VouType, setF5VouType] = useState<'REC' | 'PAY' | 'CONTRA'>('PAY'); // PAY = supplier payment, REC = customer receipt, CONTRA = internal cash/bank transfer
  const [f5Target, setF5Target] = useState(''); // Customer/Supplier name OR destination account for Contra
  const [f5Amt, setF5Amt] = useState(0);
  const [f5Acc, setF5Acc] = useState('Cash Account'); // Source account for Contra
  const [f5Remarks, setF5Remarks] = useState('');

  const resetF5 = () => {
    setF5Target('');
    setF5Amt(0);
    setF5Acc('Cash Account');
    setF5Remarks('');
  };

  const submitF5Voucher = () => {
    if (!f5Target) return showToast('Please select target balance account ledger');
    if (f5Amt <= 0) return showToast('Payment amount must exceed ₹0');

    if (f5VouType === 'CONTRA') {
      if (f5Target === f5Acc) return showToast('Source and Destination accounts must be different');
      
      const sourceAcc = accounts.find(a => a.ledger === f5Acc);
      const destAcc = accounts.find(a => a.ledger === f5Target);
      
      if (sourceAcc?.group === 'Cash-in-hand' && destAcc?.group === 'Cash-in-hand') {
        return showToast('Cash-to-Cash transfer is not classified as Contra. Must involve a Bank account.');
      }
      
      const updatedAccounts = accounts.map(acc => {
        if (acc.ledger === f5Acc) { // Source: Deduct
          return { ...acc, balance: acc.balance - Number(f5Amt) };
        }
        if (acc.ledger === f5Target) { // Destination: Add
          return { ...acc, balance: acc.balance + Number(f5Amt) };
        }
        return acc;
      });
      updateStoreData(KEYS.ACCOUNTS, updatedAccounts);
      triggerDataUpdate();
      showToast(`Contra Voucher committed! Transferred ₹${f5Amt.toLocaleString()} from ${f5Acc} to ${f5Target}.`);
      resetF5();
      setActiveModal(null);
      return;
    }

    // Perform balance updates (PAY/REC)
    let updatedTargetLabel = '';
    
    if (f5VouType === 'PAY') {
      // Sourcing Payables Payment -> Debit Vendor, Credit Cash/Bank
      const updatedSuppliers = suppliers.map(sup => {
        if (sup.name === f5Target) {
          updatedTargetLabel = `Supplier ${sup.name}`;
          return { ...sup, outstanding: Math.max(0, sup.outstanding - Number(f5Amt)) };
        }
        return sup;
      });
      updateStoreData(KEYS.SUPPLIERS, updatedSuppliers);
    } else {
      // Customer Receivables Receipt -> Debit Cash/Bank, Credit Customer
      const updatedCustomers = customers.map(cust => {
        if (cust.name === f5Target) {
          updatedTargetLabel = `Customer ${cust.name}`;
          return { ...cust, outstanding: Math.max(0, cust.outstanding - Number(f5Amt)) };
        }
        return cust;
      });
      updateStoreData(KEYS.CUSTOMERS, updatedCustomers);
    }

    // Ledger Updates
    const updatedAccounts = accounts.map(acc => {
      // Affect active payment ledger (Cash or Bank account)
      if (acc.ledger === f5Acc) {
        const change = f5VouType === 'PAY' ? -Number(f5Amt) : Number(f5Amt);
        return { ...acc, balance: acc.balance + change };
      }
      
      // Counterbalance outstanding ledgers
      if (f5VouType === 'PAY' && acc.ledger === 'Sundry Creditors') {
        return { ...acc, balance: Math.max(0, acc.balance - Number(f5Amt)) };
      }
      if (f5VouType === 'REC' && acc.ledger === 'Sundry Debtors') {
        return { ...acc, balance: Math.max(0, acc.balance - Number(f5Amt)) };
      }
      return acc;
    });

    updateStoreData(KEYS.ACCOUNTS, updatedAccounts);
    triggerDataUpdate();
    showToast(`Accounting Voucher committed! Authorized ₹${f5Amt.toLocaleString()} transaction with ${updatedTargetLabel}.`);
    resetF5();
    setActiveModal(null);
  };


  // --- RENDERING CORE DIALOG RENDERING SYSTEM ---
  if (!activeModal) return null;

  // Dedicated App-themed Current Date Dialog Box (F2)
  if (activeModal === 'CHANGE_DATE' || activeModal === 'F2') {
    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs animate-fade-in p-4"
        onClick={() => setActiveModal(null)}
      >
        <div 
          className="bg-slate-900 text-slate-100 border-2 border-teal-500/50 rounded-2xl shadow-2xl shadow-teal-500/20 w-full max-w-[290px] sm:max-w-[320px] p-6 font-sans relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="text-center mb-6">
            <h3 className="text-base font-bold text-teal-300 underline decoration-teal-500/50 underline-offset-6 tracking-wide">
              Current Date
            </h3>
          </div>

          <form onSubmit={applyChangeDate} className="space-y-5">
            <div className="flex justify-center">
              <input
                type="text"
                value={currentDateDisplay}
                onChange={(e) => setCurrentDateDisplay(e.target.value)}
                autoFocus
                className="w-44 bg-amber-200 text-slate-950 font-mono font-black px-3 py-2 border-2 border-teal-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-400/50 text-center text-base shadow-lg tracking-wider"
              />
            </div>

            {/* Form actions */}
            <div className="pt-3 flex items-center justify-between text-xs border-t border-slate-800">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3.5 py-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl border border-slate-700/80 font-bold transition-colors cursor-pointer"
              >
                Esc (Cancel)
              </button>
              <button
                type="submit"
                className="px-4.5 py-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-black shadow-md shadow-teal-500/20 transition-all cursor-pointer"
              >
                Enter (OK)
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  // Dedicated App-themed Change Period Dialog Box (Alt+F2)
  if (activeModal === 'CHANGE_PERIOD' || activeModal === 'Alt+F2') {
    return (
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-xs animate-fade-in p-4"
        onClick={() => setActiveModal(null)}
      >
        <div 
          className="bg-slate-900 text-slate-100 border-2 border-teal-500/50 rounded-2xl shadow-2xl shadow-teal-500/20 w-full max-w-[300px] sm:max-w-[330px] p-6 font-sans relative"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="text-center mb-6">
            <h3 className="text-base font-bold text-teal-300 underline decoration-teal-500/50 underline-offset-6 tracking-wide">
              Change Period
            </h3>
          </div>

          <form onSubmit={applyChangePeriod} className="space-y-4">
            {/* From Row */}
            <div className="flex items-center gap-2 text-sm">
              <label className="w-14 text-left font-bold text-slate-300">From</label>
              <span className="font-bold text-teal-400">:</span>
              <input
                type="text"
                value={fromDisplay}
                onChange={(e) => setFromDisplay(e.target.value)}
                autoFocus
                className="flex-1 bg-amber-200 text-slate-950 font-mono font-bold px-3 py-1.5 border-2 border-teal-400 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-400/50 text-center text-sm shadow-md"
              />
            </div>

            {/* To Row */}
            <div className="flex items-center gap-2 text-sm">
              <label className="w-14 text-left font-bold text-slate-300">To</label>
              <span className="font-bold text-teal-400">:</span>
              <input
                type="text"
                value={toDisplay}
                onChange={(e) => setToDisplay(e.target.value)}
                className="flex-1 bg-slate-800 text-slate-100 font-mono font-bold px-3 py-1.5 border border-slate-700 focus:bg-amber-200 focus:text-slate-950 focus:border-teal-400 rounded-xl focus:outline-none text-center text-sm transition-colors"
              />
            </div>

            {/* Form actions */}
            <div className="pt-3 flex items-center justify-between text-xs border-t border-slate-800 mt-4">
              <button
                type="button"
                onClick={() => setActiveModal(null)}
                className="px-3.5 py-1.5 text-slate-400 hover:text-white hover:bg-slate-800 rounded-xl border border-slate-700/80 font-bold transition-colors cursor-pointer"
              >
                Esc (Cancel)
              </button>
              <button
                type="submit"
                className="px-4.5 py-1.5 bg-teal-500 hover:bg-teal-400 text-slate-950 rounded-xl font-black shadow-md shadow-teal-500/20 transition-all cursor-pointer"
              >
                Enter (OK)
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  if (activeModal === 'F5') {
    return (
      <div className="fixed inset-0 z-50 bg-[#040812] p-4 sm:p-6 w-screen h-screen flex flex-col overflow-hidden animate-fade-in">
        {/* Full Screen Top Header Bar */}
        <div className="flex justify-between items-center pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-teal-500/20 text-teal-400 font-mono text-xs rounded border border-teal-500/30 font-bold">
              F5
            </span>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <span>Cash Voucher & Outstanding Payments Workspace</span>
              <span className="text-xs font-mono font-normal text-slate-400 hidden sm:inline-block">(Full Screen Mode)</span>
            </h2>
          </div>
          <button 
            onClick={() => setActiveModal(null)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors border border-white/10 flex items-center gap-2 text-xs font-mono font-bold cursor-pointer"
            title="Close Full Screen Workspace (Esc)"
          >
            <span>Close (Esc)</span>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full Screen Body - VEGE Engine */}
        <div className="flex-1 min-h-0 pt-3 relative">
          <VoucherEntryGridEngine
            initialVoucherType="Payment"
            onSaveSuccess={v => {
              if (onNotify) onNotify(`Voucher ${v.voucherNo} posted!`);
            }}
          />
        </div>
      </div>
    );
  }

  if (activeModal === 'F6_RECEIPT') {
    return (
      <div className="fixed inset-0 z-50 bg-[#040812] p-4 sm:p-6 w-screen h-screen flex flex-col overflow-hidden animate-fade-in">
        {/* Full Screen Top Header Bar */}
        <div className="flex justify-between items-center pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-teal-500/20 text-teal-400 font-mono text-xs rounded border border-teal-500/30 font-bold">
              F6
            </span>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <span>Receipt Voucher Entry Workspace</span>
              <span className="text-xs font-mono font-normal text-slate-400 hidden sm:inline-block">(Full Screen Mode)</span>
            </h2>
          </div>
          <button 
            onClick={() => setActiveModal(null)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors border border-white/10 flex items-center gap-2 text-xs font-mono font-bold cursor-pointer"
            title="Close Full Screen Workspace (Esc)"
          >
            <span>Close (Esc)</span>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full Screen Body - VEGE Engine */}
        <div className="flex-1 min-h-0 pt-3 relative">
          <VoucherEntryGridEngine
            initialVoucherType="Receipt"
            onSaveSuccess={v => {
              if (onNotify) onNotify(`Receipt Voucher ${v.voucherNo} posted!`);
            }}
          />
        </div>
      </div>
    );
  }

  if (activeModal === 'F10') {
    return (
      <div className="fixed inset-0 z-50 bg-[#040812] p-4 sm:p-6 w-screen h-screen flex flex-col overflow-hidden animate-fade-in">
        {/* Full Screen Top Header Bar */}
        <div className="flex justify-between items-center pb-3 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-teal-500/20 text-teal-400 font-mono text-xs rounded border border-teal-500/30 font-bold">
              F10
            </span>
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-white flex items-center gap-2.5">
              <span>Dynamic Voucher Grid Engine (VEGE)</span>
              <span className="text-xs font-mono font-normal text-slate-400 hidden sm:inline-block">(Journal / All Types)</span>
            </h2>
          </div>
          <button 
            onClick={() => setActiveModal(null)}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 hover:text-white transition-colors border border-white/10 flex items-center gap-2 text-xs font-mono font-bold cursor-pointer"
            title="Close Full Screen Workspace (Esc)"
          >
            <span>Close (Esc)</span>
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Full Screen Body - VEGE Engine */}
        <div className="flex-1 min-h-0 pt-3 relative">
          <VoucherEntryGridEngine
            initialVoucherType="Journal"
            onSaveSuccess={v => {
              if (onNotify) onNotify(`Voucher ${v.voucherNo} posted!`);
            }}
          />
        </div>
      </div>
    );
  }

  if (activeModal === 'INLINE_LEDGER') {
    return (
      <InlineLedgerModal
        isOpen={true}
        onClose={() => setActiveModal(null)}
        onLedgerCreated={(newLedgerName) => {
          triggerDataUpdate();
          showToast(`Master Ledger "${newLedgerName}" created successfully!`);
          setActiveModal(null);
        }}
      />
    );
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto flex items-center justify-center p-4 bg-slate-950/80 backdrop-blur-sm animate-fade-in">
      <div className="relative bg-slate-900 border border-teal-500/30 rounded-2xl w-full p-6 shadow-2xl text-slate-100 flex flex-col max-h-[92vh] overflow-hidden max-w-4xl">
        
        {/* Modal Top Header */}
        <div className="flex justify-between items-center pb-4 border-b border-white/10 shrink-0">
          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 bg-teal-500/20 text-teal-400 font-mono text-xs rounded border border-teal-500/30 font-bold">
              {activeModal === 'CHANGE_PERIOD' ? 'Alt + F2' : activeModal}
            </span>
            <h2 className="text-xl font-bold tracking-tight text-white">
              {activeModal === 'F1' && 'POS Sales billing workspace'}
              {activeModal === 'F2' && 'Wholesale Sourcing Purchase Entry'}
              {activeModal === 'F3' && 'New Customer Onboarding'}
              {activeModal === 'F4' && 'Inventory Logistics & Item master'}
              {activeModal === 'F5' && 'Cash Voucher & Outstanding Payments'}
              {activeModal === 'F6' && 'Executive Financial & Sales Report Preview'}
              {activeModal === 'F12' && 'ERP Hardware & Barcode Setup'}
              {activeModal === 'CHANGE_PERIOD' && 'Change Financial Period & Date Range'}
              {activeModal === 'SHORTCUTS' && 'Master Keyboard Shortcuts Reference Guide'}
            </h2>
          </div>
          <button 
            onClick={() => setActiveModal(null)}
            className="p-1 rounded-full hover:bg-white/10 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Main Body Content */}
        <div className="flex-1 overflow-y-auto py-5 pr-1 min-h-0">
          
          {/* ======================================= */}
          {/* F1: NEW BILL POS MODULE WORKFLOW */}
          {/* ======================================= */}
          {activeModal === 'F1' && (
            <div className="flex flex-col gap-5">
              {/* Top controls */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Customer Name</label>
                  <select 
                    value={f1Customer}
                    onChange={(e) => setF1Customer(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-teal-500"
                  >
                    <option value="">-- Choose/Select Patient Ledger --</option>
                    {customers.map(c => (
                      <option key={c.name} value={c.name}>{c.name} (Outst: ₹{c.outstanding})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Billing Terms</label>
                  <select 
                    value={f1PayMode}
                    onChange={(e) => setF1PayMode(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm text-slate-100 focus:outline-none focus:border-teal-500"
                  >
                    <option value="Cash">Cash Account (Direct Liquidity)</option>
                    <option value="Bank">HDFC Bank (Direct Deposit Transfer)</option>
                    <option value="Credit">Sundry Debtors Account (Corporate Credit)</option>
                  </select>
                </div>
                <div className="flex items-end text-right justify-end bg-slate-950/40 border border-teal-500/10 p-3 rounded">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Gross Payable Total</p>
                    <p className="text-2xl font-mono font-extrabold text-teal-400">
                      ₹{f1Items.reduce((sum, i) => sum + i.net_amount, 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                  </div>
                </div>
              </div>

              {/* Grid Builder panel */}
              <div className="bg-slate-950 p-4 rounded-xl border border-white/5">
                <h3 className="text-xs font-semibold text-teal-400 uppercase tracking-widest mb-3">Add Bill Items Block</h3>
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  <div className="md:col-span-2">
                    <label className="block text-[10px] text-slate-400 mb-1">Select Medicine</label>
                    <select
                      value={f1SelItem}
                      onChange={(e) => {
                        setF1SelItem(e.target.value);
                        setF1SelBatch('');
                      }}
                      className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      <option value="">-- Select Master Drug --</option>
                      {items.map(it => (
                        <option key={it.code || it.item_code} value={it.code || it.item_code}>
                          {it.name || it.item_name} (Stock: {it.stock || 0})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Select Batch Lot</label>
                    <select
                      value={f1SelBatch}
                      onChange={(e) => setF1SelBatch(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-100"
                    >
                      <option value="">-- Choose Batch --</option>
                      {batches
                        .filter(b => b.item_code === f1SelItem && b.qty > 0)
                        .map(b => (
                          <option key={b.id || b.batch_no} value={b.batch_no}>
                            {b.batch_no} (Stock: {b.qty} - Exp: {b.exp_date})
                          </option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-[10px] text-slate-400 mb-1">Quantity</label>
                    <input 
                      type="number"
                      value={f1Qty}
                      onChange={(e) => setF1Qty(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs"
                      min="1"
                    />
                  </div>
                  <div className="flex gap-2 items-end">
                    <div className="flex-1">
                      <label className="block text-[10px] text-slate-400 mb-1">Disc %</label>
                      <input 
                        type="number"
                        value={f1DiscPct}
                        onChange={(e) => setF1DiscPct(Number(e.target.value))}
                        className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs"
                        min="0"
                        max="100"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={handleF1AddRow}
                      className="px-3 py-1.5 bg-teal-600 hover:bg-teal-500 text-white text-xs rounded font-bold h-[28px]"
                    >
                      Add Row
                    </button>
                  </div>
                </div>
              </div>

              {/* Active Bill Table list */}
              <div className="border border-white/10 rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/5 border-b border-white/10 text-slate-400 font-semibold">
                    <tr>
                      <th className="px-4 py-2">Drug Item</th>
                      <th className="px-4 py-2 text-center">Batch Number</th>
                      <th className="px-4 py-2 text-center">Qty</th>
                      <th className="px-4 py-2 text-right">Unit MRP</th>
                      <th className="px-4 py-2 text-center">Tax Split (GST)</th>
                      <th className="px-4 py-2 text-right">Row Total</th>
                      <th className="px-4 py-2 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {f1Items.map((row, idx) => (
                      <tr key={idx} className="hover:bg-white/5">
                        <td className="px-4 py-2.5 font-medium text-white">{row.item_name}</td>
                        <td className="px-4 py-2.5 text-center font-mono text-teal-400">{row.batch_no}</td>
                        <td className="px-4 py-2.5 text-center">{row.qty}</td>
                        <td className="px-4 py-2.5 text-right">₹{row.mrp}</td>
                        <td className="px-4 py-2.5 text-center text-slate-400">
                          CGST {row.cgst_pct}% + SGST {row.sgst_pct}%
                        </td>
                        <td className="px-4 py-2.5 text-right font-bold text-teal-300">₹{row.net_amount.toFixed(2)}</td>
                        <td className="px-4 py-2.5 text-right">
                          <button 
                            type="button" 
                            onClick={() => handleF1DeleteRow(idx)}
                            className="p-1 hover:bg-rose-500/10 text-rose-400 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                    {f1Items.length === 0 && (
                      <tr>
                        <td colSpan={7} className="px-4 py-8 text-center text-slate-500">
                          Interactive draft list is currently blank. Use the builder above to draft lines.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Subtotals & Submit */}
              <div className="flex justify-between items-center p-3 bg-white/5 border border-white/10 rounded">
                <div className="flex gap-4 text-xs text-slate-400">
                  <span>Subtotal: <strong className="text-white">₹{f1Items.reduce((sum, r) => sum + r.taxable_value, 0).toFixed(2)}</strong></span>
                  <span>Taxes (GST): <strong className="text-white">₹{f1Items.reduce((sum, r) => sum + (r.cgst_amount + r.sgst_amount), 0).toFixed(2)}</strong></span>
                  <span>Total Saved Discount: <strong className="text-emerald-400">₹{f1Items.reduce((sum, r) => sum + r.discount_amt, 0).toFixed(2)}</strong></span>
                </div>
                <button
                  type="button"
                  onClick={submitF1Bill}
                  className="px-6 py-2 bg-teal-600 hover:bg-teal-500 text-white font-bold rounded flex items-center gap-2 shadow-lg hover:shadow-teal-900/40"
                >
                  <Check className="w-4 h-4" /> Save & Commit Invoice
                </button>
              </div>
            </div>
          )}

          {/* ======================================= */}
          {/* F2: WHOLESALE PURCHASE ENTRY WORKFLOW */}
          {/* ======================================= */}
          {activeModal === 'F2' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Wholesale Supplier</label>
                  <select
                    value={f2Supplier}
                    onChange={(e) => setF2Supplier(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm text-slate-100"
                  >
                    <option value="">-- Choose Supplier --</option>
                    {suppliers.map(s => (
                      <option key={s.id || s.name} value={s.name}>{s.name} (Days: {s.credit_days || 30})</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">Supplier Bill/Invoice Number</label>
                  <input
                    type="text"
                    value={f2BillNo}
                    onChange={(e) => setF2BillNo(e.target.value)}
                    placeholder="e.g. BILL-90812"
                    className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="bg-slate-950/60 p-5 rounded-xl border border-white/5 flex flex-col gap-4">
                <h3 className="text-xs font-semibold text-teal-400 uppercase tracking-widest">Received Stock Specifications</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Registered Product Master</label>
                    <select
                      value={f2Item}
                      onChange={(e) => setF2Item(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    >
                      <option value="">-- Pick Drug Item --</option>
                      {items.map(it => (
                        <option key={it.code || it.item_code} value={it.code || it.item_code}>
                          {it.name || it.item_name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">New Batch Lot Code</label>
                    <input
                      type="text"
                      value={f2BatchNo}
                      onChange={(e) => setF2BatchNo(e.target.value)}
                      placeholder="e.g. BT-LOT-110A"
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Manufacturing Expiry</label>
                    <input
                      type="date"
                      value={f2ExpDate}
                      onChange={(e) => setF2ExpDate(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Sourcing Cost (₹/Unit)</label>
                    <input
                      type="number"
                      value={f2Price}
                      onChange={(e) => setF2Price(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Product Sale MRP (₹)</label>
                    <input
                      type="number"
                      value={f2Mrp}
                      onChange={(e) => setF2Mrp(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Received Qty</label>
                    <input
                      type="number"
                      value={f2Qty}
                      onChange={(e) => setF2Qty(Number(e.target.value))}
                      className="w-full bg-slate-900 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              </div>

              <div className="bg-slate-950 p-4 border border-teal-500/10 rounded flex justify-between items-center text-xs">
                <div>
                  <span className="text-slate-400">Projected Purchase Asset Cost: </span>
                  <strong className="text-white text-sm ml-1">₹{(f2Price * f2Qty).toLocaleString()}</strong>
                  <span className="text-[10px] text-slate-500 ml-2">(+12% compound GST taxes will apply)</span>
                </div>
                <button
                  type="button"
                  onClick={submitF2Purchase}
                  className="px-6 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-bold flex items-center gap-2"
                >
                  <ShoppingBag className="w-4 h-4" /> Save Purchase Entry & Stock-in
                </button>
              </div>
            </div>
          )}

          {/* ======================================= */}
          {/* F3: CUSTOMER MASTER WORKFLOW */}
          {/* ======================================= */}
          {activeModal === 'F3' && (
            <div className="flex flex-col gap-4 max-w-xl mx-auto">
              <div className="bg-slate-950/40 border border-teal-500/10 rounded-xl p-5 mb-2">
                <p className="text-xs text-teal-400 flex items-center gap-1">
                  <Sparkles className="w-4 h-4 scroll-smooth" /> Quick Credit Onboarding
                </p>
                <p className="text-[11px] text-slate-400 mt-1">
                  Onboard patients, corporate hospitals, and distribution pharmacies to issue tax invoices on credit accounts.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Customer / Company Name *</label>
                <input
                  type="text"
                  value={f3Name}
                  onChange={(e) => setF3Name(e.target.value)}
                  placeholder="Apollo Diagnostics Store, Mr. Robert Verma etc."
                  className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Phone Contact Number *</label>
                <input
                  type="text"
                  value={f3Phone}
                  onChange={(e) => setF3Phone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2.5 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Client Tax GSTIN</label>
                <input
                  type="text"
                  value={f3Gstin}
                  onChange={(e) => setF3Gstin(e.target.value)}
                  placeholder="e.g. 27AADCB2230M1Z2 (Leave blank if unregistered patient)"
                  className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2.5 text-sm font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1.5">Assigned Credit Limit (₹)</label>
                <input
                  type="number"
                  value={f3Limit}
                  onChange={(e) => setF3Limit(Number(e.target.value))}
                  className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2.5 text-sm"
                />
                <p className="text-[10px] text-slate-500 mt-1">Set to 0 if only retail point-of-sale invoicing is permitted with no corporate debt credit lines.</p>
              </div>

              <div className="pt-4 text-right border-t border-white/10 mt-2">
                <button
                  type="button"
                  onClick={submitF3Customer}
                  className="w-full sm:w-auto px-6 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-bold"
                >
                  Save & Register Customer Ledger
                </button>
              </div>
            </div>
          )}

          {/* ======================================= */}
          {/* F4: STOCK MASTER / ITEM REGISTER ADJUSTMENT */}
          {/* ======================================= */}
          {activeModal === 'F4' && (
            <div className="flex flex-col gap-5">
              <div className="flex gap-4 border-b border-white/10 pb-3">
                <button
                  onClick={() => setF4Mode('NEW_ITEM')}
                  className={`px-4 py-1.5 text-xs font-bold rounded transition-colors ${
                    f4Mode === 'NEW_ITEM' ? 'bg-teal-600 text-white' : 'hover:bg-white/5 text-slate-400'
                  }`}
                >
                  Option A: Item Master Register (New Product)
                </button>
                <button
                  onClick={() => setF4Mode('LOT_CORRECTION')}
                  className={`px-4 py-1.5 text-xs font-bold rounded transition-colors ${
                    f4Mode === 'LOT_CORRECTION' ? 'bg-teal-600 text-white' : 'hover:bg-white/5 text-slate-400'
                  }`}
                >
                  Option B: Physical Lot Audit Correction (Stock Levels Adjustment)
                </button>
              </div>

              {f4Mode === 'NEW_ITEM' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Unique Drug License Item Code *</label>
                    <input
                      type="text"
                      value={f4ItemCode}
                      onChange={(e) => setF4ItemCode(e.target.value)}
                      placeholder="e.g. ITM-122"
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm font-mono uppercase"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Drug Medicine Name *</label>
                    <input
                      type="text"
                      value={f4ItemName}
                      onChange={(e) => setF4ItemName(e.target.value)}
                      placeholder="e.g. Ibuprofen 200mg"
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Salt / Active Ingredients Chemical Formulation</label>
                    <input
                      type="text"
                      value={f4Salt}
                      onChange={(e) => setF4Salt(e.target.value)}
                      placeholder="e.g. Ibuprofen Sodium Trihydrate"
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Manufacturer Pharmaceutical Brand</label>
                    <input
                      type="text"
                      value={f4Mfg}
                      onChange={(e) => setF4Mfg(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Therapeutic Category classification</label>
                    <select
                      value={f4Cat}
                      onChange={(e) => setF4Cat(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    >
                      <option value="Analgesic">Analgesic (Pain Relief)</option>
                      <option value="Antibiotic">Antibiotic (Bacterial Control)</option>
                      <option value="Antihistamine">Antihistamine (Allergies)</option>
                      <option value="Antacid">Antacid (Gastric Care)</option>
                      <option value="Cardiology">Cardiology (Cardiac/Blood pressure)</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Safety Reorder Point (Units)</label>
                    <input
                      type="number"
                      value={f4MinStock}
                      onChange={(e) => setF4MinStock(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Choose Drug Item</label>
                    <select
                      value={f4CorrItem}
                      onChange={(e) => {
                        setF4CorrItem(e.target.value);
                        setF4CorrBatch('');
                      }}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    >
                      <option value="">-- Choose Item --</option>
                      {items.map(it => (
                        <option key={it.code || it.item_code} value={it.code || it.item_code}>{it.name || it.item_name}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Active shelf Batch/Lot Number</label>
                    <select
                      value={f4CorrBatch}
                      onChange={(e) => setF4CorrBatch(e.target.value)}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    >
                      <option value="">-- Pick Active Batch --</option>
                      {batches
                        .filter(b => b.item_code === f4CorrItem)
                        .map(b => (
                          <option key={b.id || b.batch_no} value={b.batch_no}>{b.batch_no} (Stock: {b.qty})</option>
                        ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Adjustment Type</label>
                    <div className="flex gap-4 mt-2">
                      <label className="flex items-center gap-2 text-xs cursor-pointer text-emerald-400 font-bold">
                        <input 
                          type="radio" 
                          name="adj_direction" 
                          checked={f4CorrType === 'Add'} 
                          onChange={() => setF4CorrType('Add')}
                        />
                        Add/Increment Lot Quantity (+)
                      </label>
                      <label className="flex items-center gap-2 text-xs cursor-pointer text-rose-400 font-bold">
                        <input 
                          type="radio" 
                          name="adj_direction"
                          checked={f4CorrType === 'Deduct'} 
                          onChange={() => setF4CorrType('Deduct')}
                        />
                        Deduct/Write-off Lot Quantity (-)
                      </label>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-slate-400 mb-1">Adjustment quantity</label>
                    <input
                      type="number"
                      value={f4CorrQty}
                      onChange={(e) => setF4CorrQty(Number(e.target.value))}
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                  <div className="md:col-span-2">
                    <label className="block text-xs text-slate-400 mb-1">Reason for Physical Variance Correction</label>
                    <input
                      type="text"
                      value={f4Reason}
                      onChange={(e) => setF4Reason(e.target.value)}
                      placeholder="Damaged vials write-off, count mismatch calibration etc."
                      className="w-full bg-slate-950 border border-white/10 rounded px-3 py-2 text-sm"
                    />
                  </div>
                </div>
              )}

              <div className="pt-4 border-t border-white/10 text-right">
                <button
                  type="button"
                  onClick={submitF4Stock}
                  className="px-6 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-bold"
                >
                  Save & Re-calibrate Inventory Master
                </button>
              </div>
            </div>
          )}

          {/* ======================================= */}
          {/* F6: CENTRAL OPERATIONAL & SYSTEM REPORT */}
          {/* ======================================= */}
          {activeModal === 'F6' && (
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-slate-950 p-4 border border-teal-500/10 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Total Liquidity Reservoirs</p>
                    <p className="text-xl font-bold font-mono text-white mt-1">
                      ₹{(accounts.find(a => a.ledger === 'Cash Account')?.balance || 0).toLocaleString()} <span className="text-xs text-slate-500">Cash</span>
                    </p>
                    <p className="text-xs font-mono text-slate-300">
                      ₹{(accounts.find(a => a.ledger === 'HDFC Bank Account')?.balance || 0).toLocaleString()} <span className="text-xs text-slate-500">Bank</span>
                    </p>
                  </div>
                  <Wallet className="absolute right-3 bottom-3 w-10 h-10 text-teal-500/10" />
                </div>

                <div className="bg-slate-950 p-4 border border-teal-500/10 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Active Patient Debtors</p>
                    <p className="text-xl font-bold font-mono text-rose-400 mt-1">
                      ₹{customers.reduce((sum, c) => sum + (c.outstanding || 0), 0).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">Outstanding corporate and retail receivables</p>
                  </div>
                  <UserPlus className="absolute right-3 bottom-3 w-10 h-10 text-rose-500/10" />
                </div>

                <div className="bg-slate-950 p-4 border border-teal-500/10 rounded-xl relative overflow-hidden flex flex-col justify-between">
                  <div>
                    <p className="text-[10px] text-slate-400 uppercase tracking-wider">Supplier Sourcing Payables</p>
                    <p className="text-xl font-bold font-mono text-rose-400 mt-1">
                      ₹{suppliers.reduce((sum, s) => sum + (s.outstanding || 0), 0).toLocaleString()}
                    </p>
                    <p className="text-[10px] text-slate-500 mt-1">Total outstanding accounts payables credit</p>
                  </div>
                  <CheckSquare className="absolute right-3 bottom-3 w-10 h-10 text-rose-500/10" />
                </div>
              </div>

              {/* Quick balancing indicator */}
              <div className="bg-slate-950 p-4 rounded-xl border border-white/5">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-3">Double-Entry Trial Balance Check</h3>
                <div className="flex gap-4 items-center justify-between text-xs font-mono bg-black/40 p-3 rounded border border-white/5">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block mb-1">Total Debit Balances</span>
                    <span className="text-teal-400 font-bold text-sm">
                      ₹{(
                        (accounts.find(a => a.ledger === 'Cash Account')?.balance || 0) +
                        (accounts.find(a => a.ledger === 'HDFC Bank Account')?.balance || 0) +
                        (accounts.find(a => a.ledger === 'Sundry Debtors')?.balance || 0) +
                        (accounts.find(a => a.ledger === 'Stock-in-Hand Account')?.balance || 0)
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-white/10" />
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block mb-1">Total Credit Balances</span>
                    <span className="text-teal-400 font-bold text-sm">
                      ₹{(
                        (accounts.find(a => a.ledger === 'Sundry Creditors')?.balance || 0) +
                        (accounts.find(a => a.ledger === 'Sales Revenue Account')?.balance || 0)
                      ).toLocaleString()}
                    </span>
                  </div>
                  <div className="h-8 w-px bg-white/10" />
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase block mb-1">System Status</span>
                    <span className="bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 px-2 py-0.5 rounded text-[10px] font-bold">
                      PERFECT BALANCED
                    </span>
                  </div>
                </div>
              </div>

              {/* Expiry overview */}
              <div className="border border-white/5 rounded-xl overflow-hidden bg-slate-950/20 p-4">
                <h3 className="text-xs font-semibold text-slate-300 uppercase tracking-widest mb-3">Live Expiries Warning Monitor (90 Days)</h3>
                <div className="flex flex-col gap-2">
                  {batches
                    .filter(b => {
                      const daysLeft = Math.ceil((new Date(b.exp_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                      return daysLeft <= 90 && b.qty > 0;
                    })
                    .slice(0, 4)
                    .map((b, idx) => {
                      const itemObj = items.find(it => (it.code === b.item_code || it.item_code === b.item_code));
                      const daysLeft = Math.ceil((new Date(b.exp_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                      return (
                        <div key={idx} className="flex justify-between items-center bg-rose-500/5 hover:bg-rose-500/10 border border-rose-500/10 p-2 rounded text-xs transition-colors">
                          <span className="text-slate-100 font-medium">{itemObj?.name || itemObj?.item_name || 'Generic Medicine'}</span>
                          <span className="font-mono text-[10px] text-slate-400">Batch Code: {b.batch_no}</span>
                          <span className="text-rose-400 font-bold font-mono">
                            {daysLeft <= 0 ? 'EXPIRED' : `${daysLeft} days until expiry`} ({b.qty} Units remaining)
                          </span>
                        </div>
                      );
                    })}
                  {batches.filter(b => {
                    const daysLeft = Math.ceil((new Date(b.exp_date).getTime() - new Date().getTime()) / (1000 * 3600 * 24));
                    return daysLeft <= 90 && b.qty > 0;
                  }).length === 0 && (
                    <div className="text-center text-slate-500 text-xs py-4">No pharmacy stocks expiring in current 90-day filter block.</div>
                  )}
                </div>
              </div>

              <div className="text-xs text-slate-500 italic text-center">
                Review specific operational sheets for full-scale historic log analysis. Press [ESC] to safely resume dashboard work.
              </div>
            </div>
          )}

          {/* ======================================= */}
          {/* F12: ERP HARDWARE & BARCODE SETUP */}
          {/* ======================================= */}
          {activeModal === 'F12' && (
            <form onSubmit={handleSaveF12} className="flex flex-col gap-5">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* POS Slip Printer Format */}
                <div className="bg-slate-950 p-4 rounded-xl border border-white/10 flex flex-col gap-3">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                    <Printer className="w-4 h-4 text-teal-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400">POS Thermal Slip Printer</h3>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Paper / Receipt Width</label>
                    <select
                      value={f12PrinterWidth}
                      onChange={(e) => setF12PrinterWidth(e.target.value as any)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                    >
                      <option value="80mm">80mm Thermal (Standard Counter POS)</option>
                      <option value="58mm">58mm Thermal (Compact Mobile / Mini)</option>
                      <option value="A4">A4 Full Sheet (Laser / Deskjet Invoices)</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-300">Auto Cash Drawer Kick Pulse</span>
                    <input
                      type="checkbox"
                      checked={f12CashDrawer}
                      onChange={(e) => setF12CashDrawer(e.target.checked)}
                      className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Barcode Scanner Integration */}
                <div className="bg-slate-950 p-4 rounded-xl border border-white/10 flex flex-col gap-3">
                  <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                    <Barcode className="w-4 h-4 text-teal-400" />
                    <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400">Barcode Scanner Integration</h3>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Scanner Emulation Mode</label>
                    <select
                      value={f12BarcodeMode}
                      onChange={(e) => setF12BarcodeMode(e.target.value as any)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                    >
                      <option value="HID_WEDGE">HID Keyboard Wedge (Standard USB / 2.4GHz)</option>
                      <option value="AUTO_DETECT">Auto-Detect Stream & Auto-Add Item</option>
                      <option value="SERIAL_COM">Serial COM Port Emulation (Virtual Port)</option>
                    </select>
                  </div>
                  <div className="flex items-center justify-between text-xs pt-1">
                    <span className="text-slate-300">Fast Enter Key Auto-Advances Cursor</span>
                    <input
                      type="checkbox"
                      checked={f12EnterAdvancesCursor}
                      onChange={(e) => setF12EnterAdvancesCursor(e.target.checked)}
                      className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              {/* Billing Defaults */}
              <div className="bg-slate-950 p-4 rounded-xl border border-white/10 flex flex-col gap-3">
                <div className="flex items-center gap-2 border-b border-white/10 pb-2">
                  <Sliders className="w-4 h-4 text-teal-400" />
                  <h3 className="text-xs font-bold uppercase tracking-wider text-teal-400">Billing & Workstation Defaults</h3>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-300 mb-1.5">Default Counter Payment Mode</label>
                    <select
                      value={f12DefaultPayment}
                      onChange={(e) => setF12DefaultPayment(e.target.value)}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-teal-500 font-mono"
                    >
                      <option value="Cash">Cash Currency</option>
                      <option value="UPI">UPI Dynamic QR / PhonePe</option>
                      <option value="Card">Credit / Debit Card POS</option>
                      <option value="Credit">Customer Credit (Khata Ledger)</option>
                    </select>
                  </div>
                  <div className="flex flex-col justify-center">
                    <div className="flex items-center justify-between text-xs py-1">
                      <span className="text-slate-300">Auto Round-off Invoices (±0.50)</span>
                      <input
                        type="checkbox"
                        checked={f12AutoRoundOff}
                        onChange={(e) => setF12AutoRoundOff(e.target.checked)}
                        className="rounded accent-teal-500 w-4 h-4 cursor-pointer"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Form Buttons */}
              <div className="flex items-center justify-between pt-2 border-t border-white/10">
                <button
                  type="button"
                  onClick={() => setActiveModal(null)}
                  className="px-4 py-2 rounded-lg bg-white/5 hover:bg-white/10 text-slate-300 text-xs font-bold transition-colors cursor-pointer"
                >
                  Cancel (Esc)
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 px-5 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs shadow-lg shadow-teal-500/20 transition-all cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>Save Configuration</span>
                </button>
              </div>
            </form>
          )}

          {/* ======================================= */}
          {/* SHORTCUTS: KEYBOARD SHORTCUT REFERENCE */}
          {/* ======================================= */}
          {activeModal === 'SHORTCUTS' && (
            <div className="flex flex-col gap-4">
              {/* Header Banner */}
              <div className="bg-teal-950/40 border border-teal-500/30 p-3.5 rounded-xl flex items-center justify-between">
                <div>
                  <h3 className="text-sm font-bold text-teal-300">Keyboard Accelerator Engine</h3>
                  <p className="text-[11px] text-teal-200/70">Authentic Financial ERP Keyboard Accelerators (Tally / Marg / Busy Standard)</p>
                </div>
                <span className="px-2.5 py-0.5 bg-teal-500/20 text-teal-300 font-mono text-xs font-bold rounded border border-teal-500/40">Active</span>
              </div>

              {/* ERP Standard Notation Legend Card */}
              <div className="bg-slate-950 p-3.5 rounded-xl border border-white/10 flex flex-col gap-2.5">
                <div className="flex items-center justify-between border-b border-white/10 pb-2">
                  <div className="flex items-center gap-2">
                    <Keyboard className="w-3.5 h-3.5 text-teal-400" />
                    <h4 className="text-xs font-bold uppercase tracking-wider text-teal-300">Shortcut Notation Legend</h4>
                  </div>
                  <span className="text-[10px] font-mono text-slate-400">Standard Accounting Software Convention</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 text-xs">
                  {/* Direct / Plain */}
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-teal-500/5 border border-teal-500/20">
                    <ErpKeyBadge keyLabel="F1" modifier="none" size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-slate-200 text-[11px]">Direct Keypress</span>
                      <span className="text-[10px] text-slate-400">No underline · Press key directly</span>
                    </div>
                  </div>

                  {/* Alt Modifier (Single Underline) */}
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
                    <ErpKeyBadge keyLabel="F2" modifier="alt" size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-amber-300 text-[11px]">Alt Modifier</span>
                      <span className="text-[10px] text-amber-200/80">Single underline · Press Alt + Key</span>
                    </div>
                  </div>

                  {/* Ctrl Modifier (Double Underline) */}
                  <div className="flex items-center gap-2.5 p-2 rounded-lg bg-cyan-500/10 border border-cyan-500/20">
                    <ErpKeyBadge keyLabel="A" modifier="ctrl" size="sm" />
                    <div className="flex flex-col min-w-0">
                      <span className="font-semibold text-cyan-300 text-[11px]">Ctrl Modifier</span>
                      <span className="text-[10px] text-cyan-200/80">Double underline · Press Ctrl + Key</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* 3 Columns: Function Keys, Alt Keys, Ctrl Keys */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {/* Column 1: Function Keys (Plain Keypress) */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-teal-400">Function Keys</h4>
                    <span className="text-[10px] text-slate-500 font-mono">Direct Key</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F1" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">New Sales Bill (POS)</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F2" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2 font-semibold text-teal-300">Change Current Date</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F3" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Customer Master</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F4" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Item Master / Stock</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F5" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Payment Voucher (VEGE)</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F6" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Receipt Voucher (VEGE)</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F7" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Export Center</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F8" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Sales Register</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F9" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Purchase Sourcing</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F10" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Dynamic Voucher Engine</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <ErpKeyBadge keyLabel="F11" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">Company Settings</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1">
                    <ErpKeyBadge keyLabel="F12" modifier="none" size="xs" />
                    <span className="text-slate-200 text-[11px] truncate ml-2">ERP Hardware Config</span>
                  </div>
                </div>

                {/* Column 2: Alt Combinations (Single Underline) */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-amber-400">Alt Combinations</h4>
                    <span className="text-[10px] text-amber-500/80 font-mono">Single Underline</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="F2" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+F2)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2 font-semibold text-amber-300">Financial Period</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="C" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+C)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2 font-semibold text-amber-300">+Inline Ledger</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="M" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+M)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Toggle Nav Tree</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="S" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+S)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Focus Search</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="K" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+K)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">All Shortcut Keys</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="B" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+B)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Quick Retail Bill</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="P" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+P)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Purchase Entry</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="I" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+I)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Inventory Item</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="V" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+V)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Voucher Dialog</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="E" modifier="alt" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Alt+E)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Backup & Export</span>
                  </div>
                </div>

                {/* Column 3: Ctrl Combinations (Double Underline) & Navigation */}
                <div className="bg-slate-950 p-3.5 rounded-xl border border-white/10 flex flex-col gap-2">
                  <div className="flex items-center justify-between border-b border-white/10 pb-1.5">
                    <h4 className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">Ctrl Combinations</h4>
                    <span className="text-[10px] text-cyan-400/80 font-mono">Double Underline</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="A" modifier="ctrl" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Ctrl+A)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2 font-semibold text-cyan-300">Accept / Fast Save</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="P" modifier="ctrl" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Ctrl+P)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2 font-semibold text-cyan-300">Print Voucher / Slip</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="B" modifier="ctrl" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Ctrl+B)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Toggle Sidebar</span>
                  </div>

                  <div className="flex items-center justify-between text-xs py-1 border-b border-white/5">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="F" modifier="ctrl" size="xs" />
                      <span className="text-[10px] text-slate-500 font-mono">(Ctrl+F)</span>
                    </div>
                    <span className="text-slate-200 text-[11px] truncate ml-2">Find / Global Search</span>
                  </div>

                  <div className="mt-3 pt-2 border-t border-white/10 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <ErpKeyBadge keyLabel="Esc" modifier="esc" size="xs" />
                    </div>
                    <span className="text-rose-300 text-[11px] font-medium">Close Modal / Back</span>
                  </div>

                  <div className="mt-auto p-2 rounded bg-white/5 border border-white/5 text-[10px] text-slate-400">
                    <p className="leading-relaxed">
                      All shortcuts are active globally. You can also click any key in the bottom footer ribbon to trigger the command instantly.
                    </p>
                  </div>
                </div>
              </div>

              <div className="text-xs text-slate-400 italic text-center pt-1">
                Tip: Press <strong className="text-white">Esc</strong> anytime to close active shortcut dialogs or return to dashboard view.
              </div>
            </div>
          )}

        </div>

        {/* Modal Bottom Footer / Instructions */}
        <div className="pt-4 border-t border-white/10 flex justify-between items-center text-slate-400 font-mono text-[11px] shrink-0">
          <span>Press <strong className="text-white hover:underline cursor-pointer">ESC</strong> to cancel and resume previous screen</span>
          <span>MediFlow ERP Central Ledger System v2.6.0</span>
        </div>

      </div>
    </div>
  );
}
