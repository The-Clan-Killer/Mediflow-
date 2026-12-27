import { CompleteVoucher } from '../vege/vegeTypes';

export const INITIAL_SAMPLE_VOUCHERS: CompleteVoucher[] = [
  {
    id: 'vch-sal-001',
    voucherType: 'Sales',
    voucherNo: 'SAL-2026-001',
    voucherDate: '2026-10-12',
    partyName: 'City Care Hospital & OPD',
    partyType: 'Customer',
    paymentMode: 'Credit',
    refNo: 'PO-CC-9921',
    itemRows: [
      {
        id: 'r-s1',
        itemName: 'Amoxicillin 500mg Capsules',
        batchNo: 'AMX-2026B',
        expiry: '04/28',
        pack: '10x10',
        qty: 25,
        freeQty: 1,
        rate: 85.00,
        discountPercent: 5,
        gstRate: 12,
        taxableAmount: 2018.75,
        cgstAmount: 121.13,
        sgstAmount: 121.13,
        lineTotal: 2261.01
      },
      {
        id: 'r-s2',
        itemName: 'Paracetamol 650mg Tablets',
        batchNo: 'PCM-8820',
        expiry: '09/27',
        pack: '10s',
        qty: 50,
        freeQty: 0,
        rate: 22.50,
        discountPercent: 0,
        gstRate: 12,
        taxableAmount: 1125.00,
        cgstAmount: 67.50,
        sgstAmount: 67.50,
        lineTotal: 1260.00
      }
    ],
    subtotal: 3143.75,
    totalTax: 377.26,
    roundOff: -0.01,
    totalAmount: 3521.00,
    totalDebit: 0,
    totalCredit: 3521.00,
    globalNarration: 'Sales Invoice issued against verified prescription hospital order',
    status: 'Posted',
    createdAt: '2026-10-12T08:30:00Z'
  },
  {
    id: 'vch-pur-001',
    voucherType: 'Purchase',
    voucherNo: 'PUR-2026-001',
    voucherDate: '2026-10-11',
    partyName: 'Apex Pharmaceuticals Ltd.',
    partyType: 'Supplier',
    paymentMode: 'Credit',
    refNo: 'APX-INV-4401',
    itemRows: [
      {
        id: 'r-p1',
        itemName: 'Azithromycin 500mg Tablets',
        batchNo: 'AZI-7711',
        expiry: '11/27',
        pack: '3s',
        qty: 40,
        freeQty: 2,
        rate: 62.00,
        discountPercent: 2,
        gstRate: 12,
        taxableAmount: 2430.40,
        cgstAmount: 145.82,
        sgstAmount: 145.82,
        lineTotal: 2722.05
      },
      {
        id: 'r-p2',
        itemName: 'Pantoprazole 40mg Tablets',
        batchNo: 'PAN-3310',
        expiry: '08/28',
        pack: '10s',
        qty: 30,
        freeQty: 0,
        rate: 48.00,
        discountPercent: 0,
        gstRate: 12,
        taxableAmount: 1440.00,
        cgstAmount: 86.40,
        sgstAmount: 86.40,
        lineTotal: 1612.80
      }
    ],
    subtotal: 3870.40,
    totalTax: 464.45,
    roundOff: 0.15,
    totalAmount: 4335.00,
    totalDebit: 4335.00,
    totalCredit: 0,
    globalNarration: 'Inward GRN shipment stock inspection completed',
    status: 'Posted',
    createdAt: '2026-10-11T11:15:00Z'
  },
  {
    id: 'vch-srt-001',
    voucherType: 'Sales Return',
    voucherNo: 'SRT-2026-001',
    voucherDate: '2026-10-10',
    partyName: 'Ramesh Pharma Store',
    partyType: 'Customer',
    paymentMode: 'Credit',
    refNo: 'SAL-2026-001',
    itemRows: [
      {
        id: 'r-sr1',
        itemName: 'Paracetamol 650mg Tablets',
        batchNo: 'PCM-8820',
        expiry: '09/27',
        pack: '10s',
        qty: 10,
        freeQty: 0,
        rate: 22.50,
        discountPercent: 0,
        gstRate: 12,
        taxableAmount: 225.00,
        cgstAmount: 13.50,
        sgstAmount: 13.50,
        lineTotal: 252.00
      }
    ],
    subtotal: 225.00,
    totalTax: 27.00,
    roundOff: 0.00,
    totalAmount: 252.00,
    globalNarration: 'Customer returned over-ordered medicine strip in sealed condition',
    status: 'Posted',
    createdAt: '2026-10-10T14:20:00Z'
  },
  {
    id: 'vch-prt-001',
    voucherType: 'Purchase Return',
    voucherNo: 'PRT-2026-001',
    voucherDate: '2026-10-09',
    partyName: 'Apex Pharmaceuticals Ltd.',
    partyType: 'Supplier',
    paymentMode: 'Credit',
    refNo: 'APX-INV-4401',
    itemRows: [
      {
        id: 'r-pr1',
        itemName: 'Azithromycin 500mg Tablets',
        batchNo: 'AZI-7711',
        expiry: '11/27',
        pack: '3s',
        qty: 5,
        freeQty: 0,
        rate: 62.00,
        discountPercent: 0,
        gstRate: 12,
        taxableAmount: 310.00,
        cgstAmount: 18.60,
        sgstAmount: 18.60,
        lineTotal: 347.20
      }
    ],
    subtotal: 310.00,
    totalTax: 37.20,
    roundOff: -0.20,
    totalAmount: 347.00,
    globalNarration: 'Debit Note issued for outer foil carton transit leakage',
    status: 'Posted',
    createdAt: '2026-10-09T16:00:00Z'
  },
  {
    id: 'vch-rec-001',
    voucherType: 'Receipt',
    voucherNo: 'REC-2026-001',
    voucherDate: '2026-10-12',
    partyName: 'State Bank of India',
    refNo: 'NEFT-901824',
    rows: [
      {
        id: 'r-rec1',
        type: 'Dr',
        ledgerName: 'State Bank of India',
        debitAmount: 15000,
        creditAmount: 0,
        narration: 'Funds received via NEFT'
      },
      {
        id: 'r-rec2',
        type: 'Cr',
        ledgerName: 'City Care Hospital & OPD',
        debitAmount: 0,
        creditAmount: 15000,
        narration: 'Towards settlement of past bills'
      }
    ],
    totalDebit: 15000,
    totalCredit: 15000,
    totalAmount: 15000,
    globalNarration: 'Settlement receipt against invoice register account balance',
    status: 'Posted',
    createdAt: '2026-10-12T09:10:00Z'
  },
  {
    id: 'vch-pay-001',
    voucherType: 'Payment',
    voucherNo: 'PAY-2026-001',
    voucherDate: '2026-10-11',
    partyName: 'HDFC Bank Operational A/c',
    refNo: 'RTGS-11029',
    rows: [
      {
        id: 'r-pay1',
        type: 'Dr',
        ledgerName: 'Apex Pharmaceuticals Ltd.',
        debitAmount: 25000,
        creditAmount: 0,
        narration: 'Vendor disbursement'
      },
      {
        id: 'r-pay2',
        type: 'Cr',
        ledgerName: 'HDFC Bank Operational A/c',
        debitAmount: 0,
        creditAmount: 25000,
        narration: 'Direct netbanking RTGS'
      }
    ],
    totalDebit: 25000,
    totalCredit: 25000,
    totalAmount: 25000,
    globalNarration: 'Supplier invoice payout against credit cycle #48',
    status: 'Posted',
    createdAt: '2026-10-11T13:45:00Z'
  },
  {
    id: 'vch-ctr-001',
    voucherType: 'Contra',
    voucherNo: 'CTR-2026-001',
    voucherDate: '2026-10-10',
    partyName: 'State Bank of India',
    refNo: 'CHQ-00192',
    rows: [
      {
        id: 'r-ctr1',
        type: 'Dr',
        ledgerName: 'State Bank of India',
        debitAmount: 20000,
        creditAmount: 0,
        narration: 'Cash deposited into branch'
      },
      {
        id: 'r-ctr2',
        type: 'Cr',
        ledgerName: 'Cash in Hand',
        debitAmount: 0,
        creditAmount: 20000,
        narration: 'Cash collected from retail sales counter'
      }
    ],
    totalDebit: 20000,
    totalCredit: 20000,
    totalAmount: 20000,
    globalNarration: 'Cash vault counter collection deposited into commercial bank',
    status: 'Posted',
    createdAt: '2026-10-10T17:00:00Z'
  },
  {
    id: 'vch-jrn-001',
    voucherType: 'Journal',
    voucherNo: 'JRN-2026-001',
    voucherDate: '2026-10-09',
    partyName: 'Audit & Adjustments',
    refNo: 'ADJ-OCT-01',
    rows: [
      {
        id: 'r-jrn1',
        type: 'Dr',
        ledgerName: 'Depreciation Account',
        debitAmount: 3200,
        creditAmount: 0,
        narration: 'Monthly cold chain refrigerator depreciation'
      },
      {
        id: 'r-jrn2',
        type: 'Cr',
        ledgerName: 'Cold Chain Refrigerator Asset',
        debitAmount: 0,
        creditAmount: 3200,
        narration: 'Book value written down'
      }
    ],
    totalDebit: 3200,
    totalCredit: 3200,
    totalAmount: 3200,
    globalNarration: 'Monthly statutory depreciation schedule adjustment entry',
    status: 'Posted',
    createdAt: '2026-10-09T18:00:00Z'
  },
  {
    id: 'vch-stk-001',
    voucherType: 'Stock Journal',
    voucherNo: 'STK-2026-001',
    voucherDate: '2026-10-08',
    partyName: 'Central Pharma Warehouse -> Counter Dispensary',
    stockSourceRows: [
      {
        id: 's-src1',
        itemName: 'Amoxicillin 500mg Capsules',
        batchNo: 'AMX-2026B',
        expiry: '04/28',
        pack: '10x10',
        qty: 15,
        rate: 85.00,
        gstRate: 12,
        taxableAmount: 1275.00,
        lineTotal: 1428.00,
        godown: 'Central Pharma Warehouse'
      }
    ],
    stockDestRows: [
      {
        id: 's-dst1',
        itemName: 'Amoxicillin 500mg Capsules',
        batchNo: 'AMX-2026B',
        expiry: '04/28',
        pack: '10x10',
        qty: 15,
        rate: 85.00,
        gstRate: 12,
        taxableAmount: 1275.00,
        lineTotal: 1428.00,
        godown: 'Counter Dispensary'
      }
    ],
    totalAmount: 1428.00,
    globalNarration: 'Internal store transfer from Central Warehouse to Retail Counter',
    status: 'Posted',
    createdAt: '2026-10-08T10:00:00Z'
  },
  {
    id: 'vch-phy-001',
    voucherType: 'Physical Journal',
    voucherNo: 'PHY-2026-001',
    voucherDate: '2026-10-07',
    partyName: 'Central Pharma Warehouse',
    physicalRows: [
      {
        id: 'p-r1',
        itemName: 'Cough Syrup 100ml Bottle',
        batchNo: 'CS-901',
        expiry: '03/27',
        systemQty: 40,
        physicalQty: 38,
        differenceQty: -2,
        rate: 65.00,
        varianceValue: -130.00,
        reason: 'Transit breakage / glass crack in bay'
      },
      {
        id: 'p-r2',
        itemName: 'Vitamin C 500mg Chewable',
        batchNo: 'VTC-202',
        expiry: '12/27',
        systemQty: 60,
        physicalQty: 60,
        differenceQty: 0,
        rate: 28.00,
        varianceValue: 0.00,
        reason: 'Physical count verified match'
      }
    ],
    totalAmount: 130.00,
    globalNarration: 'Weekly physical stock audit verification and variance reconciliation',
    status: 'Posted',
    createdAt: '2026-10-07T16:30:00Z'
  }
];
