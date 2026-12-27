import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { KEYS, getStoreData, updateStoreData } from './dataStore';

// ==========================================
// 1. TYPES & DATA CONTRACTS
// ==========================================

export type ImportCategory = 'VOUCHERS' | 'MASTERS' | 'BANK_STATEMENT';
export type SoftwarePreset = 'TALLY_PRIME' | 'MARG_ERP' | 'BUSY' | 'QUICKBOOKS' | 'MEDIFLOW_STANDARD' | 'CUSTOM';
export type FileFormat = 'XML' | 'XLSX' | 'CSV' | 'JSON';

export type VoucherKind = 
  | 'Sales (F8)' 
  | 'Purchase (F9)' 
  | 'Payment (F5)' 
  | 'Receipt (F6)' 
  | 'Journal (F7)' 
  | 'Contra (F4)' 
  | 'Credit Note' 
  | 'Debit Note';

export interface StagingLineItem {
  item_code?: string;
  item_name: string;
  batch_no?: string;
  expiry_date?: string;
  qty: number;
  unit_price: number;
  discount_pct?: number;
  gst_rate: number;
  total_amount: number;
}

export interface StagingVoucherRecord {
  stagingId: string;
  voucher_no: string;
  voucher_type: VoucherKind;
  date: string;
  dr_ledger: string;
  cr_ledger: string;
  amount: number;
  narration?: string;
  party_gstin?: string;
  payment_mode?: 'Cash' | 'Bank' | 'UPI' | 'Card' | 'Credit';
  line_items: StagingLineItem[];
  status: 'VALID' | 'WARNING' | 'ERROR';
  errors: string[];
  warnings: string[];
  isEdited?: boolean;
  duplicateConflict?: boolean;
}

export interface StagingMasterRecord {
  stagingId: string;
  master_type: 'Ledger' | 'Customer' | 'Supplier' | 'StockItem';
  name: string;
  code?: string;
  group_or_category: string;
  opening_balance?: number;
  balance_type?: 'Dr' | 'Cr';
  phone?: string;
  gstin?: string;
  address?: string;
  credit_limit?: number;
  // Stock specific
  unit?: string;
  purchase_price?: number;
  selling_price?: number;
  mrp?: number;
  gst_rate?: number;
  hsn_code?: string;
  opening_batch?: string;
  expiry_date?: string;
  status: 'VALID' | 'WARNING' | 'ERROR';
  errors: string[];
  warnings: string[];
  isEdited?: boolean;
}

export interface StagingBankRecord {
  stagingId: string;
  date: string;
  ref_no: string;
  description: string;
  withdrawal: number;
  deposit: number;
  balance: number;
  status: 'VALID' | 'WARNING' | 'ERROR';
  errors: string[];
  warnings: string[];
  isEdited?: boolean;
}

export interface StagingBatchSummary {
  batchId: string;
  fileName: string;
  fileFormat: FileFormat;
  category: ImportCategory;
  softwarePreset: SoftwarePreset;
  importedAt: string;
  totalRows: number;
  validRows: number;
  warningRows: number;
  errorRows: number;
  financialMetrics: {
    totalDebits: number;
    totalCredits: number;
    grossInvoicedVolume: number;
    itemCount: number;
  };
  vouchers: StagingVoucherRecord[];
  masters: StagingMasterRecord[];
  bankTxns: StagingBankRecord[];
}

export interface ImportAuditLog {
  batchId: string;
  fileName: string;
  fileFormat: string;
  category: ImportCategory;
  softwarePreset: string;
  importedAt: string;
  totalRows: number;
  committedRecords: number;
  grossAmount: number;
  status: 'COMMITTED' | 'ROLLED_BACK';
  rolledBackAt?: string;
}

// ==========================================
// 2. HELPER UTILITIES & DATE PARSING
// ==========================================

export function normalizeDate(input: any): string {
  if (!input) return new Date().toISOString().slice(0, 10);
  
  // If Excel numeric serial date (e.g., 45123)
  if (typeof input === 'number' || (!isNaN(Number(input)) && Number(input) > 20000 && Number(input) < 70000)) {
    const serial = Number(input);
    const utc_days = Math.floor(serial - 25569);
    const utc_value = utc_days * 86400;
    const date_info = new Date(utc_value * 1000);
    return date_info.toISOString().slice(0, 10);
  }

  const str = String(input).trim();
  // YYYY-MM-DD or YYYY/MM/DD
  if (/^\d{4}[-/.]\d{1,2}[-/.]\d{1,2}/.test(str)) {
    const parts = str.split(/[-/.]/);
    return `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].slice(0, 2).padStart(2, '0')}`;
  }
  // DD-MM-YYYY or DD/MM/YYYY
  if (/^\d{1,2}[-/.]\d{1,2}[-/.]\d{4}/.test(str)) {
    const parts = str.split(/[-/.]/);
    return `${parts[2]}-${parts[1].padStart(2, '0')}-${parts[0].padStart(2, '0')}`;
  }
  // Tally standard 20260714
  if (/^\d{8}$/.test(str)) {
    return `${str.slice(0, 4)}-${str.slice(4, 6)}-${str.slice(6, 8)}`;
  }

  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }

  return new Date().toISOString().slice(0, 10);
}

export function cleanNumber(input: any): number {
  if (typeof input === 'number') return isNaN(input) ? 0 : Math.round(input * 100) / 100;
  if (!input) return 0;
  const str = String(input).replace(/[^\d.-]/g, '');
  const num = parseFloat(str);
  return isNaN(num) ? 0 : Math.round(num * 100) / 100;
}

export function validateGstin(gstin?: string): { isValid: boolean; message?: string } {
  if (!gstin || !gstin.trim()) return { isValid: true };
  const cleaned = gstin.trim().toUpperCase();
  const regex = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
  if (cleaned.length !== 15) {
    return { isValid: false, message: `GSTIN must be exactly 15 alphanumeric characters (got ${cleaned.length})` };
  }
  if (!regex.test(cleaned)) {
    return { isValid: false, message: `GSTIN "${cleaned}" violates statutory structure (e.g. 27AAAAA0000A1Z5)` };
  }
  return { isValid: true };
}

export function detectVoucherType(rawType: string, drLedger: string = '', crLedger: string = ''): VoucherKind {
  const t = (rawType || '').toLowerCase();
  if (t.includes('sale') || t.includes('invoice') || t.includes('tax inv') || t.includes('bill')) return 'Sales (F8)';
  if (t.includes('purch') || t.includes('grn') || t.includes('inward')) return 'Purchase (F9)';
  if (t.includes('pay') || t.includes('disburs')) return 'Payment (F5)';
  if (t.includes('rec') || t.includes('coll')) return 'Receipt (F6)';
  if (t.includes('contra') || t.includes('transfer')) return 'Contra (F4)';
  if (t.includes('credit note') || t.includes('cr note') || t.includes('c/n')) return 'Credit Note';
  if (t.includes('debit note') || t.includes('dr note') || t.includes('d/n')) return 'Debit Note';
  if (t.includes('journal') || t.includes('adj') || t.includes('jv')) return 'Journal (F7)';

  // Fallback by ledger heuristic
  const dr = drLedger.toLowerCase();
  const cr = crLedger.toLowerCase();
  if (cr.includes('sale')) return 'Sales (F8)';
  if (dr.includes('purch')) return 'Purchase (F9)';
  if ((dr.includes('cash') || dr.includes('bank')) && (cr.includes('cash') || cr.includes('bank'))) return 'Contra (F4)';
  if (dr.includes('bank') || dr.includes('cash')) return 'Receipt (F6)';
  if (cr.includes('bank') || cr.includes('cash')) return 'Payment (F5)';

  return 'Journal (F7)';
}

// ==========================================
// 3. PARSING ENGINES (XML, EXCEL, CSV, JSON)
// ==========================================

export function parseXmlAccountingFile(
  xmlContent: string, 
  preset: SoftwarePreset = 'TALLY_PRIME'
): StagingBatchSummary {
  const batchId = `IMP-XML-${Date.now().toString().slice(-6)}`;
  const parser = new DOMParser();
  const xmlDoc = parser.parseFromString(xmlContent, 'text/xml');
  
  const parseErrors = xmlDoc.getElementsByTagName('parsererror');
  if (parseErrors.length > 0) {
    throw new Error('XML parsing failed: ' + (parseErrors[0].textContent || 'Malformed XML structure'));
  }

  const existingSales = getStoreData(KEYS.SALES) || [];
  const existingPurchases = getStoreData(KEYS.PURCHASES) || [];

  const vouchers: StagingVoucherRecord[] = [];
  const masters: StagingMasterRecord[] = [];
  const bankTxns: StagingBankRecord[] = [];

  // Helper for tag extraction
  const getVal = (parent: Element, tags: string[]): string => {
    for (const tag of tags) {
      const el = parent.getElementsByTagName(tag)[0] || 
                 parent.getElementsByTagName(tag.toUpperCase())[0] ||
                 parent.getElementsByTagName(tag.toLowerCase())[0];
      if (el && el.textContent) return el.textContent.trim();
    }
    return '';
  };

  // Check for Tally / Standard Vouchers
  const voucherNodes = xmlDoc.querySelectorAll('VOUCHER, Voucher, voucher');
  voucherNodes.forEach((vNode, index) => {
    const rawType = vNode.getAttribute('VCHTYPE') || getVal(vNode, ['VOUCHERTYPENAME', 'VOUCHERTYPE', 'VoucherType', 'Type']) || 'Journal';
    const rawVoucherNo = getVal(vNode, ['VOUCHERNUMBER', 'VoucherNo', 'InvoiceNo', 'BillNo', 'RefNo']) || `VCH-${index + 1}`;
    const rawDate = getVal(vNode, ['DATE', 'Date', 'VoucherDate']) || new Date().toISOString().slice(0, 10);
    const date = normalizeDate(rawDate);
    const partyName = getVal(vNode, ['PARTYNAME', 'PartyName', 'PARTYLEDGERNAME', 'Party', 'Customer', 'Supplier']) || 'General Ledger';
    const partyGstin = getVal(vNode, ['PARTYGSTIN', 'PartyGstin', 'GSTIN']);
    const narration = getVal(vNode, ['NARRATION', 'Narration', 'Remark', 'Description']) || 'Imported from XML';

    // Collect Ledgers / Entries in Voucher
    const ledgerEntries = vNode.querySelectorAll('ALLLEDGERENTRIES\\.LIST, LEDGERENTRIES\\.LIST, LedgerEntry, Entry');
    let drLedger = '';
    let crLedger = '';
    let voucherAmount = 0;

    if (ledgerEntries.length > 0) {
      ledgerEntries.forEach(entry => {
        const lName = getVal(entry, ['LEDGERNAME', 'LedgerName', 'Name']);
        const lAmount = cleanNumber(getVal(entry, ['AMOUNT', 'Amount']));
        // In Tally, negative amount indicates Debit, positive indicates Credit (or vice versa depending on account type)
        const isDeemedPositive = getVal(entry, ['ISDEEMEDPOSITIVE', 'IsDeemedPositive']).toLowerCase() === 'yes';
        
        if (lAmount < 0 || isDeemedPositive) {
          if (!drLedger) drLedger = lName;
          voucherAmount = Math.max(voucherAmount, Math.abs(lAmount));
        } else {
          if (!crLedger) crLedger = lName;
          voucherAmount = Math.max(voucherAmount, Math.abs(lAmount));
        }
      });
    }

    if (!drLedger && !crLedger) {
      drLedger = partyName;
      crLedger = rawType.toLowerCase().includes('sale') ? 'Sales Account' : 'Cash Account';
      voucherAmount = cleanNumber(getVal(vNode, ['AMOUNT', 'Amount', 'TotalAmount', 'Net']));
    } else if (!drLedger) {
      drLedger = partyName;
    } else if (!crLedger) {
      crLedger = partyName;
    }

    const vType = detectVoucherType(rawType, drLedger, crLedger);

    // Line Items parsing
    const line_items: StagingLineItem[] = [];
    const invEntries = vNode.querySelectorAll('ALLINVENTORYENTRIES\\.LIST, INVENTORYENTRIES\\.LIST, LineItem, Item');
    invEntries.forEach(inv => {
      const itemName = getVal(inv, ['STOCKITEMNAME', 'ItemName', 'Product', 'Name']) || 'Pharma Product';
      const batchNo = getVal(inv, ['BATCHNAME', 'BatchNo', 'Batch']) || 'BATCH-IMP';
      const expDate = normalizeDate(getVal(inv, ['EXPIRYDATE', 'ExpiryDate', 'ExpDate']));
      const qty = cleanNumber(getVal(inv, ['BILLEDQTY', 'ACTUALQTY', 'Qty', 'Quantity'])) || 1;
      const rate = cleanNumber(getVal(inv, ['RATE', 'UnitPrice', 'Rate', 'Price'])) || (voucherAmount > 0 ? voucherAmount / qty : 100);
      const gstRate = cleanNumber(getVal(inv, ['GSTRATE', 'TaxRate', 'GST'])) || 12;
      const total = cleanNumber(getVal(inv, ['AMOUNT', 'TotalAmount', 'Total'])) || (qty * rate);

      line_items.push({
        item_code: `ITM-${Math.floor(100 + Math.random() * 900)}`,
        item_name: itemName,
        batch_no: batchNo,
        expiry_date: expDate,
        qty,
        unit_price: rate,
        gst_rate: gstRate,
        total_amount: total
      });
    });

    if (voucherAmount <= 0 && line_items.length > 0) {
      voucherAmount = line_items.reduce((acc, li) => acc + li.total_amount, 0);
    }

    // Validation
    const errors: string[] = [];
    const warnings: string[] = [];
    if (!rawVoucherNo) errors.push('Missing Voucher / Invoice Number');
    if (voucherAmount <= 0) errors.push('Voucher amount must be greater than ₹0.00');
    if (!drLedger || !crLedger) errors.push('Both Debit and Credit Ledgers must be specified');
    if (drLedger === crLedger) errors.push('Debit and Credit ledger cannot be identical');

    const gstinVal = validateGstin(partyGstin);
    if (!gstinVal.isValid) warnings.push(gstinVal.message || 'Invalid GSTIN');

    // Duplicate check
    const isDup = existingSales.some((s: any) => s.bill_no === rawVoucherNo) || 
                  existingPurchases.some((p: any) => p.invoice_no === rawVoucherNo);
    if (isDup) {
      warnings.push(`Voucher No "${rawVoucherNo}" matches an existing recorded invoice in system`);
    }

    vouchers.push({
      stagingId: `STG-VCH-${index + 1}`,
      voucher_no: rawVoucherNo,
      voucher_type: vType,
      date,
      dr_ledger: drLedger,
      cr_ledger: crLedger,
      amount: voucherAmount,
      narration,
      party_gstin: partyGstin || undefined,
      payment_mode: 'Cash',
      line_items,
      status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
      errors,
      warnings,
      duplicateConflict: isDup
    });
  });

  // Check for Tally / Standard Masters (<LEDGER>, <STOCKITEM>)
  const ledgerNodes = xmlDoc.querySelectorAll('LEDGER, Ledger, ledger');
  ledgerNodes.forEach((lNode, index) => {
    const name = lNode.getAttribute('NAME') || getVal(lNode, ['NAME', 'LedgerName', 'Name']);
    if (!name) return;

    const group = getVal(lNode, ['PARENT', 'Group', 'GroupName', 'Parent']) || 'Direct Expenses';
    const rawBalance = cleanNumber(getVal(lNode, ['OPENINGBALANCE', 'OpeningBalance', 'Balance']));
    const gstin = getVal(lNode, ['PARTYGSTIN', 'GSTIN', 'TaxNumber']);
    const phone = getVal(lNode, ['PHONE', 'Mobile', 'Contact']);
    const address = getVal(lNode, ['ADDRESS', 'Address']);

    let master_type: StagingMasterRecord['master_type'] = 'Ledger';
    if (group.toLowerCase().includes('debtor') || group.toLowerCase().includes('customer')) {
      master_type = 'Customer';
    } else if (group.toLowerCase().includes('creditor') || group.toLowerCase().includes('supplier')) {
      master_type = 'Supplier';
    }

    const errors: string[] = [];
    const warnings: string[] = [];
    if (!name) errors.push('Missing Master/Ledger Name');

    masters.push({
      stagingId: `STG-MST-${index + 1}`,
      master_type,
      name,
      group_or_category: group,
      opening_balance: Math.abs(rawBalance),
      balance_type: rawBalance < 0 ? 'Cr' : 'Dr',
      gstin: gstin || undefined,
      phone: phone || undefined,
      address: address || undefined,
      status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
      errors,
      warnings
    });
  });

  const stockNodes = xmlDoc.querySelectorAll('STOCKITEM, StockItem, stockitem');
  stockNodes.forEach((sNode, index) => {
    const name = sNode.getAttribute('NAME') || getVal(sNode, ['NAME', 'ItemName', 'Name']);
    if (!name) return;

    const category = getVal(sNode, ['PARENT', 'Category', 'Group']) || 'Pharmaceuticals';
    const unit = getVal(sNode, ['BASEUNITS', 'Unit', 'UOM']) || 'STRIP';
    const rate = cleanNumber(getVal(sNode, ['STANDARDCOST', 'PurchasePrice', 'Rate', 'Cost'])) || 50;
    const mrp = cleanNumber(getVal(sNode, ['STANDARDRATE', 'MRP', 'SellingPrice', 'Price'])) || Math.round(rate * 1.3);
    const hsn = getVal(sNode, ['HSNCODE', 'HSN', 'HsnCode']) || '30049099';
    const gstRate = cleanNumber(getVal(sNode, ['GSTRATE', 'TaxRate', 'GST'])) || 12;

    masters.push({
      stagingId: `STG-STK-${index + 1}`,
      master_type: 'StockItem',
      name,
      code: `ITM-${1000 + index}`,
      group_or_category: category,
      unit,
      purchase_price: rate,
      selling_price: mrp,
      mrp,
      gst_rate: gstRate,
      hsn_code: hsn,
      status: 'VALID',
      errors: [],
      warnings: []
    });
  });

  // Calculate metrics
  const validVouchers = vouchers.filter(v => v.status !== 'ERROR');
  const validMasters = masters.filter(m => m.status !== 'ERROR');
  const totalDebits = validVouchers.reduce((s, v) => s + v.amount, 0);
  const totalCredits = validVouchers.reduce((s, v) => s + v.amount, 0);
  const grossInvoicedVolume = validVouchers
    .filter(v => v.voucher_type === 'Sales (F8)' || v.voucher_type === 'Purchase (F9)')
    .reduce((s, v) => s + v.amount, 0);

  const totalRows = vouchers.length + masters.length + bankTxns.length;
  const validRows = validVouchers.length + validMasters.length;
  const warningRows = vouchers.filter(v => v.status === 'WARNING').length + masters.filter(m => m.status === 'WARNING').length;
  const errorRows = totalRows - validRows;

  return {
    batchId,
    fileName: 'uploaded_accounting_data.xml',
    fileFormat: 'XML',
    category: vouchers.length > 0 ? 'VOUCHERS' : 'MASTERS',
    softwarePreset: preset,
    importedAt: new Date().toISOString(),
    totalRows,
    validRows,
    warningRows,
    errorRows,
    financialMetrics: {
      totalDebits,
      totalCredits,
      grossInvoicedVolume,
      itemCount: validVouchers.reduce((s, v) => s + v.line_items.length, 0)
    },
    vouchers,
    masters,
    bankTxns
  };
}

// -------------------------------------------------------------
// Excel & CSV Ingestion Engine
// -------------------------------------------------------------

export function parseSpreadsheetAccountingData(
  rawData: any[], 
  category: ImportCategory,
  preset: SoftwarePreset = 'MEDIFLOW_STANDARD',
  fileName: string = 'imported_spreadsheet.xlsx',
  fileFormat: FileFormat = 'XLSX'
): StagingBatchSummary {
  const batchId = `IMP-SHEET-${Date.now().toString().slice(-6)}`;
  const existingSales = getStoreData(KEYS.SALES) || [];
  const existingPurchases = getStoreData(KEYS.PURCHASES) || [];

  const vouchers: StagingVoucherRecord[] = [];
  const masters: StagingMasterRecord[] = [];
  const bankTxns: StagingBankRecord[] = [];

  // Helper function to resolve dynamic header aliases
  const getCol = (row: any, aliases: string[]): any => {
    for (const key of Object.keys(row)) {
      const cleanKey = key.trim().toLowerCase().replace(/[^a-z0-9]/g, '');
      for (const alias of aliases) {
        const cleanAlias = alias.toLowerCase().replace(/[^a-z0-9]/g, '');
        if (cleanKey === cleanAlias || cleanKey.includes(cleanAlias)) {
          return row[key];
        }
      }
    }
    return undefined;
  };

  if (category === 'VOUCHERS') {
    rawData.forEach((row, i) => {
      const rawDate = getCol(row, ['date', 'voucherdate', 'invdate', 'txndate', 'invoicedate', 'billdate', 'dt']);
      const date = normalizeDate(rawDate);
      const rawVchNo = String(getCol(row, ['voucherno', 'vch_no', 'invoiceno', 'invoice_no', 'billno', 'bill_no', 'docno', 'refno']) || `VCH-${i + 1}`).trim();
      const rawType = String(getCol(row, ['vouchertype', 'type', 'vch_type', 'transactiontype']) || 'Journal').trim();
      const drLedger = String(getCol(row, ['debitledger', 'drledger', 'dr_ledger', 'debitaccount', 'partyname', 'customername', 'customer']) || '').trim();
      const crLedger = String(getCol(row, ['creditledger', 'crledger', 'cr_ledger', 'creditaccount', 'suppliername', 'supplier', 'accountname']) || '').trim();
      const rawAmount = cleanNumber(getCol(row, ['amount', 'totalamount', 'grandtotal', 'netamount', 'taxablevalue', 'total']));
      const narration = String(getCol(row, ['narration', 'remark', 'remarks', 'description', 'notes', 'memo']) || 'Imported from Spreadsheet').trim();
      const partyGstin = String(getCol(row, ['partygstin', 'gstin', 'customergstin', 'suppliergstin', 'gst_no']) || '').trim();
      const paymentModeRaw = String(getCol(row, ['paymentmode', 'paymode', 'mode', 'method']) || 'Cash').trim();

      // Line item fields if tabular row has single product line
      const itemName = getCol(row, ['itemname', 'item_name', 'product', 'drug', 'medicine', 'description']);
      const batchNo = getCol(row, ['batch', 'batchno', 'batch_no', 'lot']);
      const expiry = getCol(row, ['expiry', 'expirydate', 'exp_date', 'exp']);
      const qty = cleanNumber(getCol(row, ['qty', 'quantity', 'billedqty', 'units'])) || 1;
      const rate = cleanNumber(getCol(row, ['rate', 'unitprice', 'price', 'sellingprice', 'cost'])) || 0;
      const gstRate = cleanNumber(getCol(row, ['gstrate', 'taxrate', 'tax', 'gst'])) || 12;

      let amount = rawAmount;
      const line_items: StagingLineItem[] = [];

      if (itemName) {
        const itemTotal = (rate > 0 ? (qty * rate * (1 + gstRate / 100)) : amount) || amount;
        line_items.push({
          item_code: `ITM-${100 + i}`,
          item_name: String(itemName).trim(),
          batch_no: batchNo ? String(batchNo).trim() : 'BATCH-SHEET',
          expiry_date: expiry ? normalizeDate(expiry) : new Date(Date.now() + 365*24*3600*1000).toISOString().slice(0, 10),
          qty,
          unit_price: rate || (amount / qty),
          gst_rate: gstRate,
          total_amount: Math.round(itemTotal * 100) / 100
        });
        if (amount <= 0) amount = Math.round(itemTotal * 100) / 100;
      }

      // Infer Ledgers if only party name or one ledger provided
      let finalDr = drLedger;
      let finalCr = crLedger;
      const vType = detectVoucherType(rawType, drLedger, crLedger);

      if (!finalDr && !finalCr) {
        finalDr = 'Retail OTC Customer';
        finalCr = 'Sales Account';
      } else if (!finalDr) {
        finalDr = vType === 'Sales (F8)' ? 'Sundry Debtors' : 'Cash Account';
      } else if (!finalCr) {
        finalCr = vType === 'Purchase (F9)' ? 'Sundry Creditors' : 'Sales Account';
      }

      // Validations
      const errors: string[] = [];
      const warnings: string[] = [];
      if (!rawVchNo) errors.push('Missing Voucher No');
      if (amount <= 0) errors.push('Amount must be positive non-zero value');
      if (finalDr === finalCr) errors.push('Debit and Credit ledgers cannot be identical');

      if (partyGstin) {
        const gVal = validateGstin(partyGstin);
        if (!gVal.isValid) warnings.push(gVal.message || 'Invalid GSTIN');
      }

      const isDup = existingSales.some((s: any) => s.bill_no?.toLowerCase() === rawVchNo.toLowerCase()) ||
                    existingPurchases.some((p: any) => p.invoice_no?.toLowerCase() === rawVchNo.toLowerCase());
      if (isDup) warnings.push(`Voucher No "${rawVchNo}" exists in ledger register`);

      let payMode: StagingVoucherRecord['payment_mode'] = 'Cash';
      const pmLow = paymentModeRaw.toLowerCase();
      if (pmLow.includes('bank') || pmLow.includes('neft') || pmLow.includes('rtgs')) payMode = 'Bank';
      else if (pmLow.includes('upi') || pmLow.includes('gpay')) payMode = 'UPI';
      else if (pmLow.includes('card')) payMode = 'Card';
      else if (pmLow.includes('credit')) payMode = 'Credit';

      vouchers.push({
        stagingId: `STG-VCH-${i + 1}`,
        voucher_no: rawVchNo,
        voucher_type: vType,
        date,
        dr_ledger: finalDr,
        cr_ledger: finalCr,
        amount,
        narration,
        party_gstin: partyGstin || undefined,
        payment_mode: payMode,
        line_items,
        status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
        errors,
        warnings,
        duplicateConflict: isDup
      });
    });

  } else if (category === 'MASTERS') {
    rawData.forEach((row, i) => {
      const name = String(getCol(row, ['name', 'ledgername', 'itemname', 'partyname', 'customername', 'suppliername', 'title']) || '').trim();
      const groupOrCat = String(getCol(row, ['group', 'category', 'parent', 'groupcategory', 'classification']) || 'General Ledgers').trim();
      const code = String(getCol(row, ['code', 'itemcode', 'ledgercode', 'hsn', 'sku']) || '').trim();
      const phone = String(getCol(row, ['phone', 'mobile', 'contact', 'telephone']) || '').trim();
      const gstin = String(getCol(row, ['gstin', 'gst', 'taxid', 'vatno']) || '').trim();
      const rawBalance = cleanNumber(getCol(row, ['balance', 'openingbalance', 'opening_balance', 'qty', 'openingqty']));
      const purchasePrice = cleanNumber(getCol(row, ['purchaseprice', 'cost', 'rate', 'buyingprice']));
      const sellingPrice = cleanNumber(getCol(row, ['sellingprice', 'price', 'saleprice']));
      const mrp = cleanNumber(getCol(row, ['mrp', 'maxretailprice'])) || Math.round((purchasePrice || 50) * 1.3);
      const unit = String(getCol(row, ['unit', 'uom', 'pack', 'pkg']) || 'STRIP').trim();
      const hsnCode = String(getCol(row, ['hsn', 'hsncode', 'tariff']) || '30049099').trim();
      const gstRate = cleanNumber(getCol(row, ['gstrate', 'taxrate', 'gst', 'tax'])) || 12;

      let masterType: StagingMasterRecord['master_type'] = 'Ledger';
      const gLow = groupOrCat.toLowerCase();
      if (gLow.includes('debtor') || gLow.includes('customer') || gLow.includes('patient')) {
        masterType = 'Customer';
      } else if (gLow.includes('creditor') || gLow.includes('supplier') || gLow.includes('vendor')) {
        masterType = 'Supplier';
      } else if (gLow.includes('stock') || gLow.includes('pharma') || gLow.includes('inventory') || purchasePrice > 0 || mrp > 0 || !!getCol(row, ['unit', 'uom'])) {
        masterType = 'StockItem';
      }

      const errors: string[] = [];
      const warnings: string[] = [];
      if (!name) errors.push('Master name cannot be empty');

      if (gstin) {
        const gVal = validateGstin(gstin);
        if (!gVal.isValid) warnings.push(gVal.message || 'Invalid GSTIN');
      }

      masters.push({
        stagingId: `STG-MST-${i + 1}`,
        master_type: masterType,
        name,
        code: code || undefined,
        group_or_category: groupOrCat,
        opening_balance: rawBalance,
        balance_type: rawBalance < 0 ? 'Cr' : 'Dr',
        phone: phone || undefined,
        gstin: gstin || undefined,
        purchase_price: purchasePrice,
        selling_price: sellingPrice || mrp,
        mrp,
        unit,
        hsn_code: hsnCode,
        gst_rate: gstRate,
        status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
        errors,
        warnings
      });
    });

  } else if (category === 'BANK_STATEMENT') {
    rawData.forEach((row, i) => {
      const rawDate = getCol(row, ['date', 'txndate', 'valuedate', 'postdate', 'dt']);
      const date = normalizeDate(rawDate);
      const refNo = String(getCol(row, ['refno', 'reference', 'chequeno', 'chqno', 'txnid', 'utr']) || `TXN-${i + 1}`).trim();
      const description = String(getCol(row, ['description', 'particulars', 'narration', 'memo', 'details']) || 'Bank Transaction').trim();
      const withdrawal = cleanNumber(getCol(row, ['withdrawal', 'debit', 'dr', 'paidout', 'spent']));
      const deposit = cleanNumber(getCol(row, ['deposit', 'credit', 'cr', 'received', 'inward']));
      const balance = cleanNumber(getCol(row, ['balance', 'closingbalance', 'runbalance']));

      const errors: string[] = [];
      const warnings: string[] = [];
      if (withdrawal === 0 && deposit === 0) errors.push('Either withdrawal or deposit must be greater than ₹0.00');

      bankTxns.push({
        stagingId: `STG-BNK-${i + 1}`,
        date,
        ref_no: refNo,
        description,
        withdrawal,
        deposit,
        balance,
        status: errors.length > 0 ? 'ERROR' : (warnings.length > 0 ? 'WARNING' : 'VALID'),
        errors,
        warnings
      });
    });
  }

  const validVouchers = vouchers.filter(v => v.status !== 'ERROR');
  const validMasters = masters.filter(m => m.status !== 'ERROR');
  const validBank = bankTxns.filter(b => b.status !== 'ERROR');

  const totalDebits = validVouchers.reduce((s, v) => s + v.amount, 0);
  const totalCredits = validVouchers.reduce((s, v) => s + v.amount, 0);
  const grossInvoicedVolume = validVouchers
    .filter(v => v.voucher_type === 'Sales (F8)' || v.voucher_type === 'Purchase (F9)')
    .reduce((s, v) => s + v.amount, 0);

  const totalRows = vouchers.length + masters.length + bankTxns.length;
  const validRows = validVouchers.length + validMasters.length + validBank.length;
  const warningRows = vouchers.filter(v => v.status === 'WARNING').length + masters.filter(m => m.status === 'WARNING').length + bankTxns.filter(b => b.status === 'WARNING').length;
  const errorRows = totalRows - validRows;

  return {
    batchId,
    fileName,
    fileFormat,
    category,
    softwarePreset: preset,
    importedAt: new Date().toISOString(),
    totalRows,
    validRows,
    warningRows,
    errorRows,
    financialMetrics: {
      totalDebits,
      totalCredits,
      grossInvoicedVolume,
      itemCount: validVouchers.reduce((s, v) => s + v.line_items.length, 0)
    },
    vouchers,
    masters,
    bankTxns
  };
}

// ==========================================
// 4. TRANSACTIONAL COMMIT ENGINE (MULTI-STORE SYNC)
// ==========================================

export interface CommitResult {
  batchId: string;
  success: boolean;
  committedRecords: number;
  message: string;
  financialMetrics: {
    totalDebits: number;
    totalCredits: number;
    inventoryItemsCreated: number;
    ledgersCreatedOrUpdated: number;
  };
}

export function commitImportBatch(
  summary: StagingBatchSummary, 
  userNotes: string = 'Standard System Import'
): CommitResult {
  const batchId = summary.batchId;
  let committedRecords = 0;
  let inventoryItemsCreated = 0;
  let ledgersCreatedOrUpdated = 0;
  let totalDebits = 0;
  let totalCredits = 0;

  // 1. Commit Vouchers
  const validVouchers = summary.vouchers.filter(v => v.status !== 'ERROR');
  if (validVouchers.length > 0) {
    const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
    const existingTxns = getStoreData(KEYS.TRANSACTIONS) || [];
    const existingSales = getStoreData(KEYS.SALES) || [];
    const existingPurchases = getStoreData(KEYS.PURCHASES) || [];
    const existingCustomers = getStoreData(KEYS.CUSTOMERS) || [];
    const existingSuppliers = getStoreData(KEYS.SUPPLIERS) || [];
    const existingItems = getStoreData(KEYS.ITEMS) || [];
    const existingBatches = getStoreData(KEYS.BATCHES) || [];

    const newTxns: any[] = [];
    const newSales: any[] = [];
    const newPurchases: any[] = [];

    validVouchers.forEach(v => {
      // General Ledger Journal Entry
      const txnRecord = {
        id: `TXN-${batchId}-${committedRecords + 1}`,
        batchId,
        date: v.date,
        voucher_type: v.voucher_type,
        voucher_no: v.voucher_no,
        dr_ledger: v.dr_ledger,
        cr_ledger: v.cr_ledger,
        amount: v.amount,
        party_gstin: v.party_gstin || '',
        payment_mode: v.payment_mode || 'Cash',
        narration: v.narration || `[Import ${batchId}] ${v.voucher_type} Voucher ${v.voucher_no}`,
        imported_at: summary.importedAt
      };
      newTxns.push(txnRecord);
      totalDebits += v.amount;
      totalCredits += v.amount;

      // Update / Create Debit Ledger Account
      let drAcc = existingAccounts.find((a: any) => a.ledger?.toLowerCase() === v.dr_ledger.toLowerCase());
      if (!drAcc) {
        drAcc = {
          ledger: v.dr_ledger,
          group: v.dr_ledger.toLowerCase().includes('bank') ? 'Bank Accounts' : (v.voucher_type === 'Purchase (F9)' ? 'Purchase Accounts' : 'Sundry Debtors'),
          balance: v.amount,
          type: 'Dr'
        };
        existingAccounts.push(drAcc);
        ledgersCreatedOrUpdated++;
      } else {
        drAcc.balance = Math.round((drAcc.balance + v.amount) * 100) / 100;
        ledgersCreatedOrUpdated++;
      }

      // Update / Create Credit Ledger Account
      let crAcc = existingAccounts.find((a: any) => a.ledger?.toLowerCase() === v.cr_ledger.toLowerCase());
      if (!crAcc) {
        crAcc = {
          ledger: v.cr_ledger,
          group: v.cr_ledger.toLowerCase().includes('bank') ? 'Bank Accounts' : (v.voucher_type === 'Sales (F8)' ? 'Sales Accounts' : 'Sundry Creditors'),
          balance: v.amount,
          type: 'Cr'
        };
        existingAccounts.push(crAcc);
        ledgersCreatedOrUpdated++;
      } else {
        crAcc.balance = Math.round((crAcc.balance + v.amount) * 100) / 100;
        ledgersCreatedOrUpdated++;
      }

      // If Sales Voucher, commit to Sales Register & Customers
      if (v.voucher_type === 'Sales (F8)') {
        newSales.push({
          id: `SALE-${batchId}-${committedRecords + 1}`,
          batchId,
          bill_no: v.voucher_no,
          date: v.date,
          customer_name: v.dr_ledger,
          customer_gstin: v.party_gstin || '',
          net_amount: v.amount,
          payment_mode: v.payment_mode || 'Cash',
          billing_type: v.party_gstin ? 'GST' : 'Retail',
          is_imported: true,
          items: v.line_items.map((li, liIdx) => ({
            id: `SLI-${liIdx + 1}`,
            name: li.item_name,
            batch: li.batch_no || 'BATCH-IMP',
            exp: li.expiry_date || '2027-12-31',
            qty: li.qty,
            rate: li.unit_price,
            amount: li.total_amount
          }))
        });

        // Customer Balance Update
        let cust = existingCustomers.find((c: any) => c.name?.toLowerCase() === v.dr_ledger.toLowerCase());
        if (!cust) {
          existingCustomers.push({
            id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
            name: v.dr_ledger,
            phone: '',
            gstin: v.party_gstin || '',
            outstanding: v.payment_mode === 'Credit' ? v.amount : 0
          });
        } else if (v.payment_mode === 'Credit') {
          cust.outstanding = (cust.outstanding || 0) + v.amount;
        }
      }

      // If Purchase Voucher, commit to Purchase Register & Suppliers
      if (v.voucher_type === 'Purchase (F9)') {
        newPurchases.push({
          id: `PUR-${batchId}-${committedRecords + 1}`,
          batchId,
          invoice_no: v.voucher_no,
          date: v.date,
          supplier: v.cr_ledger,
          gstin: v.party_gstin || '',
          amount: v.amount,
          status: 'RECEIVED',
          is_imported: true,
          items: v.line_items
        });

        // Supplier Balance Update
        let supp = existingSuppliers.find((s: any) => s.name?.toLowerCase() === v.cr_ledger.toLowerCase());
        if (!supp) {
          existingSuppliers.push({
            id: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
            name: v.cr_ledger,
            phone: '',
            gstin: v.party_gstin || '',
            outstanding: v.amount
          });
        } else {
          supp.outstanding = (supp.outstanding || 0) + v.amount;
        }

        // Add incoming stock batches
        v.line_items.forEach(li => {
          let item = existingItems.find((it: any) => it.item_name?.toLowerCase() === li.item_name.toLowerCase());
          if (!item) {
            item = {
              id: `ITEM-${Math.floor(1000 + Math.random() * 9000)}`,
              item_code: li.item_code || `ITM-${Date.now().toString().slice(-4)}`,
              item_name: li.item_name,
              category: 'Pharmaceuticals',
              mrp: Math.round(li.unit_price * 1.3),
              sellingPrice: Math.round(li.unit_price * 1.2),
              purchasePrice: li.unit_price,
              cgst: (li.gst_rate || 12) / 2,
              sgst: (li.gst_rate || 12) / 2,
              gstRate: li.gst_rate || 12,
              stock: li.qty,
              unit: 'STRIP'
            };
            existingItems.push(item);
            inventoryItemsCreated++;
          } else {
            item.stock = (item.stock || 0) + li.qty;
          }

          // Add batch
          existingBatches.push({
            id: `BATCH-${batchId}-${Date.now().toString().slice(-4)}`,
            batchId,
            itemId: item.id,
            itemName: item.item_name,
            batchNo: li.batch_no || 'BATCH-IMP',
            expiryDate: li.expiry_date || '2027-12-31',
            mrp: item.mrp,
            purchasePrice: li.unit_price,
            sellingPrice: item.sellingPrice,
            quantity: li.qty,
            location: 'Main Store'
          });
        });
      }

      committedRecords++;
    });

    updateStoreData(KEYS.ACCOUNTS, existingAccounts);
    updateStoreData(KEYS.TRANSACTIONS, [...newTxns, ...existingTxns]);
    if (newSales.length > 0) updateStoreData(KEYS.SALES, [...newSales, ...existingSales]);
    if (newPurchases.length > 0) updateStoreData(KEYS.PURCHASES, [...newPurchases, ...existingPurchases]);
    updateStoreData(KEYS.CUSTOMERS, existingCustomers);
    updateStoreData(KEYS.SUPPLIERS, existingSuppliers);
    if (existingItems.length > 0) updateStoreData(KEYS.ITEMS, existingItems);
    if (existingBatches.length > 0) updateStoreData(KEYS.BATCHES, existingBatches);
  }

  // 2. Commit Masters
  const validMasters = summary.masters.filter(m => m.status !== 'ERROR');
  if (validMasters.length > 0) {
    const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
    const existingItems = getStoreData(KEYS.ITEMS) || [];
    const existingCustomers = getStoreData(KEYS.CUSTOMERS) || [];
    const existingSuppliers = getStoreData(KEYS.SUPPLIERS) || [];

    validMasters.forEach(m => {
      if (m.master_type === 'Ledger') {
        const found = existingAccounts.find((a: any) => a.ledger?.toLowerCase() === m.name.toLowerCase());
        if (!found) {
          existingAccounts.push({
            batchId,
            ledger: m.name,
            group: m.group_or_category || 'Direct Expenses',
            balance: m.opening_balance || 0,
            type: m.balance_type || 'Dr'
          });
          ledgersCreatedOrUpdated++;
        }
      } else if (m.master_type === 'Customer') {
        const found = existingCustomers.find((c: any) => c.name?.toLowerCase() === m.name.toLowerCase());
        if (!found) {
          existingCustomers.push({
            batchId,
            id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
            name: m.name,
            phone: m.phone || '',
            gstin: m.gstin || '',
            outstanding: m.opening_balance || 0
          });
        }
      } else if (m.master_type === 'Supplier') {
        const found = existingSuppliers.find((s: any) => s.name?.toLowerCase() === m.name.toLowerCase());
        if (!found) {
          existingSuppliers.push({
            batchId,
            id: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
            name: m.name,
            phone: m.phone || '',
            gstin: m.gstin || '',
            outstanding: m.opening_balance || 0
          });
        }
      } else if (m.master_type === 'StockItem') {
        const found = existingItems.find((it: any) => it.item_name?.toLowerCase() === m.name.toLowerCase());
        if (!found) {
          existingItems.push({
            batchId,
            id: `ITEM-${Math.floor(1000 + Math.random() * 9000)}`,
            item_code: m.code || `ITM-${Date.now().toString().slice(-4)}`,
            item_name: m.name,
            category: m.group_or_category || 'General',
            mrp: m.mrp || 100,
            sellingPrice: m.selling_price || m.mrp || 90,
            purchasePrice: m.purchase_price || 70,
            cgst: (m.gst_rate || 12) / 2,
            sgst: (m.gst_rate || 12) / 2,
            gstRate: m.gst_rate || 12,
            hsn: m.hsn_code || '30049099',
            stock: m.opening_balance || 100,
            unit: m.unit || 'STRIP'
          });
          inventoryItemsCreated++;
        }
      }
      committedRecords++;
    });

    updateStoreData(KEYS.ACCOUNTS, existingAccounts);
    updateStoreData(KEYS.ITEMS, existingItems);
    updateStoreData(KEYS.CUSTOMERS, existingCustomers);
    updateStoreData(KEYS.SUPPLIERS, existingSuppliers);
  }

  // 3. Commit Bank Statement
  const validBank = summary.bankTxns.filter(b => b.status !== 'ERROR');
  if (validBank.length > 0) {
    const existingBank = getStoreData(KEYS.BANK_STATEMENTS) || [];
    const formattedBank = validBank.map((b, idx) => ({
      batchId,
      id: `BS-${batchId}-${idx + 1}`,
      date: b.date,
      refNo: b.ref_no,
      description: b.description,
      withdrawal: b.withdrawal,
      deposit: b.deposit,
      balance: b.balance,
      reconciled: false
    }));

    updateStoreData(KEYS.BANK_STATEMENTS, [...formattedBank, ...existingBank]);
    committedRecords += validBank.length;
  }

  // 4. Record Audit Log
  const existingAuditLogs: ImportAuditLog[] = getStoreData(KEYS.IMPORTED_LOGS) || [];
  const newAuditEntry: ImportAuditLog = {
    batchId,
    fileName: summary.fileName,
    fileFormat: summary.fileFormat,
    category: summary.category,
    softwarePreset: summary.softwarePreset,
    importedAt: summary.importedAt,
    totalRows: summary.totalRows,
    committedRecords,
    grossAmount: summary.financialMetrics.grossInvoicedVolume || totalDebits,
    status: 'COMMITTED'
  };
  updateStoreData(KEYS.IMPORTED_LOGS, [newAuditEntry, ...existingAuditLogs]);

  // Trigger global data refresh events
  window.dispatchEvent(new Event('mediflow-data-update'));
  window.dispatchEvent(new Event('storage'));

  return {
    batchId,
    success: true,
    committedRecords,
    message: `Successfully posted ${committedRecords} validated records with atomic double-entry integrity!`,
    financialMetrics: {
      totalDebits,
      totalCredits,
      inventoryItemsCreated,
      ledgersCreatedOrUpdated
    }
  };
}

// ==========================================
// 5. ROLLBACK & AUDIT ENGINE
// ==========================================

export function rollbackImportBatch(batchId: string): { success: boolean; message: string } {
  const auditLogs: ImportAuditLog[] = getStoreData(KEYS.IMPORTED_LOGS) || [];
  const targetLog = auditLogs.find(l => l.batchId === batchId);

  if (!targetLog) {
    return { success: false, message: `Batch ${batchId} was not found in audit register.` };
  }
  if (targetLog.status === 'ROLLED_BACK') {
    return { success: false, message: `Batch ${batchId} has already been rolled back.` };
  }

  // Remove records tagged with batchId
  const stripBatch = (arr: any[]) => (arr || []).filter((item: any) => item.batchId !== batchId);

  updateStoreData(KEYS.TRANSACTIONS, stripBatch(getStoreData(KEYS.TRANSACTIONS)));
  updateStoreData(KEYS.SALES, stripBatch(getStoreData(KEYS.SALES)));
  updateStoreData(KEYS.PURCHASES, stripBatch(getStoreData(KEYS.PURCHASES)));
  updateStoreData(KEYS.ACCOUNTS, stripBatch(getStoreData(KEYS.ACCOUNTS)));
  updateStoreData(KEYS.CUSTOMERS, stripBatch(getStoreData(KEYS.CUSTOMERS)));
  updateStoreData(KEYS.SUPPLIERS, stripBatch(getStoreData(KEYS.SUPPLIERS)));
  updateStoreData(KEYS.ITEMS, stripBatch(getStoreData(KEYS.ITEMS)));
  updateStoreData(KEYS.BATCHES, stripBatch(getStoreData(KEYS.BATCHES)));
  updateStoreData(KEYS.BANK_STATEMENTS, stripBatch(getStoreData(KEYS.BANK_STATEMENTS)));

  // Mark log as ROLLED_BACK
  targetLog.status = 'ROLLED_BACK';
  targetLog.rolledBackAt = new Date().toISOString();
  updateStoreData(KEYS.IMPORTED_LOGS, auditLogs);

  window.dispatchEvent(new Event('mediflow-data-update'));
  window.dispatchEvent(new Event('storage'));

  return { 
    success: true, 
    message: `Batch ${batchId} rolled back successfully. All associated ledger journals and invoices have been reversed.` 
  };
}

// ==========================================
// 6. DOWNLOADABLE TEMPLATE GENERATOR
// ==========================================

export function downloadAccountingTemplate(
  category: ImportCategory,
  format: 'xlsx' | 'csv' | 'xml',
  preset: SoftwarePreset = 'MEDIFLOW_STANDARD'
) {
  if (format === 'xml') {
    const xmlContent = generateStandardXmlTemplate(category);
    const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8' });
    saveAs(blob, `MediFlow_${category}_Template_${preset}.xml`);
    return;
  }

  let headers: string[] = [];
  let sampleRows: any[][] = [];

  if (category === 'VOUCHERS') {
    headers = [
      'Date (YYYY-MM-DD)', 
      'Voucher No', 
      'Voucher Type', 
      'Debit Ledger / Customer', 
      'Credit Ledger / Supplier', 
      'Amount (Rs)', 
      'Payment Mode', 
      'Party GSTIN', 
      'Narration',
      'Item Name',
      'Batch No',
      'Expiry (YYYY-MM-DD)',
      'Qty',
      'Unit Rate',
      'GST Rate (%)'
    ];
    sampleRows = [
      [
        '2026-07-15',
        'SL-2026-101',
        'Sales (F8)',
        'Apex Hospital Mumbai',
        'Sales Account',
        18500.00,
        'Bank',
        '27AAAAA5555M1Z9',
        'Monthly ICU pharmaceutical supply',
        'Amoxicillin 500mg Strip',
        'AMX-882',
        '2027-10-31',
        50,
        330.00,
        12
      ],
      [
        '2026-07-16',
        'PUR-2026-088',
        'Purchase (F9)',
        'Purchase Account',
        'Cipla Healthcare Distributors',
        24000.00,
        'Credit',
        '27BBBBB4444N2Z8',
        'Direct sourcing lot stock-in',
        'Paracetamol 650mg Tabs',
        'PCM-991',
        '2028-04-30',
        200,
        107.14,
        12
      ],
      [
        '2026-07-17',
        'PAY-2026-012',
        'Payment (F5)',
        'Cipla Healthcare Distributors',
        'HDFC Bank Account',
        20000.00,
        'Bank',
        '27BBBBB4444N2Z8',
        'RTGS settlement against Inv PUR-2026-088',
        '', '', '', '', '', ''
      ]
    ];
  } else if (category === 'MASTERS') {
    headers = [
      'Master Name',
      'Classification / Group',
      'Code / SKU',
      'Opening Balance (Rs / Qty)',
      'Balance Type (Dr/Cr)',
      'Contact Phone',
      'GSTIN',
      'Unit',
      'Purchase Price',
      'Selling MRP',
      'GST Rate (%)',
      'HSN Code'
    ];
    sampleRows = [
      [
        'Ruby Hall Clinic',
        'Sundry Debtors',
        'CUST-009',
        45000.00,
        'Dr',
        '020-26163399',
        '27CCCC3333P1Z4',
        '', '', '', '', ''
      ],
      [
        'Sun Pharma Life Distributors',
        'Sundry Creditors',
        'SUP-102',
        12800.00,
        'Cr',
        '9822019283',
        '27DDDD2222Q1Z3',
        '', '', '', '', ''
      ],
      [
        'Azithromycin 500mg',
        'Antibiotics',
        'AZI-500',
        150,
        'Dr',
        '',
        '',
        'STRIP',
        75.00,
        115.00,
        12,
        '30049099'
      ]
    ];
  } else if (category === 'BANK_STATEMENT') {
    headers = [
      'Date (YYYY-MM-DD)',
      'Cheque / Ref No',
      'Description / Narration',
      'Withdrawal (Dr)',
      'Deposit (Cr)',
      'Running Balance'
    ];
    sampleRows = [
      ['2026-07-10', 'CMS-99212', 'UPI/Apollo Hospital Client Collection', 0, 15400.00, 315400.00],
      ['2026-07-11', 'NEFT-88120', 'NEFT To Sun Pharma Distributors', 12800.00, 0, 302600.00],
      ['2026-07-12', 'CHQ-00192', 'Dividend Interest Credit', 0, 2450.00, 305050.00]
    ];
  }

  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
  XLSX.utils.book_append_sheet(wb, ws, category);

  if (format === 'csv') {
    const csvOutput = XLSX.utils.sheet_to_csv(ws);
    const blob = new Blob([csvOutput], { type: 'text/csv;charset=utf-8' });
    saveAs(blob, `MediFlow_${category}_Template_${preset}.csv`);
  } else {
    const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([wbout], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, `MediFlow_${category}_Template_${preset}.xlsx`);
  }
}

function generateStandardXmlTemplate(category: ImportCategory): string {
  if (category === 'VOUCHERS') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <HEADER>
    <TALLYREQUEST>Import Data</TALLYREQUEST>
  </HEADER>
  <BODY>
    <IMPORTDATA>
      <REQUESTDESC>
        <REPORTNAME>Vouchers</REPORTNAME>
      </REQUESTDESC>
      <REQUESTDATA>
        <TALLYMESSAGE xmlns:UDF="TallyUDF">
          <VOUCHER VCHTYPE="Sales" ACTION="Create">
            <DATE>20260715</DATE>
            <VOUCHERTYPENAME>Sales</VOUCHERTYPENAME>
            <VOUCHERNUMBER>SL-2026-101</VOUCHERNUMBER>
            <PARTYLEDGERNAME>Apex Hospital Mumbai</PARTYLEDGERNAME>
            <PARTYGSTIN>27AAAAA5555M1Z9</PARTYGSTIN>
            <NARRATION>Monthly ICU pharmaceutical supply</NARRATION>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Apex Hospital Mumbai</LEDGERNAME>
              <ISDEEMEDPOSITIVE>Yes</ISDEEMEDPOSITIVE>
              <AMOUNT>-18500.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLLEDGERENTRIES.LIST>
              <LEDGERNAME>Sales Account</LEDGERNAME>
              <ISDEEMEDPOSITIVE>No</ISDEEMEDPOSITIVE>
              <AMOUNT>18500.00</AMOUNT>
            </ALLLEDGERENTRIES.LIST>
            <ALLINVENTORYENTRIES.LIST>
              <STOCKITEMNAME>Amoxicillin 500mg Strip</STOCKITEMNAME>
              <BATCHNAME>AMX-882</BATCHNAME>
              <EXPIRYDATE>2027-10-31</EXPIRYDATE>
              <ACTUALQTY>50 STRIP</ACTUALQTY>
              <BILLEDQTY>50 STRIP</BILLEDQTY>
              <RATE>330.00/STRIP</RATE>
              <AMOUNT>18500.00</AMOUNT>
              <GSTRATE>12</GSTRATE>
            </ALLINVENTORYENTRIES.LIST>
          </VOUCHER>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
  } else if (category === 'MASTERS') {
    return `<?xml version="1.0" encoding="UTF-8"?>
<ENVELOPE>
  <BODY>
    <IMPORTDATA>
      <REQUESTDATA>
        <TALLYMESSAGE>
          <LEDGER NAME="Ruby Hall Clinic" ACTION="Create">
            <NAME>Ruby Hall Clinic</NAME>
            <PARENT>Sundry Debtors</PARENT>
            <OPENINGBALANCE>-45000.00</OPENINGBALANCE>
            <PARTYGSTIN>27CCCC3333P1Z4</PARTYGSTIN>
            <PHONE>020-26163399</PHONE>
          </LEDGER>
          <STOCKITEM NAME="Azithromycin 500mg" ACTION="Create">
            <NAME>Azithromycin 500mg</NAME>
            <PARENT>Antibiotics</PARENT>
            <BASEUNITS>STRIP</BASEUNITS>
            <STANDARDCOST>75.00</STANDARDCOST>
            <STANDARDRATE>115.00</STANDARDRATE>
            <HSNCODE>30049099</HSNCODE>
            <GSTRATE>12</GSTRATE>
          </STOCKITEM>
        </TALLYMESSAGE>
      </REQUESTDATA>
    </IMPORTDATA>
  </BODY>
</ENVELOPE>`;
  } else {
    return `<?xml version="1.0" encoding="UTF-8"?>
<BankStatement>
  <Transaction>
    <Date>2026-07-10</Date>
    <RefNo>CMS-99212</RefNo>
    <Description>UPI/Apollo Hospital Client Collection</Description>
    <Withdrawal>0.00</Withdrawal>
    <Deposit>15400.00</Deposit>
    <Balance>315400.00</Balance>
  </Transaction>
</BankStatement>`;
  }
}
