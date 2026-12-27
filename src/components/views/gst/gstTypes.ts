export function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

export const DEFAULT_HSN_CODES = [
  { hsn: '30049099', name: 'Allo-opathic Tablets (Paracetamol)', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn: '30041010', name: 'Amoxicillin Formulations (Penicillin)', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn: '30049033', name: 'Antihistamine / Cetirizine Drops', cgst: 6, sgst: 6, igst: 12, cess: 0 },
  { hsn: '38249900', name: 'Sanitization & Hygiene Formulations', cgst: 9, sgst: 9, igst: 18, cess: 0 },
  { hsn: '30049015', name: 'Pain Relief Ointments (Deep Relief)', cgst: 2.5, sgst: 2.5, igst: 5, cess: 0 },
  { hsn: '90189019', name: 'Digital BP Monitors & Diagnostics', cgst: 9, sgst: 9, igst: 18, cess: 0 }
];

export interface ImportedRow {
  uid: string;
  partyName: string;
  invoiceNo: string;
  date: string;
  items: string;
  qty: number;
  taxableValue: number;
  cgst: number;
  sgst: number;
  igst: number;
  otherCharges: number;
  totalValue: number;
  gstin: string;
  state: string;
  status: 'valid' | 'warning' | 'error';
  messages: string[];
}
