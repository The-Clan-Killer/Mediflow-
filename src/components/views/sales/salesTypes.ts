export interface Medicine {
  item_code: string;
  item_name: string;
  manufacturer: string;
  category: string;
  stock: number;
  mrp: number;
  purchase_price: number;
  shelf?: string;
  cgst?: number;
  sgst?: number;
  isScheduleH?: boolean;
  isScheduleH1?: boolean;
  isNarcotic?: boolean;
  schedule?: string;
}

export interface Customer {
  name: string;
  phone: string;
  gstin: string;
  credit_limit: number;
  outstanding: number;
}

export interface InventoryBatch {
  batch_no: string;
  item_code: string;
  mfg_date: string;
  expiry_date: string;
  qty: number;
  mrp: number;
  purchase_price: number;
  location: string;
  supplier: string;
  is_quarantined?: boolean;
}

export interface SalesItem {
  item_code: string;
  item_name: string;
  batch_no: string;
  qty: number;
  mrp: number;
  unit_price: number;
  cgst_pct: number;
  sgst_pct: number;
  igst_pct: number;
  discount_pct: number;
  discount_amt: number;
  taxable_value: number;
  cgst_amount: number;
  sgst_amount: number;
  igst_amount: number;
  net_amount: number;
  expiry_date?: string;
  isScheduleH1?: boolean;
  isScheduleH?: boolean;
  category?: string;
}

export interface SalesBill {
  bill_no: string;
  date: string;
  time: string;
  customer_name: string;
  customer_phone?: string;
  customer_gstin?: string;
  doctor_name?: string;
  doctor_id?: string;
  doctor_reg_no?: string;
  prescription_no?: string;
  billing_type: 'Retail' | 'Wholesale' | 'GST' | 'Credit';
  document_type?: 'TAX_INVOICE' | 'DELIVERY_CHALLAN' | 'QUOTATION';
  document_status?: 'DRAFT' | 'POSTED' | 'CANCELLED';
  fefo_overridden?: boolean;
  fefo_override_reason?: string;
  e_invoice_status?: 'NOT_APPLICABLE' | 'PENDING_SUBMISSION' | 'GENERATED_VERIFIED' | 'REJECTED';
  e_invoice_irn?: string;
  e_way_bill_status?: 'NOT_APPLICABLE' | 'REQUIRED' | 'ACTIVE_VALIDATED';
  e_way_bill_no?: string;
  items: SalesItem[];
  subtotal: number;
  discount_total: number;
  cgst_total: number;
  sgst_total: number;
  igst_total: number;
  net_amount: number;
  payment_mode: 'Cash' | 'UPI' | 'Card' | 'Credit Account';
  status: 'PAID' | 'CREDIT' | 'CANCELLED';
  remarks?: string;
  amount?: number;
  profit?: number;
}

export interface Quotation {
  quote_no: string;
  date: string;
  expiry_date: string;
  customer_name: string;
  customer_phone: string;
  items: SalesItem[];
  subtotal: number;
  tax_total: number;
  net_amount: number;
  status: 'Active' | 'Approved' | 'Converted to Bill' | 'Expired';
  remarks?: string;
}

export interface DeliveryChallan {
  dc_no: string;
  date: string;
  customer_name: string;
  customer_phone: string;
  shipping_address: string;
  items: SalesItem[];
  transport_mode: string;
  vehicle_no: string;
  remarks?: string;
  net_amount: number;
  status: 'Draft' | 'Shipped' | 'Delivered' | 'Invoiced' | 'Cancelled';
}

export interface SalesReturn {
  return_no: string;
  date: string;
  bill_no: string;
  customer_name: string;
  item_code: string;
  item_name: string;
  batch_no: string;
  qty: number;
  refund_rate: number;
  refund_amount: number;
  refund_mode: 'Cash Refund' | 'Credit Note Issued';
  reason: string;
}

export interface CreditNote {
  note_no: string;
  date: string;
  customer_name: string;
  reference_no: string; // references return_no or bill_no
  amount: number;
  status: 'Unadjusted' | 'Adjusted';
  reason: string;
}
