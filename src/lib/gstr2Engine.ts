import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { getStoreData, KEYS } from './dataStore';
import { isDateInPeriod } from './gstPeriodUtils';

/**
 * Generates Inward Purchase Register (for GSTR-2B / 3B Reconciliation).
 * Formatted following statutory inward schedule guidelines (Govt GSTR-2 structure)
 * for CA verification, statutory audit, and seamless GSTR-2B inward matching.
 */
export async function generateGSTR2(period: string) {
  // 1. Fetch raw data
  const allPurchases = getStoreData(KEYS.PURCHASES) || [];
  const allDebitNotes = getStoreData(KEYS.DEBIT_NOTES) || getStoreData(KEYS.PURCHASE_RETURNS) || [];
  const sec17_5_settings = getStoreData(KEYS.SEC17_5_SETTINGS) || {};

  const rawPurchases = allPurchases.filter((p: any) => isDateInPeriod(p.date || p.invoice_date, period));
  const rawDebitNotes = allDebitNotes.filter((dn: any) => isDateInPeriod(dn.date, period));

  // 2. Prepare buckets
  const b2b: any[] = [];
  const b2bur: any[] = [];
  const cdnr: any[] = [];
  const cdnur: any[] = [];
  const itc_reversal: any[] = [];
  const hsnMap: Record<string, { desc: string, uqc: string, qty: number, val: number, txval: number, igst: number, cgst: number, sgst: number, rate: number }> = {};

  let totalBlockedCgst = 0;
  let totalBlockedSgst = 0;
  let totalBlockedIgst = 0;

  rawPurchases.forEach((purchase: any) => {
    const total = Number(purchase.amount || purchase.total || purchase.net_amount || 0);
    const taxable = Number(purchase.subTotal || purchase.subtotal || purchase.taxable_value || Math.round(total / 1.12));
    const tax = total - taxable;
    const gstin = (purchase.gstin || '').trim();
    const isRegistered = gstin !== '' && gstin.toLowerCase() !== 'unregistered';
    const state = purchase.state || 'Maharashtra';
    const rate = Number(purchase.rate || 12);

    const cgst = purchase.cgst !== undefined ? Number(purchase.cgst) : (purchase.cgst_amount !== undefined ? Number(purchase.cgst_amount) : (state === 'Maharashtra' ? tax / 2 : 0));
    const sgst = purchase.sgst !== undefined ? Number(purchase.sgst) : (purchase.sgst_amount !== undefined ? Number(purchase.sgst_amount) : (state === 'Maharashtra' ? tax / 2 : 0));
    const igst = purchase.igst !== undefined ? Number(purchase.igst) : (purchase.igst_amount !== undefined ? Number(purchase.igst_amount) : (state !== 'Maharashtra' ? tax : 0));

    // Section 17(5) blocked ITC check
    const isBlocked = Boolean(purchase.is_blocked_itc || purchase.blocked_itc || purchase.ineligible_itc);
    if (isBlocked) {
      totalBlockedCgst += cgst;
      totalBlockedSgst += sgst;
      totalBlockedIgst += igst;
    }

    if (isRegistered) {
      b2b.push({
        "GSTIN of Supplier": gstin,
        "Supplier Name": purchase.supplier || purchase.vendor_name || "Registered Supplier",
        "Invoice Number": purchase.bill_no || purchase.invoice_no || purchase.id,
        "Invoice date": purchase.date || purchase.invoice_date,
        "Invoice Value": Number(total.toFixed(2)),
        "Place Of Supply": state === 'Maharashtra' ? '27-Maharashtra' : '29-Karnataka',
        "Reverse Charge": "N",
        "Rate": rate,
        "Taxable Value": Number(taxable.toFixed(2)),
        "Integrated Tax Paid": Number(igst.toFixed(2)),
        "Central Tax Paid": Number(cgst.toFixed(2)),
        "State/UT Tax Paid": Number(sgst.toFixed(2)),
        "ITC Eligibility": isBlocked ? "Ineligible - Sec 17(5)" : "Inputs",
        "Amount of ITC Integrated Tax": isBlocked ? 0 : Number(igst.toFixed(2)),
        "Amount of ITC Central Tax": isBlocked ? 0 : Number(cgst.toFixed(2)),
        "Amount of ITC State/UT Tax": isBlocked ? 0 : Number(sgst.toFixed(2))
      });
    } else {
      b2bur.push({
        "Supplier Name": purchase.supplier || purchase.vendor_name || "Unregistered Supplier",
        "Invoice Number": purchase.bill_no || purchase.invoice_no || purchase.id,
        "Invoice date": purchase.date || purchase.invoice_date,
        "Invoice Value": Number(total.toFixed(2)),
        "Place Of Supply": state === 'Maharashtra' ? '27-Maharashtra' : '29-Karnataka',
        "Rate": rate,
        "Taxable Value": Number(taxable.toFixed(2)),
        "Integrated Tax Paid": Number(igst.toFixed(2)),
        "Central Tax Paid": Number(cgst.toFixed(2)),
        "State/UT Tax Paid": Number(sgst.toFixed(2))
      });
    }

    // Accumulate items for HSN
    if (purchase.items && Array.isArray(purchase.items)) {
      purchase.items.forEach((item: any) => {
        const hsn = item.hsn_code || "30049099";
        if (!hsnMap[hsn]) {
          hsnMap[hsn] = {
            desc: item.name || "Medicaments",
            uqc: "NOS",
            qty: 0,
            val: 0,
            txval: 0,
            igst: 0,
            cgst: 0,
            sgst: 0,
            rate
          };
        }
        const itemQty = Number(item.qty || 1);
        const itemVal = Number(item.val || (item.purchase_price ? item.purchase_price * itemQty : taxable));
        const itemTax = itemVal * (rate / 100);

        hsnMap[hsn].qty += itemQty;
        hsnMap[hsn].txval += itemVal;
        hsnMap[hsn].val += (itemVal + itemTax);
        hsnMap[hsn].igst += (state !== 'Maharashtra' ? itemTax : 0);
        hsnMap[hsn].cgst += (state === 'Maharashtra' ? itemTax / 2 : 0);
        hsnMap[hsn].sgst += (state === 'Maharashtra' ? itemTax / 2 : 0);
      });
    } else {
      const hsn = "30049099";
      if (!hsnMap[hsn]) {
        hsnMap[hsn] = {
          desc: "Medicaments / Pharma Formulations",
          uqc: "NOS",
          qty: 1,
          val: total,
          txval: taxable,
          igst: igst,
          cgst: cgst,
          sgst: sgst,
          rate
        };
      } else {
        hsnMap[hsn].qty += 1;
        hsnMap[hsn].txval += taxable;
        hsnMap[hsn].val += total;
        hsnMap[hsn].igst += igst;
        hsnMap[hsn].cgst += cgst;
        hsnMap[hsn].sgst += sgst;
      }
    }
  });

  rawDebitNotes.forEach((dn: any) => {
    const total = Number(dn.amount || dn.total || 0);
    const taxable = Number(dn.subTotal || dn.subtotal || Math.round(total / 1.12));
    const tax = total - taxable;
    const gstin = (dn.gstin || '').trim();
    const state = dn.state || 'Maharashtra';
    const rate = Number(dn.rate || 12);

    const cgst = dn.cgst !== undefined ? Number(dn.cgst) : (state === 'Maharashtra' ? tax / 2 : 0);
    const sgst = dn.sgst !== undefined ? Number(dn.sgst) : (state === 'Maharashtra' ? tax / 2 : 0);
    const igst = dn.igst !== undefined ? Number(dn.igst) : (state !== 'Maharashtra' ? tax : 0);

    const isRegistered = gstin !== '' && gstin.toLowerCase() !== 'unregistered';

    const noteRecord = {
      "Note/Refund Voucher Number": dn.note_no || dn.id,
      "Note/Refund Voucher date": dn.date,
      "Invoice Number": dn.original_bill_no || "SUP-INFLOW",
      "Invoice date": dn.original_date || dn.date,
      "Document Type": "D",
      "Note Value": Number(total.toFixed(2)),
      "Rate": rate,
      "Taxable Value": Number(taxable.toFixed(2)),
      "Integrated Tax": Number(igst.toFixed(2)),
      "Central Tax": Number(cgst.toFixed(2)),
      "State/UT Tax": Number(sgst.toFixed(2))
    };

    if (isRegistered) {
      cdnr.push({
        "GSTIN of Supplier": gstin,
        ...noteRecord
      });
    } else {
      cdnur.push(noteRecord);
    }
  });

  // Convert HSN Map to Array with native numbers
  const hsnSummary = Object.keys(hsnMap).map(hsn => ({
    "HSN": hsn,
    "Description": hsnMap[hsn].desc,
    "UQC": hsnMap[hsn].uqc,
    "Total Quantity": Number(hsnMap[hsn].qty.toFixed(2)),
    "Total Value": Number(hsnMap[hsn].val.toFixed(2)),
    "Rate": hsnMap[hsn].rate,
    "Taxable Value": Number(hsnMap[hsn].txval.toFixed(2)),
    "Integrated Tax Amount": Number(hsnMap[hsn].igst.toFixed(2)),
    "Central Tax Amount": Number(hsnMap[hsn].cgst.toFixed(2)),
    "State/UT Tax Amount": Number(hsnMap[hsn].sgst.toFixed(2))
  }));

  // Standard Section 17(5) and Rule 42 reversals
  itc_reversal.push({
    "Rule/Section": "As per Section 17(5) of CGST Act (Blocked ITC: Expired/damaged stock write-offs & ineligible supplies)",
    "Integrated Tax": Number(totalBlockedIgst.toFixed(2)),
    "Central Tax": Number(totalBlockedCgst.toFixed(2)),
    "State/UT Tax": Number(totalBlockedSgst.toFixed(2)),
    "Cess": 0.00
  });
  itc_reversal.push({
    "Rule/Section": "As per Rule 42 & 43 of CGST Rules (Common credit reversal)",
    "Integrated Tax": 0.00,
    "Central Tax": 0.00,
    "State/UT Tax": 0.00,
    "Cess": 0.00
  });

  // Fallback row for non-empty worksheet view if empty
  if (b2b.length === 0) {
    b2b.push({ "GSTIN of Supplier": "", "Supplier Name": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Reverse Charge": "", "Rate": 0, "Taxable Value": 0.00, "Integrated Tax Paid": 0.00, "Central Tax Paid": 0.00, "State/UT Tax Paid": 0.00, "ITC Eligibility": "", "Amount of ITC Integrated Tax": 0.00, "Amount of ITC Central Tax": 0.00, "Amount of ITC State/UT Tax": 0.00 });
  }
  if (b2bur.length === 0) {
    b2bur.push({ "Supplier Name": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Rate": 0, "Taxable Value": 0.00, "Integrated Tax Paid": 0.00, "Central Tax Paid": 0.00, "State/UT Tax Paid": 0.00 });
  }
  if (cdnr.length === 0) {
    cdnr.push({ "GSTIN of Supplier": "", "Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Invoice Number": "", "Invoice date": "", "Document Type": "", "Note Value": 0.00, "Rate": 0, "Taxable Value": 0.00, "Integrated Tax": 0.00, "Central Tax": 0.00, "State/UT Tax": 0.00 });
  }
  if (cdnur.length === 0) {
    cdnur.push({ "Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Invoice Number": "", "Invoice date": "", "Document Type": "", "Note Value": 0.00, "Rate": 0, "Taxable Value": 0.00, "Integrated Tax": 0.00, "Central Tax": 0.00, "State/UT Tax": 0.00 });
  }
  if (hsnSummary.length === 0) {
    hsnSummary.push({ "HSN": "", "Description": "", "UQC": "", "Total Quantity": 0, "Total Value": 0.00, "Rate": 0, "Taxable Value": 0.00, "Integrated Tax Amount": 0.00, "Central Tax Amount": 0.00, "State/UT Tax Amount": 0.00 });
  }

  // Create workbook and export with native number support
  const wb = XLSX.utils.book_new();

  const ws_b2b = XLSX.utils.json_to_sheet(b2b);
  const ws_b2bur = XLSX.utils.json_to_sheet(b2bur);
  const ws_cdnr = XLSX.utils.json_to_sheet(cdnr);
  const ws_cdnur = XLSX.utils.json_to_sheet(cdnur);
  const ws_itc = XLSX.utils.json_to_sheet(itc_reversal);
  const ws_hsn = XLSX.utils.json_to_sheet(hsnSummary);

  XLSX.utils.book_append_sheet(wb, ws_b2b, "b2b");
  XLSX.utils.book_append_sheet(wb, ws_b2bur, "b2bur");
  XLSX.utils.book_append_sheet(wb, ws_cdnr, "cdnr");
  XLSX.utils.book_append_sheet(wb, ws_cdnur, "cdnur");
  XLSX.utils.book_append_sheet(wb, ws_itc, "itc_reversal");
  XLSX.utils.book_append_sheet(wb, ws_hsn, "hsn");

  const wbout = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: 'application/octet-stream' });
  // Rebranded filename for CA audit and statutory compliance
  saveAs(blob, `Inward_Purchase_Register_GSTR2B_Recon_${period.replace(/\s+/g, '_')}.xlsx`);
}
