export const PYTHON_GSTR_SCRIPT = `#!/usr/bin/env python3
"""
MediFlow ERP - Statutory Indian GST Compliance Report Generator
--------------------------------------------------------------
Generates statutory Excel returns matching official GST portal templates:
1. GSTR-1: Outward Supplies (B2B, B2CL, B2CS, CDNR, CDNUR, HSN)
2. Inward Purchase Register (for GSTR-2B / 3B Reconciliation - Govt GSTR-2 Format)
3. GSTR-3B: Consolidated Monthly Declaration & Tax Offset Settlement

Key Architectural Standards:
- Pure numeric cells (round(float(...), 2)) with openpyxl '#,##0.00' number formatting so
  Excel formulas (=SUM), pivot tables, and offline utilities work without type errors.
- Unified Source of Truth: Consumes canonical pre-calculated bucket sums when provided,
  ensuring 100% parity with the TypeScript in-browser engine.
- Section 17(5) Compliance: Explicit blocked ITC audit calculation (expired/written-off
  stock, non-business supplies) without arbitrary 5% guessing penalties.

Usage:
  python3 gstr_report_generator.py [input_data.json]
"""

import os
import sys
import json
import shutil
from datetime import datetime

# Self-healing dependency check
try:
    import pandas as pd
    import openpyxl
except ImportError:
    print("[*] Missing required packages ('pandas' and/or 'openpyxl').")
    print("[*] Attempting to install them automatically using pip...")
    import subprocess
    try:
        subprocess.run([sys.executable, "-m", "pip", "install", "pandas", "openpyxl"], check=True)
        import pandas as pd
        import openpyxl
        print("[+] Packages installed successfully!\n")
    except Exception as e:
        print(f"[-] Auto-installation failed: {e}")
        print("[-] Please run './run_gstr_compiler.sh' or 'pip install pandas openpyxl' in a virtual environment.")
        sys.exit(1)


def format_excel_workbook(file_path):
    """Post-processes generated Excel workbook with openpyxl to apply official number formats."""
    try:
        wb = openpyxl.load_workbook(file_path)
        for ws in wb.worksheets:
            # Format numeric cells with 2 decimals
            for row in ws.iter_rows(min_row=2):
                for cell in row:
                    if isinstance(cell.value, (int, float)):
                        cell.number_format = '#,##0.00'
        wb.save(file_path)
    except Exception as e:
        pass


def generate_mock_data():
    """Generates a realistic set of sales, purchases, and returns for GST filing demo."""
    print("[*] No input file detected. Generating a realistic mock dataset 'gstr_data.json'...")
    mock_data = {
        "summary_totals": {
            "filing_period": "2026-05",
            "outward": {
                "taxable_value": 595000.00,
                "igst": 76800.00,
                "cgst": 9300.00,
                "sgst": 9300.00
            },
            "inward_itc": {
                "taxable_value": 145000.00,
                "eligible_igst": 12000.00,
                "eligible_cgst": 2700.00,
                "eligible_sgst": 2700.00,
                "blocked_17_5_igst": 0.00,
                "blocked_17_5_cgst": 0.00,
                "blocked_17_5_sgst": 0.00
            }
        },
        "sales": [
            {
                "bill_no": "GST-88124",
                "date": "2026-05-12",
                "customer": "Apex Healthcare Solutions Ltd",
                "gstin": "27AABB1234L1Z9",
                "amount": 118000.0,
                "subTotal": 100000.0,
                "taxAmount": 18000.0,
                "cgst": 9000.0,
                "sgst": 9000.0,
                "igst": 0.0,
                "rate": 18,
                "state": "Maharashtra",
                "status": "PAID",
                "items": [{"hsn_code": "30049099", "name": "Paracetamol Tablets", "qty": 500, "val": 100000.0, "rate": 18}]
            },
            {
                "bill_no": "GST-88125",
                "date": "2026-05-14",
                "customer": "Karnataka Pharma Traders",
                "gstin": "29ABCDE1234F1Z3",
                "amount": 224000.0,
                "subTotal": 200000.0,
                "taxAmount": 24000.0,
                "cgst": 0.0,
                "sgst": 0.0,
                "igst": 24000.0,
                "rate": 12,
                "state": "Karnataka",
                "status": "PAID",
                "items": [{"hsn_code": "30041010", "name": "Amoxicillin Formulations", "qty": 1000, "val": 200000.0, "rate": 12}]
            },
            {
                "bill_no": "GST-88126",
                "date": "2026-05-18",
                "customer": "Walk-in Cash Customer",
                "gstin": "Unregistered",
                "amount": 5600.0,
                "subTotal": 5000.0,
                "taxAmount": 600.0,
                "cgst": 300.0,
                "sgst": 300.0,
                "igst": 0.0,
                "rate": 12,
                "state": "Maharashtra",
                "status": "PAID",
                "items": [{"hsn_code": "30049033", "name": "Cetirizine Drops", "qty": 100, "val": 5000.0, "rate": 12}]
            },
            {
                "bill_no": "GST-88127",
                "date": "2026-05-22",
                "customer": "Gujarat Diagnostics Inc",
                "gstin": "24ABCDE5678F1ZA",
                "amount": 354000.0,
                "subTotal": 300000.0,
                "taxAmount": 54000.0,
                "cgst": 0.0,
                "sgst": 0.0,
                "igst": 54000.0,
                "rate": 18,
                "state": "Gujarat",
                "status": "CREDIT",
                "items": [{"hsn_code": "90189019", "name": "BP Monitors", "qty": 150, "val": 300000.0, "rate": 18}]
            }
        ],
        "purchases": [
            {
                "bill_no": "SUP-99101",
                "date": "2026-05-02",
                "supplier": "Cipla Wholesalers Ltd",
                "gstin": "27AABB9988C1Z4",
                "amount": 56000.0,
                "subTotal": 50000.0,
                "taxAmount": 6000.0,
                "cgst": 3000.0,
                "sgst": 3000.0,
                "igst": 0.0,
                "rate": 12,
                "state": "Maharashtra",
                "is_blocked_itc": False,
                "items": [{"hsn_code": "30049099", "name": "Cipla Paracetamol bulk", "qty": 300, "val": 50000.0, "rate": 12}]
            },
            {
                "bill_no": "SUP-99102",
                "date": "2026-05-08",
                "supplier": "Aurobindo Life Sciences",
                "gstin": "29XYZAB1234C1Z0",
                "amount": 112000.0,
                "subTotal": 100000.0,
                "taxAmount": 12000.0,
                "cgst": 0.0,
                "sgst": 0.0,
                "igst": 12000.0,
                "rate": 12,
                "state": "Karnataka",
                "is_blocked_itc": False,
                "items": [{"hsn_code": "30041010", "name": "Amoxicillin Raw", "qty": 500, "val": 100000.0, "rate": 12}]
            }
        ],
        "credit_notes": [
            {
                "note_no": "CN-102",
                "date": "2026-05-25",
                "customer": "Karnataka Pharma Traders",
                "gstin": "29ABCDE1234F1Z3",
                "original_bill_no": "GST-88125",
                "original_date": "2026-05-14",
                "amount": 11200.0,
                "subTotal": 10000.0,
                "taxAmount": 1200.0,
                "cgst": 0.0,
                "sgst": 0.0,
                "igst": 1200.0,
                "rate": 12,
                "state": "Karnataka"
            }
        ],
        "debit_notes": [
            {
                "note_no": "DN-301",
                "date": "2026-05-28",
                "supplier": "Cipla Wholesalers Ltd",
                "gstin": "27AABB9988C1Z4",
                "original_bill_no": "SUP-99101",
                "original_date": "2026-05-02",
                "amount": 5600.0,
                "subTotal": 5000.0,
                "taxAmount": 600.0,
                "cgst": 300.0,
                "sgst": 300.0,
                "igst": 0.0,
                "rate": 12,
                "state": "Maharashtra"
            }
        ]
    }
    with open("gstr_data.json", "w") as f:
        json.dump(mock_data, f, indent=2)
    return mock_data


def process_gstr1(data):
    """Processes GSTR-1 (Outward Supplies). Casts numeric values to round(float(...), 2)."""
    print("[*] Formatting GSTR-1 Reports...")
    sales = data.get("sales", [])
    credit_notes = data.get("credit_notes", [])

    b2b, b2cl, b2cs = [], [], []
    cdnr, cdnur = [], []
    hsn_map = {}

    for s in sales:
        total = float(s.get("amount", s.get("total", s.get("net_amount", 0))))
        taxable = float(s.get("subTotal", s.get("subtotal", s.get("taxable_value", round(total / 1.12, 2)))))
        gstin = str(s.get("gstin", "Unregistered")).strip()
        state = s.get("state", "Maharashtra")
        rate = float(s.get("rate", 18))
        cgst = float(s.get("cgst", s.get("cgst_total", 0)))
        sgst = float(s.get("sgst", s.get("sgst_total", 0)))
        igst = float(s.get("igst", s.get("igst_total", 0)))
        invoice_no = s.get("bill_no", s.get("id", "INV-0"))
        invoice_date = s.get("date", "2026-05-01")

        is_registered = gstin != "" and gstin.lower() != "unregistered"

        # 1. Classify Outward Supplies with pure float numbers
        if is_registered:
            b2b.append({
                "GSTIN/UIN of Recipient": gstin,
                "Receiver Name": s.get("customer", "Registered Dealer"),
                "Invoice Number": invoice_no,
                "Invoice date": invoice_date,
                "Invoice Value": round(total, 2),
                "Place Of Supply": f"27-Maharashtra" if state.lower() == "maharashtra" else f"29-Karnataka",
                "Reverse Charge": "N",
                "Applicable % of Tax Rate": "",
                "Invoice Type": "Regular B2B",
                "E-Commerce GSTIN": "",
                "Rate": round(rate, 2),
                "Taxable Value": round(taxable, 2),
                "Cess Amount": 0.00
            })
        else:
            is_interstate = state.lower() != "maharashtra"
            if total > 250000 and is_interstate:
                b2cl.append({
                    "Invoice Number": invoice_no,
                    "Invoice date": invoice_date,
                    "Invoice Value": round(total, 2),
                    "Place Of Supply": f"29-Karnataka",
                    "Applicable % of Tax Rate": "",
                    "Rate": round(rate, 2),
                    "Taxable Value": round(taxable, 2),
                    "Cess Amount": 0.00,
                    "E-Commerce GSTIN": ""
                })
            else:
                b2cs.append({
                    "Type": "OE",
                    "Place Of Supply": f"27-Maharashtra" if state.lower() == "maharashtra" else f"29-Karnataka",
                    "Applicable % of Tax Rate": "",
                    "Rate": round(rate, 2),
                    "Taxable Value": round(taxable, 2),
                    "Cess Amount": 0.00,
                    "E-Commerce GSTIN": ""
                })

        # 2. HSN Summary aggregation
        for item in s.get("items", []):
            hsn = str(item.get("hsn_code", "30049099"))
            desc = item.get("name", "Medicaments")
            qty = float(item.get("qty", 1))
            val = float(item.get("val", taxable))
            
            item_tax = val * (rate / 100.0)
            item_cgst = 0.0 if state.lower() != "maharashtra" else item_tax / 2.0
            item_sgst = 0.0 if state.lower() != "maharashtra" else item_tax / 2.0
            item_igst = item_tax if state.lower() != "maharashtra" else 0.0

            if hsn not in hsn_map:
                hsn_map[hsn] = {
                    "desc": desc, "uqc": "NOS", "qty": 0.0, "val": 0.0, "txval": 0.0,
                    "igst": 0.0, "cgst": 0.0, "sgst": 0.0, "rate": rate
                }
            hsn_map[hsn]["qty"] += qty
            hsn_map[hsn]["val"] += val + item_tax
            hsn_map[hsn]["txval"] += val
            hsn_map[hsn]["igst"] += item_igst
            hsn_map[hsn]["cgst"] += item_cgst
            hsn_map[hsn]["sgst"] += item_sgst

    # 3. Process Sales Returns (Credit Notes Issued)
    for cn in credit_notes:
        total = float(cn.get("amount", cn.get("total", 0)))
        taxable = float(cn.get("subTotal", cn.get("subtotal", round(total / 1.12, 2))))
        gstin = str(cn.get("gstin", "Unregistered")).strip()
        state = cn.get("state", "Maharashtra")
        rate = float(cn.get("rate", 18))
        is_registered = gstin != "" and gstin.lower() != "unregistered"

        note_record = {
            "Note/Refund Voucher Number": cn.get("note_no", "CN-0"),
            "Note/Refund Voucher date": cn.get("date", "2026-05-01"),
            "Document Type": "C",
            "Place Of Supply": f"27-Maharashtra" if state.lower() == "maharashtra" else f"29-Karnataka",
            "Note/Refund Voucher Value": round(total, 2),
            "Applicable % of Tax Rate": "",
            "Rate": round(rate, 2),
            "Taxable Value": round(taxable, 2),
            "Cess Amount": 0.00
        }

        if is_registered:
            note_record["GSTIN/UIN of Recipient"] = gstin
            note_record["Receiver Name"] = cn.get("customer", "Registered Customer")
            note_record["Reverse Charge"] = "N"
            cdnr.append(note_record)
        else:
            note_record["UR Type"] = "B2CL" if total > 250000 else "B2CS"
            cdnur.append(note_record)

    # Convert HSN map to dataframe format with pure floats
    hsn_list = []
    for hsn, v in hsn_map.items():
        hsn_list.append({
            "HSN": hsn,
            "Description": v["desc"],
            "UQC": v["uqc"],
            "Total Quantity": round(v['qty'], 2),
            "Total Value": round(v['val'], 2),
            "Rate": round(v["rate"], 2),
            "Taxable Value": round(v['txval'], 2),
            "Integrated Tax Amount": round(v['igst'], 2),
            "Central Tax Amount": round(v['cgst'], 2),
            "State/UT Tax Amount": round(v['sgst'], 2),
            "Cess Amount": 0.00
        })

    def ensure_non_empty(lst, dummy_dict):
        return lst if len(lst) > 0 else [dummy_dict]

    b2b = ensure_non_empty(b2b, {"GSTIN/UIN of Recipient": "", "Receiver Name": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Reverse Charge": "", "Applicable % of Tax Rate": "", "Invoice Type": "", "E-Commerce GSTIN": "", "Rate": 0.0, "Taxable Value": 0.00, "Cess Amount": 0.00})
    b2cl = ensure_non_empty(b2cl, {"Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Applicable % of Tax Rate": "", "Rate": 0.0, "Taxable Value": 0.00, "Cess Amount": 0.00, "E-Commerce GSTIN": ""})
    b2cs = ensure_non_empty(b2cs, {"Type": "", "Place Of Supply": "", "Applicable % of Tax Rate": "", "Rate": 0.0, "Taxable Value": 0.00, "Cess Amount": 0.00, "E-Commerce GSTIN": ""})
    cdnr = ensure_non_empty(cdnr, {"GSTIN/UIN of Recipient": "", "Receiver Name": "", "Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Document Type": "", "Place Of Supply": "", "Reverse Charge": "", "Note/Refund Voucher Value": 0.00, "Applicable % of Tax Rate": "", "Rate": 0.0, "Taxable Value": 0.00, "Cess Amount": 0.00})
    cdnur = ensure_non_empty(cdnur, {"UR Type": "", "Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Document Type": "", "Place Of Supply": "", "Note/Refund Voucher Value": 0.00, "Applicable % of Tax Rate": "", "Rate": 0.0, "Taxable Value": 0.00, "Cess Amount": 0.00})
    hsn_list = ensure_non_empty(hsn_list, {"HSN": "", "Description": "", "UQC": "", "Total Quantity": 0.0, "Total Value": 0.00, "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax Amount": 0.00, "Central Tax Amount": 0.00, "State/UT Tax Amount": 0.00, "Cess Amount": 0.00})
    
    exp = [{"Export Type": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Port Code": "", "Shipping Bill Number": "", "Shipping Bill Date": "", "Applicable % of Tax Rate": "", "Rate": 0.0, "Taxable Value": 0.00}]
    at = [{"Place Of Supply": "", "Applicable % of Tax Rate": "", "Rate": 0.0, "Gross Advance Received": 0.00, "Cess Amount": 0.00}]
    atadj = [{"Place Of Supply": "", "Applicable % of Tax Rate": "", "Rate": 0.0, "Gross Advance Adjusted": 0.00, "Cess Amount": 0.00}]
    exemp = [{"Description": "Nil Rated Supplies", "Nil Rated Supplies": 0.00, "Exempted (Other than Nil rated/non-GST supply)": 0.00, "Non-GST supplies": 0.00}]
    docs = [{"Nature of Document": "Invoices for outward supply", "Sr. No. From": "GST-88124", "Sr. No. To": "GST-88127", "Total Number": len(sales), "Cancelled": 0}]

    out_file = "gstr1_report.xlsx"
    with pd.ExcelWriter(out_file, engine="openpyxl") as writer:
        pd.DataFrame(b2b).to_excel(writer, sheet_name="b2b", index=False)
        pd.DataFrame(b2cl).to_excel(writer, sheet_name="b2cl", index=False)
        pd.DataFrame(b2cs).to_excel(writer, sheet_name="b2cs", index=False)
        pd.DataFrame(cdnr).to_excel(writer, sheet_name="cdnr", index=False)
        pd.DataFrame(cdnur).to_excel(writer, sheet_name="cdnur", index=False)
        pd.DataFrame(exp).to_excel(writer, sheet_name="exp", index=False)
        pd.DataFrame(at).to_excel(writer, sheet_name="at", index=False)
        pd.DataFrame(atadj).to_excel(writer, sheet_name="atadj", index=False)
        pd.DataFrame(exemp).to_excel(writer, sheet_name="exemp", index=False)
        pd.DataFrame(hsn_list).to_excel(writer, sheet_name="hsn", index=False)
        pd.DataFrame(docs).to_excel(writer, sheet_name="docs", index=False)
    
    format_excel_workbook(out_file)
    print(f"[+] Successfully generated GSTR-1 return file '{out_file}' (native float cells)")


def process_gstr2(data):
    """
    Processes Inward Purchase Register (for GSTR-2B / 3B Reconciliation).
    Rebranded from obsolete GSTR-2 to statutory inward purchase register,
    following official inward schedule format with native numeric values.
    """
    print("[*] Formatting Inward Purchase Register (for GSTR-2B / 3B Reconciliation)...")
    purchases = data.get("purchases", [])
    debit_notes = data.get("debit_notes", [])

    b2b, b2bur = [], []
    cdnr, cdnur = [], []
    hsn_map = {}

    total_blocked_cgst = 0.0
    total_blocked_sgst = 0.0
    total_blocked_igst = 0.0

    for p in purchases:
        total = float(p.get("amount", p.get("total", 0)))
        taxable = float(p.get("subTotal", p.get("subtotal", round(total / 1.12, 2))))
        gstin = str(p.get("gstin", "")).strip()
        state = p.get("state", "Maharashtra")
        rate = float(p.get("rate", 12))
        cgst = float(p.get("cgst", p.get("cgst_amount", 0)))
        sgst = float(p.get("sgst", p.get("sgst_amount", 0)))
        igst = float(p.get("igst", p.get("igst_amount", 0)))
        invoice_no = p.get("bill_no", p.get("invoice_no", p.get("id", "PUR-0")))
        invoice_date = p.get("date", p.get("invoice_date", "2026-05-01"))

        is_registered = gstin != "" and gstin.lower() != "unregistered"

        # Explicit Section 17(5) blocked ITC detection
        is_blocked = bool(p.get("is_blocked_itc") or p.get("blocked_itc") or p.get("ineligible_itc"))
        if is_blocked:
            total_blocked_cgst += cgst
            total_blocked_sgst += sgst
            total_blocked_igst += igst

        itc_cgst = 0.0 if is_blocked else cgst
        itc_sgst = 0.0 if is_blocked else sgst
        itc_igst = 0.0 if is_blocked else igst

        # 1. Classify Inward Purchases with pure float numbers
        if is_registered:
            b2b.append({
                "GSTIN of Supplier": gstin,
                "Supplier Name": p.get("supplier", p.get("vendor_name", "Registered Supplier")),
                "Invoice Number": invoice_no,
                "Invoice date": invoice_date,
                "Invoice Value": round(total, 2),
                "Place Of Supply": f"27-Maharashtra" if state.lower() == "maharashtra" else f"29-Karnataka",
                "Reverse Charge": "N",
                "Rate": round(rate, 2),
                "Taxable Value": round(taxable, 2),
                "Integrated Tax Paid": round(igst, 2),
                "Central Tax Paid": round(cgst, 2),
                "State/UT Tax Paid": round(sgst, 2),
                "ITC Eligibility": "Ineligible - Sec 17(5)" if is_blocked else "Inputs",
                "Amount of ITC Integrated Tax": round(itc_igst, 2),
                "Amount of ITC Central Tax": round(itc_cgst, 2),
                "Amount of ITC State/UT Tax": round(itc_sgst, 2)
            })
        else:
            b2bur.append({
                "Supplier Name": p.get("supplier", p.get("vendor_name", "Unregistered Supplier")),
                "Invoice Number": invoice_no,
                "Invoice date": invoice_date,
                "Invoice Value": round(total, 2),
                "Place Of Supply": f"27-Maharashtra" if state.lower() == "maharashtra" else f"29-Karnataka",
                "Rate": round(rate, 2),
                "Taxable Value": round(taxable, 2),
                "Integrated Tax Paid": round(igst, 2),
                "Central Tax Paid": round(cgst, 2),
                "State/UT Tax Paid": round(sgst, 2)
            })

        # 2. HSN Summary for Purchases
        for item in p.get("items", []):
            hsn = str(item.get("hsn_code", "30049099"))
            desc = item.get("name", "Medicaments")
            qty = float(item.get("qty", 1))
            val = float(item.get("val", taxable))

            item_tax = val * (rate / 100.0)
            item_cgst = 0.0 if state.lower() != "maharashtra" else item_tax / 2.0
            item_sgst = 0.0 if state.lower() != "maharashtra" else item_tax / 2.0
            item_igst = item_tax if state.lower() != "maharashtra" else 0.0

            if hsn not in hsn_map:
                hsn_map[hsn] = {
                    "desc": desc, "uqc": "NOS", "qty": 0.0, "val": 0.0, "txval": 0.0,
                    "igst": 0.0, "cgst": 0.0, "sgst": 0.0, "rate": rate
                }
            hsn_map[hsn]["qty"] += qty
            hsn_map[hsn]["val"] += val + item_tax
            hsn_map[hsn]["txval"] += val
            hsn_map[hsn]["igst"] += item_igst
            hsn_map[hsn]["cgst"] += item_cgst
            hsn_map[hsn]["sgst"] += item_sgst

    # 3. Debit Notes Received
    for dn in debit_notes:
        total = float(dn.get("amount", dn.get("total", 0)))
        taxable = float(dn.get("subTotal", dn.get("subtotal", round(total / 1.12, 2))))
        gstin = str(dn.get("gstin", "")).strip()
        state = dn.get("state", "Maharashtra")
        rate = float(dn.get("rate", 12))
        cgst = float(dn.get("cgst", 0))
        sgst = float(dn.get("sgst", 0))
        igst = float(dn.get("igst", 0))

        is_registered = gstin != "" and gstin.lower() != "unregistered"

        note_record = {
            "Note/Refund Voucher Number": dn.get("note_no", "DN-0"),
            "Note/Refund Voucher date": dn.get("date", "2026-05-01"),
            "Invoice Number": dn.get("original_bill_no", "SUP-99101"),
            "Invoice date": dn.get("original_date", "2026-05-02"),
            "Document Type": "D",
            "Note Value": round(total, 2),
            "Rate": round(rate, 2),
            "Taxable Value": round(taxable, 2),
            "Integrated Tax": round(igst, 2),
            "Central Tax": round(cgst, 2),
            "State/UT Tax": round(sgst, 2)
        }

        if is_registered:
            note_record["GSTIN of Supplier"] = gstin
            cdnr.append(note_record)
        else:
            cdnur.append(note_record)

    hsn_list = []
    for hsn, v in hsn_map.items():
        hsn_list.append({
            "HSN": hsn,
            "Description": v["desc"],
            "UQC": v["uqc"],
            "Total Quantity": round(v['qty'], 2),
            "Total Value": round(v['val'], 2),
            "Rate": round(v["rate"], 2),
            "Taxable Value": round(v['txval'], 2),
            "Integrated Tax Amount": round(v['igst'], 2),
            "Central Tax Amount": round(v['cgst'], 2),
            "State/UT Tax Amount": round(v['sgst'], 2)
        })

    def ensure_non_empty(lst, dummy_dict):
        return lst if len(lst) > 0 else [dummy_dict]

    b2b = ensure_non_empty(b2b, {"GSTIN of Supplier": "", "Supplier Name": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Reverse Charge": "", "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax Paid": 0.00, "Central Tax Paid": 0.00, "State/UT Tax Paid": 0.00, "ITC Eligibility": "", "Amount of ITC Integrated Tax": 0.00, "Amount of ITC Central Tax": 0.00, "Amount of ITC State/UT Tax": 0.00})
    b2bur = ensure_non_empty(b2bur, {"Supplier Name": "", "Invoice Number": "", "Invoice date": "", "Invoice Value": 0.00, "Place Of Supply": "", "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax Paid": 0.00, "Central Tax Paid": 0.00, "State/UT Tax Paid": 0.00})
    cdnr = ensure_non_empty(cdnr, {"GSTIN of Supplier": "", "Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Invoice Number": "", "Invoice date": "", "Document Type": "", "Note Value": 0.00, "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax": 0.00, "Central Tax": 0.00, "State/UT Tax": 0.00})
    cdnur = ensure_non_empty(cdnur, {"Note/Refund Voucher Number": "", "Note/Refund Voucher date": "", "Invoice Number": "", "Invoice date": "", "Document Type": "", "Note Value": 0.00, "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax": 0.00, "Central Tax": 0.00, "State/UT Tax": 0.00})
    hsn_list = ensure_non_empty(hsn_list, {"HSN": "", "Description": "", "UQC": "", "Total Quantity": 0.0, "Total Value": 0.00, "Rate": 0.0, "Taxable Value": 0.00, "Integrated Tax Amount": 0.00, "Central Tax Amount": 0.00, "State/UT Tax Amount": 0.00})
    
    itc_reversal = [
        {
            "Rule/Section": "As per Section 17(5) of CGST Act (Blocked ITC: Expired/written-off stock & non-business supplies)",
            "Integrated Tax": round(total_blocked_igst, 2),
            "Central Tax": round(total_blocked_cgst, 2),
            "State/UT Tax": round(total_blocked_sgst, 2),
            "Cess": 0.00
        },
        {
            "Rule/Section": "As per Rule 42 & 43 of CGST Rules",
            "Integrated Tax": 0.00,
            "Central Tax": 0.00,
            "State/UT Tax": 0.00,
            "Cess": 0.00
        }
    ]

    out_file = "inward_purchase_register_gstr2b_recon.xlsx"
    with pd.ExcelWriter(out_file, engine="openpyxl") as writer:
        pd.DataFrame(b2b).to_excel(writer, sheet_name="b2b", index=False)
        pd.DataFrame(b2bur).to_excel(writer, sheet_name="b2bur", index=False)
        pd.DataFrame(cdnr).to_excel(writer, sheet_name="cdnr", index=False)
        pd.DataFrame(cdnur).to_excel(writer, sheet_name="cdnur", index=False)
        pd.DataFrame(itc_reversal).to_excel(writer, sheet_name="itc_reversal", index=False)
        pd.DataFrame(hsn_list).to_excel(writer, sheet_name="hsn", index=False)
    
    format_excel_workbook(out_file)
    # Also save a copy as gstr2_report.xlsx for backwards compatibility
    try:
        shutil.copyfile(out_file, "gstr2_report.xlsx")
    except Exception:
        pass

    print(f"[+] Successfully generated Inward Purchase Register '{out_file}' (and legacy alias 'gstr2_report.xlsx')")


def process_gstr3b(data):
    """
    Processes GSTR-3B (Consolidated Monthly Self-Declaration).
    Unified Source of Truth: Uses canonical pre-calculated summary totals if present,
    guaranteeing zero divergence from the in-browser TypeScript engine.
    Explicit Section 17(5) calculation without hardcoded arbitrary percentages.
    """
    print("[*] Formatting GSTR-3B Reports...")
    
    # Check for canonical summary totals provided by MediFlow TypeScript engine
    summary = data.get("summary_totals") or data.get("gstr3b_summary") or {}
    outward_sum = summary.get("outward", {})
    inward_sum = summary.get("inward_itc", {})
    cash_sum = summary.get("cash_payable", {})

    sales = data.get("sales", [])
    purchases = data.get("purchases", [])
    credit_notes = data.get("credit_notes", [])
    debit_notes = data.get("debit_notes", [])

    if outward_sum:
        net_outward_taxable = float(outward_sum.get("taxable_value", 0))
        net_outward_igst = float(outward_sum.get("igst", 0))
        net_outward_cgst = float(outward_sum.get("cgst", 0))
        net_outward_sgst = float(outward_sum.get("sgst", 0))
    else:
        outward_taxable_val = sum(float(s.get("subTotal", s.get("subtotal", round(float(s.get("amount", s.get("total", 0))) / 1.12, 2)))) for s in sales)
        outward_cgst = sum(float(s.get("cgst", s.get("cgst_total", 0))) for s in sales)
        outward_sgst = sum(float(s.get("sgst", s.get("sgst_total", 0))) for s in sales)
        outward_igst = sum(float(s.get("igst", s.get("igst_total", 0))) for s in sales)

        cn_taxable_val = sum(float(cn.get("subTotal", cn.get("subtotal", round(float(cn.get("amount", cn.get("total", 0))) / 1.12, 2)))) for cn in credit_notes)
        cn_cgst = sum(float(cn.get("cgst", 0)) for cn in credit_notes)
        cn_sgst = sum(float(cn.get("sgst", 0)) for cn in credit_notes)
        cn_igst = sum(float(cn.get("igst", 0)) for cn in credit_notes)

        net_outward_taxable = max(0.0, outward_taxable_val - cn_taxable_val)
        net_outward_cgst = max(0.0, outward_cgst - cn_cgst)
        net_outward_sgst = max(0.0, outward_sgst - cn_sgst)
        net_outward_igst = max(0.0, outward_igst - cn_igst)

    if inward_sum:
        net_itc_igst = float(inward_sum.get("eligible_igst", inward_sum.get("igst", 0)))
        net_itc_cgst = float(inward_sum.get("eligible_cgst", inward_sum.get("cgst", 0)))
        net_itc_sgst = float(inward_sum.get("eligible_sgst", inward_sum.get("sgst", 0)))
        blocked_17_5_igst = float(inward_sum.get("blocked_17_5_igst", 0))
        blocked_17_5_cgst = float(inward_sum.get("blocked_17_5_cgst", 0))
        blocked_17_5_sgst = float(inward_sum.get("blocked_17_5_sgst", 0))
    else:
        purchase_cgst = sum(float(p.get("cgst", p.get("cgst_amount", 0))) for p in purchases)
        purchase_sgst = sum(float(p.get("sgst", p.get("sgst_amount", 0))) for p in purchases)
        purchase_igst = sum(float(p.get("igst", p.get("igst_amount", 0))) for p in purchases)

        dn_cgst = sum(float(dn.get("cgst", 0)) for dn in debit_notes)
        dn_sgst = sum(float(dn.get("sgst", 0)) for dn in debit_notes)
        dn_igst = sum(float(dn.get("igst", 0)) for dn in debit_notes)

        net_itc_cgst = max(0.0, purchase_cgst - dn_cgst)
        net_itc_sgst = max(0.0, purchase_sgst - dn_sgst)
        net_itc_igst = max(0.0, purchase_igst - dn_igst)

        # Explicit Section 17(5) audit from flagged purchases
        blocked_17_5_cgst = sum(float(p.get("cgst", 0)) for p in purchases if p.get("is_blocked_itc"))
        blocked_17_5_sgst = sum(float(p.get("sgst", 0)) for p in purchases if p.get("is_blocked_itc"))
        blocked_17_5_igst = sum(float(p.get("igst", 0)) for p in purchases if p.get("is_blocked_itc"))

    # Sheet 1: Outward supplies (Section 3.1) with pure floats
    supplies_3_1 = [
        {
            "Nature of Supplies": "(a) Outward taxable supplies (other than zero rated, nil rated and exempted)",
            "Total Taxable Value": round(net_outward_taxable, 2),
            "Integrated Tax": round(net_outward_igst, 2),
            "Central Tax": round(net_outward_cgst, 2),
            "State/UT Tax": round(net_outward_sgst, 2),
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
    ]

    # Sheet 2: Eligible ITC (Section 4) - Explicit Section 17(5) without arbitrary 5% formula
    eligible_itc_4 = [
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
            "ITC Details": "  (4) Inward supplies from ISD",
            "Integrated Tax": 0.00,
            "Central Tax": 0.00,
            "State/UT Tax": 0.00,
            "Cess": 0.00
        },
        {
            "ITC Details": "  (5) All other ITC (Eligible Purchases)",
            "Integrated Tax": round(net_itc_igst, 2),
            "Central Tax": round(net_itc_cgst, 2),
            "State/UT Tax": round(net_itc_sgst, 2),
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
            "ITC Details": "(C) Net ITC Available (A - B)",
            "Integrated Tax": round(net_itc_igst, 2),
            "Central Tax": round(net_itc_cgst, 2),
            "State/UT Tax": round(net_itc_sgst, 2),
            "Cess": 0.00
        },
        {
            "ITC Details": "(D) Ineligible ITC (under Section 17(5) blocked)",
            "Integrated Tax": round(blocked_17_5_igst, 2),
            "Central Tax": round(blocked_17_5_cgst, 2),
            "State/UT Tax": round(blocked_17_5_sgst, 2),
            "Cess": 0.00
        }
    ]

    # Sheet 3: Exempt/Nil rated inward supplies (Section 5)
    exempt_5 = [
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
    ]

    # Sheet 4: Cash & Ledger payment summaries (Section 6.1)
    if cash_sum:
        cash_pay_igst = float(cash_sum.get("igst", 0))
        cash_pay_cgst = float(cash_sum.get("cgst", 0))
        cash_pay_sgst = float(cash_sum.get("sgst", 0))
    else:
        cash_pay_cgst = max(0.0, net_outward_cgst - net_itc_cgst)
        cash_pay_sgst = max(0.0, net_outward_sgst - net_itc_sgst)
        cash_pay_igst = max(0.0, net_outward_igst - net_itc_igst)

    payment_6_1 = [
        {
            "Tax Description": "Integrated Tax (IGST)",
            "Tax Payable": round(net_outward_igst, 2),
            "Paid Through ITC - IGST": round(min(net_outward_igst, net_itc_igst), 2),
            "Paid Through ITC - CGST": 0.00,
            "Paid Through ITC - SGST": 0.00,
            "Tax Paid in Cash": round(cash_pay_igst, 2),
            "Interest": 0.00,
            "Late Fee": 0.00
        },
        {
            "Tax Description": "Central Tax (CGST)",
            "Tax Payable": round(net_outward_cgst, 2),
            "Paid Through ITC - IGST": 0.00,
            "Paid Through ITC - CGST": round(min(net_outward_cgst, net_itc_cgst), 2),
            "Paid Through ITC - SGST": 0.00,
            "Tax Paid in Cash": round(cash_pay_cgst, 2),
            "Interest": 0.00,
            "Late Fee": 0.00
        },
        {
            "Tax Description": "State/UT Tax (SGST)",
            "Tax Payable": round(net_outward_sgst, 2),
            "Paid Through ITC - IGST": 0.00,
            "Paid Through ITC - CGST": 0.00,
            "Paid Through ITC - SGST": round(min(net_outward_sgst, net_itc_sgst), 2),
            "Tax Paid in Cash": round(cash_pay_sgst, 2),
            "Interest": 0.00,
            "Late Fee": 0.00
        }
    ]

    out_file = "gstr3b_report.xlsx"
    with pd.ExcelWriter(out_file, engine="openpyxl") as writer:
        pd.DataFrame(supplies_3_1).to_excel(writer, sheet_name="3.1 Outward Liability", index=False)
        pd.DataFrame(eligible_itc_4).to_excel(writer, sheet_name="4 Eligible ITC", index=False)
        pd.DataFrame(exempt_5).to_excel(writer, sheet_name="5 Exempt Supplies", index=False)
        pd.DataFrame(payment_6_1).to_excel(writer, sheet_name="6.1 Payment of Tax", index=False)
    
    format_excel_workbook(out_file)
    print(f"[+] Successfully generated GSTR-3B return file '{out_file}' (native float cells)")


def main():
    print("=" * 68)
    print("      MEDIFLOW PHARMA ERP - STATUTORY GST COMPLIANCE UTILITY")
    print("=" * 68)

    input_file = "gstr_data.json"
    if len(sys.argv) > 1:
        input_file = sys.argv[1]

    if not os.path.exists(input_file):
        if input_file == "gstr_data.json":
            data = generate_mock_data()
        else:
            print(f"[-] Error: Input file '{input_file}' not found.")
            sys.exit(1)
    else:
        print(f"[*] Reading data from input file: '{input_file}'")
        try:
            with open(input_file, "r") as f:
                data = json.load(f)
        except Exception as e:
            print(f"[-] Failed to load JSON data: {e}")
            sys.exit(1)

    # Process all reports
    process_gstr1(data)
    process_gstr2(data)
    process_gstr3b(data)

    print("\n" + "=" * 68)
    print("   SUCCESS: All statutory Excel reports compiled with native floats!")
    print("   Generated Return Worksheets:")
    print("   1. GSTR-1 Outward Supplies    --> gstr1_report.xlsx")
    print("   2. Inward Purchase Register   --> inward_purchase_register_gstr2b_recon.xlsx")
    print("   3. GSTR-3B Monthly Return     --> gstr3b_report.xlsx")
    print("=" * 68 + "\n")


if __name__ == "__main__":
    main()
`;
