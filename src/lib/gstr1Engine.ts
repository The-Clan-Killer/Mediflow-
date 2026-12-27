import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { getStoreData, KEYS } from './dataStore';
import { isDateInPeriod } from './gstPeriodUtils';

// State POS mapping table matching official government standards
const STATE_CODES: Record<string, string> = {
  "jammu & kashmir": "01-Jammu & Kashmir",
  "himachal pradesh": "02-Himachal Pradesh",
  "punjab": "03-Punjab",
  "chandigarh": "04-Chandigarh",
  "uttarakhand": "05-Uttarakhand",
  "haryana": "06-Haryana",
  "delhi": "07-Delhi",
  "rajasthan": "08-Rajasthan",
  "uttar pradesh": "09-Uttar Pradesh",
  "bihar": "10-Bihar",
  "sikkim": "11-Sikkim",
  "arunachal pradesh": "12-Arunachal Pradesh",
  "nagaland": "13-Nagaland",
  "manipur": "14-Manipur",
  "mizoram": "15-Mizoram",
  "tripura": "16-Tripura",
  "meghalaya": "17-Meghalaya",
  "assam": "18-Assam",
  "west bengal": "19-West Bengal",
  "jharkhand": "20-Jharkhand",
  "odisha": "21-Odisha",
  "chhattisgarh": "22-Chhattisgarh",
  "madhya pradesh": "23-Madhya Pradesh",
  "gujarat": "24-Gujarat",
  "daman & diu": "25-Daman & Diu",
  "maharashtra": "27-Maharashtra",
  "karnataka": "29-Karnataka",
  "goa": "30-Goa",
  "lakshdweep": "31-Lakshdweep",
  "kerala": "32-Kerala",
  "tamil nadu": "33-Tamil Nadu",
  "puducherry": "34-Puducherry",
  "andaman & nicobar": "35-Andaman & Nicobar Islands",
  "telangana": "36-Telangana",
  "andhra pradesh": "37-Andhra Pradesh",
  "ladakh": "38-Ladakh"
};

function getPOS(stateName: string): string {
  if (!stateName) return "27-Maharashtra";
  const clean = stateName.trim().toLowerCase();
  return STATE_CODES[clean] || "27-Maharashtra";
}

function formatDate(dateStr: string): string {
  if (!dateStr) return "";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}-${month}-${year}`;
  } catch (e) {
    return dateStr;
  }
}

function getPOSFromSale(sale: any, gstin: string): string {
  if (gstin && gstin.length >= 2) {
    const code = gstin.substring(0, 2);
    const matchedState = Object.values(STATE_CODES).find(v => v.startsWith(code));
    if (matchedState) return matchedState;
  }
  const stateStr = sale.state || sale.customer_state || "";
  if (stateStr) {
    return getPOS(stateStr);
  }
  return "27-Maharashtra";
}

export async function generateGSTR1(periodStr: string) {
  // 1. Transaction Databases
  const allSales = getStoreData(KEYS.SALES) || [];
  const allCreditNotes = getStoreData(KEYS.CREDIT_NOTES) || getStoreData(KEYS.RETURNS) || [];
  const rawSales = allSales.filter((s: any) => isDateInPeriod(s.date, periodStr));
  const rawCreditNotes = allCreditNotes.filter((cn: any) => isDateInPeriod(cn.date, periodStr));
  const customersList = getStoreData(KEYS.CUSTOMERS) || [];

  // Group mappings
  const b2b_sez_de_records: any[] = [];
  const b2cl_records: any[] = [];
  
  // B2C Small consolidated groups
  const b2cs_groups: Record<string, { type: 'OE', pos: string, rate: number, txval: number, cess: number }> = {};
  
  // Credit Notes records
  const cdnr_records: any[] = [];
  const cdnur_records: any[] = [];

  // HSN summary split by B2B and B2C
  const hsn_b2b_map: Record<string, { desc: string, uqc: string, qty: number, val: number, txval: number, igst: number, cgst: number, sgst: number, rate: number }> = {};
  const hsn_b2c_map: Record<string, { desc: string, uqc: string, qty: number, val: number, txval: number, igst: number, cgst: number, sgst: number, rate: number }> = {};

  // Loop raw sales and compile into standard formats
  rawSales.forEach((sale: any) => {
    const custName = sale.customer_name || sale.customer || "Cash Customer";
    let gstin = sale.customer_gstin || sale.gstin || "";
    
    // Look up customer from master table if unregistered status exists
    if (!gstin && custName) {
      const cust = customersList.find((c: any) => c.name === custName);
      if (cust && cust.gstin && cust.gstin !== "Unregistered") {
        gstin = cust.gstin;
      }
    }

    const pos = getPOSFromSale(sale, gstin);
    const invoiceNo = sale.bill_no || sale.id || "INV-000";
    const invoiceDate = sale.date || new Date().toISOString().split('T')[0];
    const grossValue = Number(sale.net_amount || sale.total || 0);

    const items = sale.items || [];
    const rateGroups: Record<number, { taxableValue: number, cgstAmount: number, sgstAmount: number, igstAmount: number, cessAmount: number, itemsList: any[] }> = {};

    if (items.length > 0) {
      items.forEach((item: any) => {
        const itemRate = Number(item.igst_pct || (item.cgst_pct + item.sgst_pct) || item.rate || 12);
        if (!rateGroups[itemRate]) {
          rateGroups[itemRate] = { taxableValue: 0, cgstAmount: 0, sgstAmount: 0, igstAmount: 0, cessAmount: 0, itemsList: [] };
        }
        rateGroups[itemRate].taxableValue += Number(item.taxable_value || item.subTotal || item.val || 0);
        rateGroups[itemRate].cgstAmount += Number(item.cgst_amount || item.cgst || 0);
        rateGroups[itemRate].sgstAmount += Number(item.sgst_amount || item.sgst || 0);
        rateGroups[itemRate].igstAmount += Number(item.igst_amount || item.igst || 0);
        rateGroups[itemRate].cessAmount += Number(item.cess_amount || item.cess || 0);
        rateGroups[itemRate].itemsList.push(item);
      });
    } else {
      const saleRate = Number(sale.rate || 12);
      rateGroups[saleRate] = {
        taxableValue: Number(sale.subtotal || sale.subTotal || sale.taxable_value || grossValue / 1.12),
        cgstAmount: Number(sale.cgst_total || sale.cgst || 0),
        sgstAmount: Number(sale.sgst_total || sale.sgst || 0),
        igstAmount: Number(sale.igst_total || sale.igst || 0),
        cessAmount: Number(sale.cess_total || sale.cess || 0),
        itemsList: []
      };
    }

    Object.keys(rateGroups).forEach((rateStr) => {
      const rate = Number(rateStr);
      const group = rateGroups[rate];

      if (gstin && gstin !== "Unregistered") {
        // B2B Record
        b2b_sez_de_records.push([
          gstin,
          custName,
          invoiceNo,
          formatDate(invoiceDate),
          grossValue,
          pos,
          "N",
          "",
          "Regular B2B",
          "",
          rate,
          group.taxableValue,
          group.cessAmount
        ]);

        // HSN Summary B2B
        group.itemsList.forEach((item: any) => {
          const itemHsn = item.hsn_code || "30049099";
          const hsnDesc = item.item_name || item.name || "Medicaments";
          if (!hsn_b2b_map[itemHsn]) {
            hsn_b2b_map[itemHsn] = { desc: hsnDesc, uqc: "NOS-NUMBERS", qty: 0, val: 0, txval: 0, igst: 0, cgst: 0, sgst: 0, rate };
          }
          hsn_b2b_map[itemHsn].qty += Number(item.qty || 1);
          hsn_b2b_map[itemHsn].txval += Number(item.taxable_value || item.subTotal || item.val || 0);
          hsn_b2b_map[itemHsn].igst += Number(item.igst_amount || item.igst || 0);
          hsn_b2b_map[itemHsn].cgst += Number(item.cgst_amount || item.cgst || 0);
          hsn_b2b_map[itemHsn].sgst += Number(item.sgst_amount || item.sgst || 0);
          hsn_b2b_map[itemHsn].val += Number(item.net_amount || item.total || (item.taxable_value * (1 + rate / 100)) || 0);
        });
      } else {
        // B2C Supply (Unregistered)
        const isInterstate = pos !== "27-Maharashtra";
        if (grossValue > 250000 && isInterstate) {
          // B2C Large (B2CL)
          b2cl_records.push([
            invoiceNo,
            formatDate(invoiceDate),
            grossValue,
            pos,
            "",
            rate,
            group.taxableValue,
            group.cessAmount,
            ""
          ]);
        } else {
          // B2C Small (B2CS) Consolidated Group
          const key = `${pos}_${rate}`;
          if (!b2cs_groups[key]) {
            b2cs_groups[key] = { type: "OE", pos, rate, txval: 0, cess: 0 };
          }
          b2cs_groups[key].txval += group.taxableValue;
          b2cs_groups[key].cess += group.cessAmount;
        }

        // HSN Summary B2C
        group.itemsList.forEach((item: any) => {
          const itemHsn = item.hsn_code || "30049099";
          const hsnDesc = item.item_name || item.name || "Medicaments";
          if (!hsn_b2c_map[itemHsn]) {
            hsn_b2c_map[itemHsn] = { desc: hsnDesc, uqc: "NOS-NUMBERS", qty: 0, val: 0, txval: 0, igst: 0, cgst: 0, sgst: 0, rate };
          }
          hsn_b2c_map[itemHsn].qty += Number(item.qty || 1);
          hsn_b2c_map[itemHsn].txval += Number(item.taxable_value || item.subTotal || item.val || 0);
          hsn_b2c_map[itemHsn].igst += Number(item.igst_amount || item.igst || 0);
          hsn_b2c_map[itemHsn].cgst += Number(item.cgst_amount || item.cgst || 0);
          hsn_b2c_map[itemHsn].sgst += Number(item.sgst_amount || item.sgst || 0);
          hsn_b2c_map[itemHsn].val += Number(item.net_amount || item.total || (item.taxable_value * (1 + rate / 100)) || 0);
        });
      }
    });
  });

  // Loop Credit Notes
  rawCreditNotes.forEach((cn: any) => {
    const custName = cn.customer_name || cn.customer || "Cash Customer";
    let gstin = cn.customer_gstin || cn.gstin || "";
    if (!gstin && custName) {
      const cust = customersList.find((c: any) => c.name === custName);
      if (cust && cust.gstin && cust.gstin !== "Unregistered") {
        gstin = cust.gstin;
      }
    }

    const pos = getPOSFromSale(cn, gstin);
    const noteNo = cn.note_no || cn.id || cn.return_no || "CN-000";
    const noteDate = cn.date || new Date().toISOString().split('T')[0];
    const totalVal = Number(cn.amount || cn.net_amount || cn.total || 0);
    const taxableVal = Number(cn.subtotal || cn.subTotal || cn.taxable_value || totalVal / 1.12);
    const rate = Number(cn.rate || 12);
    const cess = Number(cn.cess_total || cn.cess || 0);

    if (gstin && gstin !== "Unregistered") {
      cdnr_records.push([
        gstin,
        custName,
        noteNo,
        formatDate(noteDate),
        "C",
        pos,
        "N",
        "Regular",
        totalVal,
        "",
        rate,
        taxableVal,
        cess
      ]);
    } else {
      const isInterstate = pos !== "27-Maharashtra";
      const urType = (totalVal > 250000 && isInterstate) ? "B2CL" : "B2CS";
      cdnur_records.push([
        urType,
        noteNo,
        formatDate(noteDate),
        "C",
        pos,
        totalVal,
        "",
        rate,
        taxableVal,
        cess
      ]);
    }
  });

  // Format B2CS consolidated rows
  const b2cs_records: any[] = Object.values(b2cs_groups).map(g => [
    g.type,
    g.pos,
    "",
    g.rate,
    g.txval,
    g.cess,
    ""
  ]);

  // Format HSN B2B and B2C summaries
  const hsn_b2b_records = Object.keys(hsn_b2b_map).map(hsn => {
    const info = hsn_b2b_map[hsn];
    return [
      hsn,
      info.desc,
      info.uqc,
      info.qty,
      info.val,
      info.rate,
      info.txval,
      info.igst,
      info.cgst,
      info.sgst,
      ""
    ];
  });

  const hsn_b2c_records = Object.keys(hsn_b2c_map).map(hsn => {
    const info = hsn_b2c_map[hsn];
    return [
      hsn,
      info.desc,
      info.uqc,
      info.qty,
      info.val,
      info.rate,
      info.txval,
      info.igst,
      info.cgst,
      info.sgst,
      ""
    ];
  });

  // Document Summary record range
  let minInvoiceNo = "";
  let maxInvoiceNo = "";
  const totalDocs = rawSales.length;
  if (totalDocs > 0) {
    const sortedBills = [...rawSales].map(s => s.bill_no || s.id || "").filter(Boolean).sort();
    if (sortedBills.length > 0) {
      minInvoiceNo = sortedBills[0];
      maxInvoiceNo = sortedBills[sortedBills.length - 1];
    }
  }

  const docs_records: any[] = [];
  if (totalDocs > 0) {
    docs_records.push([
      "Invoices for outward supply",
      minInvoiceNo,
      maxInvoiceNo,
      totalDocs,
      0 // Cancelled
    ]);
  }

  // --- SHEET BUILDERS WITH GOVERNMENT CELL STRUCTURES (FIRST 4 ROWS SUMMARY HEADERS) ---
  const workbook = XLSX.utils.book_new();

  // 1. HELP INSTRUCTION SHEET
  const help_rows = [
    ["Invoice & other data upload format for GSTR-1", "", "", "", "", "", "", "", "", ""],
    ["Introduction to Excel based template", "", "", "", "", "", "", "", "", ""],
    ["This offline spreadsheet lets you record outward supplies details Offline.", "", "", "", "", "", "", "", "", ""],
    ["", "", "", "", "", "", "", "", "", ""],
    ["Understanding the Excel worksheets:", "", "", "", "", "", "", "", "", ""],
    ["a) Ensure all mandatory (*) columns are filled properly.", "", "", "", "", "", "", "", "", ""],
    ["b) In the 'b2b,sez,de' sheet, enter details of invoices of taxable outward supplies.", "", "", "", "", "", "", "", "", ""],
    ["c) In the 'hsn(b2b)' and 'hsn(b2c)' sheets, enter HSN-wise summary of goods or services.", "", "", "", "", "", "", "", "", ""],
    ["d) Always double check the totals and GSTIN formats before generating the JSON file.", "", "", "", "", "", "", "", "", ""]
  ];
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(help_rows), "Help Instruction");

  // Helper function to build official rows with Row 1-3 Summary headers and Row 4 columns
  const buildOfficialSheet = (
    title: string,
    summaryHeaders: string[],
    summaryVals: any[],
    columnHeaders: string[],
    dataRows: any[]
  ) => {
    const sheetAoa: any[] = [
      [title, ...Array(columnHeaders.length - 1).fill(""), "HELP"],
      summaryHeaders,
      summaryVals,
      columnHeaders,
      ...dataRows
    ];
    return XLSX.utils.aoa_to_sheet(sheetAoa);
  };

  // 2. b2b,sez,de
  const unique_recipients_b2b = new Set(b2b_sez_de_records.map(r => r[0])).size;
  const unique_invoices_b2b = new Set(b2b_sez_de_records.map(r => r[2])).size;
  const total_invoice_val_b2b = b2b_sez_de_records.reduce((acc, r) => acc + Number(r[4] || 0), 0);
  const total_taxable_val_b2b = b2b_sez_de_records.reduce((acc, r) => acc + Number(r[11] || 0), 0);
  const total_cess_b2b = b2b_sez_de_records.reduce((acc, r) => acc + Number(r[12] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2B, SEZ, DE (4A, 4B, 4C, 6B, 6C)",
    ["No. of Recipients", "", "No. of Invoices", "", "Total Invoice Value", "", "", "", "", "", "", "Total Taxable Value", "Total Cess"],
    [unique_recipients_b2b, "", unique_invoices_b2b, "", total_invoice_val_b2b, "", "", "", "", "", "", total_taxable_val_b2b, total_cess_b2b],
    ["GSTIN/UIN of Recipient", "Receiver Name", "Invoice Number", "Invoice date", "Invoice Value", "Place Of Supply", "Reverse Charge", "Applicable % of Tax Rate", "Invoice Type", "E-Commerce GSTIN", "Rate", "Taxable Value", "Cess Amount"],
    b2b_sez_de_records
  ), "b2b,sez,de");

  // 3. b2ba (Amended B2B) - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2BA",
    ["No. of Recipients", "", "No. of Invoices", "", "", "", "Total Invoice Value", "", "", "", "", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", 0, "", "", "", 0.00, "", "", "", "", "", "", 0.00, 0.00],
    ["GSTIN/UIN of Recipient", "Receiver Name", "Original Invoice Number", "Original Invoice date", "Revised Invoice Number", "Revised Invoice date", "Invoice Value", "Place Of Supply", "Reverse Charge", "Applicable % of Tax Rate", "Invoice Type", "E-Commerce GSTIN", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "b2ba");

  // 4. b2cl
  const unique_invoices_b2cl = new Set(b2cl_records.map(r => r[0])).size;
  const total_invoice_val_b2cl = b2cl_records.reduce((acc, r) => acc + Number(r[2] || 0), 0);
  const total_taxable_val_b2cl = b2cl_records.reduce((acc, r) => acc + Number(r[6] || 0), 0);
  const total_cess_b2cl = b2cl_records.reduce((acc, r) => acc + Number(r[7] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2CL(5)",
    ["No. of Invoices", "", "Total Invoice Value", "", "", "", "Total Taxable Value", "Total Cess"],
    [unique_invoices_b2cl, "", total_invoice_val_b2cl, "", "", "", total_taxable_val_b2cl, total_cess_b2cl],
    ["Invoice Number", "Invoice date", "Invoice Value", "Place Of Supply", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount", "E-Commerce GSTIN"],
    b2cl_records
  ), "b2cl");

  // 5. b2cla (Amended B2CL) - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2CLA",
    ["No. of Invoices", "", "", "", "", "Total Inv Value", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", "", "", "", 0.00, "", "", 0.00, 0.00],
    ["Original Invoice Number", "Original Invoice date", "Original Place Of Supply", "Revised Invoice Number", "Revised Invoice date", "Invoice Value", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount", "E-Commerce GSTIN"],
    []
  ), "b2cla");

  // 6. b2cs
  const total_taxable_val_b2cs = b2cs_records.reduce((acc, r) => acc + Number(r[4] || 0), 0);
  const total_cess_b2cs = b2cs_records.reduce((acc, r) => acc + Number(r[5] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2CS(7)",
    ["", "", "", "", "Total Taxable Value", "Total Cess"],
    ["", "", "", "", total_taxable_val_b2cs, total_cess_b2cs],
    ["Type", "Place Of Supply", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount", "E-Commerce GSTIN"],
    b2cs_records
  ), "b2cs");

  // 7. b2csa (Amended B2CS) - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For B2CSA",
    ["", "", "", "", "", "", "Total Taxable Value", "Total Cess"],
    ["", "", "", "", "", "", 0.00, 0.00],
    ["Financial Year", "Original Month", "Place Of Supply", "Type", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount", "E-Commerce GSTIN"],
    []
  ), "b2csa");

  // 8. cdnr
  const unique_recipients_cdnr = new Set(cdnr_records.map(r => r[0])).size;
  const unique_notes_cdnr = new Set(cdnr_records.map(r => r[2])).size;
  const total_note_val_cdnr = cdnr_records.reduce((acc, r) => acc + Number(r[8] || 0), 0);
  const total_taxable_val_cdnr = cdnr_records.reduce((acc, r) => acc + Number(r[11] || 0), 0);
  const total_cess_cdnr = cdnr_records.reduce((acc, r) => acc + Number(r[12] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For CDNR(9B)",
    ["No. of Recipients", "", "No. of Notes", "", "", "", "", "", "Total Note Value", "", "", "Total Taxable Value", "Total Cess"],
    [unique_recipients_cdnr, "", unique_notes_cdnr, "", "", "", "", "", total_note_val_cdnr, "", "", total_taxable_val_cdnr, total_cess_cdnr],
    ["GSTIN/UIN of Recipient", "Receiver Name", "Note Number", "Note Date", "Note Type", "Place Of Supply", "Reverse Charge", "Note Supply Type", "Note Value", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount"],
    cdnr_records
  ), "cdnr");

  // 9. cdnra (Amended CDNR) - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For CDNRA",
    ["No. of Recipients", "", "No. of Notes/Vouchers", "", "", "", "", "", "", "", "Total Note Value", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", 0, "", "", "", "", "", "", "", 0.00, "", "", 0.00, 0.00],
    ["GSTIN/UIN of Recipient", "Receiver Name", "Original Note Number", "Original Note Date", "Revised Note Number", "Revised Note Date", "Note Type", "Place Of Supply", "Reverse Charge", "Note Supply Type", "Note Value", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "cdnra");

  // 10. cdnur
  const unique_notes_cdnur = new Set(cdnur_records.map(r => r[1])).size;
  const total_note_val_cdnur = cdnur_records.reduce((acc, r) => acc + Number(r[5] || 0), 0);
  const total_taxable_val_cdnur = cdnur_records.reduce((acc, r) => acc + Number(r[8] || 0), 0);
  const total_cess_cdnur = cdnur_records.reduce((acc, r) => acc + Number(r[9] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For CDNUR(9B)",
    ["", "No. of Notes/Vouchers", "", "", "", "Total Note Value", "", "", "Total Taxable Value", "Total Cess"],
    ["", unique_notes_cdnur, "", "", "", total_note_val_cdnur, "", "", total_taxable_val_cdnur, total_cess_cdnur],
    ["UR Type", "Note Number", "Note Date", "Note Type", "Place Of Supply", "Note Value", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount"],
    cdnur_records
  ), "cdnur");

  // 11. cdnura (Amended CDNUR) - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For CDNURA",
    ["", "No. of Notes/Vouchers", "", "", "", "", "", "Total Note Value", "", "", "Total Taxable Value", "Total Cess"],
    ["", 0, "", "", "", "", "", 0.00, "", "", 0.00, 0.00],
    ["UR Type", "Original Note Number", "Original Note Date", "Revised Note Number", "Revised Note Date", "Note Type", "Place Of Supply", "Note Value", "Applicable % of Tax Rate", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "cdnura");

  // 12. exp - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For EXP(6)",
    ["", "No. of Invoices", "", "Total Invoice Value", "", "No. of Shipping Bill", "", "", "", "Total Taxable Value"],
    ["", 0, "", 0.00, "", 0, "", "", "", 0.00],
    ["Export Type", "Invoice Number", "Invoice date", "Invoice Value", "Port Code", "Shipping Bill Number", "Shipping Bill Date", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "exp");

  // 13. expa - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For EXPA",
    ["", "No. of Invoices", "", "", "", "Total Invoice Value", "", "No. of Shipping Bill", "", "", "Total Taxable Value", "Total Cess"],
    ["", 0, "", "", "", 0.00, "", 0, "", "", 0.00, 0.00],
    ["Export Type", "Original Invoice Number", "Original Invoice date", "Revised Invoice Number", "Revised Invoice date", "Invoice Value", "Port Code", "Shipping Bill Number", "Shipping Bill Date", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "expa");

  // 15. at - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Advance Received (Tax Liability)",
    ["", "", "", "Total Advance Received", "Total Cess"],
    ["", "", "", 0.00, 0.00],
    ["Place Of Supply", "Applicable % of Tax Rate", "Rate", "Gross Advance Received", "Cess Amount"],
    []
  ), "at");

  // 15. ata - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Amended Tax Liability on advances",
    ["", "", "", "", "", "Total Advance Received", "Total Cess"],
    ["", "", "", "", "", 0.00, 0.00],
    ["Financial Year", "Original Month", "Original Place Of Supply", "Applicable % of Tax Rate", "Rate", "Gross Advance Received", "Cess Amount"],
    []
  ), "ata");

  // 16. atadj - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Advance Adjusted (Refund)",
    ["", "", "", "Total Advance Adjusted", "Total Cess"],
    ["", "", "", 0.00, 0.00],
    ["Place Of Supply", "Applicable % of Tax Rate", "Rate", "Gross Advance Adjusted", "Cess Amount"],
    []
  ), "atadj");

  // 17. atadja - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Amendement Of Adjustment of advance",
    ["", "", "", "", "", "Total Advance Adjusted", "Total Cess"],
    ["", "", "", "", "", 0.00, 0.00],
    ["Financial Year", "Original Month", "Original Place Of Supply", "Applicable % of Tax Rate", "Rate", "Gross Advance Adjusted", "Cess Amount"],
    []
  ), "atadja");

  // 18. exemp - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Nil rated, exempted and non GST outward supplies",
    ["", "Total Nil Rated Supplies", "Total Exempted Supplies", "Total Non-GST Supplies"],
    ["", 0.00, 0.00, 0.00],
    ["Description", "Nil Rated Supplies", "Exempted(other than nil rated/non-GST supply)", "Non-GST Supplies"],
    [
      ["Inter-State supplies to registered person", 0, 0, 0],
      ["Intra-State supplies to registered person", 0, 0, 0],
      ["Inter-State supplies to unregistered person", 0, 0, 0],
      ["Intra-State supplies to unregistered person", 0, 0, 0]
    ]
  ), "exemp");

  // 19. hsn(b2b)
  const unique_hsn_b2b = new Set(hsn_b2b_records.map(r => r[0])).size;
  const total_val_hsn_b2b = hsn_b2b_records.reduce((acc, r) => acc + Number(r[4] || 0), 0);
  const total_tax_hsn_b2b = hsn_b2b_records.reduce((acc, r) => acc + Number(r[6] || 0), 0);
  const total_igst_hsn_b2b = hsn_b2b_records.reduce((acc, r) => acc + Number(r[7] || 0), 0);
  const total_cgst_hsn_b2b = hsn_b2b_records.reduce((acc, r) => acc + Number(r[8] || 0), 0);
  const total_sgst_hsn_b2b = hsn_b2b_records.reduce((acc, r) => acc + Number(r[9] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For HSN(12)",
    ["No. of HSN", "", "", "", "Total Value", "", "Total Taxable Value", "Total Integrated Tax", "Total Central Tax", "Total State/UT Tax", "Total Cess"],
    [unique_hsn_b2b, "", "", "", total_val_hsn_b2b, "", total_tax_hsn_b2b, total_igst_hsn_b2b, total_cgst_hsn_b2b, total_sgst_hsn_b2b, 0.00],
    ["HSN", "Description", "UQC", "Total Quantity", "Total Value", "Rate", "Taxable Value", "Integrated Tax Amount", "Central Tax Amount", "State/UT Tax Amount", "Cess Amount"],
    hsn_b2b_records
  ), "hsn(b2b)");

  // 20. hsn(b2c)
  const unique_hsn_b2c = new Set(hsn_b2c_records.map(r => r[0])).size;
  const total_val_hsn_b2c = hsn_b2c_records.reduce((acc, r) => acc + Number(r[4] || 0), 0);
  const total_tax_hsn_b2c = hsn_b2c_records.reduce((acc, r) => acc + Number(r[6] || 0), 0);
  const total_igst_hsn_b2c = hsn_b2c_records.reduce((acc, r) => acc + Number(r[7] || 0), 0);
  const total_cgst_hsn_b2c = hsn_b2c_records.reduce((acc, r) => acc + Number(r[8] || 0), 0);
  const total_sgst_hsn_b2c = hsn_b2c_records.reduce((acc, r) => acc + Number(r[9] || 0), 0);

  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For HSN(12)",
    ["No. of HSN", "", "", "", "Total Value", "", "Total Taxable Value", "Total Integrated Tax", "Total Central Tax", "Total State/UT Tax", "Total Cess"],
    [unique_hsn_b2c, "", "", "", total_val_hsn_b2c, "", total_tax_hsn_b2c, total_igst_hsn_b2c, total_cgst_hsn_b2c, total_sgst_hsn_b2c, 0.00],
    ["HSN", "Description", "UQC", "Total Quantity", "Total Value", "Rate", "Taxable Value", "Integrated Tax Amount", "Central Tax Amount", "State/UT Tax Amount", "Cess Amount"],
    hsn_b2c_records
  ), "hsn(b2c)");

  // 21. docs
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary of documents issued during the tax period",
    ["", "", "", "Total Number", "Total Cancelled"],
    ["", "", "", totalDocs, 0],
    ["Nature of Document", "Sr. No. From", "Sr. No. To", "Total Number", "Cancelled"],
    docs_records
  ), "docs");

  // 22. eco - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies through ECO",
    ["", "No. of E-Commerce Operator", "", "Total Net Value of Supplies", "Total Integrated Tax", "Total Central Tax", "Total State/UT Tax", "Total Cess"],
    ["", 0, "", 0.00, 0.00, 0.00, 0.00, 0.00],
    ["Nature of Supply", "GSTIN of E-Commerce Operator", "E-Commerce Operator Name", "Net value of supplies", "Integrated tax", "Central tax", "State/UT tax", "Cess"],
    []
  ), "eco");

  // 23. ecoa - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Amended Supplies through ECO",
    ["", "", "", "No. of E-Commerce Operator", "", "", "Total Net Value of Supplies", "Total Integrated Tax", "Total Central Tax", "Total State/UT Tax", "Total Cess"],
    ["", "", "", 0, "", "", 0.00, 0.00, 0.00, 0.00, 0.00],
    ["Nature of Supply", "Financial Year", "Original Month/Quarter", "Original GSTIN of E-Commerce Operator", "Revised GSTIN of E-Commerce Operator", "E-Commerce Operator Name", "Revised Net value of supplies", "Integrated tax", "Central tax", "State/UT tax", "Cess"],
    []
  ), "ecoa");

  // 24. ecob2b - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5)-B2B Supplies",
    ["No. of Supplier", "", "No. of Recipients", "", "No. of Documents", "", "Total value of supplies made", "", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", 0, "", 0, "", 0.00, "", "", "", 0.00, 0.00],
    ["Supplier GSTIN/UIN", "Supplier Name", "Recipient GSTIN/UIN", "Recipient Name", "Document Number", "Document Date", "Value of supplies made", "Place Of Supply", "Document type", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecob2b");

  // 25. ecourp2b - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5)-Unregistered Supplier to Registered Recipient",
    ["", "No. of Recipients", "", "No. of Documents", "Total value of supplies made", "", "", "", "Total Taxable Value", "Total Cess"],
    ["", 0, "", 0, 0.00, "", "", "", 0.00, 0.00],
    ["Recipient GSTIN/UIN", "Recipient Name", "Document Number", "Document Date", "Value of supplies made", "Place Of Supply", "Document type", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecourp2b");

  // 26. ecob2c - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5)-Registered Supplier to Unregistered Recipient",
    ["No. of Supplier", "", "", "Total Taxable Value", "", "Total Cess"],
    [0, "", "", 0.00, "", 0.00],
    ["Supplier GSTIN/UIN", "Supplier Name", "Place Of Supply", "Taxable Value", "Rate", "Cess Amount"],
    []
  ), "ecob2c");

  // 27. ecourp2c - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5)-Unregistered Supplier to Unregistered Recipient",
    ["", "Total Taxable Value", "", "Total Cess"],
    ["", 0.00, "", 0.00],
    ["Place Of Supply", "Taxable Value", "Rate", "Cess Amount"],
    []
  ), "ecourp2c");

  // 28. ecoab2b - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5) Amended B2B Supplies",
    ["No. of Supplier", "", "No. of Recipients", "", "No. of Documents", "", "", "", "Total value of supplies made", "", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", 0, "", 0, "", "", "", 0.00, "", "", "", 0.00, 0.00],
    ["Supplier GSTIN/UIN", "Supplier Name", "Recipient GSTIN/UIN", "Recipient Name", "Original Document Number", "Original Document Date", "Revised Document Number", "Revised Document Date", "Value of supplies made", "Place Of Supply", "Document type", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecoab2b");

  // 29. ecoaurp2b - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5) Amended Unregistered Supplier to Registered Recipient",
    ["No. of Recipients", "", "No. of Documents", "", "", "", "Total value of supplies made", "", "", "", "Total Taxable Value", "Total Cess"],
    [0, "", 0, "", "", "", 0.00, "", "", "", 0.00, 0.00],
    ["Recipient GSTIN/UIN", "Recipient Name", "Original Document Number", "Original Document Date", "Revised Document Number", "Revised Document Date", "Value of supplies made", "Place Of Supply", "Document type", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecoaurp2b");

  // 30. ecoab2c - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5) Amended Registered Supplier to Unregistered Recipient",
    ["", "", "No. of Supplier", "", "", "", "Total Taxable Value", "Total Cess"],
    ["", "", 0, "", "", "", 0.00, 0.00],
    ["Financial Year", "Original Month", "Supplier GSTIN/UIN", "Supplier Name", "Place Of Supply", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecoab2c");

  // 31. ecoaurp2c - Empty template
  XLSX.utils.book_append_sheet(workbook, buildOfficialSheet(
    "Summary For Supplies U/s 9(5) Amended Unregistered Supplier to Unregistered Recipient",
    ["", "", "", "", "Total Taxable Value", "Total Cess"],
    ["", "", "", "", 0.00, 0.00],
    ["Financial Year", "Original Month", "Place Of Supply", "Rate", "Taxable Value", "Cess Amount"],
    []
  ), "ecoaurp2c");

  // 32. master LISTS (For Validation Dropdowns)
  const master_rows = [
    ["UQC", "Export Type", "Reverse Charge/Provisional Assessment", "Note Type", "Type", "Tax Rate", "POS", "Invoice Type", "Nature  of Document", "UR Type", "Supply Type", "Month", "Financial Year", "Differential Percentage", "POS96", "Nature of Supply"],
    ["BAG-BAGS", "WOPAY", "N", "C", "OE", 0, "01-Jammu & Kashmir", "Regular B2B", "Invoices for outward supply", "B2CL", "Inter State", "JANUARY", "2017-18", "65.00", "01-Jammu & Kashmir", "Liable to collect tax u/s 52(TCS)"],
    ["BAL-BALE", "WPAY", "Y", "D", "E", 0.1, "02-Himachal Pradesh", "SEZ supplies with payment", "Invoices for inward supply from unregistered person", "EXPWP", "Intra State", "FEBRUARY", "2018-19", "", "02-Himachal Pradesh", "Liable to pay tax u/s 9(5)"],
    ["BDL-BUNDLES", "", "", "", "", 0.25, "03-Punjab", "SEZ supplies without payment", "Revised Invoice", "EXPWOP", "", "MARCH", "2019-20", "", "03-Punjab", ""],
    ["BKL-BUCKLES", "", "", "", "", 1, "04-Chandigarh", "Deemed Exp", "Debit Note", "", "", "APRIL", "2020-21", "", "04-Chandigarh", ""],
    ["BOU-BILLION OF UNITS", "", "", "", "", 1.5, "05-Uttarakhand", "Intra-State supplies attracting", "Credit Note", "", "", "MAY", "2021-22", "", "05-Uttarakhand", ""],
    ["BOX-BOX", "", "", "", "", 3, "06-Haryana", "Regular", "Receipt Voucher", "", "", "JUNE", "2022-23", "", "06-Haryana", ""],
    ["BTL-BOTTLES", "", "", "", "", 5, "07-Delhi", "Deemed Exp", "Payment Voucher", "", "", "JULY", "2023-24", "", "07-Delhi", ""],
    ["BUN-BUNCHES", "", "", "", "", 6, "08-Rajasthan", "SEZ supplies with payment", "Refund Voucher", "", "", "AUGUST", "2024-25", "", "08-Rajasthan", ""],
    ["CAN-CANS", "", "", "", "", 7.5, "09-Uttar Pradesh", "SEZ supplies without payment", "Delivery Challan for job work", "", "", "SEPTEMBER", "2025-26", "", "09-Uttar Pradesh", ""],
    ["CBM-CUBIC METERS", "", "", "", "", 12, "10-Bihar", "", "Delivery Challan for supply on approval", "", "", "OCTOBER", "", "", "10-Bihar", ""],
    ["CCM-CUBIC CENTIMETERS", "", "", "", "", 18, "11-Sikkim", "", "Delivery Challan in case of liquid gas", "", "", "NOVEMBER", "", "", "11-Sikkim", ""],
    ["CMS-CENTIMETERS", "", "", "", "", 28, "12-Arunachal Pradesh", "", "Delivery Challan in case other than supply", "", "", "DECEMBER", "", "", "12-Arunachal Pradesh", ""],
    ["CTN-CARTONS", "", "", "", "", 40, "13-Nagaland", "", "", "", "", "", "", "", "13-Nagaland", ""],
    ["DOZ-DOZENS", "", "", "", "", "", "14-Manipur", "", "", "", "", "", "", "", "14-Manipur", ""],
    ["DRM-DRUMS", "", "", "", "", "", "15-Mizoram", "", "", "", "", "", "", "", "15-Mizoram", ""],
    ["GGK-GREAT GROSS", "", "", "", "", "", "16-Tripura", "", "", "", "", "", "", "", "16-Tripura", ""],
    ["GMS-GRAMMES", "", "", "", "", "", "17-Meghalaya", "", "", "", "", "", "", "", "17-Meghalaya", ""],
    ["GRS-GROSS", "", "", "", "", "", "18-Assam", "", "", "", "", "", "", "", "18-Assam", ""],
    ["GYD-GROSS YARDS", "", "", "", "", "", "19-West Bengal", "", "", "", "", "", "", "", "19-West Bengal", ""],
    ["KGS-KILOGRAMS", "", "", "", "", "", "20-Jharkhand", "", "", "", "", "", "", "", "20-Jharkhand", ""],
    ["KLR-KILOLITRE", "", "", "", "", "", "21-Odisha", "", "", "", "", "", "", "", "21-Odisha", ""],
    ["KME-KILOMETRE", "", "", "", "", "", "22-Chhattisgarh", "", "", "", "", "", "", "", "22-Chhattisgarh", ""],
    ["LTR-LITRES", "", "", "", "", "", "23-Madhya Pradesh", "", "", "", "", "", "", "", "23-Madhya Pradesh", ""],
    ["MLT-MILILITRE", "", "", "", "", "", "24-Gujarat", "", "", "", "", "", "", "", "24-Gujarat", ""],
    ["MTR-METERS", "", "", "", "", "", "25-Daman & Diu", "", "", "", "", "", "", "", "25-Daman & Diu", ""],
    ["MTS-METRIC TON", "", "", "", "", "", "26-Dadra & Nagar Haveli & Daman & Diu", "", "", "", "", "", "", "", "26-Dadra & Nagar Haveli & Daman & Diu", ""],
    ["NOS-NUMBERS", "", "", "", "", "", "27-Maharashtra", "", "", "", "", "", "", "", "27-Maharashtra", ""],
    ["PAC-PACKS", "", "", "", "", "", "29-Karnataka", "", "", "", "", "", "", "", "29-Karnataka", ""],
    ["PCS-PIECES", "", "", "", "", "", "30-Goa", "", "", "", "", "", "", "", "30-Goa", ""],
    ["PRS-PAIRS", "", "", "", "", "", "31-Lakshdweep", "", "", "", "", "", "", "", "31-Lakshdweep", ""],
    ["QTL-QUINTAL", "", "", "", "", "", "32-Kerala", "", "", "", "", "", "", "", "32-Kerala", ""],
    ["ROL-ROLLS", "", "", "", "", "", "33-Tamil Nadu", "", "", "", "", "", "", "", "33-Tamil Nadu", ""],
    ["SET-SETS", "", "", "", "", "", "34-Puducherry", "", "", "", "", "", "", "", "34-Puducherry", ""],
    ["SQF-SQUARE FEET", "", "", "", "", "", "35-Andaman & Nicobar Islands", "", "", "", "", "", "", "", "35-Andaman & Nicobar Islands", ""],
    ["SQM-SQUARE METERS", "", "", "", "", "", "36-Telangana", "", "", "", "", "", "", "", "36-Telangana", ""],
    ["SQY-SQUARE YARDS", "", "", "", "", "", "37-Andhra Pradesh", "", "", "", "", "", "", "", "37-Andhra Pradesh", ""],
    ["TBS-TABLETS", "", "", "", "", "", "38-Ladakh", "", "", "", "", "", "", "", "38-Ladakh", ""],
    ["TGM-TEN GROSS", "", "", "", "", "", "97-Other Territory", "", "", "", "", "", "", "", "96-Foreign Country", ""],
    ["THD-THOUSANDS", "", "", "", "", "", "", "", "", "", "", "", "", "", "97-Other Territory", ""],
    ["TON-TONNES", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["TUB-TUBES", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["UGS-US GALLONS", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["UNT-UNITS", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["YDS-YARDS", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""],
    ["OTH-OTHERS", "", "", "", "", "", "", "", "", "", "", "", "", "", "", ""]
  ];
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.aoa_to_sheet(master_rows), "master");

  // Save the complete generated file matching official workbook template exactly!
  const wbout = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
  const blob = new Blob([wbout], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
  saveAs(blob, `GSTR1_Workbook_Generated_${periodStr.replace(/\s+/g, '_')}.xlsx`);

  return Promise.resolve();
}
