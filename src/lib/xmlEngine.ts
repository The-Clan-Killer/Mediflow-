import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { KEYS, getStoreData, updateStoreData } from './dataStore';

export type ImportCategory = 'Transactions' | 'Masters' | 'BankStatement';

export interface XmlTemplateOptions {
  category: ImportCategory;
  includeSampleData: boolean;
  subType?: 'Sales' | 'Purchase' | 'All' | 'Ledgers' | 'Items' | 'Customers' | 'Suppliers';
  includeGstFields?: boolean;
  includeLineItems?: boolean;
}

export interface ParsedVoucher {
  id: string;
  voucher_type: 'Sales' | 'Purchase' | 'Payment' | 'Receipt' | 'Journal' | 'Contra';
  voucher_no: string;
  date: string;
  party_name: string;
  party_gstin?: string;
  amount: number;
  payment_mode: string;
  narration?: string;
  line_items?: {
    item_code: string;
    item_name: string;
    batch_no?: string;
    qty: number;
    unit_price: number;
    gst_rate: number;
    total_amount: number;
  }[];
  isValid: boolean;
  errors: string[];
}

export interface ParsedMaster {
  type: 'Ledger' | 'Item' | 'Customer' | 'Supplier';
  name: string;
  code?: string;
  group?: string;
  balance?: number;
  price?: number;
  purchase_price?: number;
  mrp?: number;
  gstin?: string;
  phone?: string;
  cgst?: number;
  sgst?: number;
  isValid: boolean;
  errors: string[];
}

export interface ParsedBankTxn {
  id: string;
  date: string;
  ref_no: string;
  description: string;
  deposit: number;
  withdrawal: number;
  balance: number;
  isValid: boolean;
  errors: string[];
}

export interface ImportResult {
  category: ImportCategory;
  companyName?: string;
  financialYear?: string;
  gstin?: string;
  vouchers: ParsedVoucher[];
  masters: ParsedMaster[];
  bankTxns: ParsedBankTxn[];
  totalRecords: number;
  validRecords: number;
  invalidRecords: number;
  generalErrors: string[];
}

// ==========================================
// 1. XML & TEMPLATE GENERATION WORKFLOW
// ==========================================

export function generateXmlTemplate(options: XmlTemplateOptions): string {
  const { category, includeSampleData, subType = 'All', includeGstFields = true, includeLineItems = true } = options;

  if (category === 'Transactions') {
    if (includeSampleData) {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Custom Transaction Import Schema -->
<Transactions>
  <Voucher>
    <VoucherType>Sales</VoucherType>
    <VoucherNo>SL-2026-001</VoucherNo>
    <Date>2026-07-23</Date>
    <PartyName>Apollo Pharmacy Pvt Ltd</PartyName>
    ${includeGstFields ? '<PartyGstin>27AAAAA5555M1Z9</PartyGstin>' : ''}
    <Amount>15400.00</Amount>
    <PaymentMode>Cash</PaymentMode>
    <Narration>Retail &amp; OTC Counter Pharmaceutical Sale</Narration>
    ${includeLineItems ? `<LineItems>
      <LineItem>
        <ItemCode>ITM-001</ItemCode>
        <ItemName>Paracetamol 650mg</ItemName>
        <BatchNo>BAT-2026A</BatchNo>
        <Qty>100</Qty>
        <UnitPrice>12.00</UnitPrice>
        <GstRate>12.0</GstRate>
        <TotalAmount>1200.00</TotalAmount>
      </LineItem>
    </LineItems>` : ''}
  </Voucher>
  <Voucher>
    <VoucherType>Purchase</VoucherType>
    <VoucherNo>PR-2026-104</VoucherNo>
    <Date>2026-07-22</Date>
    <PartyName>Medico Suppliers</PartyName>
    ${includeGstFields ? '<PartyGstin>27BBBBB6666K2Z8</PartyGstin>' : ''}
    <Amount>45000.00</Amount>
    <PaymentMode>Credit</PaymentMode>
    <Narration>Bulk purchase order for antibiotics and cold medicine</Narration>
    ${includeLineItems ? `<LineItems>
      <LineItem>
        <ItemCode>ITM-002</ItemCode>
        <ItemName>Amoxicillin 500mg</ItemName>
        <BatchNo>BAT-3091B</BatchNo>
        <Qty>500</Qty>
        <UnitPrice>33.00</UnitPrice>
        <GstRate>12.0</GstRate>
        <TotalAmount>16500.00</TotalAmount>
      </LineItem>
    </LineItems>` : ''}
  </Voucher>
  <Voucher>
    <VoucherType>Payment</VoucherType>
    <VoucherNo>PAY-2026-012</VoucherNo>
    <Date>2026-07-20</Date>
    <PartyName>Medico Suppliers</PartyName>
    <Amount>25000.00</Amount>
    <PaymentMode>Bank</PaymentMode>
    <Narration>Supplier payment clearance via HDFC NEFT</Narration>
  </Voucher>
  <Voucher>
    <VoucherType>Receipt</VoucherType>
    <VoucherNo>REC-2026-008</VoucherNo>
    <Date>2026-07-19</Date>
    <PartyName>Apollo Pharmacy Pvt Ltd</PartyName>
    <Amount>15000.00</Amount>
    <PaymentMode>UPI</PaymentMode>
    <Narration>Outstanding customer credit collection</Narration>
  </Voucher>
</Transactions>`;
    } else {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Blank Transaction Import Template -->
<Transactions>
  <Voucher>
    <VoucherType>Sales</VoucherType> <!-- Sales, Purchase, Payment, Receipt, Journal, Contra -->
    <VoucherNo>REQUIRED_VOUCHER_NO</VoucherNo>
    <Date>YYYY-MM-DD</Date>
    <PartyName>NAME_OF_PARTY_OR_LEDGER</PartyName>
    ${includeGstFields ? '<PartyGstin>27AAAAA0000A1Z0</PartyGstin>' : ''}
    <Amount>0.00</Amount>
    <PaymentMode>Cash</PaymentMode> <!-- Cash, Bank, UPI, Credit -->
    <Narration>Optional transaction description or bill notes</Narration>
    ${includeLineItems ? `<LineItems>
      <LineItem>
        <ItemCode>ITEM_CODE</ItemCode>
        <ItemName>ITEM_NAME</ItemName>
        <BatchNo>BATCH_NO</BatchNo>
        <Qty>1</Qty>
        <UnitPrice>0.00</UnitPrice>
        <GstRate>12.0</GstRate>
        <TotalAmount>0.00</TotalAmount>
      </LineItem>
    </LineItems>` : ''}
  </Voucher>
</Transactions>`;
    }
  }

  if (category === 'Masters') {
    if (includeSampleData) {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Masters Import Schema -->
<Masters>
  <Ledgers>
    <Ledger>
      <Name>Consultation Revenue</Name>
      <Group>Direct Income</Group>
      <OpeningBalance>0.00</OpeningBalance>
      <Type>Cr</Type>
      <Phone>9876543210</Phone>
      <Gstin>27ABCDE1234F1Z5</Gstin>
    </Ledger>
    <Ledger>
      <Name>Store Electricity Expenses</Name>
      <Group>Indirect Expenses</Group>
      <OpeningBalance>0.00</OpeningBalance>
      <Type>Dr</Type>
    </Ledger>
  </Ledgers>
  <Items>
    <Item>
      <ItemCode>ITM-101</ItemCode>
      <ItemName>Azithromycin 500mg</ItemName>
      <Category>Antibiotics</Category>
      <Manufacturer>Cipla Pharma</Manufacturer>
      <PackSize>5 Tabs</PackSize>
      <MRP>120.00</MRP>
      <PurchasePrice>75.00</PurchasePrice>
      <CGST>6.0</CGST>
      <SGST>6.0</SGST>
      <Shelf>Rack B-4</Shelf>
    </Item>
  </Items>
  <Customers>
    <Customer>
      <Name>City Care Clinic &amp; Hospital</Name>
      <Phone>9822001122</Phone>
      <Gstin>27AAAAA1111A1Z1</Gstin>
      <CreditDays>30</CreditDays>
      <Outstanding>12000.00</Outstanding>
    </Customer>
  </Customers>
  <Suppliers>
    <Supplier>
      <Name>Sun Pharma Direct Distributors</Name>
      <Phone>9855667788</Phone>
      <Gstin>27CCCCC7777J3Z7</Gstin>
      <CreditDays>15</CreditDays>
      <Outstanding>0.00</Outstanding>
    </Supplier>
  </Suppliers>
</Masters>`;
    } else {
      return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Blank Masters Import Template -->
<Masters>
  <Ledgers>
    <Ledger>
      <Name>LEDGER_NAME</Name>
      <Group>Cash-in-hand</Group> <!-- Cash-in-hand, Bank Accounts, Sundry Debtors, Sundry Creditors, Direct Expenses, Indirect Expenses, Direct Income, Indirect Income -->
      <OpeningBalance>0.00</OpeningBalance>
      <Type>Dr</Type> <!-- Dr or Cr -->
      <Phone></Phone>
      <Gstin></Gstin>
    </Ledger>
  </Ledgers>
  <Items>
    <Item>
      <ItemCode>ITEM_CODE</ItemCode>
      <ItemName>DRUG_OR_PRODUCT_NAME</ItemName>
      <Category>General</Category>
      <Manufacturer>MANUFACTURER_NAME</Manufacturer>
      <PackSize>10 Tabs</PackSize>
      <MRP>0.00</MRP>
      <PurchasePrice>0.00</PurchasePrice>
      <CGST>6.0</CGST>
      <SGST>6.0</SGST>
      <Shelf>Shelf A-1</Shelf>
    </Item>
  </Items>
</Masters>`;
    }
  }

  // BankStatement
  if (includeSampleData) {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Bank Statement Import Schema -->
<BankStatement>
  <BankName>HDFC Bank</BankName>
  <AccountNo>50200012345678</AccountNo>
  <Transactions>
    <BankTxn>
      <Date>2026-07-22</Date>
      <RefNo>TXN-9021</RefNo>
      <Description>CMS Collection - Rahul Sharma Billing</Description>
      <Deposit>12400.00</Deposit>
      <Withdrawal>0.00</Withdrawal>
      <Balance>512400.00</Balance>
    </BankTxn>
    <BankTxn>
      <Date>2026-07-21</Date>
      <RefNo>CHQ-0012</RefNo>
      <Description>Clearing Cheque - Medico Suppliers Settlement</Description>
      <Deposit>0.00</Deposit>
      <Withdrawal>45000.00</Withdrawal>
      <Balance>467400.00</Balance>
    </BankTxn>
  </Transactions>
</BankStatement>`;
  } else {
    return `<?xml version="1.0" encoding="UTF-8"?>
<!-- PharmaSmart ERP Blank Bank Statement Import Template -->
<BankStatement>
  <BankName>HDFC Bank</BankName>
  <AccountNo>ACCOUNT_NO</AccountNo>
  <Transactions>
    <BankTxn>
      <Date>YYYY-MM-DD</Date>
      <RefNo>REFERENCE_NO</RefNo>
      <Description>TRANSACTION_DESCRIPTION</Description>
      <Deposit>0.00</Deposit>
      <Withdrawal>0.00</Withdrawal>
      <Balance>0.00</Balance>
    </BankTxn>
  </Transactions>
</BankStatement>`;
  }
}

export function exportTemplateFile(options: XmlTemplateOptions, format: 'xml' | 'csv' | 'xlsx') {
  const fileName = `PharmaSmart_${options.category}_Template.${format}`;

  if (format === 'xml') {
    const xmlContent = generateXmlTemplate(options);
    const blob = new Blob([xmlContent], { type: 'application/xml;charset=utf-8;' });
    saveAs(blob, fileName);
    return;
  }

  // CSV or XLSX export logic
  let headers: string[] = [];
  let sampleRows: any[] = [];

  if (options.category === 'Transactions') {
    headers = ['VoucherType', 'VoucherNo', 'Date', 'PartyName', 'PartyGstin', 'Amount', 'PaymentMode', 'Narration', 'ItemCode', 'ItemName', 'Qty', 'UnitPrice', 'GstRate'];
    if (options.includeSampleData) {
      sampleRows = [
        ['Sales', 'SL-2026-001', '2026-07-23', 'Apollo Pharmacy Pvt Ltd', '27AAAAA5555M1Z9', 15400, 'Cash', 'OTC Counter Sale', 'ITM-001', 'Paracetamol 650mg', 100, 12.0, 12.0],
        ['Purchase', 'PR-2026-104', '2026-07-22', 'Medico Suppliers', '27BBBBB6666K2Z8', 45000, 'Credit', 'Bulk stock invoice', 'ITM-002', 'Amoxicillin 500mg', 500, 33.0, 12.0],
        ['Payment', 'PAY-2026-012', '2026-07-20', 'Medico Suppliers', '', 25000, 'Bank', 'Supplier payment via NEFT', '', '', '', '', ''],
        ['Receipt', 'REC-2026-008', '2026-07-19', 'Apollo Pharmacy Pvt Ltd', '', 15000, 'UPI', 'Collection received via UPI', '', '', '', '', '']
      ];
    } else {
      sampleRows = [
        ['Sales', 'SL-001', '2026-07-23', 'Party Name', '27AAAAA0000A1Z0', 0, 'Cash', 'Sample Narration', 'ITEM-01', 'Item Name', 1, 0, 12.0]
      ];
    }
  } else if (options.category === 'Masters') {
    headers = ['MasterType', 'Name', 'Code', 'Group', 'OpeningBalance', 'Type', 'MRP', 'PurchasePrice', 'Gstin', 'Phone'];
    if (options.includeSampleData) {
      sampleRows = [
        ['Ledger', 'Consultation Revenue', '', 'Direct Income', 0, 'Cr', '', '', '27ABCDE1234F1Z5', '9876543210'],
        ['Item', 'Azithromycin 500mg', 'ITM-101', 'Antibiotics', 0, 'Dr', 120.0, 75.0, '', ''],
        ['Customer', 'City Care Clinic', 'CUST-001', 'Sundry Debtors', 12000.0, 'Dr', '', '', '27AAAAA1111A1Z1', '9822001122'],
        ['Supplier', 'Sun Pharma Direct', 'SUP-001', 'Sundry Creditors', 0, 'Cr', '', '', '27CCCCC7777J3Z7', '9855667788']
      ];
    } else {
      sampleRows = [
        ['Ledger', 'Ledger Name', 'LDG-001', 'Cash-in-hand', 0, 'Dr', 0, 0, '', '']
      ];
    }
  } else {
    // BankStatement
    headers = ['Date', 'RefNo', 'Description', 'Deposit', 'Withdrawal', 'Balance'];
    if (options.includeSampleData) {
      sampleRows = [
        ['2026-07-22', 'TXN-9021', 'CMS Collection - Rahul Sharma Billing', 12400.0, 0, 512400.0],
        ['2026-07-21', 'CHQ-0012', 'Clearing Cheque - Medico Suppliers', 0, 45000.0, 467400.0]
      ];
    } else {
      sampleRows = [
        ['2026-07-23', 'REF-001', 'Transaction Description', 0, 0, 0]
      ];
    }
  }

  if (format === 'csv') {
    const csvLines = [
      headers.join(','),
      ...sampleRows.map(row => row.map((cell: any) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(','))
    ].join('\n');
    const blob = new Blob([csvLines], { type: 'text/csv;charset=utf-8;' });
    saveAs(blob, fileName);
  } else {
    const ws = XLSX.utils.aoa_to_sheet([headers, ...sampleRows]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, options.category);
    const excelBuffer = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    saveAs(blob, fileName);
  }
}

// ==========================================
// 2. PARSING & VALIDATION ENGINE
// ==========================================

function getTagVal(node: Element, possibleTags: string[]): string {
  if (!node) return '';
  const lowerTags = possibleTags.map(t => t.toLowerCase());

  // 1. Check attributes
  if (node.attributes) {
    for (const attr of Array.from(node.attributes)) {
      if (lowerTags.includes(attr.name.toLowerCase()) && attr.value.trim()) {
        return attr.value.trim();
      }
    }
  }

  // 2. Check direct children
  for (const child of Array.from(node.children || [])) {
    if (lowerTags.includes(child.tagName.toLowerCase())) {
      const txt = child.textContent?.trim();
      if (txt) return txt;
    }
  }

  // 3. Check any descendant elements
  const allDescendants = Array.from(node.getElementsByTagName('*'));
  for (const el of allDescendants) {
    if (lowerTags.includes(el.tagName.toLowerCase())) {
      const txt = el.textContent?.trim();
      if (txt) return txt;
    }
  }

  return '';
}

function getMatchingElements(xmlDoc: Document, tagAliases: string[]): Element[] {
  const lowerAliases = tagAliases.map(a => a.toLowerCase());
  const allElements = Array.from(xmlDoc.getElementsByTagName('*'));
  const matched: Element[] = [];

  for (const el of allElements) {
    if (lowerAliases.includes(el.tagName.toLowerCase())) {
      // Check if it's a wrapper node that contains child elements with same or other record tags
      let isWrapper = false;
      const children = Array.from(el.children);
      for (const child of children) {
        if (lowerAliases.includes(child.tagName.toLowerCase())) {
          isWrapper = true;
          break;
        }
      }
      if (!isWrapper) {
        matched.push(el);
      }
    }
  }

  return matched;
}

export function parseXmlData(xmlText: string): ImportResult {
  const result: ImportResult = {
    category: 'Transactions',
    vouchers: [],
    masters: [],
    bankTxns: [],
    totalRecords: 0,
    validRecords: 0,
    invalidRecords: 0,
    generalErrors: []
  };

  if (!xmlText || !xmlText.trim()) {
    result.generalErrors.push('XML content is empty.');
    return result;
  }

  try {
    const parser = new DOMParser();
    let xmlDoc = parser.parseFromString(xmlText, 'text/xml');

    let parseError = xmlDoc.getElementsByTagName('parsererror')[0];
    if (parseError) {
      // Try cleaning unescaped ampersands or common XML formatting issues
      const cleaned = xmlText.replace(/&(?!(amp|lt|gt|quot|apos);)/g, '&amp;');
      xmlDoc = parser.parseFromString(cleaned, 'text/xml');
      parseError = xmlDoc.getElementsByTagName('parsererror')[0];
    }

    if (parseError) {
      result.generalErrors.push(`XML Syntax Error: ${parseError.textContent || 'Invalid XML formatting.'}`);
      return result;
    }

    // 1. Company Metadata Parsing
    const companyNodes = getMatchingElements(xmlDoc, ['companyinformation', 'company', 'companyinfo', 'storeinfo', 'header', 'mediflowbackup', 'pharma']);
    if (companyNodes.length > 0) {
      const cNode = companyNodes[0];
      result.companyName = getTagVal(cNode, ['companyname', 'company_name', 'name', 'storename']);
      result.financialYear = getTagVal(cNode, ['financialyear', 'financial_year', 'fy', 'year']);
      result.gstin = getTagVal(cNode, ['gstin', 'partygstin', 'gst_number']);
    }

    if (!result.companyName) {
      result.companyName = getTagVal(xmlDoc.documentElement, ['companyname', 'company_name', 'name']);
    }

    // 2. Vouchers / Transactions
    const voucherAliases = ['voucher', 'sale', 'sales', 'purchase', 'purchases', 'payment', 'payments', 'receipt', 'receipts', 'journal', 'journals', 'contra', 'contras', 'invoice', 'invoices', 'bill', 'bills', 'transaction'];
    const voucherElements = getMatchingElements(xmlDoc, voucherAliases);

    voucherElements.forEach((node, i) => {
      const errors: string[] = [];

      // Type
      const rawType = getTagVal(node, ['vouchertype', 'voucher_type', 'type', 'voucherkind']) || node.tagName;
      let voucher_type: ParsedVoucher['voucher_type'] = 'Sales';
      const vtLower = rawType.toLowerCase();
      if (vtLower.includes('purchase')) voucher_type = 'Purchase';
      else if (vtLower.includes('pay')) voucher_type = 'Payment';
      else if (vtLower.includes('rec')) voucher_type = 'Receipt';
      else if (vtLower.includes('jour')) voucher_type = 'Journal';
      else if (vtLower.includes('contra')) voucher_type = 'Contra';
      else voucher_type = 'Sales';

      // Voucher No
      let voucher_no = getTagVal(node, ['voucherno', 'voucher_no', 'invoiceno', 'invoice_no', 'billno', 'bill_no', 'refno', 'ref_no', 'id', 'no', 'number']);
      if (!voucher_no) {
        voucher_no = `${voucher_type.substring(0, 2).toUpperCase()}-2025-${(i + 1).toString().padStart(3, '0')}`;
      }

      // Date
      let date = getTagVal(node, ['date', 'voucherdate', 'billdate', 'txndate', 'createdat']);
      if (!date || !date.match(/^\d{4}-\d{2}-\d{2}/)) {
        date = new Date().toISOString().slice(0, 10);
      } else {
        date = date.slice(0, 10);
      }

      // Party Name & GSTIN
      let party_name = getTagVal(node, ['partyname', 'party_name', 'customername', 'customer_name', 'suppliername', 'supplier_name', 'party', 'customer', 'supplier', 'ledgername']);
      if (!party_name) {
        party_name = voucher_type === 'Sales' ? 'Retail OTC Customer' : (voucher_type === 'Purchase' ? 'Pharma Supplier' : 'General Ledger');
      }

      const party_gstin = getTagVal(node, ['partygstin', 'party_gstin', 'gstin', 'customergstin', 'suppliergstin']);

      // Amount
      let amount = parseFloat(getTagVal(node, ['amount', 'totalamount', 'total_amount', 'grandtotal', 'netamount']) || '0');

      // Payment Mode
      let payment_mode = getTagVal(node, ['paymentmode', 'payment_mode', 'mode', 'paymode']) || 'Cash';
      if (payment_mode.toLowerCase().includes('upi')) payment_mode = 'UPI';
      else if (payment_mode.toLowerCase().includes('bank') || payment_mode.toLowerCase().includes('neft') || payment_mode.toLowerCase().includes('rtgs')) payment_mode = 'Bank';
      else if (payment_mode.toLowerCase().includes('card')) payment_mode = 'Card';
      else payment_mode = 'Cash';

      const narration = getTagVal(node, ['narration', 'remark', 'remarks', 'description', 'note']);

      // Line Items
      const line_items: ParsedVoucher['line_items'] = [];
      const itemAliases = ['lineitem', 'inventoryentry', 'inventoryentries', 'item', 'product', 'allinventoryentries.list'];
      const itemNodes = node.getElementsByTagName('*');

      for (let j = 0; j < itemNodes.length; j++) {
        const itemNode = itemNodes[j];
        if (itemAliases.includes(itemNode.tagName.toLowerCase())) {
          const item_code = getTagVal(itemNode, ['itemcode', 'item_code', 'code']) || `ITM-${j + 1}`;
          const item_name = getTagVal(itemNode, ['itemname', 'item_name', 'name', 'productname']) || 'Pharma Product';
          const batch_no = getTagVal(itemNode, ['batchno', 'batch_no', 'batch']);
          const qty = parseFloat(getTagVal(itemNode, ['qty', 'quantity', 'billedqty', 'actualqty']) || '1') || 1;
          const unit_price = parseFloat(getTagVal(itemNode, ['unitprice', 'unit_price', 'price', 'rate']) || '0') || 0;
          const gst_rate = parseFloat(getTagVal(itemNode, ['gstrate', 'gst_rate', 'taxrate']) || '12') || 12;
          let total_amount = parseFloat(getTagVal(itemNode, ['totalamount', 'total_amount', 'amount']) || '0');
          if (total_amount === 0 && unit_price > 0) {
            total_amount = Math.round(qty * unit_price * (1 + gst_rate / 100));
          }

          line_items.push({
            item_code,
            item_name,
            batch_no,
            qty,
            unit_price,
            gst_rate,
            total_amount
          });
        }
      }

      if (amount === 0 && line_items.length > 0) {
        amount = line_items.reduce((sum, li) => sum + (li.total_amount || (li.qty * li.unit_price)), 0);
      }

      result.vouchers.push({
        id: `XML-VCH-${Date.now()}-${i}`,
        voucher_type,
        voucher_no,
        date,
        party_name,
        party_gstin,
        amount,
        payment_mode,
        narration,
        line_items,
        isValid: errors.length === 0,
        errors
      });
    });

    // 3. Masters Parsing
    // Ledgers
    const ledgerElements = getMatchingElements(xmlDoc, ['ledger', 'account', 'ledgerentry']);
    ledgerElements.forEach((node) => {
      const name = getTagVal(node, ['name', 'ledgername', 'accountname', 'ledger']);
      if (name) {
        result.masters.push({
          type: 'Ledger',
          name,
          group: getTagVal(node, ['group', 'parent', 'category', 'type']) || 'Direct Expenses',
          balance: parseFloat(getTagVal(node, ['openingbalance', 'balance', 'outstanding']) || '0') || 0,
          phone: getTagVal(node, ['phone', 'mobile']),
          gstin: getTagVal(node, ['gstin', 'partygstin']),
          isValid: true,
          errors: []
        });
      }
    });

    // Items
    const itemElements = getMatchingElements(xmlDoc, ['item', 'product', 'medicine', 'inventoryitem', 'stockitem']);
    itemElements.forEach((node, i) => {
      const name = getTagVal(node, ['itemname', 'productname', 'name', 'item']);
      if (name) {
        const gstTotal = parseFloat(getTagVal(node, ['gstrate', 'gst_rate', 'taxrate']) || '12') || 12;
        result.masters.push({
          type: 'Item',
          name,
          code: getTagVal(node, ['itemcode', 'code', 'hsncode', 'id']) || `ITM-${i + 1}`,
          group: getTagVal(node, ['category', 'group', 'parent']) || 'Pharmaceuticals',
          mrp: parseFloat(getTagVal(node, ['mrp', 'sellingprice', 'price', 'rate']) || '0') || 0,
          purchase_price: parseFloat(getTagVal(node, ['purchaseprice', 'purchase_price', 'cost']) || '0') || 0,
          cgst: gstTotal / 2,
          sgst: gstTotal / 2,
          isValid: true,
          errors: []
        });
      }
    });

    // Customers
    const customerElements = getMatchingElements(xmlDoc, ['customer', 'debtor', 'client']);
    customerElements.forEach((node) => {
      const name = getTagVal(node, ['name', 'customername', 'partyname']);
      if (name) {
        result.masters.push({
          type: 'Customer',
          name,
          phone: getTagVal(node, ['phone', 'mobile']),
          gstin: getTagVal(node, ['gstin', 'partygstin']),
          balance: parseFloat(getTagVal(node, ['outstanding', 'balance']) || '0') || 0,
          isValid: true,
          errors: []
        });
      }
    });

    // Suppliers
    const supplierElements = getMatchingElements(xmlDoc, ['supplier', 'creditor', 'vendor']);
    supplierElements.forEach((node) => {
      const name = getTagVal(node, ['name', 'suppliername', 'partyname']);
      if (name) {
        result.masters.push({
          type: 'Supplier',
          name,
          phone: getTagVal(node, ['phone', 'mobile']),
          gstin: getTagVal(node, ['gstin', 'partygstin']),
          balance: parseFloat(getTagVal(node, ['outstanding', 'balance']) || '0') || 0,
          isValid: true,
          errors: []
        });
      }
    });

    // 4. Bank Statement Entries Parsing
    const bankElements = getMatchingElements(xmlDoc, ['banktxn', 'banktransaction', 'statemententry', 'bankstatemententry', 'bankentry']);
    bankElements.forEach((node, i) => {
      let date = getTagVal(node, ['date', 'txndate']);
      if (!date || !date.match(/^\d{4}-\d{2}-\d{2}/)) date = new Date().toISOString().slice(0, 10);
      else date = date.slice(0, 10);

      const ref_no = getTagVal(node, ['refno', 'ref_no', 'chqno', 'txnid', 'reference']) || `TXN-${Math.floor(1000 + Math.random() * 9000)}`;
      const description = getTagVal(node, ['description', 'narration', 'particulars', 'remark']) || 'Bank Transfer';
      const deposit = parseFloat(getTagVal(node, ['deposit', 'credit', 'cr', 'received']) || '0') || 0;
      const withdrawal = parseFloat(getTagVal(node, ['withdrawal', 'debit', 'dr', 'paid']) || '0') || 0;
      const balance = parseFloat(getTagVal(node, ['balance']) || '0') || 0;

      result.bankTxns.push({
        id: `BNK-XML-${Date.now()}-${i}`,
        date,
        ref_no,
        description,
        deposit,
        withdrawal,
        balance,
        isValid: deposit > 0 || withdrawal > 0,
        errors: deposit === 0 && withdrawal === 0 ? ['Amount is zero'] : []
      });
    });

    result.totalRecords = result.vouchers.length + result.masters.length + result.bankTxns.length;
    result.validRecords = result.vouchers.filter(v => v.isValid).length + 
                         result.masters.filter(m => m.isValid).length + 
                         result.bankTxns.filter(b => b.isValid).length;
    result.invalidRecords = result.totalRecords - result.validRecords;

    if (result.vouchers.length > 0) result.category = 'Transactions';
    else if (result.masters.length > 0) result.category = 'Masters';
    else if (result.bankTxns.length > 0) result.category = 'BankStatement';

    if (result.totalRecords === 0) {
      result.generalErrors.push('No recognizeable vouchers, masters, or bank statement entries were found in the XML file.');
    }

  } catch (err: any) {
    result.generalErrors.push(`Failed to parse XML: ${err.message || 'Unknown error'}`);
  }

  return result;
}

// ==========================================
// 3. DATASTORE COMMIT ENGINE
// ==========================================

export function commitImportData(importResult: ImportResult): { successCount: number; message: string } {
  let successCount = 0;

  // 1. Commit Vouchers
  const validVouchers = importResult.vouchers.filter(v => v.isValid);
  if (validVouchers.length > 0) {
    const existingTxns = getStoreData(KEYS.TRANSACTIONS) || [];
    const existingSales = getStoreData(KEYS.SALES) || [];
    const existingPurchases = getStoreData(KEYS.PURCHASES) || [];
    const existingItems = getStoreData(KEYS.ITEMS) || [];

    const newTxns: any[] = [];
    const newSales: any[] = [];
    const newPurchases: any[] = [];

    validVouchers.forEach(v => {
      const txnRecord = {
        id: v.id,
        voucherNo: v.voucher_no,
        date: v.date,
        type: v.voucher_type,
        drLedger: v.voucher_type === 'Payment' || v.voucher_type === 'Purchase' ? v.party_name : (v.payment_mode === 'Bank' || v.payment_mode === 'UPI' ? 'SBI Bank Account' : 'Cash Account'),
        crLedger: v.voucher_type === 'Receipt' || v.voucher_type === 'Sales' ? v.party_name : (v.payment_mode === 'Bank' || v.payment_mode === 'UPI' ? 'SBI Bank Account' : 'Cash Account'),
        amount: v.amount,
        narration: v.narration || `Imported ${v.voucher_type} Voucher ${v.voucher_no}`
      };
      newTxns.push(txnRecord);

      if (v.voucher_type === 'Sales') {
        newSales.push({
          id: v.id,
          bill_no: v.voucher_no,
          date: v.date,
          customer_name: v.party_name,
          customer_gstin: v.party_gstin || '',
          net_amount: v.amount,
          payment_mode: v.payment_mode || 'Cash',
          billing_type: v.party_gstin ? 'GST' : 'Retail',
          is_xml_imported: true,
          items: v.line_items || []
        });
      } else if (v.voucher_type === 'Purchase') {
        newPurchases.push({
          id: v.id,
          invoice_no: v.voucher_no,
          date: v.date,
          supplier: v.party_name,
          gstin: v.party_gstin || '',
          amount: v.amount,
          status: 'RECEIVED',
          is_xml_imported: true
        });
      }

      // Add line item products to items catalog if not present
      if (v.line_items && v.line_items.length > 0) {
        v.line_items.forEach(li => {
          if (!existingItems.some((it: any) => it.item_name?.toLowerCase() === li.item_name.toLowerCase())) {
            existingItems.push({
              id: `ITEM-${Math.floor(1000 + Math.random() * 9000)}`,
              item_code: li.item_code || `ITM-${Date.now().toString().slice(-4)}`,
              item_name: li.item_name,
              category: 'Pharmaceuticals',
              mrp: li.unit_price ? Math.round(li.unit_price * 1.25) : 50,
              sellingPrice: li.unit_price || 40,
              purchasePrice: Math.round((li.unit_price || 40) * 0.75),
              cgst: (li.gst_rate || 12) / 2,
              sgst: (li.gst_rate || 12) / 2,
              gstRate: li.gst_rate || 12,
              stock: 150,
              unit: 'STRIP'
            });
          }
        });
      }

      successCount++;
    });

    updateStoreData(KEYS.TRANSACTIONS, [...newTxns, ...existingTxns]);
    if (newSales.length > 0) updateStoreData(KEYS.SALES, [...newSales, ...existingSales]);
    if (newPurchases.length > 0) updateStoreData(KEYS.PURCHASES, [...newPurchases, ...existingPurchases]);
    if (existingItems.length > 0) updateStoreData(KEYS.ITEMS, existingItems);
  }

  // 2. Commit Masters
  const validMasters = importResult.masters.filter(m => m.isValid);
  if (validMasters.length > 0) {
    const existingAccs = getStoreData(KEYS.ACCOUNTS) || [];
    const existingItems = getStoreData(KEYS.ITEMS) || [];
    const existingCustomers = getStoreData(KEYS.CUSTOMERS) || [];
    const existingSuppliers = getStoreData(KEYS.SUPPLIERS) || [];

    validMasters.forEach(m => {
      if (m.type === 'Ledger') {
        if (!existingAccs.some((a: any) => a.ledger?.toLowerCase() === m.name.toLowerCase())) {
          existingAccs.push({
            ledger: m.name,
            group: m.group || 'Direct Expenses',
            balance: m.balance || 0,
            type: m.balance < 0 ? 'Cr' : 'Dr'
          });
        }
      } else if (m.type === 'Item') {
        if (!existingItems.some((it: any) => it.item_name?.toLowerCase() === m.name.toLowerCase())) {
          existingItems.push({
            id: `ITEM-${Math.floor(1000 + Math.random() * 9000)}`,
            item_code: m.code || `ITM-${Date.now().toString().slice(-4)}`,
            item_name: m.name,
            category: m.group || 'General',
            mrp: m.mrp || 0,
            sellingPrice: m.mrp || 0,
            purchasePrice: m.purchase_price || 0,
            cgst: m.cgst || 6,
            sgst: m.sgst || 6,
            gstRate: (m.cgst || 6) + (m.sgst || 6),
            stock: 100,
            unit: 'BOX'
          });
        }
      } else if (m.type === 'Customer') {
        if (!existingCustomers.some((c: any) => c.name?.toLowerCase() === m.name.toLowerCase())) {
          existingCustomers.push({
            id: `CUST-${Math.floor(1000 + Math.random() * 9000)}`,
            name: m.name,
            phone: m.phone || '',
            gstin: m.gstin || '',
            outstanding: m.balance || 0
          });
        }
      } else if (m.type === 'Supplier') {
        if (!existingSuppliers.some((s: any) => s.name?.toLowerCase() === m.name.toLowerCase())) {
          existingSuppliers.push({
            id: `SUP-${Math.floor(1000 + Math.random() * 9000)}`,
            name: m.name,
            phone: m.phone || '',
            gstin: m.gstin || '',
            outstanding: m.balance || 0
          });
        }
      }
      successCount++;
    });

    updateStoreData(KEYS.ACCOUNTS, existingAccs);
    updateStoreData(KEYS.ITEMS, existingItems);
    updateStoreData(KEYS.CUSTOMERS, existingCustomers);
    updateStoreData(KEYS.SUPPLIERS, existingSuppliers);
  }

  // 3. Commit Bank Statement
  const validBank = importResult.bankTxns.filter(b => b.isValid);
  if (validBank.length > 0) {
    const existingBank = getStoreData(KEYS.BANK_STATEMENTS) || [];
    const formattedBank = validBank.map(b => ({
      id: b.id,
      date: b.date,
      ref_no: b.ref_no,
      description: b.description,
      deposit: b.deposit,
      withdrawal: b.withdrawal,
      balance: b.balance
    }));

    updateStoreData(KEYS.BANK_STATEMENTS, [...formattedBank, ...(Array.isArray(existingBank) ? existingBank : [])]);

    const existingFeed = getStoreData('GSTR2B_PORTAL_FEED') || [];
    const formattedFeed = validBank.map(b => ({
      invoice_no: b.ref_no,
      date: b.date,
      supplier: b.description,
      amount: b.deposit > 0 ? b.deposit : b.withdrawal,
      type: b.deposit > 0 ? 'CREDIT' : 'DEBIT'
    }));

    updateStoreData('GSTR2B_PORTAL_FEED', [...formattedFeed, ...(Array.isArray(existingFeed) ? existingFeed : [])]);
    successCount += validBank.length;
  }

  return {
    successCount,
    message: `Successfully loaded ${successCount} total records into company database!`
  };
}
