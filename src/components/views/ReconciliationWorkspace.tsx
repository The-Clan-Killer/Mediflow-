import React, { useState, useEffect, useMemo } from 'react';
import { 
  UploadCloud, 
  CheckCircle2, 
  AlertTriangle, 
  RefreshCw, 
  Sliders, 
  ShieldCheck, 
  Activity, 
  FileSpreadsheet, 
  Scale, 
  ListFilter, 
  Zap, 
  PlusCircle, 
  Download, 
  Check, 
  Layers,
  X,
  FileCheck,
  ChevronRight,
  TrendingUp,
  FileText,
  User,
  ShoppingBag,
  ArrowRight,
  Database,
  HelpCircle,
  Clock,
  BookOpen,
  Tags,
  Package
} from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';
import { AccountingImportSystem } from './import/AccountingImportSystem';

// Interfaces
interface ImportLog {
  id: string;
  filename: string;
  fileType: 'Masters' | 'Transactions' | 'Bank Statement';
  rowsCount: number;
  importedAt: string;
  status: 'Completed' | 'Pending' | 'Error';
}

interface BankStatementRow {
  id: string;
  date: string;
  refNo: string;
  description: string;
  withdrawal: number; // Dr (Bank debited, our credit)
  deposit: number; // Cr (Bank credited, our debit)
  balance: number;
  reconciled: boolean;
  clearedDate?: string;
  matchedId?: string;
}

interface BookRow {
  id: string;
  date: string;
  refNo: string;
  description: string;
  debit: number; // Our debit (Dr / Receipt)
  credit: number; // Our credit (Cr / Payment)
  reconciled: boolean;
  clearedDate?: string;
  matchedId?: string;
}

interface TallyLedger {
  id: string;
  name: string;
  group: string; // Sundry Debtors, Sundry Creditors, Direct Expenses, Indirect Expenses, Bank Accounts, Cash-in-hand, Sales Accounts, Purchase Accounts
  openingBalance: number;
  currentBalance: number;
}

interface TallyStockItem {
  id: string;
  name: string;
  group: string; // e.g. Antibiotics, Painkillers, Syrups, etc.
  unit: string; // Pcs, Strip, Box, Bottle
  openingQty: number;
  qtyInStock: number;
  rate: number;
}

interface TallyVoucher {
  id: string;
  voucherNo: string;
  date: string;
  type: 'Payment (F5)' | 'Receipt (F6)' | 'Contra (F4)' | 'Journal (F7)' | 'Sales (F8)' | 'Purchase (F9)';
  drLedger: string;
  crLedger: string;
  amount: number;
  narration: string;
  stockItem?: string;
  qty?: number;
  rate?: number;
}

export function ReconciliationWorkspace({ activeSubView }: { activeSubView?: string }) {
  const [activeTab, setActiveTab] = useState<'imports' | 'tally_masters' | 'tally_vouchers' | 'recon' | 'exceptions'>('imports');

  useEffect(() => {
    if (activeSubView === 'Accounting Import Hub' || activeSubView === 'Import Sourced Registers') {
      setActiveTab('imports');
    } else if (activeSubView === 'Bank Reconciliation') {
      setActiveTab('recon');
    } else if (activeSubView === 'Audit Exceptions') {
      setActiveTab('exceptions');
    }
  }, [activeSubView]);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' } | null>(null);
  
  // Persistent State Sourced from local storage or defaulted
  const [importLogs, setImportLogs] = useState<ImportLog[]>([]);
  const [bankStatement, setBankStatement] = useState<BankStatementRow[]>([]);
  const [bookEntries, setBookEntries] = useState<BookRow[]>([]);

  // Tally states
  const [tallyLedgers, setTallyLedgers] = useState<TallyLedger[]>([]);
  const [tallyStockItems, setTallyStockItems] = useState<TallyStockItem[]>([]);
  const [tallyVouchers, setTallyVouchers] = useState<TallyVoucher[]>([]);
  
  // Tally internal tabs
  const [selectedMasterTab, setSelectedMasterTab] = useState<'ledgers' | 'stockItems'>('ledgers');
  const [selectedVoucherType, setSelectedVoucherType] = useState<TallyVoucher['type']>('Payment (F5)');

  // Search/Filter for Tally
  const [masterSearch, setMasterSearch] = useState('');
  const [voucherSearch, setVoucherSearch] = useState('');

  // Tally Form States
  const [newLedger, setNewLedger] = useState({ name: '', group: 'Bank Accounts', openingBalance: 0 });
  const [newStockItem, setNewStockItem] = useState({ name: '', group: 'Antibiotics', unit: 'Box', openingQty: 0, rate: 0 });
  const [newVoucher, setNewVoucher] = useState({
    date: new Date().toISOString().split('T')[0],
    drLedger: '',
    crLedger: '',
    amount: 0,
    narration: '',
    stockItem: '',
    qty: 0,
    rate: 0
  });
  
  // Selection states for manual matching
  const [selectedBookId, setSelectedBookId] = useState<string | null>(null);
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);
  
  // Search and Filter states
  const [reconFilter, setReconFilter] = useState<'all' | 'reconciled' | 'unreconciled'>('all');
  const [reconSearch, setReconSearch] = useState('');
  const [exceptionFilter, setExceptionFilter] = useState<'all' | 'mismatch' | 'unbooked' | 'timing'>('all');

  // Trigger custom toast
  const triggerToast = (message: string, type: 'success' | 'warning' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 3500);
  };

  // Load database on mount
  useEffect(() => {
    // Clear demo/ghost data once
    localStorage.removeItem('tally_ledgers');
    localStorage.removeItem('tally_stock_items');
    localStorage.removeItem('tally_vouchers');
    localStorage.removeItem('mediflow_recon_book_entries');
    
    const loadState = () => {
      setImportLogs([]);
      setBankStatement([]);
      
      // Tally Ledgers
      setTallyLedgers([]);

      // Tally Stock Items
      setTallyStockItems([]);

      // Tally Vouchers
      setTallyVouchers([]);
      
      // Book entries
      setBookEntries([]);
    };

    loadState();
    window.addEventListener('storage', loadState);
    return () => window.removeEventListener('storage', loadState);
  }, []);

  // Save book entries helper
  const saveBookEntries = (updated: BookRow[]) => {
    setBookEntries(updated);
    localStorage.setItem('mediflow_recon_book_entries', JSON.stringify(updated));
  };

  // Save bank statement helper
  const saveBankStatement = (updated: BankStatementRow[]) => {
    setBankStatement(updated);
    updateStoreData(KEYS.BANK_STATEMENTS, updated);
  };

  // Seed Demo Dataset for full instant experience
  const handleSeedDemoData = () => {
    // 1. Logs
    const demoLogs: ImportLog[] = [
      { id: 'log1', filename: 'pharmacy_item_master_july.xlsx', fileType: 'Masters', rowsCount: 142, importedAt: '2026-07-17 11:20 AM', status: 'Completed' },
      { id: 'log2', filename: 'sales_register_q2_compiled.csv', fileType: 'Transactions', rowsCount: 854, importedAt: '2026-07-17 11:32 AM', status: 'Completed' },
      { id: 'log3', filename: 'hdfc_current_statement_july.xls', fileType: 'Bank Statement', rowsCount: 7, importedAt: '2026-07-17 11:45 AM', status: 'Completed' }
    ];
    updateStoreData(KEYS.IMPORTED_LOGS, demoLogs);
    setImportLogs(demoLogs);

    // 2. Sourced Bank Statement Row items
    const demoBank: BankStatementRow[] = [
      { id: 'st1', date: '2026-07-10', refNo: 'TXN-9021', description: 'CMS RA_SHARMA COLL', withdrawal: 0, deposit: 12400, balance: 512400, reconciled: false },
      { id: 'st2', date: '2026-07-12', refNo: 'CHQ-0012', description: 'CLG CHQ MEDICO SUPP', withdrawal: 45000, deposit: 0, balance: 467400, reconciled: false },
      { id: 'st3', date: '2026-07-12', refNo: 'TXN-4089', description: 'IMPS S_MENON COLL', withdrawal: 0, deposit: 1200, balance: 468600, reconciled: false },
      { id: 'st4', date: '2026-07-14', refNo: 'FT-55122', description: 'HDFC BANK ANN CHARGES', withdrawal: 450, deposit: 0, balance: 468150, reconciled: false }, // Bank-only surcharge
      { id: 'st5', date: '2026-07-15', refNo: 'TXN-7731', description: 'OTC DRUG DEPOSIT COUNTER', withdrawal: 0, deposit: 8200, balance: 476350, reconciled: false }, // Amount mismatch vs book (Books say 8500, bank has 8200)
      { id: 'st6', date: '2026-07-16', refNo: 'FT-90112', description: 'DIRECT TRAN BY PATIENT SHARAD', withdrawal: 0, deposit: 4900, balance: 481250, reconciled: false } // Bank-only deposit
    ];
    saveBankStatement(demoBank);

    // 3. Books Sourced entries matching some statement entries
    const demoBooks: BookRow[] = [
      { id: 'b1', date: '2026-07-10', refNo: 'TXN-9021', description: 'Sale to Rahul Sharma Counter Billing', debit: 12400, credit: 0, reconciled: false },
      { id: 'b2', date: '2026-07-11', refNo: 'CHQ-0012', description: 'Payment to Medico Suppliers Ltd', debit: 0, credit: 45000, reconciled: false },
      { id: 'b3', date: '2026-07-12', refNo: 'TXN-4089', description: 'Sale to Suresh Menon Billing', debit: 1200, credit: 0, reconciled: false },
      { id: 'b4', date: '2026-07-14', refNo: 'TXN-1102', description: 'Rent payment - HQ Office', debit: 0, credit: 15000, reconciled: false }, // Book-only payment (unpresented cheque timing difference)
      { id: 'b5', date: '2026-07-15', refNo: 'TXN-7731', description: 'OTC Drug Cash Collections', debit: 8500, credit: 0, reconciled: false }, // Mismatched (8500 in book vs 8200 in bank)
      { id: 'b6', date: '2026-07-16', refNo: 'TXN-8819', description: 'Purchase of Antibiotics Cipla Bulk', debit: 0, credit: 18500, reconciled: false } // Book-only payment
    ];
    saveBookEntries(demoBooks);

    // 4. Seed Tally data
    const defaultLedgers: TallyLedger[] = [
      { id: 'l1', name: 'HDFC Bank', group: 'Bank Accounts', openingBalance: 500000, currentBalance: 500000 },
      { id: 'l2', name: 'Cash Account', group: 'Cash-in-hand', openingBalance: 50000, currentBalance: 50000 },
      { id: 'l3', name: 'Cipla Suppliers Ltd', group: 'Sundry Creditors', openingBalance: -18500, currentBalance: -18500 },
      { id: 'l4', name: 'Medico Suppliers Ltd', group: 'Sundry Creditors', openingBalance: -45000, currentBalance: -45000 },
      { id: 'l5', name: 'Rahul Sharma (Customer)', group: 'Sundry Debtors', openingBalance: 12400, currentBalance: 12400 },
      { id: 'l6', name: 'Suresh Menon (Customer)', group: 'Sundry Debtors', openingBalance: 1200, currentBalance: 1200 },
      { id: 'l7', name: 'Office Rent Expense A/c', group: 'Indirect Expenses', openingBalance: 0, currentBalance: 15000 },
      { id: 'l8', name: 'General Sales A/c', group: 'Sales Accounts', openingBalance: 0, currentBalance: 0 },
      { id: 'l9', name: 'General Purchases A/c', group: 'Purchase Accounts', openingBalance: 0, currentBalance: 0 }
    ];
    setTallyLedgers(defaultLedgers);
    localStorage.setItem('tally_ledgers', JSON.stringify(defaultLedgers));

    const defaultStockItems: TallyStockItem[] = [
      { id: 's1', name: 'Cipla Amoxicillin 500mg', group: 'Antibiotics', unit: 'Box', openingQty: 50, qtyInStock: 50, rate: 350 },
      { id: 's2', name: 'Dolo 650mg Paracetamol', group: 'Painkillers', unit: 'Strip', openingQty: 120, qtyInStock: 120, rate: 15 },
      { id: 's3', name: 'Benadryl Cough Syrup 100ml', group: 'Syrups', unit: 'Bottle', openingQty: 80, qtyInStock: 80, rate: 110 }
    ];
    setTallyStockItems(defaultStockItems);
    localStorage.setItem('tally_stock_items', JSON.stringify(defaultStockItems));

    const defaultVouchers: TallyVoucher[] = [
      { id: 'v1', voucherNo: 'VCH-001', date: '2026-07-10', type: 'Receipt (F6)', drLedger: 'HDFC Bank', crLedger: 'Rahul Sharma (Customer)', amount: 12400, narration: 'Received against counter sales billing' },
      { id: 'v2', voucherNo: 'VCH-002', date: '2026-07-11', type: 'Payment (F5)', drLedger: 'Medico Suppliers Ltd', crLedger: 'HDFC Bank', amount: 45000, narration: 'Settlement payment to Medico Suppliers' },
      { id: 'v3', voucherNo: 'VCH-003', date: '2026-07-12', type: 'Receipt (F6)', drLedger: 'HDFC Bank', crLedger: 'Suresh Menon (Customer)', amount: 1200, narration: 'IMPS payment received from Suresh Menon' },
      { id: 'v4', voucherNo: 'VCH-004', date: '2026-07-14', type: 'Payment (F5)', drLedger: 'Office Rent Expense A/c', crLedger: 'Cash Account', amount: 15000, narration: 'Rent payment in cash - HQ Office' }
    ];
    setTallyVouchers(defaultVouchers);
    localStorage.setItem('tally_vouchers', JSON.stringify(defaultVouchers));

    triggerToast("Sample Tally Masters, Stock Registers, Vouchers & Bank Statements loaded!", "success");
  };

  // Reset entire database back to default clean values
  const handleResetData = () => {
    updateStoreData(KEYS.IMPORTED_LOGS, []);
    setImportLogs([]);
    saveBankStatement([]);
    const defaultBooks = [
      { id: 'b1', date: '2026-07-10', refNo: 'TXN-9021', description: 'Sale to Rahul Sharma Counter Billing', debit: 12400, credit: 0, reconciled: false },
      { id: 'b2', date: '2026-07-11', refNo: 'CHQ-0012', description: 'Payment to Medico Suppliers Ltd', debit: 0, credit: 45000, reconciled: false },
      { id: 'b3', date: '2026-07-12', refNo: 'TXN-4089', description: 'Sale to Suresh Menon Billing', debit: 1200, credit: 0, reconciled: false }
    ];
    saveBookEntries(defaultBooks);
    setSelectedBookId(null);
    setSelectedBankId(null);

    // Reset Tally lists
    localStorage.removeItem('tally_ledgers');
    localStorage.removeItem('tally_stock_items');
    localStorage.removeItem('tally_vouchers');
    setTallyLedgers([]);
    setTallyStockItems([]);
    setTallyVouchers([]);

    triggerToast("Workspace state cleared. Ready for Tally Prime Masters and Voucher recording.", "warning");
  };

  // State for showing the XML import summary
  const [xmlSummary, setXmlSummary] = useState<{
    show: boolean;
    filename: string;
    ledgersCount: number;
    stockItemsCount: number;
    vouchersCount: number;
    typeDetected: 'Masters' | 'Transactions' | 'Mixed' | 'Unknown';
  } | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);

  // Download Sample XML Files helper
  const handleDownloadSampleXML = (sampleType: 'masters' | 'transactions') => {
    let xmlContent = "";
    let defaultFilename = "";

    if (sampleType === 'masters') {
      defaultFilename = "tally_prime_masters_sample.xml";
      xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDATA>
        <TALLYMESSAGE>
          <LEDGER NAME="State Bank of India">
            <PARENT>Bank Accounts</PARENT>
            <OPENINGBALANCE>-250000.00</OPENINGBALANCE>
          </LEDGER>
          <LEDGER NAME="MediLife Distributors">
            <PARENT>Sundry Creditors</PARENT>
            <OPENINGBALANCE>-35000.00</OPENINGBALANCE>
          </LEDGER>
          <LEDGER NAME="Apollo Pharmacy Ltd">
            <PARENT>Sundry Debtors</PARENT>
            <OPENINGBALANCE>18000.00</OPENINGBALANCE>
          </LEDGER>
          <STOCKITEM NAME="Paracetamol 650mg tablets">
            <PARENT>Painkillers</PARENT>
            <BASEUNITS>Strip</BASEUNITS>
            <OPENINGBALANCE>500 Strip</OPENINGBALANCE>
            <OPENINGRATE>12.00/Strip</OPENINGRATE>
          </STOCKITEM>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
    } else {
      defaultFilename = "tally_prime_transactions_sample.xml";
      xmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <BODY>
    <IMPORTDATA>
      <REQUESTDATA>
        <TALLYMESSAGE>
          <VOUCHER VCHTYPE="Payment">
            <DATE>20260715</DATE>
            <VOUCHERNUMBER>XML-PAY-091</VOUCHERNUMBER>
            <VOUCHERTYPENAME>Payment</VOUCHERTYPENAME>
            <NARRATION>Paid vendor invoice via SBI bank account</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>MediLife Distributors</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-15000.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>State Bank of India</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>15000.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
          </VOUCHER>

          <VOUCHER VCHTYPE="Sales">
            <DATE>20260716</DATE>
            <VOUCHERNUMBER>XML-SL-304</VOUCHERNUMBER>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <NARRATION>OTC Drug retail sales credit billing</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Apollo Pharmacy Ltd</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-8500.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>General Sales A/c</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>8500.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <INVENTORYENTRIES.LIST>
              <STOCKITEMNAME>Paracetamol 650mg tablets</STOCKITEMNAME>
              <BILLEDQTY>20 Strip</BILLEDQTY>
              <RATE>425.00/Strip</RATE>
            </INVENTORYENTRIES.LIST>
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
    }

    const blob = new Blob([xmlContent], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = defaultFilename;
    link.click();
    URL.revokeObjectURL(url);
    triggerToast(`Downloaded sample Tally XML: ${defaultFilename}`, "success");
  };

  // Tally Prime XML Parser Handler
  const handleXMLFileUpload = (e: React.ChangeEvent<HTMLInputElement> | File) => {
    const file = e instanceof File ? e : e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const xmlText = event.target?.result as string;
      if (!xmlText) {
        triggerToast("Failed to read file contents.", "warning");
        return;
      }

      try {
        const parser = new DOMParser();
        const xmlDoc = parser.parseFromString(xmlText, "text/xml");
        
        const parserError = xmlDoc.getElementsByTagName("parsererror");
        if (parserError.length > 0) {
          triggerToast("Invalid XML format. Please check Tally standard markup syntax.", "warning");
          return;
        }

        const ledgersToImport: TallyLedger[] = [];
        const stockItemsToImport: TallyStockItem[] = [];
        const vouchersToImport: TallyVoucher[] = [];

        // 1. PARSE LEDGERS
        const ledgerElements = xmlDoc.getElementsByTagName("LEDGER");
        for (let i = 0; i < ledgerElements.length; i++) {
          const el = ledgerElements[i];
          let name = el.getAttribute("NAME") || "";
          if (!name) {
            const nameNode = el.getElementsByTagName("NAME")[0];
            if (nameNode) name = nameNode.textContent || "";
          }
          name = name.trim();
          if (!name) continue;

          const parentNode = el.getElementsByTagName("PARENT")[0];
          const group = parentNode ? (parentNode.textContent || "Bank Accounts").trim() : "Bank Accounts";

          const openBalNode = el.getElementsByTagName("OPENINGBALANCE")[0];
          let openingBalance = 0;
          if (openBalNode && openBalNode.textContent) {
            const rawBal = openBalNode.textContent.trim();
            openingBalance = parseFloat(rawBal) || 0;
            if (rawBal.toLowerCase().includes("cr")) {
              openingBalance = -Math.abs(openingBalance);
            } else if (rawBal.toLowerCase().includes("dr")) {
              openingBalance = Math.abs(openingBalance);
            }
          }

          ledgersToImport.push({
            id: 'l_xml_' + i + '_' + Date.now(),
            name,
            group,
            openingBalance,
            currentBalance: openingBalance
          });
        }

        // 2. PARSE STOCK ITEMS
        const stockItemElements = xmlDoc.getElementsByTagName("STOCKITEM");
        for (let i = 0; i < stockItemElements.length; i++) {
          const el = stockItemElements[i];
          let name = el.getAttribute("NAME") || "";
          if (!name) {
            const nameNode = el.getElementsByTagName("NAME")[0];
            if (nameNode) name = nameNode.textContent || "";
          }
          name = name.trim();
          if (!name) continue;

          const parentNode = el.getElementsByTagName("PARENT")[0];
          const category = parentNode ? (parentNode.textContent || "General Stock").trim() : "General Stock";

          const unitNode = el.getElementsByTagName("BASEUNITS")[0];
          const unit = unitNode ? (unitNode.textContent || "Box").trim() : "Box";

          const openBalNode = el.getElementsByTagName("OPENINGBALANCE")[0];
          let openingQty = 0;
          if (openBalNode && openBalNode.textContent) {
            const cleanedQty = openBalNode.textContent.replace(/[^\d.-]/g, "");
            openingQty = parseFloat(cleanedQty) || 0;
          }

          const rateNode = el.getElementsByTagName("OPENINGRATE")[0];
          let rate = 0;
          if (rateNode && rateNode.textContent) {
            const cleanedRate = rateNode.textContent.replace(/[^\d.-]/g, "");
            rate = parseFloat(cleanedRate) || 0;
          }

          stockItemsToImport.push({
            id: 's_xml_' + i + '_' + Date.now(),
            name,
            group: category,
            unit,
            openingQty,
            qtyInStock: openingQty,
            rate
          });
        }

        // 3. PARSE VOUCHERS
        const voucherElements = xmlDoc.getElementsByTagName("VOUCHER");
        for (let i = 0; i < voucherElements.length; i++) {
          const el = voucherElements[i];
          
          let voucherNo = el.getAttribute("VOUCHERNUMBER") || "";
          if (!voucherNo) {
            const vNoNode = el.getElementsByTagName("VOUCHERNUMBER")[0] || el.getElementsByTagName("VCHNO")[0];
            if (vNoNode) voucherNo = vNoNode.textContent || "";
          }
          voucherNo = voucherNo.trim();
          if (!voucherNo) {
            voucherNo = `XML-VCH-${String(i + 1).padStart(3, '0')}`;
          }

          const dateNode = el.getElementsByTagName("DATE")[0];
          let dateStr = new Date().toISOString().split('T')[0];
          if (dateNode && dateNode.textContent) {
            const rawDate = dateNode.textContent.trim();
            if (rawDate.length === 8) {
              dateStr = `${rawDate.slice(0, 4)}-${rawDate.slice(4, 6)}-${rawDate.slice(6, 8)}`;
            } else {
              dateStr = rawDate;
            }
          }

          let typeStr = el.getAttribute("VCHTYPE") || "";
          if (!typeStr) {
            const typeNode = el.getElementsByTagName("VOUCHERTYPENAME")[0];
            if (typeNode) typeStr = typeNode.textContent || "";
          }
          typeStr = typeStr.trim();
          
          let type: TallyVoucher['type'] = 'Journal (F7)';
          const typeLower = typeStr.toLowerCase();
          if (typeLower.includes('payment')) type = 'Payment (F5)';
          else if (typeLower.includes('receipt')) type = 'Receipt (F6)';
          else if (typeLower.includes('contra')) type = 'Contra (F4)';
          else if (typeLower.includes('sales')) type = 'Sales (F8)';
          else if (typeLower.includes('purchase')) type = 'Purchase (F9)';

          const narrNode = el.getElementsByTagName("NARRATION")[0];
          const narration = narrNode ? (narrNode.textContent || "").trim() : "Imported from Tally Prime XML";

          const ledgerEntries = el.getElementsByTagName("ALLLEDGERENTRIES.LIST");
          let drLedger = "";
          let crLedger = "";
          let amount = 0;

          const entriesParsed: Array<{ ledger: string, isDebit: boolean, amt: number }> = [];

          for (let j = 0; j < ledgerEntries.length; j++) {
            const entryEl = ledgerEntries[j];
            const ledgerNameNode = entryEl.getElementsByTagName("LEDGERNAME")[0];
            if (!ledgerNameNode) continue;
            const ledgerName = (ledgerNameNode.textContent || "").trim();

            const isDeemedPosNode = entryEl.getElementsByTagName("ISDEEMEDPOSITIVE")[0];
            const isDeemedPositive = isDeemedPosNode ? (isDeemedPosNode.textContent || "").trim().toLowerCase() === "yes" : false;

            const amtNode = entryEl.getElementsByTagName("AMOUNT")[0];
            let entryAmt = 0;
            if (amtNode && amtNode.textContent) {
              entryAmt = parseFloat(amtNode.textContent.trim()) || 0;
            }

            let isDebit = isDeemedPositive;
            if (!isDeemedPosNode) {
              isDebit = entryAmt < 0;
            }

            entriesParsed.push({
              ledger: ledgerName,
              isDebit,
              amt: Math.abs(entryAmt)
            });
          }

          if (entriesParsed.length >= 2) {
            const debits = entriesParsed.filter(e => e.isDebit);
            const credits = entriesParsed.filter(e => !e.isDebit);

            if (debits.length > 0) {
              drLedger = debits[0].ledger;
              amount = debits[0].amt;
            }
            if (credits.length > 0) {
              crLedger = credits[0].ledger;
              if (amount === 0) amount = credits[0].amt;
            }

            if (!drLedger || !crLedger) {
              drLedger = entriesParsed[0].ledger;
              crLedger = entriesParsed[1].ledger;
              amount = entriesParsed[0].amt || entriesParsed[1].amt;
            }
          } else if (entriesParsed.length === 1) {
            drLedger = entriesParsed[0].ledger;
            crLedger = "Suspense Account";
            amount = entriesParsed[0].amt;
          }

          let stockItem: string | undefined;
          let qty: number | undefined;
          let rate: number | undefined;

          const inventoryEntries = el.getElementsByTagName("INVENTORYENTRIES.LIST");
          if (inventoryEntries.length > 0) {
            const invEl = inventoryEntries[0];
            const stockItemNode = invEl.getElementsByTagName("STOCKITEMNAME")[0];
            if (stockItemNode) {
              stockItem = (stockItemNode.textContent || "").trim();
            }

            const qtyNode = invEl.getElementsByTagName("BILLEDQTY")[0] || invEl.getElementsByTagName("ACTUALQTY")[0];
            if (qtyNode && qtyNode.textContent) {
              const cleanedQty = qtyNode.textContent.replace(/[^\d.-]/g, "");
              qty = parseFloat(cleanedQty) || undefined;
            }

            const rateNode = invEl.getElementsByTagName("RATE")[0];
            if (rateNode && rateNode.textContent) {
              const cleanedRate = rateNode.textContent.replace(/[^\d.-]/g, "");
              rate = parseFloat(cleanedRate) || undefined;
            }
          }

          vouchersToImport.push({
            id: 'v_xml_' + i + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            voucherNo,
            date: dateStr,
            type,
            drLedger,
            crLedger,
            amount,
            narration,
            stockItem,
            qty,
            rate
          });
        }

        const ledgersCount = ledgersToImport.length;
        const stockItemsCount = stockItemsToImport.length;
        const vouchersCount = vouchersToImport.length;

        if (ledgersCount === 0 && stockItemsCount === 0 && vouchersCount === 0) {
          triggerToast("No Tally Ledgers, Stock Items, or Vouchers detected in the XML file.", "warning");
          return;
        }

        let tempLedgers = [...tallyLedgers];
        let tempStockItems = [...tallyStockItems];
        let tempBookEntries = [...bookEntries];

        const uniqueReferencedLedgers = new Set<string>();
        vouchersToImport.forEach(v => {
          if (v.drLedger) uniqueReferencedLedgers.add(v.drLedger);
          if (v.crLedger) uniqueReferencedLedgers.add(v.crLedger);
        });

        uniqueReferencedLedgers.forEach(name => {
          const exists = tempLedgers.some(l => l.name.toLowerCase() === name.toLowerCase());
          if (!exists) {
            let group = 'Indirect Expenses';
            const lowerName = name.toLowerCase();
            if (lowerName.includes('bank') || lowerName.includes('hdfc') || lowerName.includes('icici') || lowerName.includes('sbi') || lowerName.includes('current')) {
              group = 'Bank Accounts';
            } else if (lowerName.includes('cash')) {
              group = 'Cash-in-hand';
            } else if (lowerName.includes('sales') || lowerName.includes('revenue')) {
              group = 'Sales Accounts';
            } else if (lowerName.includes('purchase') || lowerName.includes('direct cost')) {
              group = 'Purchase Accounts';
            } else if (lowerName.includes('supplier') || lowerName.includes('creditor') || lowerName.includes('ltd') || lowerName.includes('co.')) {
              group = 'Sundry Creditors';
            } else if (lowerName.includes('customer') || lowerName.includes('debtor') || lowerName.includes('sharma') || lowerName.includes('menon')) {
              group = 'Sundry Debtors';
            }
            
            tempLedgers.push({
              id: 'l_auto_' + Math.random().toString(36).substr(2, 9),
              name,
              group,
              openingBalance: 0,
              currentBalance: 0
            });
          }
        });

        // 1. Process imported Ledgers
        ledgersToImport.forEach(l => {
          const existingIdx = tempLedgers.findIndex(ex => ex.name.toLowerCase() === l.name.toLowerCase());
          if (existingIdx >= 0) {
            tempLedgers[existingIdx] = {
              ...tempLedgers[existingIdx],
              openingBalance: l.openingBalance,
              currentBalance: l.openingBalance
            };
          } else {
            tempLedgers.push(l);
          }
        });

        // 2. Process Stock Items
        stockItemsToImport.forEach(s => {
          const existingIdx = tempStockItems.findIndex(ex => ex.name.toLowerCase() === s.name.toLowerCase());
          if (existingIdx >= 0) {
            tempStockItems[existingIdx] = {
              ...tempStockItems[existingIdx],
              openingQty: s.openingQty,
              qtyInStock: s.openingQty,
              rate: s.rate
            };
          } else {
            tempStockItems.push(s);
          }
        });

        // 3. Process Vouchers
        vouchersToImport.forEach(v => {
          const isDuplicate = tallyVouchers.some(ex => ex.voucherNo.toLowerCase() === v.voucherNo.toLowerCase());
          if (isDuplicate) return;

          tempLedgers = tempLedgers.map(ledger => {
            let balanceChange = 0;
            if (ledger.name === v.drLedger) {
              const g = ledger.group;
              if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
                balanceChange = v.amount;
              } else {
                balanceChange = -v.amount;
              }
            }
            if (ledger.name === v.crLedger) {
              const g = ledger.group;
              if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
                balanceChange = -v.amount;
              } else {
                balanceChange = v.amount;
              }
            }
            if (balanceChange !== 0) {
              return { ...ledger, currentBalance: ledger.currentBalance + balanceChange };
            }
            return ledger;
          });

          if (v.stockItem && v.qty) {
            const qtyDelta = v.type === 'Sales (F8)' ? -v.qty : v.qty;
            tempStockItems = tempStockItems.map(item => {
              if (item.name.toLowerCase() === v.stockItem!.toLowerCase()) {
                return { ...item, qtyInStock: Math.max(0, item.qtyInStock + qtyDelta) };
              }
              return item;
            });
          }

          const drLedgerObj = tempLedgers.find(l => l.name === v.drLedger);
          const crLedgerObj = tempLedgers.find(l => l.name === v.crLedger);
          const isDrBank = v.drLedger === 'HDFC Bank' || (drLedgerObj && drLedgerObj.group === 'Bank Accounts');
          const isCrBank = v.crLedger === 'HDFC Bank' || (crLedgerObj && crLedgerObj.group === 'Bank Accounts');

          if (isDrBank || isCrBank) {
            const isDebit = isDrBank;
            const counterpartName = isDebit ? v.crLedger : v.drLedger;

            tempBookEntries.push({
              id: 'b_tally_' + v.id,
              date: v.date,
              refNo: v.voucherNo,
              description: `[Tally XML ${v.type}] ${isDebit ? 'Dr' : 'Cr'} ${counterpartName} - ${v.narration}`,
              debit: isDebit ? v.amount : 0,
              credit: isDebit ? 0 : v.amount,
              reconciled: false
            });
          }
        });

        const uniqueNewVouchers = vouchersToImport.filter(v => !tallyVouchers.some(ex => ex.voucherNo.toLowerCase() === v.voucherNo.toLowerCase()));
        const updatedVouchers = [...uniqueNewVouchers, ...tallyVouchers];

        setTallyLedgers(tempLedgers);
        localStorage.setItem('tally_ledgers', JSON.stringify(tempLedgers));

        setTallyStockItems(tempStockItems);
        localStorage.setItem('tally_stock_items', JSON.stringify(tempStockItems));

        setTallyVouchers(updatedVouchers);
        localStorage.setItem('tally_vouchers', JSON.stringify(updatedVouchers));

        saveBookEntries(tempBookEntries);

        let typeDetected: 'Masters' | 'Transactions' | 'Mixed' = 'Mixed';
        if (ledgersCount > 0 && vouchersCount === 0) typeDetected = 'Masters';
        else if (vouchersCount > 0 && ledgersCount === 0 && stockItemsCount === 0) typeDetected = 'Transactions';

        const newLog: ImportLog = {
          id: 'log_xml_' + Date.now(),
          filename: file.name,
          fileType: typeDetected === 'Masters' ? 'Masters' : 'Transactions',
          rowsCount: ledgersCount + stockItemsCount + vouchersCount,
          importedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          status: 'Completed'
        };
        const updatedLogs = [newLog, ...importLogs];
        updateStoreData(KEYS.IMPORTED_LOGS, updatedLogs);
        setImportLogs(updatedLogs);

        setXmlSummary({
          show: true,
          filename: file.name,
          ledgersCount,
          stockItemsCount,
          vouchersCount,
          typeDetected
        });

        triggerToast(`Direct XML compiled successfully! Sourced ${ledgersCount + stockItemsCount + vouchersCount} items.`, "success");

      } catch (err: any) {
        triggerToast("Failed to parse Tally XML file: " + err.message, "warning");
      }
    };

    reader.readAsText(file);
  };

  // CREATE TALLY LEDGER
  const handleCreateLedger = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLedger.name.trim()) {
      triggerToast("Ledger name cannot be empty.", "warning");
      return;
    }
    const exists = tallyLedgers.some(l => l.name.toLowerCase() === newLedger.name.trim().toLowerCase());
    if (exists) {
      triggerToast("A Ledger with this name already exists.", "warning");
      return;
    }

    const created: TallyLedger = {
      id: 'l_' + Date.now(),
      name: newLedger.name.trim(),
      group: newLedger.group,
      openingBalance: Number(newLedger.openingBalance),
      currentBalance: Number(newLedger.openingBalance)
    };

    const updated = [...tallyLedgers, created];
    setTallyLedgers(updated);
    localStorage.setItem('tally_ledgers', JSON.stringify(updated));
    setNewLedger({ name: '', group: 'Bank Accounts', openingBalance: 0 });
    triggerToast(`Ledger "${created.name}" created under "${created.group}"!`, "success");
  };

  // CREATE TALLY STOCK ITEM
  const handleCreateStockItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStockItem.name.trim()) {
      triggerToast("Stock Item name cannot be empty.", "warning");
      return;
    }
    const exists = tallyStockItems.some(s => s.name.toLowerCase() === newStockItem.name.trim().toLowerCase());
    if (exists) {
      triggerToast("A Stock Item with this name already exists.", "warning");
      return;
    }

    const created: TallyStockItem = {
      id: 's_' + Date.now(),
      name: newStockItem.name.trim(),
      group: newStockItem.group,
      unit: newStockItem.unit,
      openingQty: Number(newStockItem.openingQty),
      qtyInStock: Number(newStockItem.openingQty),
      rate: Number(newStockItem.rate)
    };

    const updated = [...tallyStockItems, created];
    setTallyStockItems(updated);
    localStorage.setItem('tally_stock_items', JSON.stringify(updated));
    setNewStockItem({ name: '', group: 'Antibiotics', unit: 'Box', openingQty: 0, rate: 0 });
    triggerToast(`Stock Item "${created.name}" created under "${created.group}"!`, "success");
  };

  // CREATE TALLY VOUCHER
  const handleCreateVoucher = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Auto calculate amount for Sales & Purchases if inventory item is selected
    let finalAmount = Number(newVoucher.amount);
    const isInventoryType = ['Sales (F8)', 'Purchase (F9)'].includes(selectedVoucherType);
    
    if (isInventoryType && newVoucher.stockItem) {
      finalAmount = Number(newVoucher.qty) * Number(newVoucher.rate);
    }

    if (!newVoucher.drLedger || !newVoucher.crLedger) {
      triggerToast("Please select both Debit and Credit ledgers.", "warning");
      return;
    }
    if (newVoucher.drLedger === newVoucher.crLedger) {
      triggerToast("Debit and Credit ledgers cannot be identical.", "warning");
      return;
    }
    if (finalAmount <= 0) {
      triggerToast("Voucher amount must be greater than zero.", "warning");
      return;
    }

    const nextVchIndex = tallyVouchers.length + 1;
    const vchNo = `VCH-${String(nextVchIndex).padStart(3, '0')}`;

    const created: TallyVoucher = {
      id: 'v_' + Date.now(),
      voucherNo: vchNo,
      date: newVoucher.date || new Date().toISOString().split('T')[0],
      type: selectedVoucherType,
      drLedger: newVoucher.drLedger,
      crLedger: newVoucher.crLedger,
      amount: finalAmount,
      narration: newVoucher.narration.trim() || 'Being transaction recorded via Tally Prime',
      stockItem: isInventoryType ? newVoucher.stockItem : undefined,
      qty: isInventoryType ? Number(newVoucher.qty) : undefined,
      rate: isInventoryType ? Number(newVoucher.rate) : undefined
    };

    // 1. Update Vouchers List
    const updatedVouchers = [created, ...tallyVouchers];
    setTallyVouchers(updatedVouchers);
    localStorage.setItem('tally_vouchers', JSON.stringify(updatedVouchers));

    // 2. Update Ledger Balances
    const updatedLedgers = tallyLedgers.map(ledger => {
      let balanceChange = 0;
      
      if (ledger.name === created.drLedger) {
        const g = ledger.group;
        // Asset/Expense increases on debit
        if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
          balanceChange = created.amount;
        } else {
          balanceChange = -created.amount;
        }
      }
      
      if (ledger.name === created.crLedger) {
        const g = ledger.group;
        // Asset/Expense decreases on credit
        if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
          balanceChange = -created.amount;
        } else {
          balanceChange = created.amount;
        }
      }
      
      if (balanceChange !== 0) {
        return { ...ledger, currentBalance: ledger.currentBalance + balanceChange };
      }
      return ledger;
    });
    setTallyLedgers(updatedLedgers);
    localStorage.setItem('tally_ledgers', JSON.stringify(updatedLedgers));

    // 3. Update Stock Quantities if applicable
    if (isInventoryType && created.stockItem && created.qty) {
      const qtyDelta = selectedVoucherType === 'Sales (F8)' ? -created.qty : created.qty;
      const updatedStock = tallyStockItems.map(item => {
        if (item.name === created.stockItem) {
          return { ...item, qtyInStock: Math.max(0, item.qtyInStock + qtyDelta) };
        }
        return item;
      });
      setTallyStockItems(updatedStock);
      localStorage.setItem('tally_stock_items', JSON.stringify(updatedStock));
    }

    // 4. If HDFC Bank is involved, generate a Book Ledger Entry for bank reconciliation!
    if (created.drLedger === 'HDFC Bank' || created.crLedger === 'HDFC Bank') {
      const isDrBank = created.drLedger === 'HDFC Bank';
      const newBookItem: BookRow = {
        id: 'b_tally_' + created.id,
        date: created.date,
        refNo: created.voucherNo,
        description: `[Tally ${created.type}] ${isDrBank ? 'Dr' : 'Cr'} ${isDrBank ? created.crLedger : created.drLedger} - ${created.narration}`,
        debit: isDrBank ? created.amount : 0,
        credit: isDrBank ? 0 : created.amount,
        reconciled: false
      };

      const updatedBooks = [newBookItem, ...bookEntries];
      saveBookEntries(updatedBooks);
    }

    // Reset Form
    setNewVoucher(prev => ({
      ...prev,
      amount: 0,
      narration: '',
      stockItem: '',
      qty: 0,
      rate: 0
    }));

    triggerToast(`Voucher ${vchNo} posted! Double-entry balances updated.`, "success");
  };

  // Download Sample Files helper (CSV, Excel, XML)
  const handleDownloadSampleFile = (format: 'xml' | 'csv' | 'xlsx', type: 'masters' | 'transactions' | 'bank_statement') => {
    if (format === 'xml') {
      if (type === 'masters') handleDownloadSampleXML('masters');
      else if (type === 'transactions') handleDownloadSampleXML('transactions');
      else triggerToast("Bank Statement XML sample not supported. Please use CSV or Excel.", "warning");
      return;
    }

    let headers: string[] = [];
    let rows: any[][] = [];
    let filename = `tally_prime_${type}_sample.${format}`;

    if (type === 'masters') {
      headers = ['Name', 'Group_Or_Category', 'Opening_Balance_Or_Qty', 'Rate', 'Unit'];
      rows = [
        ['State Bank of India', 'Bank Accounts', '-250000', '', ''],
        ['MediLife Distributors', 'Sundry Creditors', '-35000', '', ''],
        ['Apollo Pharmacy Ltd', 'Sundry Debtors', '18000', '', ''],
        ['Paracetamol 650mg tablets', 'Painkillers', '500', '12.00', 'Strip'],
        ['Amoxicillin 500mg', 'Antibiotics', '250', '45.00', 'Box']
      ];
    } else if (type === 'transactions') {
      headers = ['Date', 'Voucher_No', 'Voucher_Type', 'Debit_Ledger', 'Credit_Ledger', 'Amount', 'Narration', 'Stock_Item', 'Qty', 'Rate'];
      rows = [
        ['2026-07-15', 'TXN-PAY-091', 'Payment (F5)', 'MediLife Distributors', 'State Bank of India', '15000', 'Paid vendor invoice via SBI bank account', '', '', ''],
        ['2026-07-16', 'TXN-SL-304', 'Sales (F8)', 'Apollo Pharmacy Ltd', 'Sales Accounts', '8500', 'OTC Drug retail sales credit billing', 'Paracetamol 650mg tablets', '20', '425.00'],
        ['2026-07-17', 'TXN-PR-502', 'Purchase (F9)', 'Purchase Accounts', 'MediLife Distributors', '12500', 'Bulk inventory stocking', 'Amoxicillin 500mg', '10', '1250.00']
      ];
    } else if (type === 'bank_statement') {
      filename = `bank_statement_sample.${format}`;
      headers = ['Date', 'Ref_No', 'Description', 'Withdrawal', 'Deposit', 'Balance'];
      rows = [
        ['2026-07-10', 'TXN-9021', 'Direct bill payment from client HDFC', '0', '12400', '312400'],
        ['2026-07-12', 'CHQ-0012', 'Vendor payout cheque MediLife', '45000', '0', '267400'],
        ['2026-07-14', 'FT-CHG', 'Monthly banking taxes and fees', '350', '0', '267050']
      ];
    }

    if (format === 'csv') {
      const csvContent = [
        headers.join(','),
        ...rows.map(r => r.map(val => {
          const s = String(val);
          return s.includes(',') ? `"${s.replace(/"/g, '""')}"` : s;
        }).join(','))
      ].join('\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      triggerToast(`Downloaded sample CSV template: ${filename}`, "success");
    } else if (format === 'xlsx') {
      const wb = XLSX.utils.book_new();
      const wsData = [headers, ...rows];
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      XLSX.utils.book_append_sheet(wb, ws, "Sample Data");
      const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([wbout], { type: 'application/octet-stream' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      triggerToast(`Downloaded sample Excel template: ${filename}`, "success");
    }
  };

  // Real Spreadsheet Import Handler (Excel/CSV/XML auto-routed)
  const handleSpreadsheetImport = (file: File, type: 'Masters' | 'Transactions' | 'Bank Statement') => {
    if (!file) return;

    if (file.name.toLowerCase().endsWith('.xml')) {
      handleXMLFileUpload(file);
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const resultData = e.target?.result;
      if (!resultData) {
        triggerToast("Failed to read file.", "warning");
        return;
      }

      try {
        let jsonData: any[] = [];
        const filenameLower = file.name.toLowerCase();

        if (filenameLower.endsWith('.csv')) {
          // Robust CSV parsing
          const text = new TextDecoder().decode(resultData as ArrayBuffer);
          const lines = text.split(/\r?\n/);
          if (lines.length <= 1) {
            triggerToast("CSV file is empty or missing headers.", "warning");
            return;
          }

          const parseCSVLine = (line: string) => {
            const result = [];
            let current = '';
            let inQuotes = false;
            for (let i = 0; i < line.length; i++) {
              const char = line[i];
              if (char === '"') {
                inQuotes = !inQuotes;
              } else if (char === ',' && !inQuotes) {
                result.push(current.trim());
                current = '';
              } else {
                current += char;
              }
            }
            result.push(current.trim());
            return result;
          };

          const headers = parseCSVLine(lines[0]);
          for (let i = 1; i < lines.length; i++) {
            if (!lines[i].trim()) continue;
            const values = parseCSVLine(lines[i]);
            const row: any = {};
            headers.forEach((h, idx) => {
              const key = h.replace(/["']/g, '').trim();
              if (key) {
                row[key] = (values[idx] || '').replace(/["']/g, '').trim();
              }
            });
            jsonData.push(row);
          }
        } else {
          // Robust Excel parsing using xlsx
          const workbook = XLSX.read(resultData, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          jsonData = XLSX.utils.sheet_to_json(worksheet);
        }

        if (jsonData.length === 0) {
          triggerToast("No valid rows could be imported from the sheet.", "warning");
          return;
        }

        let importedCount = 0;
        let tempLedgers = [...tallyLedgers];
        let tempStockItems = [...tallyStockItems];
        let tempBookEntries = [...bookEntries];
        let tempBankStatement = [...bankStatement];
        let tempVouchers = [...tallyVouchers];

        if (type === 'Masters') {
          jsonData.forEach((row, index) => {
            const name = (row.Name || row.name || row['Ledger Name'] || row['Item Name'] || row['LEDGER'] || '').trim();
            if (!name) return;

            const group = (row.Group_Or_Category || row.Group || row.group || row.Category || row.category || 'Bank Accounts').trim();
            const rawVal = String(row.Opening_Balance_Or_Qty || row.OpeningBalance || row.openingBalance || row.Qty || row.qty || '0');
            const openingVal = parseFloat(rawVal.replace(/[^\d.-]/g, '')) || 0;
            const rate = parseFloat(String(row.Rate || row.rate || '0')) || 0;
            const unit = (row.Unit || row.unit || 'Box').trim();

            const isStock = ['Antibiotics', 'Painkillers', 'Syrups', 'Cardiology', 'Injections', 'General Stock', 'Painkillers'].includes(group) || rate > 0 || !!row.Unit || !!row.unit;

            if (isStock) {
              const existingIdx = tempStockItems.findIndex(s => s.name.toLowerCase() === name.toLowerCase());
              const newItem: TallyStockItem = {
                id: 's_sheet_' + index + '_' + Date.now(),
                name,
                group,
                unit,
                openingQty: openingVal,
                qtyInStock: openingVal,
                rate
              };
              if (existingIdx >= 0) {
                tempStockItems[existingIdx] = newItem;
              } else {
                tempStockItems.push(newItem);
              }
            } else {
              const existingIdx = tempLedgers.findIndex(l => l.name.toLowerCase() === name.toLowerCase());
              const newItem: TallyLedger = {
                id: 'l_sheet_' + index + '_' + Date.now(),
                name,
                group,
                openingBalance: openingVal,
                currentBalance: openingVal
              };
              if (existingIdx >= 0) {
                tempLedgers[existingIdx] = newItem;
              } else {
                tempLedgers.push(newItem);
              }
            }
            importedCount++;
          });

          setTallyLedgers(tempLedgers);
          localStorage.setItem('tally_ledgers', JSON.stringify(tempLedgers));
          setTallyStockItems(tempStockItems);
          localStorage.setItem('tally_stock_items', JSON.stringify(tempStockItems));

        } else if (type === 'Transactions') {
          jsonData.forEach((row, index) => {
            const date = row.Date || row.date || new Date().toISOString().split('T')[0];
            const voucherNo = (row.Voucher_No || row.VoucherNo || row.voucherNo || row.Ref_No || row.refNo || `VCH-SHEET-${index + 1}`).trim();
            const vchTypeStr = (row.Voucher_Type || row.VoucherType || row.type || 'Journal (F7)').trim();
            const drLedger = (row.Debit_Ledger || row.DebitLedger || row.drLedger || row.Debit || '').trim();
            const crLedger = (row.Credit_Ledger || row.CreditLedger || row.crLedger || row.Credit || '').trim();
            const amount = parseFloat(String(row.Amount || row.amount || '0')) || 0;
            const narration = (row.Narration || row.narration || 'Imported from Spreadsheet').trim();
            const stockItem = row.Stock_Item || row.StockItem || row.stockItem;
            const qty = parseFloat(String(row.Qty || row.qty || '0')) || undefined;
            const rate = parseFloat(String(row.Rate || row.rate || '0')) || undefined;

            if (!drLedger || !crLedger || amount <= 0) return;

            [drLedger, crLedger].forEach(ledgerName => {
              if (!tempLedgers.some(l => l.name.toLowerCase() === ledgerName.toLowerCase())) {
                tempLedgers.push({
                  id: 'l_auto_' + Math.random().toString(36).substr(2, 9),
                  name: ledgerName,
                  group: ledgerName.toLowerCase().includes('bank') ? 'Bank Accounts' : 'Indirect Expenses',
                  openingBalance: 0,
                  currentBalance: 0
                });
              }
            });

            let type: TallyVoucher['type'] = 'Journal (F7)';
            const tLower = vchTypeStr.toLowerCase();
            if (tLower.includes('payment')) type = 'Payment (F5)';
            else if (tLower.includes('receipt')) type = 'Receipt (F6)';
            else if (tLower.includes('contra')) type = 'Contra (F4)';
            else if (tLower.includes('sales')) type = 'Sales (F8)';
            else if (tLower.includes('purchase')) type = 'Purchase (F9)';

            const isDuplicate = tempVouchers.some(v => v.voucherNo.toLowerCase() === voucherNo.toLowerCase());
            if (isDuplicate) return;

            const newVoucherObj: TallyVoucher = {
              id: 'v_sheet_' + index + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
              voucherNo,
              date,
              type,
              drLedger,
              crLedger,
              amount,
              narration,
              stockItem,
              qty,
              rate
            };

            // Update balances
            tempLedgers = tempLedgers.map(ledger => {
              let balanceChange = 0;
              if (ledger.name === drLedger) {
                const g = ledger.group;
                if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
                  balanceChange = amount;
                } else {
                  balanceChange = -amount;
                }
              }
              if (ledger.name === crLedger) {
                const g = ledger.group;
                if (['Bank Accounts', 'Cash-in-hand', 'Sundry Debtors', 'Direct Expenses', 'Indirect Expenses', 'Purchase Accounts'].includes(g)) {
                  balanceChange = -amount;
                } else {
                  balanceChange = amount;
                }
              }
              if (balanceChange !== 0) {
                return { ...ledger, currentBalance: ledger.currentBalance + balanceChange };
              }
              return ledger;
            });

            if (stockItem && qty) {
              const qtyDelta = type === 'Sales (F8)' ? -qty : qty;
              tempStockItems = tempStockItems.map(item => {
                if (item.name.toLowerCase() === stockItem.toLowerCase()) {
                  return { ...item, qtyInStock: Math.max(0, item.qtyInStock + qtyDelta) };
                }
                return item;
              });
            }

            const drLedgerObj = tempLedgers.find(l => l.name === drLedger);
            const crLedgerObj = tempLedgers.find(l => l.name === crLedger);
            const isDrBank = drLedger === 'HDFC Bank' || (drLedgerObj && drLedgerObj.group === 'Bank Accounts');
            const isCrBank = crLedger === 'HDFC Bank' || (crLedgerObj && crLedgerObj.group === 'Bank Accounts');

            if (isDrBank || isCrBank) {
              const isDebit = isDrBank;
              const counterpartName = isDebit ? crLedger : drLedger;

              tempBookEntries.push({
                id: 'b_tally_' + newVoucherObj.id,
                date,
                refNo: voucherNo,
                description: `[Spreadsheet XML ${type}] ${isDebit ? 'Dr' : 'Cr'} ${counterpartName} - ${narration}`,
                debit: isDebit ? amount : 0,
                credit: isDebit ? 0 : amount,
                reconciled: false
              });
            }

            tempVouchers.push(newVoucherObj);
            importedCount++;
          });

          setTallyLedgers(tempLedgers);
          localStorage.setItem('tally_ledgers', JSON.stringify(tempLedgers));
          setTallyStockItems(tempStockItems);
          localStorage.setItem('tally_stock_items', JSON.stringify(tempStockItems));
          setTallyVouchers(tempVouchers);
          localStorage.setItem('tally_vouchers', JSON.stringify(tempVouchers));
          saveBookEntries(tempBookEntries);

        } else if (type === 'Bank Statement') {
          jsonData.forEach((row, index) => {
            const date = row.Date || row.date || new Date().toISOString().split('T')[0];
            const refNo = (row.Ref_No || row.RefNo || row.refNo || row['Reference No'] || `TXN-SH-${index + 1}`).trim();
            const description = (row.Description || row.description || row.Memo || row.memo || 'Bank transaction').trim();
            const withdrawal = parseFloat(String(row.Withdrawal || row.withdrawal || row.Debit || row.debit || '0')) || 0;
            const deposit = parseFloat(String(row.Deposit || row.deposit || row.Credit || row.credit || '0')) || 0;
            const balance = parseFloat(String(row.Balance || row.balance || '0')) || 0;

            tempBankStatement.push({
              id: 'bs_sheet_' + index + '_' + Date.now() + '_' + Math.random().toString(36).substr(2, 4),
              date,
              refNo,
              description,
              withdrawal,
              deposit,
              balance,
              reconciled: false
            });
            importedCount++;
          });

          saveBankStatement(tempBankStatement);
        }

        const newLog: ImportLog = {
          id: 'log_sheet_' + Date.now(),
          filename: file.name,
          fileType: type,
          rowsCount: importedCount,
          importedAt: new Date().toISOString().replace('T', ' ').slice(0, 16),
          status: 'Completed'
        };

        const updatedLogs = [newLog, ...importLogs];
        updateStoreData(KEYS.IMPORTED_LOGS, updatedLogs);
        setImportLogs(updatedLogs);

        triggerToast(`Successfully parsed and sourced ${importedCount} records from ${file.name}!`, "success");

      } catch (err: any) {
        triggerToast("Failed to compile file. Format mismatch inside columns: " + err.message, "warning");
      }
    };

    reader.readAsArrayBuffer(file);
  };

  // Triggers native file selection dialog for CSV, XLSX, XLS, and XML formats
  const triggerSpreadsheetImport = (type: 'Masters' | 'Transactions' | 'Bank Statement') => {
    const el = document.createElement('input');
    el.type = 'file';
    el.accept = type === 'Bank Statement' ? '.csv,.xlsx,.xls' : '.csv,.xlsx,.xls,.xml';
    el.onchange = (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (file) {
        handleSpreadsheetImport(file, type);
      }
    };
    el.click();
  };

  // --- AUTOMATIC RECONCILIATION MATCHING ---
  const handleAutoReconcile = () => {
    if (bankStatement.length === 0) {
      triggerToast("No bank statements found. Load demo dataset or import a sheet first.", "warning");
      return;
    }

    let matchCount = 0;
    const updatedBooks = bookEntries.map(book => {
      if (book.reconciled) return book;
      // Match by exact reference AND exact amount (Dr matches Deposit, Cr matches Withdrawal)
      const matchedStmt = bankStatement.find(stmt => 
        !stmt.reconciled && 
        stmt.refNo === book.refNo && 
        ((book.debit > 0 && stmt.deposit === book.debit) || 
         (book.credit > 0 && stmt.withdrawal === book.credit))
      );

      if (matchedStmt) {
        matchCount++;
        matchedStmt.reconciled = true;
        matchedStmt.matchedId = book.id;
        matchedStmt.clearedDate = book.date;
        return { ...book, reconciled: true, matchedId: matchedStmt.id, clearedDate: book.date };
      }
      return book;
    });

    if (matchCount > 0) {
      saveBookEntries(updatedBooks);
      saveBankStatement([...bankStatement]);
      triggerToast(`Auto-Match Engine verified ${matchCount} transactions instantly!`, 'success');
    } else {
      triggerToast("Auto-Match Engine completed. No exact Reference & Amount matches remaining.", "warning");
    }
  };

  // --- MANUAL MATCHING LOGIC ---
  const handleManualReconcile = () => {
    if (!selectedBookId || !selectedBankId) {
      triggerToast("Select one Ledger Book Entry and one Bank Statement Entry to link them.", "warning");
      return;
    }

    const bookIdx = bookEntries.findIndex(b => b.id === selectedBookId);
    const bankIdx = bankStatement.findIndex(b => b.id === selectedBankId);

    if (bookIdx === -1 || bankIdx === -1) return;

    const bookItem = bookEntries[bookIdx];
    const bankItem = bankStatement[bankIdx];

    if (bookItem.reconciled || bankItem.reconciled) {
      triggerToast("One of the selected transactions is already reconciled.", "warning");
      return;
    }

    // Mark as matched
    const updatedBooks = [...bookEntries];
    updatedBooks[bookIdx] = { 
      ...bookItem, 
      reconciled: true, 
      matchedId: bankItem.id, 
      clearedDate: bankItem.date 
    };

    const updatedBank = [...bankStatement];
    updatedBank[bankIdx] = { 
      ...bankItem, 
      reconciled: true, 
      matchedId: bookItem.id, 
      clearedDate: bankItem.date 
    };

    saveBookEntries(updatedBooks);
    saveBankStatement(updatedBank);

    setSelectedBookId(null);
    setSelectedBankId(null);
    triggerToast("Manually linked book entry to bank statement item.", "success");
  };

  // Unreconcile / Break manual match
  const handleUnmatch = (bookId: string, bankId: string | undefined) => {
    const updatedBooks = bookEntries.map(b => 
      b.id === bookId ? { ...b, reconciled: false, matchedId: undefined, clearedDate: undefined } : b
    );
    
    const updatedBank = bankStatement.map(s => 
      (s.id === bankId || s.matchedId === bookId) ? { ...s, reconciled: false, matchedId: undefined, clearedDate: undefined } : s
    );

    saveBookEntries(updatedBooks);
    saveBankStatement(updatedBank);
    triggerToast("Reconciliation match broken. Entries returned to audit pool.", "warning");
  };

  // --- EXCEPTION MITIGATION: ADJUST BOOK ENTRY VALUES ---
  const handleFixAmountMismatch = (bookId: string, correctAmount: number) => {
    const updatedBooks = bookEntries.map(b => {
      if (b.id === bookId) {
        if (b.debit > 0) return { ...b, debit: correctAmount };
        if (b.credit > 0) return { ...b, credit: correctAmount };
      }
      return b;
    });
    saveBookEntries(updatedBooks);
    triggerToast("Book entry value adjusted to match Bank Statement settle value.", "success");
  };

  // --- EXCEPTION MITIGATION: DIRECTLY BOOK UNPOSTED BANK TRANSACTIONS ---
  const handleAutoBookUnposted = (bankItem: BankStatementRow) => {
    // Append a new book entry matching the bank's record
    const newBookItem: BookRow = {
      id: 'b_auto_' + Date.now(),
      date: bankItem.date,
      refNo: bankItem.refNo,
      description: `[Auto-Booked] ${bankItem.description}`,
      debit: bankItem.deposit,
      credit: bankItem.withdrawal,
      reconciled: true,
      matchedId: bankItem.id,
      clearedDate: bankItem.date
    };

    const updatedBooks = [...bookEntries, newBookItem];
    saveBookEntries(updatedBooks);

    // Update the bank statement entry to matched
    const updatedBank = bankStatement.map(b => 
      b.id === bankItem.id ? { ...b, reconciled: true, matchedId: newBookItem.id, clearedDate: bankItem.date } : b
    );
    saveBankStatement(updatedBank);

    triggerToast(`Created Book Ledger transaction matching ${bankItem.refNo} automatically!`, "success");
  };

  // Calculations for Reconciliation Summary
  const ledgerBalance = useMemo(() => {
    // Starting ledger balance is calculated from books
    const debits = bookEntries.reduce((acc, b) => acc + b.debit, 0);
    const credits = bookEntries.reduce((acc, b) => acc + b.credit, 0);
    return 500000 + debits - credits; // Base start at 500,000
  }, [bookEntries]);

  const bankStatementBalance = useMemo(() => {
    if (bankStatement.length === 0) return 500000;
    return bankStatement[bankStatement.length - 1].balance;
  }, [bankStatement]);

  // Unpresented Cheques (Booked Cr payments not cleared in bank)
  const unpresentedCheques = useMemo(() => {
    return bookEntries
      .filter(b => b.credit > 0 && !b.reconciled)
      .reduce((acc, b) => acc + b.credit, 0);
  }, [bookEntries]);

  // Uncleared Deposits (Booked Dr receipts not cleared in bank)
  const unclearedDeposits = useMemo(() => {
    return bookEntries
      .filter(b => b.debit > 0 && !b.reconciled)
      .reduce((acc, b) => acc + b.debit, 0);
  }, [bookEntries]);

  // Adjusted book balance
  const adjustedBookBalance = ledgerBalance + unpresentedCheques - unclearedDeposits;
  const netDifference = Math.abs(adjustedBookBalance - bankStatementBalance);

  // Filter books and bank lists for UI
  const filteredBooks = useMemo(() => {
    return bookEntries.filter(b => {
      const matchesFilter = 
        reconFilter === 'all' || 
        (reconFilter === 'reconciled' && b.reconciled) || 
        (reconFilter === 'unreconciled' && !b.reconciled);
      const matchesSearch = 
        b.description.toLowerCase().includes(reconSearch.toLowerCase()) || 
        b.refNo.toLowerCase().includes(reconSearch.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [bookEntries, reconFilter, reconSearch]);

  const filteredBank = useMemo(() => {
    return bankStatement.filter(b => {
      const matchesFilter = 
        reconFilter === 'all' || 
        (reconFilter === 'reconciled' && b.reconciled) || 
        (reconFilter === 'unreconciled' && !b.reconciled);
      const matchesSearch = 
        b.description.toLowerCase().includes(reconSearch.toLowerCase()) || 
        b.refNo.toLowerCase().includes(reconSearch.toLowerCase());
      return matchesFilter && matchesSearch;
    });
  }, [bankStatement, reconFilter, reconSearch]);

  // --- DETECT EXCEPTIONS FOR THE REPORT TAB ---
  const exceptions = useMemo(() => {
    const list: any[] = [];

    // 1. Amount Discrepancies
    bookEntries.forEach(b => {
      const bankMatch = bankStatement.find(s => s.refNo === b.refNo);
      if (bankMatch) {
        const bookVal = b.debit > 0 ? b.debit : b.credit;
        const bankVal = bankMatch.deposit > 0 ? bankMatch.deposit : bankMatch.withdrawal;
        if (bookVal !== bankVal) {
          list.push({
            id: 'exc_val_' + b.id,
            type: 'mismatch',
            title: 'Value Amount Discrepancy',
            desc: `Ref ${b.refNo} booked at ₹${bookVal.toLocaleString()} but cleared by Bank at ₹${bankVal.toLocaleString()}`,
            refNo: b.refNo,
            bookItem: b,
            bankItem: bankMatch,
            actionValue: bankVal,
            actionType: 'adjust_book'
          });
        }
      }
    });

    // 2. Unbooked Bank Statements (Present in bank, missing in books)
    bankStatement.forEach(s => {
      const bookMatch = bookEntries.find(b => b.refNo === s.refNo);
      if (!bookMatch) {
        list.push({
          id: 'exc_unbooked_' + s.id,
          type: 'unbooked',
          title: 'Unrecorded Bank transaction',
          desc: `Ref ${s.refNo} for "${s.description}" of ₹${(s.deposit || s.withdrawal).toLocaleString()} is in bank feed but missing from books`,
          refNo: s.refNo,
          bankItem: s,
          actionType: 'auto_book'
        });
      }
    });

    // 3. Timing delay notifications
    bookEntries.forEach(b => {
      if (!b.reconciled) {
        const typeLabel = b.credit > 0 ? 'Unpresented Cheque (Timing)' : 'Uncleared Deposit (Timing)';
        list.push({
          id: 'exc_timing_' + b.id,
          type: 'timing',
          title: typeLabel,
          desc: `Transaction ref ${b.refNo} of ₹${(b.debit || b.credit).toLocaleString()} is posted in our books but hasn't hit the bank`,
          refNo: b.refNo,
          bookItem: b,
          actionType: 'none'
        });
      }
    });

    return list.filter(item => exceptionFilter === 'all' || item.type === exceptionFilter);
  }, [bookEntries, bankStatement, exceptionFilter]);

  return (
    <div className="h-full flex flex-col p-6 overflow-hidden relative font-sans text-slate-100">
      
      {/* Toast */}
      {toast && (
        <div className={`fixed top-20 right-6 z-50 max-w-sm border p-4 rounded-xl shadow-2xl flex items-center gap-3 animate-fade-in ${
          toast.type === 'success' 
            ? 'bg-teal-950/90 border-teal-500 text-teal-200' 
            : 'bg-yellow-950/90 border-yellow-500 text-yellow-200'
        }`}>
          {toast.type === 'success' ? (
            <CheckCircle2 className="w-5 h-5 text-teal-400 shrink-0" />
          ) : (
            <AlertTriangle className="w-5 h-5 text-yellow-400 shrink-0" />
          )}
          <span className="text-xs font-semibold leading-normal">{toast.message}</span>
        </div>
      )}

      {/* Navigation Tabs */}
      <div className="flex gap-2 border-b border-white/10 mb-6 shrink-0 overflow-x-auto whitespace-nowrap scrollbar-thin">
        <button 
          onClick={() => setActiveTab('tally_masters')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'tally_masters' 
              ? 'border-indigo-500 text-white font-mono' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <BookOpen className="w-4 h-4 text-emerald-400" />
          Tally Masters (Ledgers & Stock)
          <span className="bg-emerald-600/30 text-emerald-400 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
            {tallyLedgers.length + tallyStockItems.length} items
          </span>
        </button>
        <button 
          onClick={() => setActiveTab('tally_vouchers')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'tally_vouchers' 
              ? 'border-indigo-500 text-white font-mono' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <FileText className="w-4 h-4 text-cyan-400" />
          Tally Vouchers
          {tallyVouchers.length > 0 && (
            <span className="bg-cyan-600/30 text-cyan-400 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
              {tallyVouchers.length} posted
            </span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('imports')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'imports' 
              ? 'border-indigo-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <UploadCloud className="w-4 h-4" />
          Sourced Excel/CSV Imports
        </button>
        <button 
          onClick={() => setActiveTab('recon')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'recon' 
              ? 'border-indigo-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <Layers className="w-4 h-4" />
          Bank Statement Reconciliation
          {bankStatement.length > 0 && (
            <span className="bg-indigo-600 text-white px-1.5 py-0.5 rounded-full text-[9px] font-bold">
              {bankStatement.filter(s => !s.reconciled).length} open
            </span>
          )}
        </button>
        <button 
          onClick={() => setActiveTab('exceptions')}
          className={`px-5 py-3 text-xs font-bold transition-all border-b-2 flex items-center gap-2 ${
            activeTab === 'exceptions' 
              ? 'border-indigo-500 text-white' 
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          <AlertTriangle className="w-4 h-4 text-rose-400" />
          Audit Exceptions Report
          {exceptions.length > 0 && (
            <span className="bg-rose-600 text-white px-1.5 py-0.5 rounded-full text-[9px] font-bold">
              {exceptions.length} issues
            </span>
          )}
        </button>
      </div>

      {/* Main Workspace Frame */}
      <div className="flex-1 min-h-0 bg-slate-900 border border-white/10 rounded-2xl overflow-hidden shadow-2xl flex flex-col">
        
        {/* TAB: TALLY MASTERS (Ledgers & Stock Items) */}
        {activeTab === 'tally_masters' && (
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row min-h-0">
            {/* Left Column: Creator panel */}
            <div className="w-full md:w-85 border-r border-white/10 p-5 bg-slate-950/40 shrink-0 overflow-y-auto space-y-6">
              {/* Inner Tabs for Creator */}
              <div className="flex bg-slate-900 p-1 rounded-lg border border-white/5 shrink-0">
                <button
                  onClick={() => setSelectedMasterTab('ledgers')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                    selectedMasterTab === 'ledgers'
                      ? 'bg-emerald-600 text-white shadow font-mono'
                      : 'text-slate-400 hover:text-slate-200 font-mono'
                  }`}
                >
                  Accounts/Ledger
                </button>
                <button
                  onClick={() => setSelectedMasterTab('stockItems')}
                  className={`flex-1 py-1.5 text-xs font-bold rounded-md transition-all ${
                    selectedMasterTab === 'stockItems'
                      ? 'bg-emerald-600 text-white shadow font-mono'
                      : 'text-slate-400 hover:text-slate-200 font-mono'
                  }`}
                >
                  Inventory Stock
                </button>
              </div>

              {selectedMasterTab === 'ledgers' ? (
                <form onSubmit={handleCreateLedger} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-wider">New Accounts Ledger</h3>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Ledger Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Rent Expense, HDFC A/c"
                        value={newLedger.name}
                        onChange={e => setNewLedger({ ...newLedger, name: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Group Parent</label>
                      <select
                        value={newLedger.group}
                        onChange={e => setNewLedger({ ...newLedger, group: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      >
                        <option value="Bank Accounts">Bank Accounts</option>
                        <option value="Cash-in-hand">Cash-in-hand</option>
                        <option value="Sundry Debtors">Sundry Debtors (Customers)</option>
                        <option value="Sundry Creditors">Sundry Creditors (Suppliers)</option>
                        <option value="Direct Expenses">Direct Expenses</option>
                        <option value="Indirect Expenses">Indirect Expenses</option>
                        <option value="Sales Accounts">Sales Accounts</option>
                        <option value="Purchase Accounts">Purchase Accounts</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Opening Balance (INR)</label>
                      <div className="relative">
                        <span className="absolute left-3 top-2 text-xs text-slate-400">₹</span>
                        <input
                          type="number"
                          placeholder="0"
                          value={newLedger.openingBalance || ''}
                          onChange={e => setNewLedger({ ...newLedger, openingBalance: Number(e.target.value) })}
                          className="w-full bg-slate-900 border border-white/10 rounded-lg pl-6 pr-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>
                      <p className="text-[9px] text-slate-500 mt-1 leading-tight">Use negative values for liabilities/credit balances.</p>
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow font-mono"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Add Ledger Account
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleCreateStockItem} className="space-y-4">
                  <div className="space-y-1">
                    <h3 className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-wider">New Stock Item</h3>
                  </div>

                  <div className="space-y-3">
                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Item Name</label>
                      <input
                        type="text"
                        placeholder="e.g. Paracetamol 650mg"
                        value={newStockItem.name}
                        onChange={e => setNewStockItem({ ...newStockItem, name: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Stock Category</label>
                      <select
                        value={newStockItem.group}
                        onChange={e => setNewStockItem({ ...newStockItem, group: e.target.value })}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      >
                        <option value="Antibiotics">Antibiotics</option>
                        <option value="Painkillers">Painkillers</option>
                        <option value="Syrups">Syrups</option>
                        <option value="Cardiology">Cardiology</option>
                        <option value="Injections">Injections</option>
                        <option value="General Stock">General Stock</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Unit</label>
                        <select
                          value={newStockItem.unit}
                          onChange={e => setNewStockItem({ ...newStockItem, unit: e.target.value })}
                          className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                        >
                          <option value="Box">Box</option>
                          <option value="Strip">Strip</option>
                          <option value="Bottle">Bottle</option>
                          <option value="Pcs">Pcs</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Opening Qty</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newStockItem.openingQty || ''}
                          onChange={e => setNewStockItem({ ...newStockItem, openingQty: Number(e.target.value) })}
                          className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Standard Rate (₹)</label>
                      <input
                        type="number"
                        placeholder="0.00"
                        value={newStockItem.rate || ''}
                        onChange={e => setNewStockItem({ ...newStockItem, rate: Number(e.target.value) })}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow font-mono"
                    >
                      <PlusCircle className="w-4 h-4" />
                      Add Stock Item
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* Right Column: Interactive Registry Lists */}
            <div className="flex-1 overflow-hidden flex flex-col p-6 min-w-0">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-4 shrink-0">
                <div className="flex items-center gap-2 self-start">
                  <span className="p-1.5 bg-emerald-950 text-emerald-400 border border-emerald-500/20 rounded-md">
                    {selectedMasterTab === 'ledgers' ? <User className="w-4 h-4" /> : <Package className="w-4 h-4" />}
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">
                      {selectedMasterTab === 'ledgers' ? 'Chart of Accounts (Ledger Register)' : 'Active Stock ledger Book'}
                    </h3>
                    <p className="text-[10px] text-slate-400">Total counted: {selectedMasterTab === 'ledgers' ? tallyLedgers.length : tallyStockItems.length} records</p>
                  </div>
                </div>

                <div className="w-full sm:w-64 relative">
                  <input
                    type="text"
                    placeholder={`Search masters...`}
                    value={masterSearch}
                    onChange={e => setMasterSearch(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-emerald-500 font-mono"
                  />
                  <ListFilter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {selectedMasterTab === 'ledgers' ? (
                <div className="flex-1 overflow-y-auto border border-white/5 rounded-xl bg-slate-950/20">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-[10px] text-slate-400 uppercase font-mono tracking-wider border-b border-white/15">
                        <th className="py-3 px-4">Ledger Name</th>
                        <th className="py-3 px-4">Accounting Group</th>
                        <th className="py-3 px-4 text-right">Opening Balance</th>
                        <th className="py-3 px-4 text-right">Current Balance</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-xs">
                      {tallyLedgers
                        .filter(l => l.name.toLowerCase().includes(masterSearch.toLowerCase()) || l.group.toLowerCase().includes(masterSearch.toLowerCase()))
                        .map(l => {
                          const isCrOpening = l.openingBalance < 0;
                          const isCrCurrent = l.currentBalance < 0;
                          return (
                            <tr key={l.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3 px-4 text-white font-medium">{l.name}</td>
                              <td className="py-3 px-4 text-slate-400">{l.group}</td>
                              <td className={`py-3 px-4 text-right font-bold ${isCrOpening ? 'text-rose-400' : 'text-emerald-400'}`}>
                                ₹ {Math.abs(l.openingBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })} {isCrOpening ? 'Cr' : 'Dr'}
                              </td>
                              <td className={`py-3 px-4 text-right font-bold ${isCrCurrent ? 'text-rose-400' : 'text-emerald-400'}`}>
                                ₹ {Math.abs(l.currentBalance).toLocaleString('en-IN', { minimumFractionDigits: 2 })} {isCrCurrent ? 'Cr' : 'Dr'}
                              </td>
                            </tr>
                          );
                        })}
                      {tallyLedgers.length === 0 && (
                        <tr>
                          <td colSpan={4} className="text-center py-8 text-slate-500 text-xs">
                            No accounting ledgers found. Use the form on the left to add your first master account!
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex-1 overflow-y-auto border border-white/5 rounded-xl bg-slate-950/20">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-950 text-[10px] text-slate-400 uppercase font-mono tracking-wider border-b border-white/15">
                        <th className="py-3 px-4">Item Name</th>
                        <th className="py-3 px-4">Category Group</th>
                        <th className="py-3 px-4">Unit</th>
                        <th className="py-3 px-4 text-right">Qty in Stock</th>
                        <th className="py-3 px-4 text-right">Standard Rate</th>
                        <th className="py-3 px-4 text-right">Total Value</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-xs">
                      {tallyStockItems
                        .filter(s => s.name.toLowerCase().includes(masterSearch.toLowerCase()) || s.group.toLowerCase().includes(masterSearch.toLowerCase()))
                        .map(s => {
                          const totalVal = s.qtyInStock * s.rate;
                          return (
                            <tr key={s.id} className="hover:bg-white/[0.02] transition-colors">
                              <td className="py-3 px-4 text-white font-medium">{s.name}</td>
                              <td className="py-3 px-4 text-slate-400">{s.group}</td>
                              <td className="py-3 px-4 text-slate-400">{s.unit}</td>
                              <td className={`py-3 px-4 text-right font-bold ${s.qtyInStock > 0 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                                {s.qtyInStock} {s.unit}
                              </td>
                              <td className="py-3 px-4 text-right text-slate-300">
                                ₹ {s.rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="py-3 px-4 text-right font-bold text-emerald-400">
                                ₹ {totalVal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                            </tr>
                          );
                        })}
                      {tallyStockItems.length === 0 && (
                        <tr>
                          <td colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                            No inventory items found. Add items to stock via the form on the left or seed the demo dataset.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB: TALLY VOUCHERS */}
        {activeTab === 'tally_vouchers' && (
          <div className="flex-1 overflow-hidden flex flex-col md:flex-row min-h-0">
            {/* Left Column: Recording Panel */}
            <div className="w-full md:w-96 border-r border-white/10 p-5 bg-slate-950/40 shrink-0 overflow-y-auto space-y-5">
              <div className="space-y-1">
                <h3 className="text-xs font-bold text-cyan-400 font-mono uppercase tracking-wider">Dynamic Voucher Entry</h3>
              </div>

              {/* Tally Voucher Type Selector Buttons */}
              <div className="grid grid-cols-3 gap-1.5 shrink-0">
                {(['Payment (F5)', 'Receipt (F6)', 'Contra (F4)', 'Journal (F7)', 'Sales (F8)', 'Purchase (F9)'] as TallyVoucher['type'][]).map(vType => {
                  const isSelected = selectedVoucherType === vType;
                  return (
                    <button
                      key={vType}
                      type="button"
                      onClick={() => setSelectedVoucherType(vType)}
                      className={`py-1.5 px-1 text-[10px] font-bold rounded transition-all font-mono tracking-tighter ${
                        isSelected
                          ? 'bg-cyan-600 text-white shadow border border-cyan-400'
                          : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-white/5'
                      }`}
                    >
                      {vType}
                    </button>
                  );
                })}
              </div>

              <form onSubmit={handleCreateVoucher} className="space-y-4">
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Date</label>
                    <input
                      type="date"
                      value={newVoucher.date}
                      onChange={e => setNewVoucher({ ...newVoucher, date: e.target.value })}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Voucher No</label>
                    <input
                      type="text"
                      disabled
                      placeholder="AUTO-GEN"
                      className="w-full bg-slate-950 border border-white/5 rounded-lg px-2.5 py-1.5 text-xs text-slate-500 font-mono cursor-not-allowed"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono font-mono">Debit Account (Dr)</label>
                  <select
                    value={newVoucher.drLedger}
                    onChange={e => setNewVoucher({ ...newVoucher, drLedger: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  >
                    <option value="">-- Select Ledger --</option>
                    {tallyLedgers.map(l => {
                      const balLabel = l.currentBalance < 0 
                        ? `${Math.abs(l.currentBalance)} Cr` 
                        : `${l.currentBalance} Dr`;
                      return (
                        <option key={l.id} value={l.name}>
                          {l.name} (Balance: ₹{balLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono font-mono">Credit Account (Cr)</label>
                  <select
                    value={newVoucher.crLedger}
                    onChange={e => setNewVoucher({ ...newVoucher, crLedger: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  >
                    <option value="">-- Select Ledger --</option>
                    {tallyLedgers.map(l => {
                      const balLabel = l.currentBalance < 0 
                        ? `${Math.abs(l.currentBalance)} Cr` 
                        : `${l.currentBalance} Dr`;
                      return (
                        <option key={l.id} value={l.name}>
                          {l.name} (Balance: ₹{balLabel})
                        </option>
                      );
                    })}
                  </select>
                </div>

                {/* Optional Inventory Selection for Sales and Purchases */}
                {['Sales (F8)', 'Purchase (F9)'].includes(selectedVoucherType) && (
                  <div className="bg-cyan-950/20 border border-cyan-500/20 p-3 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-cyan-400 uppercase font-mono">Inventory Allocation</span>
                      <span className="text-[9px] text-slate-400 font-mono font-mono">Auto updates stock qty</span>
                    </div>

                    <div>
                      <label className="block text-[9px] font-bold text-slate-300 uppercase mb-1 font-mono">Stock Item</label>
                      <select
                        value={newVoucher.stockItem}
                        onChange={e => {
                          const item = tallyStockItems.find(s => s.name === e.target.value);
                          setNewVoucher({ 
                            ...newVoucher, 
                            stockItem: e.target.value,
                            rate: item ? item.rate : 0
                          });
                        }}
                        className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                      >
                        <option value="">-- Select Inventory Item --</option>
                        {tallyStockItems.map(s => (
                          <option key={s.id} value={s.name}>
                            {s.name} (Stock: {s.qtyInStock} {s.unit})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-[9px] font-bold text-slate-300 uppercase mb-1 font-mono font-mono">Quantity</label>
                        <input
                          type="number"
                          placeholder="0"
                          value={newVoucher.qty || ''}
                          onChange={e => setNewVoucher({ ...newVoucher, qty: Number(e.target.value) })}
                          className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                      <div>
                        <label className="block text-[9px] font-bold text-slate-300 uppercase mb-1 font-mono font-mono">Rate (₹)</label>
                        <input
                          type="number"
                          placeholder="0.00"
                          value={newVoucher.rate || ''}
                          onChange={e => setNewVoucher({ ...newVoucher, rate: Number(e.target.value) })}
                          className="w-full bg-slate-900 border border-white/10 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                        />
                      </div>
                    </div>

                    {newVoucher.qty > 0 && newVoucher.rate > 0 && (
                      <div className="text-right text-xs font-mono text-emerald-400 font-bold font-mono">
                        Total Value: ₹ {(newVoucher.qty * newVoucher.rate).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </div>
                    )}
                  </div>
                )}

                {/* Amount field (Disabled and auto-calculated for F8/F9 with Stock Item selected) */}
                <div>
                  <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">
                    Amount (INR) {['Sales (F8)', 'Purchase (F9)'].includes(selectedVoucherType) && newVoucher.stockItem ? '(Calculated)' : ''}
                  </label>
                  <div className="relative">
                    <span className="absolute left-3 top-2 text-xs text-slate-400">₹</span>
                    <input
                      type="number"
                      placeholder="0.00"
                      disabled={['Sales (F8)', 'Purchase (F9)'].includes(selectedVoucherType) && !!newVoucher.stockItem}
                      value={['Sales (F8)', 'Purchase (F9)'].includes(selectedVoucherType) && newVoucher.stockItem ? (newVoucher.qty * newVoucher.rate) || '' : newVoucher.amount || ''}
                      onChange={e => setNewVoucher({ ...newVoucher, amount: Number(e.target.value) })}
                      className="w-full bg-slate-900 border border-white/10 rounded-lg pl-6 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono disabled:bg-slate-950 disabled:text-slate-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[10px] font-bold text-slate-300 uppercase mb-1 font-mono">Narration</label>
                  <textarea
                    rows={2}
                    placeholder="Provide ledger descriptions..."
                    value={newVoucher.narration}
                    onChange={e => setNewVoucher({ ...newVoucher, narration: e.target.value })}
                    className="w-full bg-slate-900 border border-white/10 rounded-lg px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full py-2.5 bg-cyan-600 hover:bg-cyan-500 text-white text-xs font-bold rounded-lg transition-all flex items-center justify-center gap-2 shadow font-mono"
                >
                  <FileCheck className="w-4 h-4" />
                  Post Voucher (Accept)
                </button>
              </form>
            </div>

            {/* Right Column: Transaction Registry List */}
            <div className="flex-1 overflow-hidden flex flex-col p-6 min-w-0">
              {/* Filter and Search Bar */}
              <div className="flex flex-col sm:flex-row gap-4 justify-between items-center mb-4 shrink-0">
                <div className="flex items-center gap-2 self-start">
                  <span className="p-1.5 bg-cyan-950 text-cyan-400 border border-cyan-500/20 rounded-md">
                    <Clock className="w-4 h-4" />
                  </span>
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase font-mono tracking-wider">Tally Day Book (Transaction History)</h3>
                    <p className="text-[10px] text-slate-400">Total counted: {tallyVouchers.length} posted vouchers</p>
                  </div>
                </div>

                <div className="w-full sm:w-64 relative">
                  <input
                    type="text"
                    placeholder="Search Day Book..."
                    value={voucherSearch}
                    onChange={e => setVoucherSearch(e.target.value)}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg pl-8 pr-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-500 font-mono"
                  />
                  <ListFilter className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
                </div>
              </div>

              {/* Transactions Log Table */}
              <div className="flex-1 overflow-y-auto border border-white/5 rounded-xl bg-slate-950/20">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-950 text-[10px] text-slate-400 uppercase font-mono tracking-wider border-b border-white/15">
                      <th className="py-3 px-4">Date</th>
                      <th className="py-3 px-4">Voucher No</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Dr Ledger</th>
                      <th className="py-3 px-4">Cr Ledger</th>
                      <th className="py-3 px-4 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 font-mono text-xs">
                    {tallyVouchers
                      .filter(v => 
                        v.voucherNo.toLowerCase().includes(voucherSearch.toLowerCase()) || 
                        v.type.toLowerCase().includes(voucherSearch.toLowerCase()) || 
                        v.drLedger.toLowerCase().includes(voucherSearch.toLowerCase()) || 
                        v.crLedger.toLowerCase().includes(voucherSearch.toLowerCase()) || 
                        v.narration.toLowerCase().includes(voucherSearch.toLowerCase())
                      )
                      .map(v => (
                        <tr key={v.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="py-3 px-4 text-slate-400 whitespace-nowrap">{v.date}</td>
                          <td className="py-3 px-4 text-indigo-300 font-bold">{v.voucherNo}</td>
                          <td className="py-3 px-4">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              v.type.includes('Receipt') ? 'bg-emerald-950 text-emerald-400 border border-emerald-500/20' :
                              v.type.includes('Payment') ? 'bg-rose-950 text-rose-400 border border-rose-500/20' :
                              'bg-indigo-950 text-indigo-400 border border-indigo-500/20'
                            }`}>
                              {v.type}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-white font-medium">{v.drLedger}</td>
                          <td className="py-3 px-4 text-slate-300">{v.crLedger}</td>
                          <td className="py-3 px-4 text-right font-bold text-cyan-400">
                            ₹ {v.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </tr>
                      ))}
                    {tallyVouchers.length === 0 && (
                      <tr>
                        <td colSpan={6} className="text-center py-8 text-slate-500 text-xs">
                          No accounting vouchers recorded today. Use the left form to post an expense, purchase, sales billing, or payment!
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 1: SPREADSHEET & XML IMPORTS */}
        {activeTab === 'imports' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
            <AccountingImportSystem 
              triggerToast={(msg) => triggerToast(msg, 'success')} 
              defaultCategory="VOUCHERS"
            />
          </div>
        )}

        {/* TAB 2: BANK RECONCILIATION */}
        {activeTab === 'recon' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
            
            {/* Action Bar & Stats */}
            <div className="p-4 bg-slate-900 border-b border-white/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-4 flex-wrap">
                
                {/* Search */}
                <input 
                  type="text" 
                  placeholder="Search ref or memo..." 
                  value={reconSearch}
                  onChange={e => setReconSearch(e.target.value)}
                  className="px-3 py-1.5 bg-black border border-white/10 rounded text-xs text-white placeholder-slate-500 focus:border-indigo-500 outline-none w-48 font-mono"
                />

                {/* Filters */}
                <div className="flex bg-black/40 p-0.5 border border-white/10 rounded text-xs">
                  {(['all', 'unreconciled', 'reconciled'] as const).map(f => (
                    <button 
                      key={f}
                      onClick={() => setReconFilter(f)}
                      className={`px-3 py-1 rounded text-[10px] font-bold capitalize transition-colors ${
                        reconFilter === f ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>

                {/* Selected matching helper banner */}
                {(selectedBookId || selectedBankId) && (
                  <div className="text-[11px] bg-indigo-950 border border-indigo-500/40 text-indigo-300 px-3 py-1 rounded flex items-center gap-2 animate-pulse">
                    <span>
                      {selectedBookId ? `Selected Ledger: ${bookEntries.find(b => b.id === selectedBookId)?.refNo}` : 'Select ledger book...'}
                    </span>
                    <ArrowRight className="w-3 h-3 text-indigo-400" />
                    <span>
                      {selectedBankId ? `Selected Bank Feed: ${bankStatement.find(s => s.id === selectedBankId)?.refNo}` : 'Select statement item...'}
                    </span>
                    {selectedBookId && selectedBankId && (
                      <button 
                        onClick={handleManualReconcile}
                        className="ml-2 bg-indigo-600 hover:bg-indigo-500 text-white px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider"
                      >
                        Match & Save Link
                      </button>
                    )}
                  </div>
                )}

              </div>

              {/* Match CTA buttons */}
              <button 
                onClick={handleAutoReconcile}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs uppercase tracking-wider rounded-lg flex items-center gap-2 shadow-lg hover:shadow-indigo-500/20 active:scale-95 transition-all"
              >
                <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400 animate-bounce" />
                Auto-Match Ledgers
              </button>
            </div>

            {/* Split Screen Workspace Panel */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 divide-y lg:divide-y-0 lg:divide-x divide-white/10 min-h-0">
              
              {/* LEFT COLUMN: OUR BOOKS (HDFC LEDGER) */}
              <div className="flex flex-col min-h-0 bg-slate-950/40">
                <div className="p-3 bg-slate-900/60 border-b border-white/5 flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-indigo-400" />
                    HDFC Bank Ledger Book Sourced Entries
                  </span>
                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded font-mono font-bold">
                    Books Bal: ₹{ledgerBalance.toLocaleString()}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {filteredBooks.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">No ledger book transactions found.</div>
                  ) : (
                    <div className="divide-y divide-white/5 text-[11px] font-mono">
                      {filteredBooks.map(book => {
                        const isSelected = selectedBookId === book.id;
                        return (
                          <div 
                            key={book.id}
                            onClick={() => !book.reconciled && setSelectedBookId(isSelected ? null : book.id)}
                            className={`p-3.5 transition-colors cursor-pointer flex justify-between items-center ${
                              book.reconciled 
                                ? 'bg-emerald-500/5 hover:bg-emerald-500/10' 
                                : isSelected 
                                  ? 'bg-indigo-500/20 border-l-2 border-indigo-500' 
                                  : 'hover:bg-white/5'
                            }`}
                          >
                            <div className="space-y-1 max-w-xs sm:max-w-md">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-200">{book.date}</span>
                                <span className="text-indigo-400 font-extrabold bg-indigo-950/50 px-1 rounded">{book.refNo}</span>
                              </div>
                              <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-1">{book.description}</p>
                            </div>

                            <div className="flex items-center gap-4">
                              {/* Amount Display */}
                              <div className="text-right">
                                {book.debit > 0 ? (
                                  <span className="text-teal-400 font-bold">₹{book.debit.toLocaleString()} (Dr)</span>
                                ) : (
                                  <span className="text-rose-400 font-bold">₹{book.credit.toLocaleString()} (Cr)</span>
                                )}
                              </div>

                              {/* Status action tag */}
                              {book.reconciled ? (
                                <button 
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleUnmatch(book.id, book.matchedId);
                                  }}
                                  className="p-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded hover:bg-rose-500/20 hover:text-rose-400 hover:border-rose-500/30 transition-all flex items-center gap-0.5"
                                  title="Break match"
                                >
                                  <Check className="w-3 h-3 font-bold" />
                                  <span className="text-[9px] font-bold">MATCHED</span>
                                </button>
                              ) : (
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                  isSelected ? 'border-indigo-400 bg-indigo-500/30' : 'border-white/20'
                                }`}>
                                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* RIGHT COLUMN: INDEPENDENT BANK FEED STATEMENT */}
              <div className="flex flex-col min-h-0 bg-slate-950/40">
                <div className="p-3 bg-slate-900/60 border-b border-white/5 flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest font-mono flex items-center gap-1.5">
                    <Activity className="w-3.5 h-3.5 text-amber-400" />
                    Independent Bank Statement Feed
                  </span>
                  <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded font-mono font-bold">
                    Statement Bal: ₹{bankStatementBalance.toLocaleString()}
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto">
                  {filteredBank.length === 0 ? (
                    <div className="p-8 text-center text-slate-500 text-xs">No bank statement items registered. Seed or upload data.</div>
                  ) : (
                    <div className="divide-y divide-white/5 text-[11px] font-mono">
                      {filteredBank.map(stmt => {
                        const isSelected = selectedBankId === stmt.id;
                        return (
                          <div 
                            key={stmt.id}
                            onClick={() => !stmt.reconciled && setSelectedBankId(isSelected ? null : stmt.id)}
                            className={`p-3.5 transition-colors cursor-pointer flex justify-between items-center ${
                              stmt.reconciled 
                                ? 'bg-emerald-500/5 hover:bg-emerald-500/10 pointer-events-none' 
                                : isSelected 
                                  ? 'bg-indigo-500/20 border-l-2 border-indigo-500' 
                                  : 'hover:bg-white/5'
                            }`}
                          >
                            <div className="space-y-1 max-w-xs sm:max-w-md">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-200">{stmt.date}</span>
                                <span className="text-amber-400 font-extrabold bg-amber-950/50 px-1 rounded">{stmt.refNo}</span>
                              </div>
                              <p className="text-slate-400 text-[10px] leading-relaxed line-clamp-1">{stmt.description}</p>
                            </div>

                            <div className="flex items-center gap-4">
                              {/* Withdrawal / Deposit value */}
                              <div className="text-right">
                                {stmt.deposit > 0 ? (
                                  <span className="text-emerald-400 font-bold">+₹{stmt.deposit.toLocaleString()} (Deposit)</span>
                                ) : (
                                  <span className="text-slate-300 font-bold">-₹{stmt.withdrawal.toLocaleString()} (Withdrawal)</span>
                                )}
                              </div>

                              {/* Action tag */}
                              {stmt.reconciled ? (
                                <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded text-[9px] font-bold flex items-center gap-0.5 uppercase tracking-wider">
                                  <Check className="w-3 h-3 font-bold" /> RECONCILED
                                </span>
                              ) : (
                                <div className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                                  isSelected ? 'border-indigo-400 bg-indigo-500/30' : 'border-white/20'
                                }`}>
                                  {isSelected && <span className="w-1.5 h-1.5 rounded-full bg-indigo-400" />}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

            </div>

            {/* Reconciliation Audit Summary Metrics Footer Panel */}
            <div className="p-5 bg-slate-900 border-t border-white/10 shrink-0 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div className="bg-black/35 p-3 rounded-lg border border-white/5">
                <span className="text-[9px] font-bold text-slate-400 uppercase font-mono block">Book Ledger Balance</span>
                <span className="text-sm font-black font-mono text-white">₹{ledgerBalance.toLocaleString()}</span>
              </div>
              <div className="bg-black/35 p-3 rounded-lg border border-white/5">
                <span className="text-[9px] font-bold text-slate-400 uppercase font-mono block">Plus: Unpresented Cheques</span>
                <span className="text-sm font-black font-mono text-indigo-400">+₹{unpresentedCheques.toLocaleString()}</span>
              </div>
              <div className="bg-black/35 p-3 rounded-lg border border-white/5">
                <span className="text-[9px] font-bold text-slate-400 uppercase font-mono block">Less: Uncleared Deposits</span>
                <span className="text-sm font-black font-mono text-rose-400">-₹{unclearedDeposits.toLocaleString()}</span>
              </div>
              <div className="bg-black/35 p-3 rounded-lg border border-white/5">
                <span className="text-[9px] font-bold text-slate-400 uppercase font-mono block">Adjusted Ledger Balance</span>
                <span className="text-sm font-black font-mono text-white">₹{adjustedBookBalance.toLocaleString()}</span>
              </div>
              <div className="p-3 rounded-lg border flex flex-col justify-between relative overflow-hidden bg-indigo-950/30 border-indigo-500/30">
                <span className="text-[9px] font-bold text-indigo-400 uppercase font-mono block">Audit Difference Log</span>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-base font-black font-mono ${netDifference === 0 ? 'text-emerald-400' : 'text-yellow-400'}`}>
                    ₹{netDifference.toLocaleString()}
                  </span>
                  {netDifference === 0 && (
                    <span className="px-1.5 py-0.2 bg-emerald-500/20 text-emerald-300 text-[8px] font-black uppercase rounded tracking-widest border border-emerald-500/20">
                      BALANCED
                    </span>
                  )}
                </div>
              </div>
            </div>

          </div>
        )}

        {/* TAB 3: AUDIT EXCEPTIONS REPORT */}
        {activeTab === 'exceptions' && (
          <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
            
            {/* Filter exceptions bar */}
            <div className="p-4 bg-slate-900 border-b border-white/10 flex items-center justify-between gap-4 shrink-0">
              <span className="text-xs font-bold text-white uppercase tracking-wider font-mono flex items-center gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400" />
                Isolated system exceptions & correction panel
              </span>

              <div className="flex bg-black p-0.5 border border-white/10 rounded text-xs font-mono">
                {(['all', 'mismatch', 'unbooked', 'timing'] as const).map(ef => (
                  <button 
                    key={ef}
                    onClick={() => setExceptionFilter(ef)}
                    className={`px-3 py-1 rounded text-[10px] font-bold capitalize transition-colors ${
                      exceptionFilter === ef ? 'bg-indigo-600 text-white' : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {ef === 'all' ? 'All Issues' : ef}
                  </button>
                ))}
              </div>
            </div>

            {/* List of active exceptions */}
            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {exceptions.length === 0 ? (
                <div className="py-12 text-center" title="All ledger booked balances align with the external bank statement reports">
                  <div className="w-12 h-12 bg-emerald-500/10 border border-emerald-500/20 rounded-full flex items-center justify-center mx-auto mb-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-400" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-300">Clean Audit — No Exceptions</h4>
                </div>
              ) : (
                <div className="space-y-3">
                  {exceptions.map(exc => (
                    <div 
                      key={exc.id}
                      className={`border p-4 rounded-xl flex flex-col sm:flex-row justify-between sm:items-center gap-4 transition-all ${
                        exc.type === 'mismatch' 
                          ? 'bg-rose-500/5 border-rose-500/20' 
                          : exc.type === 'unbooked' 
                            ? 'bg-yellow-500/5 border-yellow-500/20' 
                            : 'bg-slate-900/40 border-white/5'
                      }`}
                    >
                      <div className="space-y-1.5 max-w-2xl font-mono">
                        <div className="flex items-center gap-2">
                          <span className={`px-2 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                            exc.type === 'mismatch' 
                              ? 'bg-rose-500/20 text-rose-400' 
                              : exc.type === 'unbooked' 
                                ? 'bg-yellow-500/20 text-yellow-400 font-bold' 
                                : 'bg-slate-800 text-slate-400'
                          }`}>
                            {exc.title}
                          </span>
                          <span className="text-[11px] font-bold text-slate-300">Ref: {exc.refNo}</span>
                        </div>
                        <p className="text-xs text-slate-400 leading-relaxed font-sans">{exc.desc}</p>
                      </div>

                      {/* Action buttons to clear the exception instantly */}
                      <div className="shrink-0">
                        {exc.actionType === 'adjust_book' && (
                          <button 
                            onClick={() => handleFixAmountMismatch(exc.bookItem.id, exc.actionValue)}
                            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 shadow"
                          >
                            <Zap className="w-3.5 h-3.5 text-yellow-400 fill-yellow-400" />
                            Auto-Adjust Book Entry
                          </button>
                        )}
                        {exc.actionType === 'auto_book' && (
                          <button 
                            onClick={() => handleAutoBookUnposted(exc.bankItem)}
                            className="px-3.5 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-black uppercase tracking-wider rounded-lg transition-all flex items-center gap-1.5 shadow"
                          >
                            <PlusCircle className="w-3.5 h-3.5" />
                            Auto-Book Ledger
                          </button>
                        )}
                        {exc.actionType === 'none' && (
                          <span className="text-[10px] text-slate-500 uppercase tracking-widest font-mono flex items-center gap-1 bg-black/40 px-2.5 py-1 rounded">
                            <Clock className="w-3 h-3" /> Pending Clearing
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

          </div>
        )}

      </div>
    </div>
  );
}
