export type VoucherType =
  | 'Contra'
  | 'Payment'
  | 'Receipt'
  | 'Journal'
  | 'Sales'
  | 'Purchase'
  | 'Sales Return'
  | 'Purchase Return'
  | 'Stock Journal'
  | 'Physical Journal'
  | 'Debit Note'
  | 'Credit Note';

export interface CostCentreAllocation {
  costCentreName: string;
  amount: number;
  percentage?: number;
}

export interface GstTaxDetails {
  gstRate: number; // 0, 5, 12, 18, 28
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  hsnCode?: string;
  isInterState?: boolean;
}

export interface GridRow {
  id: string;
  type: 'Dr' | 'Cr';
  ledgerName: string;
  currentBalance?: number;
  balanceType?: 'Dr' | 'Cr';
  debitAmount: number;
  creditAmount: number;
  narration?: string;
  costCentres?: CostCentreAllocation[];
  gstDetails?: GstTaxDetails;
  showDetails?: boolean;
}

export interface VoucherItemRow {
  id: string;
  itemId?: string;
  itemName: string;
  batchNo?: string;
  expiry?: string;
  pack?: string;
  qty: number;
  freeQty?: number;
  rate: number;
  discountPercent?: number;
  gstRate: number; // 0, 5, 12, 18, 28
  taxableAmount: number;
  cgstAmount?: number;
  sgstAmount?: number;
  igstAmount?: number;
  lineTotal: number;
  godown?: string;
}

export interface PhysicalAuditRow {
  id: string;
  itemId?: string;
  itemName: string;
  batchNo?: string;
  expiry?: string;
  systemQty: number; // Book stock
  physicalQty: number; // Physically counted
  differenceQty: number; // physicalQty - systemQty
  rate: number;
  varianceValue: number; // differenceQty * rate
  reason: string;
}

export interface CompleteVoucher {
  id: string;
  voucherType: VoucherType;
  voucherNo: string;
  voucherDate: string;
  partyName?: string;
  partyType?: 'Customer' | 'Supplier' | 'Bank' | 'Cash' | 'Ledger';
  paymentMode?: 'Cash' | 'Credit' | 'Bank' | 'UPI';
  refNo?: string;
  refDate?: string;
  rows?: GridRow[];
  itemRows?: VoucherItemRow[];
  stockSourceRows?: VoucherItemRow[];
  stockDestRows?: VoucherItemRow[];
  physicalRows?: PhysicalAuditRow[];
  totalDebit?: number;
  totalCredit?: number;
  subtotal?: number;
  totalTax?: number;
  roundOff?: number;
  totalAmount?: number;
  globalNarration: string;
  status?: 'Posted' | 'Draft' | 'Cancelled';
  createdAt: string;
  updatedAt?: string;
  companyId?: string;
}

export interface LedgerAccount {
  ledger: string;
  code?: string;
  group: string;
  balance: number;
  uncleared?: number;
  type: 'Dr' | 'Cr';
  gstin?: string;
  panNumber?: string;
  state?: string;
  mobile?: string;
}

export const STANDARD_COST_CENTRES = [
  'Pharmacy Retail Counter',
  'Wholesale Bulk Sourcing',
  'Hospital ICU & Emergency',
  'OPD Dispensary Unit',
  'Head Office Administration',
  'Central Pharma Warehouse'
];

export const ACCOUNT_GROUPS = [
  'Branch / Divisions',
  'Capital Account',
  'Reserves & Surplus',
  'Current Assets',
  'Bank Accounts',
  'Bank OCC A/c',
  'Bank OD A/c',
  'Cash-in-hand',
  'Deposits (Asset)',
  'Loans & Advances (Asset)',
  'Stock-in-hand',
  'Sundry Debtors',
  'Current Liabilities',
  'Duties & Taxes',
  'Provisions',
  'Sundry Creditors',
  'Direct Expenses',
  'Direct Incomes',
  'Indirect Expenses',
  'Indirect Incomes',
  'Fixed Assets',
  'Investments',
  'Loans (Liability)',
  'Bank Loans',
  'Secured Loans',
  'Unsecured Loans',
  'Purchase Accounts',
  'Sales Accounts',
  'Suspense A/c'
];
