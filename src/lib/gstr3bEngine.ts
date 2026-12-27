import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { getStoreData, KEYS } from './dataStore';
import { isDateInPeriod } from './gstPeriodUtils';

export async function generateGSTR3B(period: string) {
  // 1. Fetch raw data and filter by period
  const allSales = getStoreData(KEYS.SALES) || [];
  const allPurchases = getStoreData(KEYS.PURCHASES) || [];
  const allCreditNotes = getStoreData(KEYS.CREDIT_NOTES) || getStoreData(KEYS.RETURNS) || [];
  const allDebitNotes = getStoreData(KEYS.DEBIT_NOTES) || getStoreData(KEYS.PURCHASE_RETURNS) || [];
  const sec17_5_settings = getStoreData(KEYS.SEC17_5_SETTINGS) || {};

  const sales = allSales.filter((s: any) => isDateInPeriod(s.date, period));
  const purchases = allPurchases.filter((p: any) => isDateInPeriod(p.date || p.invoice_date, period));
  const creditNotes = allCreditNotes.filter((cn: any) => isDateInPeriod(cn.date, period));
  const debitNotes = allDebitNotes.filter((dn: any) => isDateInPeriod(dn.date, period));

  // 2. Calculate aggregated Outward supplies (Sales - Credit Notes)
  const outward_taxable_val = sales.reduce((sum: number, s: any) => {
    return sum + Number(s.subtotal || s.subTotal || s.taxable_value || Math.round((s.net_amount || s.total || s.amount || 0) / 1.12));
  }, 0);
  const outward_cgst = sales.reduce((sum: number, s: any) => sum + Number(s.cgst_total !== undefined ? s.cgst_total : (s.cgst !== undefined ? s.cgst : 0)), 0);
  const outward_sgst = sales.reduce((sum: number, s: any) => sum + Number(s.sgst_total !== undefined ? s.sgst_total : (s.sgst !== undefined ? s.sgst : 0)), 0);
  const outward_igst = sales.reduce((sum: number, s: any) => sum + Number(s.igst_total !== undefined ? s.igst_total : (s.igst !== undefined ? s.igst : 0)), 0);

  const cn_taxable_val = creditNotes.reduce((sum: number, cn: any) => {
    return sum + Number(cn.subtotal || cn.subTotal || cn.taxable_value || Math.round((cn.net_amount || cn.total || cn.amount || 0) / 1.12));
  }, 0);
  const cn_cgst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.cgst || cn.cgst_total || 0), 0);
  const cn_sgst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.sgst || cn.sgst_total || 0), 0);
  const cn_igst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.igst || cn.igst_total || 0), 0);

  const net_outward_taxable = Math.max(0, outward_taxable_val - cn_taxable_val);
  const net_outward_cgst = Math.max(0, outward_cgst - cn_cgst);
  const net_outward_sgst = Math.max(0, outward_sgst - cn_sgst);
  const net_outward_igst = Math.max(0, outward_igst - cn_igst);

  // 3. Calculate aggregated Inward supplies (Purchases - Debit Notes)
  const purchase_cgst = purchases.reduce((sum: number, p: any) => sum + (p.cgst !== undefined ? Number(p.cgst) : (p.cgst_amount !== undefined ? Number(p.cgst_amount) : Math.round((Number(p.amount || 0) / 1.12) * 0.06) || 0)), 0);
  const purchase_sgst = purchases.reduce((sum: number, p: any) => sum + (p.sgst !== undefined ? Number(p.sgst) : (p.sgst_amount !== undefined ? Number(p.sgst_amount) : Math.round((Number(p.amount || 0) / 1.12) * 0.06) || 0)), 0);
  const purchase_igst = purchases.reduce((sum: number, p: any) => sum + (p.igst !== undefined ? Number(p.igst) : (p.igst_amount !== undefined ? Number(p.igst_amount) : 0)), 0);

  const dn_cgst = debitNotes.reduce((sum: number, dn: any) => sum + (dn.cgst || 0), 0);
  const dn_sgst = debitNotes.reduce((sum: number, dn: any) => sum + (dn.sgst || 0), 0);
  const dn_igst = debitNotes.reduce((sum: number, dn: any) => sum + (dn.igst || 0), 0);

  const total_itc_cgst = Math.max(0, purchase_cgst - dn_cgst);
  const total_itc_sgst = Math.max(0, purchase_sgst - dn_sgst);
  const total_itc_igst = Math.max(0, purchase_igst - dn_igst);

  // 4. Calculate Explicit Section 17(5) Blocked ITC (No arbitrary 5% guessing)
  let blocked_17_5_cgst = 0;
  let blocked_17_5_sgst = 0;
  let blocked_17_5_igst = 0;

  if (sec17_5_settings.manual_override) {
    blocked_17_5_cgst = Number(sec17_5_settings.override_cgst || 0);
    blocked_17_5_sgst = Number(sec17_5_settings.override_sgst || 0);
    blocked_17_5_igst = Number(sec17_5_settings.override_igst || 0);
  } else {
    // Audit invoices flagged with is_blocked_itc
    purchases.forEach((p: any) => {
      const isBlocked = Boolean(p.is_blocked_itc || p.blocked_itc || p.ineligible_itc);
      if (isBlocked) {
        blocked_17_5_cgst += Number(p.cgst !== undefined ? p.cgst : (p.cgst_amount || 0));
        blocked_17_5_sgst += Number(p.sgst !== undefined ? p.sgst : (p.sgst_amount || 0));
        blocked_17_5_igst += Number(p.igst !== undefined ? p.igst : (p.igst_amount || 0));
      } else if (Array.isArray(p.items)) {
        p.items.forEach((item: any) => {
          if (item.is_blocked_itc) {
            const itemVal = Number(item.val || (item.qty * (item.purchase_price || 0)) || 0);
            const rate = Number(p.rate || 12);
            const tax = itemVal * (rate / 100);
            if (p.state === 'Maharashtra' || !p.state) {
              blocked_17_5_cgst += tax / 2;
              blocked_17_5_sgst += tax / 2;
            } else {
              blocked_17_5_igst += tax;
            }
          }
        });
      }
    });

    // Also include any written off expired/damaged batch tax reversals recorded in settings
    if (sec17_5_settings.expired_stock_reversal_cgst) {
      blocked_17_5_cgst += Number(sec17_5_settings.expired_stock_reversal_cgst);
      blocked_17_5_sgst += Number(sec17_5_settings.expired_stock_reversal_sgst || sec17_5_settings.expired_stock_reversal_cgst);
    }
  }

  // Net ITC available after reversals
  const net_itc_cgst = Math.max(0, total_itc_cgst);
  const net_itc_sgst = Math.max(0, total_itc_sgst);
  const net_itc_igst = Math.max(0, total_itc_igst);

  // 5. Construct Section 3.1: Details of Outward Supplies
  const supplies_3_1 = [
    {
      "Nature of Supplies": "(a) Outward taxable supplies (other than zero rated, nil rated and exempted)",
      "Total Taxable Value": Number(net_outward_taxable.toFixed(2)),
      "Integrated Tax": Number(net_outward_igst.toFixed(2)),
      "Central Tax": Number(net_outward_cgst.toFixed(2)),
      "State/UT Tax": Number(net_outward_sgst.toFixed(2)),
      "Cess": 0.00
    },
    {
      "Nature of Supplies": "(b) Outward taxable supplies (zero rated)",
      "Total Taxable Value": 0.00,
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "Nature of Supplies": "(c) Other outward supplies (Nil rated, exempted)",
      "Total Taxable Value": 0.00,
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "Nature of Supplies": "(d) Inward supplies liable to reverse charge",
      "Total Taxable Value": 0.00,
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "Nature of Supplies": "(e) Non-GST outward supplies",
      "Total Taxable Value": 0.00,
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    }
  ];

  // 6. Construct Section 4: Eligible Input Tax Credit (ITC)
  const eligible_itc_4 = [
    {
      "ITC Details": "(A) ITC Available (whether in full or part)",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (1) Import of goods",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (2) Import of services",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (3) Inward supplies liable to reverse charge",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (4) Inward supplies from Input Service Distributor (ISD)",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (5) All other ITC (Purchases / Expenses)",
      "Integrated Tax": Number(total_itc_igst.toFixed(2)),
      "Central Tax": Number(total_itc_cgst.toFixed(2)),
      "State/UT Tax": Number(total_itc_sgst.toFixed(2)),
      "Cess": 0.00
    },
    {
      "ITC Details": "(B) ITC Reversed",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (1) As per rules 42 & 43 of CGST Rules",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (2) Others",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "(C) Net ITC Available (A - B)",
      "Integrated Tax": Number(net_itc_igst.toFixed(2)),
      "Central Tax": Number(net_itc_cgst.toFixed(2)),
      "State/UT Tax": Number(net_itc_sgst.toFixed(2)),
      "Cess": 0.00
    },
    {
      "ITC Details": "(D) Ineligible ITC",
      "Integrated Tax": 0.00,
      "Central Tax": 0.00,
      "State/UT Tax": 0.00,
      "Cess": 0.00
    },
    {
      "ITC Details": "  (1) As per section 17(5) (Ineligible/Blocked ITC: Expired/written-off stock & non-business supplies)",
      "Integrated Tax": Number(blocked_17_5_igst.toFixed(2)),
      "Central Tax": Number(blocked_17_5_cgst.toFixed(2)),
      "State/UT Tax": Number(blocked_17_5_sgst.toFixed(2)),
      "Cess": 0.00
    }
  ];

  // 7. Construct Section 5: Values of exempt, nil-rated and non-GST inward supplies
  const exempt_5 = [
    {
      "Nature of supplies": "From a supplier under composition scheme, Exempt & Nil rated inward supply",
      "Inter-state supplies": 0.00,
      "Intra-state supplies": 0.00
    },
    {
      "Nature of supplies": "Non-GST supply",
      "Inter-state supplies": 0.00,
      "Intra-state supplies": 0.00
    }
  ];

  // 8. Construct Section 6.1: Payment of Tax
  const cash_pay_cgst = Math.max(0, net_outward_cgst - net_itc_cgst);
  const cash_pay_sgst = Math.max(0, net_outward_sgst - net_itc_sgst);
  const cash_pay_igst = Math.max(0, net_outward_igst - net_itc_igst);

  const payment_6_1 = [
    {
      "Tax Description": "Integrated Tax (IGST)",
      "Tax Payable": Number(net_outward_igst.toFixed(2)),
      "Paid Through ITC - IGST": Number(Math.min(net_outward_igst, net_itc_igst).toFixed(2)),
      "Paid Through ITC - CGST": 0.00,
      "Paid Through ITC - SGST": 0.00,
      "Tax Paid in Cash": Number(cash_pay_igst.toFixed(2)),
      "Interest": 0.00,
      "Late Fee": 0.00
    },
    {
      "Tax Description": "Central Tax (CGST)",
      "Tax Payable": Number(net_outward_cgst.toFixed(2)),
      "Paid Through ITC - IGST": 0.00,
      "Paid Through ITC - CGST": Number(Math.min(net_outward_cgst, net_itc_cgst).toFixed(2)),
      "Paid Through ITC - SGST": 0.00,
      "Tax Paid in Cash": Number(cash_pay_cgst.toFixed(2)),
      "Interest": 0.00,
      "Late Fee": 0.00
    },
    {
      "Tax Description": "State/UT Tax (SGST)",
      "Tax Payable": Number(net_outward_sgst.toFixed(2)),
      "Paid Through ITC - IGST": 0.00,
      "Paid Through ITC - CGST": 0.00,
      "Paid Through ITC - SGST": Number(Math.min(net_outward_sgst, net_itc_sgst).toFixed(2)),
      "Tax Paid in Cash": Number(cash_pay_sgst.toFixed(2)),
      "Interest": 0.00,
      "Late Fee": 0.00
    }
  ];

  // Create workbook and export with native numbers
  const wb = XLSX.utils.book_new();

  const ws_3_1 = XLSX.utils.json_to_sheet(supplies_3_1);
  const ws_4 = XLSX.utils.json_to_sheet(eligible_itc_4);
  const ws_5 = XLSX.utils.json_to_sheet(exempt_5);
  const ws_6_1 = XLSX.utils.json_to_sheet(payment_6_1);

  XLSX.utils.book_append_sheet(wb, ws_3_1, "3.1 Outward Liability");
  XLSX.utils.book_append_sheet(wb, ws_4, "4 Eligible ITC");
  XLSX.utils.book_append_sheet(wb, ws_5, "5 Exempt Supplies");
  XLSX.utils.book_append_sheet(wb, ws_6_1, "6.1 Payment of Tax");

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  saveAs(blob, `GSTR3B_Report_${period.replace(/\s+/g, '_')}.xlsx`);
}
