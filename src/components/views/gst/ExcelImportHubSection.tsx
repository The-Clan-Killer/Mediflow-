import React, { useState } from 'react';
import { UploadCloud, FileSpreadsheet, Search, ShoppingCart, Receipt, Trash2, Code2, Sparkles } from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import * as XLSX from 'xlsx';
import { ImportedRow } from './gstTypes';
import { motion } from 'motion/react';
import { XmlImportHubAndWorkflow } from '../import/XmlImportHubAndWorkflow';
import { AccountingImportSystem } from '../import/AccountingImportSystem';

export function ExcelImportHubSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [engineMode, setEngineMode] = useState<'UNIFIED' | 'EXCEL' | 'XML'>('UNIFIED');
  const [importMode, setImportMode] = useState<'purchase' | 'sale'>('purchase');
  const [dragActive, setDragActive] = useState(false);
  const [importedRows, setImportedRows] = useState<ImportedRow[]>([]);
  const [rawFile, setRawFile] = useState<File | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const cn = (...classes: any[]) => classes.filter(Boolean).join(' ');

  const handleDownloadTemplate = (mode: 'purchase' | 'sale') => {
    try {
      const isPurchase = mode === 'purchase';
      const headers = [
        "Party Name",
        "Invoice No",
        "Invoice Date (YYYY-MM-DD)",
        "Item description",
        "Quantity",
        "Taxable Subtotal (Rs)",
        "CGST Amount (Rs)",
        "SGST Amount (Rs)",
        "IGST Amount (Rs)",
        "Freight and Other Surcharges (Rs)",
        "Grand Net Total (Rs)",
        "Party GSTIN",
        "Supply State"
      ];

      const sampleRows = isPurchase ? [
        [
          "Alpha Medicos Mumbai",
          "AP-99212/26",
          "2026-06-15",
          "Paracetamol 500mg Batch B-2",
          "150",
          "12000",
          "720",
          "720",
          "0",
          "150",
          "13590",
          "27AAAAA5555M1Z9",
          "Maharashtra"
        ],
        [
          "Zydus Wellness Pune",
          "ZY-2026-10",
          "2026-06-16",
          "Amoxicillin 250mg Capsules",
          "80",
          "8500",
          "0",
          "0",
          "1530",
          "0",
          "10030",
          "27BBBBB6666K2Z8",
          "Karnataka"
        ]
      ] : [
        [
          "Rahul Sharma",
          "RS-SALE-001",
          "2026-06-17",
          "Cetirizine 10mg Tablets",
          "50",
          "900",
          "54",
          "54",
          "0",
          "0",
          "1008",
          "27AAAAA1111A1Z1",
          "Maharashtra"
        ],
        [
          "Suresh Menon",
          "RS-SALE-002",
          "2026-06-18",
          "Azithromycin 500mg (Lupin)",
          "10",
          "1200",
          "0",
          "0",
          "216",
          "20",
          "1436",
          "Unregistered",
          "Gujarat"
        ]
      ];

      const data = [headers, ...sampleRows];
      const worksheet = XLSX.utils.aoa_to_sheet(data);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, isPurchase ? "Purchase Imports" : "Sales Imports");
      
      const fileName = isPurchase ? "mediflow_purchase_import_template.xlsx" : "mediflow_sale_import_template.xlsx";
      XLSX.writeFile(workbook, fileName);
      triggerToast(`Downloaded sample template: ${fileName}`);
    } catch (err: any) {
      alert("Failed to download template: " + err.message);
    }
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      processFile(e.dataTransfer.files[0]);
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      processFile(e.target.files[0]);
    }
  };

  const cleanNumber = (val: any): number => {
    if (val === undefined || val === null || val === '') return 0;
    const clean = String(val).replace(/[^0-9.-]/g, '');
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
  };

  const processFile = (file: File) => {
    setRawFile(file);
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const bstr = e.target?.result;
        const workbook = XLSX.read(bstr, { type: 'binary' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        const rowsData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
        if (rowsData.length <= 1) {
          throw new Error("Empty spreadsheet or table headers missing on Row 1.");
        }

        const firstRow = rowsData[0].map(h => String(h || '').trim().toLowerCase());
        
        const partyIdx = firstRow.findIndex(h => h.includes('party') || h.includes('supplier') || h.includes('customer') || h.includes('client') || h.includes('name'));
        const invIdx = firstRow.findIndex(h => h.includes('invoice') || h.includes('bill') || h.includes('no') || h.includes('number') || h.includes('id'));
        const dateIdx = firstRow.findIndex(h => h.includes('date') || h.includes('time') || h.includes('period'));
        const itemIdx = firstRow.findIndex(h => h.includes('item') || h.includes('desc') || h.includes('product') || h.includes('particulars'));
        const qtyIdx = firstRow.findIndex(h => h.includes('qty') || h.includes('quantity') || h.includes('count'));
        const taxValIdx = firstRow.findIndex(h => h.includes('taxable') || h.includes('subtotal') || h.includes('value') || h.includes('net before'));
        const cgstIdx = firstRow.findIndex(h => h.includes('cgst') || h.includes('central'));
        const sgstIdx = firstRow.findIndex(h => h.includes('sgst') || h.includes('state gst'));
        const igstIdx = firstRow.findIndex(h => h.includes('igst') || h.includes('integrated'));
        const otherIdx = firstRow.findIndex(h => h.includes('other') || h.includes('surcharge') || h.includes('freight') || h.includes('charge'));
        const totalIdx = firstRow.findIndex(h => h.includes('total') || h.includes('grand') || h.includes('amount') || h.includes('net'));
        const gstinIdx = firstRow.findIndex(h => h.includes('gstin') || h.includes('gst no') || h.includes('number'));
        const stateIdx = firstRow.findIndex(h => h.includes('state') || h.includes('supply') || h.includes('place'));

        const parsed: ImportedRow[] = [];

        for (let i = 1; i < rowsData.length; i++) {
          const rawRow = rowsData[i];
          if (!rawRow || rawRow.length === 0) continue;

          const partyName = partyIdx !== -1 ? String(rawRow[partyIdx] || '') : String(rawRow[0] || '');
          const invoiceNo = invIdx !== -1 ? String(rawRow[invIdx] || '') : String(rawRow[1] || `TX-${1000 + i}`);
          const dateVal = dateIdx !== -1 ? String(rawRow[dateIdx] || '') : String(rawRow[2] || '');
          const itemVal = itemIdx !== -1 ? String(rawRow[itemIdx] || '') : String(rawRow[3] || 'General Medical Inventory');
          const qtyVal = qtyIdx !== -1 ? cleanNumber(rawRow[qtyIdx]) : (cleanNumber(rawRow[4]) || 1);
          const taxableVal = taxValIdx !== -1 ? cleanNumber(rawRow[taxValIdx]) : cleanNumber(rawRow[5]);
          const cgstVal = cgstIdx !== -1 ? cleanNumber(rawRow[cgstIdx]) : cleanNumber(rawRow[6]);
          const sgstVal = sgstIdx !== -1 ? cleanNumber(rawRow[sgstIdx]) : cleanNumber(rawRow[7]);
          const igstVal = igstIdx !== -1 ? cleanNumber(rawRow[igstIdx]) : cleanNumber(rawRow[8]);
          const otherVal = otherIdx !== -1 ? cleanNumber(rawRow[otherIdx]) : cleanNumber(rawRow[9]);
          const totalVal = totalIdx !== -1 ? cleanNumber(rawRow[totalIdx]) : cleanNumber(rawRow[10]);
          const gstinVal = gstinIdx !== -1 ? String(rawRow[gstinIdx] || '').toUpperCase() : String(rawRow[11] || '');
          const stateVal = stateIdx !== -1 ? String(rawRow[stateIdx] || '') : String(rawRow[12] || 'Maharashtra');

          if (!partyName || partyName.trim() === '') continue;

          const messages: string[] = [];
          let status: 'valid' | 'warning' | 'error' = 'valid';

          if (!invoiceNo) {
            messages.push("Missing Invoice Reference No, auto-generating secondary SKU.");
            status = 'warning';
          }

          const datePattern = /^\d{4}-\d{2}-\d{2}$/;
          let finalDate = dateVal;
          if (!dateVal) {
            finalDate = new Date().toISOString().split('T')[0];
            messages.push("Missing date, defaulting to today.");
            status = 'warning';
          } else if (!datePattern.test(dateVal)) {
            const serial = parseFloat(dateVal);
            if (!isNaN(serial) && serial > 30000 && serial < 60000) {
              const dateObj = new Date((serial - 25569) * 86400 * 1000);
              finalDate = dateObj.toISOString().split('T')[0];
            } else {
              messages.push("Irregular date (Expected YYYY-MM-DD). Please verify.");
              status = 'warning';
            }
          }

          if (taxableVal <= 0) {
            messages.push("Taxable Subtotal is zero or negative.");
            status = 'warning';
          }

          if (gstinVal && gstinVal !== 'UNREGISTERED' && gstinVal.length !== 15) {
            messages.push(`Irregular GSTIN (${gstinVal}). Must be 15 chars.`);
            status = 'warning';
          }

          const sumTaxAmt = cgstVal + sgstVal + igstVal;
          if (sumTaxAmt === 0 && taxableVal > 0) {
            messages.push("No tax registered. Assumed Exempted/Nil.");
            status = 'warning';
          }

          parsed.push({
            uid: `UID-${Math.floor(100000 + Math.random() * 900000)}`,
            partyName,
            invoiceNo,
            date: finalDate,
            items: itemVal,
            qty: qtyVal,
            taxableValue: taxableVal,
            cgst: cgstVal,
            sgst: sgstVal,
            igst: igstVal,
            otherCharges: otherVal,
            totalValue: totalVal || (taxableVal + sumTaxAmt + otherVal),
            gstin: gstinVal,
            state: stateVal,
            status,
            messages
          });
        }

        setImportedRows(parsed);
        triggerToast(`Successfully extracted ${parsed.length} spreadsheet entries!`);
      } catch (err: any) {
        alert("Parsing failed: " + err.message);
      }
    };
    reader.readAsBinaryString(file);
  };

  const removeRow = (uid: string) => {
    setImportedRows(prev => prev.filter(r => r.uid !== uid));
  };

  const updateRowField = (uid: string, field: keyof ImportedRow, val: any) => {
    setImportedRows(prev => prev.map(r => {
      if (r.uid !== uid) return r;
      const updated = { ...r, [field]: val };
      
      if (field === 'taxableValue' || field === 'cgst' || field === 'sgst' || field === 'igst' || field === 'otherCharges') {
        const taxable = field === 'taxableValue' ? Number(val) : r.taxableValue;
        const cg = field === 'cgst' ? Number(val) : r.cgst;
        const sg = field === 'sgst' ? Number(val) : r.sgst;
        const ig = field === 'igst' ? Number(val) : r.igst;
        const other = field === 'otherCharges' ? Number(val) : r.otherCharges;
        updated.totalValue = Math.round((taxable + cg + sg + ig + other) * 100) / 100;
      }
      return updated;
    }));
  };

  const handleCommitImports = () => {
    if (importedRows.length === 0) return;

    const isPurchase = importMode === 'purchase';
    const rowTypeWord = isPurchase ? "Purchase Supplier Bills" : "Sales Retails/B2B Invoices";

    if (!window.confirm(`Are you sure you want to write these ${importedRows.length} validated entries into the live ERP registers?`)) {
      return;
    }

    if (isPurchase) {
      const currentPurchases = getStoreData(KEYS.PURCHASES) || [];
      const formattedPurchases = importedRows.map(row => ({
        id: `PUR-${Math.floor(100000 + Math.random() * 900000)}`,
        invoice_no: row.invoiceNo,
        date: row.date,
        supplier: row.partyName,
        gstin: row.gstin !== 'UNREGISTERED' && row.gstin !== 'NONE' ? row.gstin : undefined,
        state: row.state,
        amount: row.totalValue,
        status: 'RECEIVED',
        freight: row.otherCharges,
        taxable: row.taxableValue,
        cgst: row.cgst,
        sgst: row.sgst,
        igst: row.igst,
        items: `${row.items} (Qty: ${row.qty})`,
        isImported: true,
        importDate: new Date().toISOString().split('T')[0]
      }));

      updateStoreData(KEYS.PURCHASES, [...formattedPurchases, ...currentPurchases]);
    } else {
      const currentSales = getStoreData(KEYS.SALES) || [];
      const formattedSales = importedRows.map(row => ({
        id: `SAL-${Math.floor(100000 + Math.random() * 900000)}`,
        bill_no: row.invoiceNo || `IMP-SAL-${Math.floor(100000 + Math.random() * 900000)}`,
        date: row.date,
        time: '12:00 PM',
        customer_name: row.partyName,
        customer: row.partyName,
        gstin: row.gstin,
        state: row.state,
        billing_type: row.gstin && row.gstin !== 'UNREGISTERED' ? 'B2B' : 'Retail',
        items: [
          {
            item_code: 'IMPORTED-ITEM',
            item_name: row.items,
            qty: row.qty,
            unit_price: Math.round((row.taxableValue / (row.qty || 1)) * 100) / 100,
            cgst_pct: Math.round(((row.cgst / row.taxableValue) * 100) || 6),
            sgst_pct: Math.round(((row.sgst / row.taxableValue) * 100) || 6),
            igst_pct: Math.round(((row.igst / row.taxableValue) * 100) || 12),
            discount_pct: 0,
            discount_amt: 0,
            taxable_value: row.taxableValue,
            cgst_amount: row.cgst,
            sgst_amount: row.sgst,
            igst_amount: row.igst,
            net_amount: row.totalValue
          }
        ],
        subtotal: row.taxableValue,
        subTotal: row.taxableValue,
        discount_total: 0,
        cgst_total: row.cgst,
        sgst_total: row.sgst,
        igst_total: row.igst,
        cgst: row.cgst,
        sgst: row.sgst,
        igst: row.igst,
        taxAmount: row.cgst + row.sgst + row.igst,
        amount: row.totalValue,
        net_amount: row.totalValue,
        payment_mode: 'UPI',
        status: 'PAID'
      }));

      updateStoreData(KEYS.SALES, [...formattedSales, ...currentSales]);
    }

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    triggerToast(`Successfully synced and posted ${importedRows.length} entries into ERP!`);
    setImportedRows([]);
    setRawFile(null);
  };

  const filteredPreview = importedRows.filter(row => {
    if (!searchQuery) return true;
    return row.partyName.toLowerCase().includes(searchQuery.toLowerCase()) || 
           row.invoiceNo.toLowerCase().includes(searchQuery.toLowerCase()) ||
           row.items.toLowerCase().includes(searchQuery.toLowerCase());
  });

  const aggTaxable = importedRows.reduce((sum, r) => sum + r.taxableValue, 0);
  const aggCgst = importedRows.reduce((sum, r) => sum + r.cgst, 0);
  const aggSgst = importedRows.reduce((sum, r) => sum + r.sgst, 0);
  const aggIgst = importedRows.reduce((sum, r) => sum + r.igst, 0);
  const aggTotal = importedRows.reduce((sum, r) => sum + r.totalValue, 0);

  return (
    <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
      {/* Top Engine Mode Selector Header */}
      <div className="bg-slate-900 border-b border-white/10 px-5 py-3 flex justify-between items-center shrink-0">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="w-5 h-5 text-indigo-400" />
          <span className="text-sm font-bold font-mono text-white tracking-wide">
            DATA IMPORT &amp; SCHEMAS HUB
          </span>
        </div>

        <div className="flex bg-slate-950 border border-white/10 p-1 rounded-lg">
          <button
            onClick={() => setEngineMode('UNIFIED')}
            className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
              engineMode === 'UNIFIED'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-300" /> Unified Accounting Hub (Tally/Rollback)
          </button>
          <button
            onClick={() => setEngineMode('EXCEL')}
            className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
              engineMode === 'EXCEL'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> GST Invoice Grid
          </button>
          <button
            onClick={() => setEngineMode('XML')}
            className={`px-3 py-1 rounded text-xs font-bold transition-all flex items-center gap-1.5 ${
              engineMode === 'XML'
                ? 'bg-indigo-600 text-white shadow'
                : 'text-slate-400 hover:text-white'
            }`}
          >
            <Code2 className="w-3.5 h-3.5 text-emerald-400" /> XML Schema Builder
          </button>
        </div>
      </div>

      {engineMode === 'UNIFIED' ? (
        <div className="flex-1 overflow-hidden">
          <AccountingImportSystem triggerToast={triggerToast} defaultCategory="VOUCHERS" />
        </div>
      ) : engineMode === 'XML' ? (
        <div className="flex-1 p-4 overflow-hidden">
          <XmlImportHubAndWorkflow triggerToast={triggerToast} defaultTab="workflow" />
        </div>
      ) : (
        <motion.div 
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0 }}
          className="flex-1 flex flex-col lg:flex-row min-h-0 divide-y lg:divide-y-0 lg:divide-x divide-white/10 overflow-hidden"
        >
          {/* Parameters Panel (Left Sidebar) */}
      <div className="w-full lg:w-[350px] p-5 bg-slate-900/40 shrink-0 flex flex-col justify-between overflow-y-auto space-y-6">
        <div className="space-y-5">
          <div className="flex items-center gap-1.5 pb-2.5 border-b border-white/5 mb-2 font-mono font-bold">
            <UploadCloud className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs text-slate-300 uppercase tracking-widest">Excel Workspace</h4>
          </div>

          <div className="space-y-2">
            <span className="text-[10px] uppercase font-black tracking-wider text-indigo-400">Import Mode</span>
            <div className="grid grid-cols-2 gap-2 bg-black/40 p-1 rounded-lg border border-white/5 font-bold">
              <button
                type="button"
                onClick={() => { setImportMode('purchase'); setImportedRows([]); setRawFile(null); }}
                className={cn("py-2 rounded-md text-xs transition-all flex items-center justify-center gap-1.5", 
                  importMode === 'purchase' ? "bg-slate-800 text-teal-400 border border-teal-500/20" : "text-slate-400 hover:text-white"
                )}
              >
                <ShoppingCart className="w-3.5 h-3.5" /> Purchases
              </button>
              <button
                type="button"
                onClick={() => { setImportMode('sale'); setImportedRows([]); setRawFile(null); }}
                className={cn("py-2 rounded-md text-xs transition-all flex items-center justify-center gap-1.5", 
                  importMode === 'sale' ? "bg-slate-800 text-indigo-400 border border-indigo-500/20" : "text-slate-400 hover:text-white"
                )}
              >
                <Receipt className="w-3.5 h-3.5" /> Sales
              </button>
            </div>
          </div>

          {/* Download Schema templates */}
          <div className="bg-black/45 border border-white/5 p-4 rounded-xl space-y-3">
            <div className="flex gap-2 items-center font-semibold text-slate-300">
              <FileSpreadsheet className="w-4 h-4 text-emerald-400" />
              <span className="text-[10px] uppercase tracking-wider">Excel / CSV template</span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              To guarantee zero errors while loading, download our pre-mapped spreadsheet design with sample entries pre-filled for reference.
            </p>
            <button
              onClick={() => handleDownloadTemplate(importMode)}
              className="w-full py-2 bg-indigo-600/30 hover:bg-indigo-600/50 border border-indigo-500/40 text-indigo-200 text-xs font-bold rounded-lg transition-all"
            >
              Get {importMode === 'purchase' ? 'Purchase' : 'Sales'} Template
            </button>
          </div>

          {/* Drag & Drop File */}
          <div 
            onDragEnter={handleDrag}
            onDragOver={handleDrag}
            onDragLeave={handleDrag}
            onDrop={handleDrop}
            className={cn(
              "border-2 border-dashed rounded-xl p-6 flex flex-col items-center justify-center text-center cursor-pointer transition-all",
              dragActive ? "border-indigo-500 bg-indigo-500/10" : "border-white/10 hover:border-indigo-500/40 bg-black/20 hover:bg-black/30"
            )}
          >
            <input 
              id="xlsx-upload-file"
              type="file" 
              accept=".xlsx,.xls,.csv" 
              onChange={handleFileChange}
              className="hidden"
            />
            <label htmlFor="xlsx-upload-file" className="w-full flex flex-col items-center cursor-pointer">
              <UploadCloud className="w-7 h-7 text-indigo-400 mb-2" />
              <span className="text-xs font-bold text-slate-200 block">Drag spreadsheet file here</span>
              <span className="text-[10px] text-slate-400 block mt-1 hover:underline">or click to browse filesystem</span>
            </label>
          </div>
        </div>

        {importedRows.length > 0 && (
          <div className="pt-4 border-t border-white/5 space-y-3 font-mono">
            <div className="bg-slate-950/80 p-3 rounded-lg border border-white/5 space-y-1 text-[11px]">
              <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-wider block">Aggregation totals</span>
              <div className="flex justify-between text-slate-400">
                <span>Subtotal:</span>
                <span className="text-slate-200 font-semibold">₹{aggTaxable.toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>CGST / SGST:</span>
                <span className="text-slate-200 font-semibold">₹{Math.round(aggCgst).toLocaleString('en-IN')} / ₹{Math.round(aggSgst).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>IGST:</span>
                <span className="text-slate-200 font-semibold">₹{Math.round(aggIgst).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-white/5 pt-1.5 font-bold text-teal-400 text-xs">
                <span>Grand Total:</span>
                <span>₹{aggTotal.toLocaleString('en-IN')}</span>
              </div>
            </div>

            <button
              onClick={handleCommitImports}
              className="w-full py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 text-slate-950 rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow-lg active:scale-[0.98]"
            >
              Post {importedRows.length} bills into ERP
            </button>
          </div>
        )}
      </div>

      {/* Validation Queue Table (Right) */}
      <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
        <div className="p-4 bg-slate-900 border-b border-white/10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shrink-0">
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider font-mono">
              {importMode === 'purchase' ? 'Purchase' : 'Sales'} validation log
            </h4>
            <p className="text-[10px] text-slate-400">
              {rawFile ? `File: ${rawFile.name} (${Math.round(rawFile.size / 1024)} KB)` : 'No sheet parsed yet'}
            </p>
          </div>

          {importedRows.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="relative">
                <span className="absolute inset-y-0 left-0 pl-2.5 flex items-center pointer-events-none">
                  <Search className="h-3.5 w-3.5 text-slate-500" />
                </span>
                <input
                  type="text"
                  placeholder="Filter logs..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  className="block w-48 pl-8 pr-3 py-1 bg-black border border-white/10 rounded-md text-xs text-white"
                />
              </div>
              <button
                onClick={() => { setImportedRows([]); setRawFile(null); }}
                className="px-2.5 py-1 text-xs border border-rose-500/30 text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 rounded font-semibold"
              >
                Clear
              </button>
            </div>
          )}
        </div>

        <div className="flex-1 overflow-auto">
          {importedRows.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-black/10">
              <div className="bg-slate-900 border border-white/5 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                <FileSpreadsheet className="w-8 h-8 text-indigo-400/40" />
              </div>
              <p className="text-sm font-bold text-slate-300">Spreadsheet upload queue is empty</p>
              <p className="text-xs text-slate-500 max-w-sm mt-1 leading-relaxed">
                Download the sample template on the left, copy-paste your ledger data, and drag-and-drop the file to begin validating tax registers.
              </p>
            </div>
          ) : (
            <div className="p-1 font-mono">
              <table className="w-full text-left text-[11px] text-slate-300 border-collapse">
                <thead>
                  <tr className="bg-white/5 border-b border-white/10 text-[9px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur">
                    <th className="p-3">Ref No.</th>
                    <th className="p-3">Party Name</th>
                    <th className="p-3">GSTIN / Place</th>
                    <th className="p-3">Date</th>
                    <th className="p-3">Particulars</th>
                    <th className="p-3 text-right">Taxable Base</th>
                    <th className="p-3 text-right">CGST / SGST</th>
                    <th className="p-3 text-right">IGST</th>
                    <th className="p-3 text-right text-teal-400">Net Value</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPreview.map((row) => (
                    <tr key={row.uid} className="hover:bg-white/5 transition-all">
                      <td className="p-2 font-bold text-indigo-400">
                        <input
                          type="text"
                          value={row.invoiceNo}
                          onChange={e => updateRowField(row.uid, 'invoiceNo', e.target.value)}
                          className="bg-transparent border-b border-transparent hover:border-slate-700 text-indigo-400 font-bold focus:border-indigo-500 outline-none w-24 px-1"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.partyName}
                          onChange={e => updateRowField(row.uid, 'partyName', e.target.value)}
                          className="bg-transparent border-b border-transparent hover:border-slate-700 text-slate-200 font-semibold focus:border-indigo-500 outline-none w-28 px-1"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.gstin}
                          onChange={e => updateRowField(row.uid, 'gstin', e.target.value.toUpperCase())}
                          className="block bg-transparent text-[10px] hover:border-slate-700 focus:border-indigo-500 outline-none w-28 px-1 text-slate-400"
                        />
                        <input
                          type="text"
                          value={row.state}
                          onChange={e => updateRowField(row.uid, 'state', e.target.value)}
                          className="block bg-transparent text-[9px] hover:border-slate-700 focus:border-indigo-500 outline-none w-24 px-1 text-slate-500"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.date}
                          onChange={e => updateRowField(row.uid, 'date', e.target.value)}
                          className="bg-transparent hover:border-slate-700 focus:border-indigo-500 outline-none w-24 px-1 text-slate-300"
                        />
                      </td>
                      <td className="p-2">
                        <input
                          type="text"
                          value={row.items}
                          onChange={e => updateRowField(row.uid, 'items', e.target.value)}
                          className="block bg-transparent hover:border-slate-700 focus:border-indigo-500 outline-none w-24 px-1 text-slate-300 truncate"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          value={row.taxableValue}
                          onChange={e => updateRowField(row.uid, 'taxableValue', Number(e.target.value))}
                          className="bg-transparent text-right hover:border-slate-700 focus:border-indigo-500 outline-none w-16 px-1 text-slate-200"
                        />
                      </td>
                      <td className="p-2 text-right">
                        <div className="flex flex-col text-[10px] text-slate-400">
                          <span>C:<input type="number" value={row.cgst} onChange={e => updateRowField(row.uid, 'cgst', Number(e.target.value))} className="bg-transparent hover:border-slate-700 outline-none w-10 text-right text-slate-200 inline" /></span>
                          <span>S:<input type="number" value={row.sgst} onChange={e => updateRowField(row.uid, 'sgst', Number(e.target.value))} className="bg-transparent hover:border-slate-700 outline-none w-10 text-right text-slate-200 inline" /></span>
                        </div>
                      </td>
                      <td className="p-2 text-right">
                        <input
                          type="number"
                          value={row.igst}
                          onChange={e => updateRowField(row.uid, 'igst', Number(e.target.value))}
                          className="bg-transparent text-right hover:border-slate-700 focus:border-indigo-500 outline-none w-14 px-1 text-slate-300"
                        />
                      </td>
                      <td className="p-2 text-right font-bold text-teal-400">
                        ₹{row.totalValue.toLocaleString('en-IN')}
                      </td>
                      <td className="p-2 text-center">
                        <div className="flex gap-1 items-center justify-center">
                          <span className={`w-2 h-2 rounded-full ${row.status === 'valid' ? 'bg-emerald-500' : 'bg-amber-500'}`} title={row.messages.join(' ')} />
                          <button onClick={() => removeRow(row.uid)} className="text-slate-500 hover:text-rose-400 p-1 rounded hover:bg-slate-900 transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
        </motion.div>
      )}
    </div>
  );
}
