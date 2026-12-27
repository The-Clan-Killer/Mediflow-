import { VoucherType } from '../vege/vegeTypes';

export interface VoucherConfig {
  type: VoucherType;
  label: string;
  tag: string;
  category: 'financial' | 'trade' | 'stock';
  mode: 'ledger' | 'item' | 'stock_journal' | 'physical_journal';
  prefix: string;
  hotkey: string;
  keyLabel: string;
  modifier: 'none' | 'alt';
  description: string;
  partyLabel: string;
  badgeClass: string;
  accentColor: string;
}

export const VOUCHER_CONFIGS: Record<VoucherType, VoucherConfig> = {
  Contra: {
    type: 'Contra',
    label: 'Contra Voucher',
    tag: 'CTR',
    category: 'financial',
    mode: 'ledger',
    prefix: 'CTR-2026',
    hotkey: 'F4',
    keyLabel: 'F4',
    modifier: 'none',
    description: 'Internal cash-to-bank, bank-to-cash or inter-bank ledger transfers.',
    partyLabel: 'Primary Bank / Cash Account',
    badgeClass: 'bg-sky-500/20 text-sky-300 border-sky-500/40',
    accentColor: '#38bdf8'
  },
  Payment: {
    type: 'Payment',
    label: 'Payment Voucher',
    tag: 'PAY',
    category: 'financial',
    mode: 'ledger',
    prefix: 'PAY-2026',
    hotkey: 'F5',
    keyLabel: 'F5',
    modifier: 'none',
    description: 'Disbursements to vendors, expense payouts, salaries, and statutory dues.',
    partyLabel: 'Payment Bank / Cash Account',
    badgeClass: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    accentColor: '#f43f5e'
  },
  Receipt: {
    type: 'Receipt',
    label: 'Receipt Voucher',
    tag: 'REC',
    category: 'financial',
    mode: 'ledger',
    prefix: 'REC-2026',
    hotkey: 'F6',
    keyLabel: 'F6',
    modifier: 'none',
    description: 'Inflow of funds received from customers, advances, and other income sources.',
    partyLabel: 'Receiving Bank / Cash Account',
    badgeClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    accentColor: '#10b981'
  },
  Journal: {
    type: 'Journal',
    label: 'Journal Voucher',
    tag: 'JRN',
    category: 'financial',
    mode: 'ledger',
    prefix: 'JRN-2026',
    hotkey: 'F7',
    keyLabel: 'F7',
    modifier: 'none',
    description: 'Non-cash accounting adjustments, depreciation, provisions, and ledger offsets.',
    partyLabel: 'Reference / Journal Category',
    badgeClass: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    accentColor: '#a855f7'
  },
  Sales: {
    type: 'Sales',
    label: 'Sales Accounting Voucher',
    tag: 'SAL',
    category: 'trade',
    mode: 'item',
    prefix: 'SAL-2026',
    hotkey: 'F8',
    keyLabel: 'F8',
    modifier: 'none',
    description: 'Commercial sales invoice with item-wise gridlines, batch, and tax schedule.',
    partyLabel: 'Customer / Buyer Name',
    badgeClass: 'bg-teal-500/20 text-teal-300 border-teal-500/40',
    accentColor: '#14b8a6'
  },
  Purchase: {
    type: 'Purchase',
    label: 'Purchase Sourcing Voucher',
    tag: 'PUR',
    category: 'trade',
    mode: 'item',
    prefix: 'PUR-2026',
    hotkey: 'F9',
    keyLabel: 'F9',
    modifier: 'none',
    description: 'Inward inventory procurement invoice with batch logistics and supplier terms.',
    partyLabel: 'Supplier / Vendor Name',
    badgeClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    accentColor: '#f59e0b'
  },
  'Sales Return': {
    type: 'Sales Return',
    label: 'Sales Return (Credit Note)',
    tag: 'SRT',
    category: 'trade',
    mode: 'item',
    prefix: 'SRT-2026',
    hotkey: 'Alt+F8',
    keyLabel: 'F8',
    modifier: 'alt',
    description: 'Customer product return, expiry recall or credit refund with inventory re-stocking.',
    partyLabel: 'Returning Customer Name',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    accentColor: '#06b6d4'
  },
  'Purchase Return': {
    type: 'Purchase Return',
    label: 'Purchase Return (Debit Note)',
    tag: 'PRT',
    category: 'trade',
    mode: 'item',
    prefix: 'PRT-2026',
    hotkey: 'Alt+F9',
    keyLabel: 'F9',
    modifier: 'alt',
    description: 'Return to supplier/vendor for damaged, recalled, or expired batch medicine.',
    partyLabel: 'Vendor / Supplier Name',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    accentColor: '#f97316'
  },
  'Stock Journal': {
    type: 'Stock Journal',
    label: 'Stock Journal (Transfer / Production)',
    tag: 'STK',
    category: 'stock',
    mode: 'stock_journal',
    prefix: 'STK-2026',
    hotkey: 'Alt+F7',
    keyLabel: 'F7',
    modifier: 'alt',
    description: 'Dual-grid consumption & production or inter-godown inventory reallocations.',
    partyLabel: 'Source Godown / Department',
    badgeClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/40',
    accentColor: '#6366f1'
  },
  'Physical Journal': {
    type: 'Physical Journal',
    label: 'Physical Stock Verification Journal',
    tag: 'PHY',
    category: 'stock',
    mode: 'physical_journal',
    prefix: 'PHY-2026',
    hotkey: 'Alt+F10',
    keyLabel: 'F10',
    modifier: 'alt',
    description: 'Audited physical stock count vs. system book stock reconciliation.',
    partyLabel: 'Audited Store / Location',
    badgeClass: 'bg-pink-500/20 text-pink-300 border-pink-500/40',
    accentColor: '#ec4899'
  },
  'Credit Note': {
    type: 'Credit Note',
    label: 'Credit Note',
    tag: 'CRN',
    category: 'trade',
    mode: 'item',
    prefix: 'CRN-2026',
    hotkey: 'Alt+F8',
    keyLabel: 'F8',
    modifier: 'alt',
    description: 'Sales return or credit adjustment ledger note.',
    partyLabel: 'Customer / Debtor Ledger',
    badgeClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    accentColor: '#06b6d4'
  },
  'Debit Note': {
    type: 'Debit Note',
    label: 'Debit Note',
    tag: 'DBN',
    category: 'trade',
    mode: 'item',
    prefix: 'DBN-2026',
    hotkey: 'Alt+F9',
    keyLabel: 'F9',
    modifier: 'alt',
    description: 'Purchase return or debit adjustment ledger note.',
    partyLabel: 'Supplier / Creditor Ledger',
    badgeClass: 'bg-orange-500/20 text-orange-300 border-orange-500/40',
    accentColor: '#f97316'
  }
};

export const ALL_VOUCHER_TYPES: VoucherType[] = [
  'Contra',
  'Payment',
  'Receipt',
  'Journal',
  'Sales',
  'Purchase',
  'Sales Return',
  'Purchase Return',
  'Stock Journal',
  'Physical Journal'
];
