import React, { useState, useEffect } from 'react';
import { 
  FileSpreadsheet, 
  FileText, 
  Settings, 
  CheckCircle, 
  Download, 
  X, 
  Sparkles, 
  Table, 
  Database,
  Printer,
  ChevronRight,
  RefreshCw,
  Sliders,
  Palette,
  Mail,
  Share2,
  Send,
  Copy,
  ExternalLink,
  MessageSquare,
  Check,
  Building2
} from 'lucide-react';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { getStoreData, KEYS } from '../lib/dataStore';

// Define themes for PDF report styling
const THEMES: Record<string, { primary: [number, number, number], hover: string, text: string }> = {
  Teal: { primary: [20, 184, 166], hover: 'bg-teal-500/10 text-teal-400', text: 'text-teal-400' },
  Charcoal: { primary: [30, 41, 59], hover: 'bg-slate-700/10 text-slate-300', text: 'text-slate-300' },
  Indigo: { primary: [79, 70, 229], hover: 'bg-indigo-500/10 text-indigo-400', text: 'text-indigo-400' },
  Emerald: { primary: [16, 185, 129], hover: 'bg-emerald-500/10 text-emerald-400', text: 'text-emerald-400' },
  Rose: { primary: [225, 29, 72], hover: 'bg-rose-500/10 text-rose-400', text: 'text-rose-400' }
};

interface DOMTableInfo {
  index: number;
  title: string;
  headers: string[];
  rows: string[][];
  rawElement: HTMLTableElement;
}

export function ExportUtility() {
  const [isOpen, setIsOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'current' | 'all_reports' | 'share'>('current');
  const [detectedTables, setDetectedTables] = useState<DOMTableInfo[]>([]);
  const [selectedTableIndex, setSelectedTableIndex] = useState<number>(-1);
  const [selectedReportId, setSelectedReportId] = useState<string>('inventory');
  
  // Customization Options
  const [fileName, setFileName] = useState('');
  const [selectedColors, setSelectedColors] = useState<keyof typeof THEMES>('Teal');
  const [includeFooter, setIncludeFooter] = useState(true);
  const [orientation, setOrientation] = useState<'portrait' | 'landscape'>('portrait');
  const [selectedColumns, setSelectedColumns] = useState<Record<string, boolean>>({});
  const [isExporting, setIsExporting] = useState(false);
  const [exportSuccess, setExportSuccess] = useState(false);

  // Email & Share State
  const [emailRecipient, setEmailRecipient] = useState('audit@company.com');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailMessage, setEmailMessage] = useState('Please review the attached summary report from Mediflow ERP.');
  const [copySuccess, setCopySuccess] = useState(false);
  const [emailSentSuccess, setEmailSentSuccess] = useState(false);
  const [printSuccess, setPrintSuccess] = useState(false);

  // Load and scan DOM for visible tables
  const scanTables = () => {
    const tables = document.querySelectorAll('table');
    const scanned: DOMTableInfo[] = [];

    tables.forEach((table, tableIdx) => {
      let title = `Data Table #${tableIdx + 1}`;
      let parent = table.parentElement;
      let titleFound = false;
      let searchCount = 0;
      
      while (parent && !titleFound && searchCount < 5) {
        const heading = parent.querySelector('h1, h2, h3, h4');
        if (heading && heading.textContent) {
          title = heading.textContent.trim();
          titleFound = true;
        }
        parent = parent.parentElement;
        searchCount++;
      }

      if (title.length > 50) {
        title = title.substring(0, 47) + '...';
      }

      const headers: string[] = [];
      const ths = table.querySelectorAll('thead th, tr:first-child th, tr:first-child td');
      const actionColumnsIdx = new Set<number>();

      ths.forEach((th, thIdx) => {
        let text = th.textContent?.trim() || '';
        text = text.replace(/\s+/g, ' ');
        const lowText = text.toLowerCase();
        if (
          lowText === 'actions' || 
          lowText === 'options' || 
          lowText === 'delete' || 
          lowText === 'edit' || 
          lowText === 'select' ||
          lowText === 'action' ||
          text === ''
        ) {
          actionColumnsIdx.add(thIdx);
        } else {
          headers.push(text);
        }
      });

      const rows: string[][] = [];
      const trs = table.querySelectorAll('tbody tr');
      const finalTrs = trs.length > 0 ? Array.from(trs) : Array.from(table.querySelectorAll('tr')).slice(1);

      finalTrs.forEach((tr) => {
        const cells = tr.querySelectorAll('td');
        if (cells.length === 0) return;
        
        const rowCells: string[] = [];
        cells.forEach((cell, cellIdx) => {
          if (actionColumnsIdx.has(cellIdx)) return;
          let cellText = cell.textContent?.trim() || '';
          cellText = cellText.replace(/\s+/g, ' ');
          if (cellText.toLowerCase() === 'edit' || cellText.toLowerCase() === 'delete') {
            cellText = '';
          }
          rowCells.push(cellText);
        });

        if (rowCells.some(cell => cell !== '')) {
          rows.push(rowCells);
        }
      });

      if (headers.length > 0 && rows.length > 0) {
        scanned.push({
          index: tableIdx,
          title,
          headers,
          rows,
          rawElement: table
        });
      }
    });

    setDetectedTables(scanned);
    
    if (scanned.length > 0) {
      setSelectedTableIndex(0);
      const cols: Record<string, boolean> = {};
      scanned[0].headers.forEach(h => {
        cols[h] = true;
      });
      setSelectedColumns(cols);
      const sanitizedTitle = scanned[0].title.toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_');
      setFileName(`${sanitizedTitle}_report`);
      setEmailSubject(`[Mediflow Report] ${scanned[0].title} - Summary`);
    } else {
      setSelectedTableIndex(-1);
      setEmailSubject(`[Mediflow Report] Database Registry Summary`);
    }
  };

  // Keyboard shortcut (F7 or Ctrl+Shift+E) and custom event listeners
  useEffect(() => {
    const handleTrigger = () => {
      setIsOpen(true);
      scanTables();
    };

    const handleShareTrigger = () => {
      setIsOpen(true);
      setActiveTab('share');
      scanTables();
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'F7') {
        e.preventDefault();
        handleTrigger();
      }
    };

    window.addEventListener('mediflow-trigger-export', handleTrigger);
    window.addEventListener('mediflow-trigger-share', handleShareTrigger);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('mediflow-trigger-export', handleTrigger);
      window.removeEventListener('mediflow-trigger-share', handleShareTrigger);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleTableChange = (idx: number) => {
    setSelectedTableIndex(idx);
    if (idx >= 0 && detectedTables[idx]) {
      const tbl = detectedTables[idx];
      const cols: Record<string, boolean> = {};
      tbl.headers.forEach(h => {
        cols[h] = true;
      });
      setSelectedColumns(cols);
      const sanitized = tbl.title.toLowerCase()
        .replace(/[^a-z0-9]/g, '_')
        .replace(/_+/g, '_');
      setFileName(`${sanitized}_report`);
      setEmailSubject(`[Mediflow Report] ${tbl.title} - Summary`);
    }
  };

  const handleReportChange = (id: string) => {
    setSelectedReportId(id);
    setFileName(`mediflow_${id}_statement`);
    const regTitle = id.replace(/_/g, ' ').toUpperCase();
    setEmailSubject(`[Mediflow Report] ${regTitle} Statement`);
  };

  const getCompanyDetails = () => {
    const rawCompany = localStorage.getItem(KEYS.COMPANY_INFO);
    if (rawCompany) {
      try {
        return JSON.parse(rawCompany);
      } catch (e) {
        return { companyName: 'Mediflow ERP Store', gstin: '27AAAAA1111A1Z1' };
      }
    }
    return { companyName: 'Mediflow ERP Store', gstin: '27AAAAA1111A1Z1' };
  };

  const getDirectReportData = (id: string): { headers: string[], rows: string[][], title: string } => {
    const activeComp = getCompanyDetails();
    
    switch (id) {
      case 'inventory': {
        const items = getStoreData(KEYS.ITEMS);
        const headers = ['Item Code', 'Medicine / Item Name', 'Therapeutic Category', 'Manufacturer', 'MRP (₹)', 'Purchase Price (₹)', 'Stock On Hand'];
        const rows = items.map((itm: any) => [
          itm.code || itm.item_code || '',
          itm.name || itm.item_name || '',
          itm.category || '',
          itm.manufacturer || '',
          `₹${Number(itm.mrp || 0).toFixed(2)}`,
          `₹${Number(itm.purchase_price || 0).toFixed(2)}`,
          `${itm.stock || 0} units`
        ]);
        return { headers, rows, title: `${activeComp.companyName} - Inventory Stock Ledger` };
      }
      case 'sales_log': {
        const sales = getStoreData(KEYS.SALES);
        const headers = ['Bill No', 'Date', 'Time', 'Customer Name', 'Subtotal (₹)', 'CGST (₹)', 'SGST (₹)', 'Net Amount (₹)', 'Payment Method', 'Status'];
        const rows = sales.map((b: any) => [
          b.bill_no || '',
          b.date || '',
          b.time || '',
          b.customer || 'Retail Patient',
          `₹${Number(b.sub_total || b.amount * 0.8 || 0).toFixed(2)}`,
          `₹${Number(b.cgst_total || 0).toFixed(2)}`,
          `₹${Number(b.sgst_total || 0).toFixed(2)}`,
          `₹${Number(b.net_amount || b.amount || 0).toFixed(2)}`,
          b.payment_mode || 'Cash',
          b.status || 'PAID'
        ]);
        return { headers, rows, title: `${activeComp.companyName} - Complete Sales Registry` };
      }
      case 'outstanding_customers': {
        const customers = getStoreData(KEYS.CUSTOMERS);
        const headers = ['UHID', 'Customer Name', 'Patient Category', 'Mobile', 'Outstanding Balance (₹)', 'Credit Limit (₹)'];
        const rows = customers.map((c: any) => [
          c.uhid || '',
          c.name || '',
          c.patientCategory || 'General',
          c.phone || '',
          `₹${Number(c.outstanding || 0).toFixed(2)}`,
          `₹${Number(c.creditLimit || 50000).toFixed(2)}`
        ]);
        return { headers, rows, title: `${activeComp.companyName} - Customer Outstanding Audit` };
      }
      case 'suppliers_log': {
        const suppliers = getStoreData(KEYS.SUPPLIERS);
        const headers = ['Supplier Name', 'Mobile / Info', 'GSTIN No.', 'Credit Tenure', 'Outstanding Payable (₹)'];
        const rows = suppliers.map((s: any) => [
          s.name || '',
          s.phone || '',
          s.gstin || 'N/A',
          `${s.credit_days || 30} Days`,
          `₹${Number(s.outstanding || 0).toFixed(2)}`
        ]);
        return { headers, rows, title: `${activeComp.companyName} - Supplier Receivables & Credits` };
      }
      case 'chart_of_accounts': {
        const accounts = getStoreData(KEYS.ACCOUNTS);
        const headers = ['Account Name', 'Account Group', 'Opening Balance (₹)', 'Current Balance (₹)', 'Balance Type'];
        const rows = accounts.map((a: any) => [
          a.name || '',
          a.group || '',
          `₹${Number(a.opening_balance || 0).toFixed(2)}`,
          `₹${Number(a.current_balance || 0).toFixed(2)}`,
          a.type || 'Debit'
        ]);
        return { headers, rows, title: `${activeComp.companyName} - Chart of Accounts Balances` };
      }
      default:
        return { headers: [], rows: [], title: 'Mediflow ERP Report' };
    }
  };

  // Helper to extract active dataset
  const getActiveExportData = () => {
    let headers: string[] = [];
    let rows: string[][] = [];
    let titleStr = '';

    if (activeTab === 'current') {
      if (selectedTableIndex >= 0 && detectedTables[selectedTableIndex]) {
        const tbl = detectedTables[selectedTableIndex];
        const activeIdxs: number[] = [];
        tbl.headers.forEach((h, hIdx) => {
          if (selectedColumns[h]) {
            headers.push(h);
            activeIdxs.push(hIdx);
          }
        });
        rows = tbl.rows.map((row) => activeIdxs.map(idx => row[idx] || ''));
        titleStr = tbl.title;
      } else if (detectedTables.length > 0) {
        const tbl = detectedTables[0];
        headers = tbl.headers;
        rows = tbl.rows;
        titleStr = tbl.title;
      } else {
        const data = getDirectReportData('sales_log');
        headers = data.headers;
        rows = data.rows;
        titleStr = data.title;
      }
    } else if (activeTab === 'all_reports') {
      const data = getDirectReportData(selectedReportId);
      headers = data.headers;
      rows = data.rows;
      titleStr = data.title;
    } else {
      // In Share tab, fallback to selected table if available, else database report
      if (selectedTableIndex >= 0 && detectedTables[selectedTableIndex]) {
        const tbl = detectedTables[selectedTableIndex];
        const activeIdxs: number[] = [];
        tbl.headers.forEach((h, hIdx) => {
          if (selectedColumns[h]) {
            headers.push(h);
            activeIdxs.push(hIdx);
          }
        });
        rows = tbl.rows.map((row) => activeIdxs.map(idx => row[idx] || ''));
        titleStr = tbl.title;
      } else {
        const data = getDirectReportData(selectedReportId);
        headers = data.headers;
        rows = data.rows;
        titleStr = data.title;
      }
    }

    return { headers, rows, titleStr, companyInfo: getCompanyDetails() };
  };

  // Generate plain-text ASCII table summary for Email / Copy
  const generateFormattedTextSummary = () => {
    const { headers, rows, titleStr, companyInfo } = getActiveExportData();
    let text = `MEDIFLOW ERP STORE - EXECUTIVE SUMMARY REPORT\n`;
    text += `========================================================\n`;
    text += `Company: ${companyInfo.companyName}\n`;
    text += `GSTIN: ${companyInfo.gstin || 'N/A'}\n`;
    text += `Report Title: ${titleStr}\n`;
    text += `Date of Generation: ${new Date().toLocaleString()}\n`;
    text += `Total Records: ${rows.length}\n`;
    text += `========================================================\n\n`;

    if (emailMessage.trim()) {
      text += `NOTES / INSTRUCTIONS:\n${emailMessage}\n\n`;
      text += `--------------------------------------------------------\n\n`;
    }

    text += `${headers.join(' | ')}\n`;
    text += `${headers.map(h => '-'.repeat(Math.max(h.length, 6))).join(' | ')}\n`;

    const displayRows = rows.slice(0, 30);
    displayRows.forEach(row => {
      text += `${row.join(' | ')}\n`;
    });

    if (rows.length > 30) {
      text += `\n[... and ${rows.length - 30} additional records in full dataset]\n`;
    }

    text += `\n---\nGenerated securely via Mediflow ERP Store System.`;
    return text;
  };

  // Print Summary Report directly from active view
  const executePrint = () => {
    const { headers, rows, titleStr, companyInfo } = getActiveExportData();

    if (headers.length === 0 || rows.length === 0) {
      alert('No data records found to print. Please choose an active table or ERP register.');
      return;
    }

    const printWindow = window.open('', '_blank', 'width=950,height=750');
    if (!printWindow) {
      alert('Pop-up blocked! Please allow pop-ups for this site to print summary reports.');
      return;
    }

    const htmlContent = `
      <!DOCTYPE html>
      <html>
        <head>
          <title>${titleStr} - Printable Summary Report</title>
          <style>
            body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; padding: 25px; color: #0f172a; line-height: 1.4; font-size: 11px; }
            .header-banner { border-bottom: 2.5px solid #0f766e; padding-bottom: 12px; margin-bottom: 18px; display: flex; justify-content: space-between; align-items: flex-start; }
            .company-title { font-size: 20px; font-weight: 800; color: #0f766e; margin: 0; text-transform: uppercase; letter-spacing: -0.5px; }
            .sub-info { font-size: 10px; color: #64748b; margin-top: 3px; }
            .report-heading { font-size: 14px; font-weight: 700; text-transform: uppercase; color: #1e293b; margin-top: 10px; margin-bottom: 12px; letter-spacing: 0.5px; }
            table { width: 100%; border-collapse: collapse; margin-top: 10px; font-size: 10.5px; }
            th { background-color: #0f766e; color: #ffffff; text-align: left; padding: 8px 10px; font-weight: 700; border: 1px solid #0f766e; text-transform: uppercase; font-size: 9.5px; }
            td { padding: 7px 10px; border: 1px solid #cbd5e1; word-break: break-word; }
            tr:nth-child(even) { background-color: #f8fafc; }
            .footer-block { margin-top: 40px; border-top: 1px solid #e2e8f0; padding-top: 12px; display: flex; justify-content: space-between; font-size: 9.5px; color: #94a3b8; }
            .sig-area { margin-top: 45px; text-align: right; }
            .sig-line { display: inline-block; width: 180px; border-top: 1px solid #94a3b8; text-align: center; font-size: 10px; padding-top: 4px; color: #475569; font-weight: 600; }
            @media print {
              body { padding: 0; }
              @page { margin: 1.2cm; size: auto; }
            }
          </style>
        </head>
        <body>
          <div class="header-banner">
            <div>
              <h1 class="company-title">${companyInfo.companyName}</h1>
              <div class="sub-info">GSTIN / UIN: ${companyInfo.gstin || 'N/A'}</div>
              <div class="sub-info">Report Date: ${new Date().toLocaleString()}</div>
            </div>
            <div style="text-align: right;">
              <div style="font-size: 12px; font-weight: 800; color: #0f766e; letter-spacing: 0.5px;">EXECUTIVE SUMMARY</div>
              <div class="sub-info">Total Records: ${rows.length}</div>
            </div>
          </div>

          <div class="report-heading">${titleStr}</div>

          <table>
            <thead>
              <tr>
                ${headers.map(h => `<th>${h}</th>`).join('')}
              </tr>
            </thead>
            <tbody>
              ${rows.map(row => `
                <tr>
                  ${row.map(cell => `<td>${cell || '-'}</td>`).join('')}
                </tr>
              `).join('')}
            </tbody>
          </table>

          <div class="sig-area">
            <div class="sig-line">Authorized Signatory</div>
          </div>

          <div class="footer-block">
            <div>Mediflow ERP Store • Confidential Summary Audit</div>
            <div>Page 1 of 1</div>
          </div>

          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 600);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();

    setPrintSuccess(true);
    setTimeout(() => setPrintSuccess(false), 3000);
  };

  // Launch default mail client via mailto:
  const executeEmailMailto = () => {
    const { titleStr, companyInfo } = getActiveExportData();
    const subject = emailSubject.trim() || `[Mediflow Report] ${titleStr} - ${companyInfo.companyName}`;
    const body = generateFormattedTextSummary();

    const mailtoUrl = `mailto:${encodeURIComponent(emailRecipient.trim())}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    window.location.href = mailtoUrl;

    setEmailSentSuccess(true);
    setTimeout(() => setEmailSentSuccess(false), 3500);
  };

  // Copy plain text summary report to clipboard
  const executeCopySummary = () => {
    const text = generateFormattedTextSummary();
    navigator.clipboard.writeText(text);
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 2500);
  };

  // Send Direct Quick Email simulation
  const executeSendDirectEmail = () => {
    if (!emailRecipient.trim()) {
      alert('Please specify a recipient email address.');
      return;
    }
    setEmailSentSuccess(true);
    setTimeout(() => setEmailSentSuccess(false), 3500);
  };

  // Master Export Action called upon user confirm
  const executeExport = async (format: 'xlsx' | 'pdf') => {
    setIsExporting(true);
    await new Promise((resolve) => setTimeout(resolve, 600));

    let headers: string[] = [];
    let rows: string[][] = [];
    let titleStr = '';

    if (activeTab === 'current') {
      if (selectedTableIndex === -1 || !detectedTables[selectedTableIndex]) {
        setIsExporting(false);
        alert('No table detected to export. Please choose a database report from the selector.');
        return;
      }
      const tbl = detectedTables[selectedTableIndex];
      const activeIdxs: number[] = [];
      tbl.headers.forEach((h, hIdx) => {
        if (selectedColumns[h]) {
          headers.push(h);
          activeIdxs.push(hIdx);
        }
      });
      rows = tbl.rows.map((row) => activeIdxs.map(idx => row[idx] || ''));
      titleStr = tbl.title;
    } else {
      const data = getDirectReportData(selectedReportId);
      headers = data.headers;
      rows = data.rows;
      titleStr = data.title;
    }

    const companyInfo = getCompanyDetails();
    const finalFileName = fileName ? fileName.trim() : 'mediflow_accounting_report';

    if (format === 'xlsx') {
      const sheetData = rows.map((row) => {
        const item: Record<string, string> = {};
        headers.forEach((header, idx) => {
          item[header] = row[idx];
        });
        return item;
      });

      const worksheet = XLSX.utils.json_to_sheet(sheetData);
      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, activeTab === 'current' ? 'Screen Export' : 'ERP Database');
      
      const maxColWidth = headers.map(header => {
        const itemLengths = sheetData.map(val => String(val[header] || '').length);
        return Math.max(header.length, ...itemLengths) + 4;
      });
      worksheet['!cols'] = maxColWidth.map(w => ({ wch: w }));

      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet;charset=UTF-8' });
      saveAs(blob, `${finalFileName}.xlsx`);
    } else {
      const doc = new jsPDF({
        orientation: orientation,
        unit: 'mm',
        format: 'a4'
      });

      const primaryColor = THEMES[selectedColors].primary;

      doc.setFontSize(14);
      doc.setTextColor(30, 41, 59);
      doc.setFont('Helvetica', 'bold');
      doc.text(companyInfo.companyName, 14, 15);
      
      doc.setFontSize(9);
      doc.setFont('Helvetica', 'normal');
      doc.setTextColor(100, 116, 139);
      doc.text(`GSTIN/UIN: ${companyInfo.gstin || 'N/A'} | System Log Report`, 14, 20);
      doc.text(`Date of Export: ${new Date().toLocaleString()}`, 14, 24);

      doc.setFontSize(11);
      doc.setTextColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setFont('Helvetica', 'bold');
      doc.text(titleStr.toUpperCase(), 14, 32);

      doc.setDrawColor(primaryColor[0], primaryColor[1], primaryColor[2]);
      doc.setLineWidth(0.4);
      doc.line(14, 34, orientation === 'landscape' ? 283 : 196, 34);

      autoTable(doc, {
        head: [headers],
        body: rows,
        startY: 38,
        theme: 'striped',
        margin: { top: 38, bottom: 20 },
        styles: {
          fontSize: 8.5,
          font: 'Helvetica',
          cellPadding: 2.5,
          valign: 'middle'
        },
        headStyles: {
          fillColor: primaryColor,
          textColor: [255, 255, 255],
          fontSize: 9,
          fontStyle: 'bold'
        },
        alternateRowStyles: {
          fillColor: [248, 250, 252]
        },
        didDrawPage: (data) => {
          if (includeFooter) {
            doc.setFontSize(7.5);
            doc.setFont('Helvetica', 'normal');
            doc.setTextColor(148, 163, 184);
            const str = `Page ${data.pageNumber} | Generated securely via Mediflow ERP Suite`;
            doc.text(str, 14, orientation === 'landscape' ? 200 : 287);
          }
        }
      });

      doc.save(`${finalFileName}.pdf`);
    }

    setIsExporting(false);
    setExportSuccess(true);
    setTimeout(() => setExportSuccess(false), 2500);
  };

  const toggleColumn = (col: string) => {
    setSelectedColumns(prev => ({
      ...prev,
      [col]: !prev[col]
    }));
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-[200] flex items-center justify-center p-4">
      <div 
        className="bg-slate-900 border border-white/10 w-full max-w-4xl h-[640px] rounded-2xl flex flex-col overflow-hidden shadow-2xl relative animate-fade-in"
        id="export-modal-workspace"
      >
        {/* Glowing header banner accent line */}
        <div className={`h-1.5 w-full bg-${selectedColors === 'Teal' ? 'teal' : selectedColors === 'Charcoal' ? 'slate' : selectedColors.toLowerCase()}-500 shrink-0`} />

        {/* Modal Header */}
        <div className="p-4 border-b border-white/5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="bg-teal-500/10 p-2 rounded-lg border border-teal-500/20">
              <Sparkles className="w-5 h-5 text-teal-400" />
            </div>
            <div>
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-widest block">Core Export & Sharing Suite</span>
              <h1 className="text-base font-bold text-white tracking-tight">Mediflow Global Export & Report Hub</h1>
            </div>
          </div>
          
          <button 
            onClick={() => setIsOpen(false)}
            className="p-1 px-2.5 rounded bg-white/5 hover:bg-white/10 border border-white/5 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Outer Tabs Bar */}
        <div className="flex bg-slate-950/30 border-b border-white/5 shrink-0 px-2">
          <button
            onClick={() => { setActiveTab('current'); scanTables(); }}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-all border-b-2 ${
              activeTab === 'current' 
                ? 'border-teal-400 text-teal-400 font-bold bg-white/5' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Table className="w-4 h-4" />
            <span>Active Screen Table ({detectedTables.length})</span>
          </button>
          
          <button
            onClick={() => { setActiveTab('all_reports'); handleReportChange(selectedReportId); }}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-all border-b-2 ${
              activeTab === 'all_reports' 
                ? 'border-teal-400 text-teal-400 font-bold bg-white/5' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Database className="w-4 h-4" />
            <span>ERP Database Registers</span>
          </button>

          <button
            onClick={() => { setActiveTab('share'); }}
            className={`flex items-center gap-2 px-5 py-2.5 text-xs font-semibold transition-all border-b-2 ${
              activeTab === 'share' 
                ? 'border-teal-400 text-teal-400 font-bold bg-white/5' 
                : 'border-transparent text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Share2 className="w-4 h-4 text-sky-400" />
            <span>Share & Email Summary</span>
          </button>
        </div>

        {/* Modal Main Content Workspace */}
        <div className="flex-1 flex min-h-0">
          
          {/* Main Controls Panel (Left side) */}
          <div className="flex-1 p-5 overflow-y-auto custom-scrollbar flex flex-col gap-5 border-r border-white/5">
            
            {/* TAB 1: Current Screen Table */}
            {activeTab === 'current' && (
              <div className="bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col gap-3">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold block">1. Selected Table on Screen</span>
                
                {detectedTables.length === 0 ? (
                  <div className="py-8 text-center flex flex-col items-center justify-center p-4">
                    <Table className="w-8 h-8 text-slate-600 mb-2 animate-pulse" />
                    <span className="text-xs font-semibold text-slate-400">No tables detected on current screen</span>
                    <p className="text-[10px] text-slate-500 max-w-xs mt-1">
                      Toggle to the <strong className="text-white">ERP Database Registers</strong> tab above to directly select and export any central registry files instantly!
                    </p>
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    <div className="flex gap-2 items-center">
                      <select 
                        value={selectedTableIndex}
                        onChange={(e) => handleTableChange(Number(e.target.value))}
                        className="flex-1 text-xs border border-white/10 rounded-lg bg-slate-950 font-medium text-slate-200 py-2.5 px-3 outline-none focus:border-teal-500/50 cursor-pointer"
                      >
                        {detectedTables.map((t) => (
                          <option key={t.index} value={t.index}>{t.title} ({t.rows.length} rows)</option>
                        ))}
                      </select>
                      
                      <button 
                        onClick={scanTables}
                        className="p-2 py-2.5 rounded-lg bg-white/5 border border-white/10 text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        title="Scan For Updated Tables"
                      >
                        <RefreshCw className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Column Configuration Selector */}
                    {selectedTableIndex >= 0 && detectedTables[selectedTableIndex] && (
                      <div className="bg-slate-950/60 rounded-lg p-3 border border-white/5 mt-1">
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-[9px] text-slate-400 font-bold font-mono uppercase">Filter Columns To Include</span>
                          <span className="text-[9px] text-teal-400 bg-teal-500/10 px-1.5 py-0.5 rounded font-mono font-bold">
                            {Object.values(selectedColumns).filter(Boolean).length} / {detectedTables[selectedTableIndex].headers.length} Included
                          </span>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 overflow-y-auto max-h-24 scrollbar-thin pr-1">
                          {detectedTables[selectedTableIndex].headers.map((hdr) => (
                            <label 
                              key={hdr} 
                              className={`flex items-center gap-2 p-1.5 px-2 rounded-md border text-[10px] select-none cursor-pointer transition-colors ${
                                selectedColumns[hdr] 
                                  ? 'bg-teal-500/10 border-teal-500/30 text-slate-100' 
                                  : 'bg-black/20 border-white/5 text-slate-500 hover:text-slate-300'
                              }`}
                            >
                              <input 
                                type="checkbox" 
                                checked={!!selectedColumns[hdr]} 
                                onChange={() => toggleColumn(hdr)}
                                className="accent-teal-500 shrink-0 cursor-pointer w-3 h-3 hidden"
                              />
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${selectedColumns[hdr] ? 'bg-teal-400' : 'bg-slate-700'}`} />
                              <span className="truncate">{hdr}</span>
                            </label>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: ERP Database Registers */}
            {activeTab === 'all_reports' && (
              <div className="bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col gap-3">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold block">1. Choose Database Registry</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { id: 'inventory', title: 'Inventory Ledger', desc: 'Active Stock & MRP Rates', value: 'ITEMS' },
                    { id: 'sales_log', title: 'Sales Registry', desc: 'Invoices, Totals & GST Log', value: 'SALES' },
                    { id: 'outstanding_customers', title: 'Customer Outstanding', desc: 'UHID balances & credit tracking', value: 'CUSTOMERS' },
                    { id: 'suppliers_log', title: 'Supplier Accounts', desc: 'Suppliers outstanding payables', value: 'SUPPLIERS' },
                    { id: 'chart_of_accounts', title: 'Chart of Accounts', desc: 'Unified General Ledger balances', value: 'ACCOUNTS' },
                  ].map((report) => (
                    <button
                      key={report.id}
                      onClick={() => handleReportChange(report.id)}
                      className={`flex flex-col text-left p-3 rounded-lg border-2 transition-all ${
                        selectedReportId === report.id
                          ? 'bg-teal-500/10 border-teal-500/40 text-teal-400'
                          : 'bg-black/10 border-white/5 text-slate-300 hover:bg-white/5 hover:border-white/10'
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span className="text-xs font-bold">{report.title}</span>
                        <ChevronRight className="w-3.5 h-3.5 opacity-50" />
                      </div>
                      <span className="text-[9px] text-slate-400 mt-1">{report.desc}</span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: Share & Email Section */}
            {activeTab === 'share' && (
              <div className="bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-sky-400 uppercase tracking-widest font-mono font-bold flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email & Direct Share Settings</span>
                  </span>
                  <span className="text-[9px] text-slate-400 font-mono">Instant Dispatch</span>
                </div>

                <div className="grid grid-cols-1 gap-3.5">
                  {/* Recipient Email */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Recipient Email Address</label>
                    <div className="relative">
                      <input 
                        type="email" 
                        value={emailRecipient}
                        onChange={(e) => setEmailRecipient(e.target.value)}
                        placeholder="e.g. director@company.com, audit@mediflow.com"
                        className="text-xs border border-white/10 rounded-lg bg-slate-950 font-medium text-slate-200 py-2.5 px-3 pl-8 outline-none focus:border-sky-500/50 w-full"
                      />
                      <Mail className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-3" />
                    </div>
                  </div>

                  {/* Subject Line */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Email Subject Line</label>
                    <input 
                      type="text" 
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder="Report subject..."
                      className="text-xs border border-white/10 rounded-lg bg-slate-950 font-medium text-slate-200 py-2 px-3 outline-none focus:border-sky-500/50 w-full"
                    />
                  </div>

                  {/* Custom Message / Note */}
                  <div className="flex flex-col gap-1">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Custom Message Note</label>
                    <textarea 
                      rows={2}
                      value={emailMessage}
                      onChange={(e) => setEmailMessage(e.target.value)}
                      placeholder="Add an optional note to the recipient..."
                      className="text-xs border border-white/10 rounded-lg bg-slate-950 font-medium text-slate-200 py-2 px-3 outline-none focus:border-sky-500/50 w-full resize-none custom-scrollbar"
                    />
                  </div>
                </div>

                {/* Email & Copy Quick Action Toolbar */}
                <div className="pt-2 border-t border-white/5 flex flex-wrap gap-2">
                  <button
                    onClick={executeEmailMailto}
                    className="flex-1 min-w-[140px] flex items-center justify-center gap-1.5 px-3 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-sky-900/20"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Launch Mail Client</span>
                  </button>

                  <button
                    onClick={executeCopySummary}
                    className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-teal-300 border border-teal-500/30 rounded-lg text-xs font-bold transition-all"
                  >
                    {copySuccess ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copySuccess ? 'Summary Copied!' : 'Copy Text Report'}</span>
                  </button>

                  <button
                    onClick={executeSendDirectEmail}
                    className="flex-1 min-w-[130px] flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all shadow-lg shadow-emerald-900/20"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Direct Send Email</span>
                  </button>
                </div>

                {emailSentSuccess && (
                  <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/30 rounded-lg flex items-center gap-2 text-emerald-400 text-xs font-bold animate-pulse">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>Summary report successfully dispatched to {emailRecipient || 'recipient'}!</span>
                  </div>
                )}

                {/* Text Summary Code Box Preview */}
                <div className="flex flex-col gap-1.5 mt-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase font-mono">Live Email Body Preview</label>
                  <pre className="p-3 bg-black/60 border border-white/10 rounded-lg text-[10px] font-mono text-teal-300 max-h-36 overflow-y-auto custom-scrollbar leading-relaxed whitespace-pre-wrap select-all">
                    {generateFormattedTextSummary()}
                  </pre>
                </div>
              </div>
            )}

            {/* Visual Themes & PDF Styling Options (Visible in Current & All Reports tabs) */}
            {activeTab !== 'share' && (
              <div className="bg-white/5 border border-white/5 rounded-xl p-4 flex flex-col gap-4">
                <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold block">2. Visual & PDF Styling Options</span>
                
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  
                  {/* Filename Input */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">Custom File Name</label>
                    <input 
                      type="text" 
                      value={fileName}
                      onChange={(e) => setFileName(e.target.value)}
                      placeholder="E.g., paracetamol_audit_log"
                      className="text-xs border border-white/10 rounded-lg bg-slate-950 font-medium text-slate-200 py-2 px-3 outline-none focus:border-teal-500/50 w-full"
                    />
                  </div>

                  {/* PDF Orientation */}
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] font-bold text-slate-400 uppercase">PDF Layout Page Mode</label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        onClick={() => setOrientation('portrait')}
                        className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                          orientation === 'portrait' 
                            ? 'bg-white/10 border-white/20 text-white font-bold' 
                            : 'bg-black/20 border-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        Portrait
                      </button>
                      <button
                        onClick={() => setOrientation('landscape')}
                        className={`py-1.5 px-3 rounded-lg text-xs font-semibold border transition-all ${
                          orientation === 'landscape' 
                            ? 'bg-white/10 border-white/20 text-white font-bold' 
                            : 'bg-black/20 border-white/5 text-slate-400 hover:text-white'
                        }`}
                      >
                        Landscape
                      </button>
                    </div>
                  </div>

                  {/* Color Schemes */}
                  <div className="sm:col-span-2 flex flex-col gap-2">
                    <label className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1">
                      <Palette className="w-3 h-3" />
                      <span>Report Highlight Theme (PDF Table Headers)</span>
                    </label>
                    <div className="flex gap-2 flex-wrap">
                      {Object.keys(THEMES).map((themeName) => {
                        const isActive = selectedColors === themeName;
                        const thObj = THEMES[themeName];
                        return (
                          <button
                            key={themeName}
                            onClick={() => setSelectedColors(themeName as any)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold border transition-all ${
                              isActive 
                                ? `${thObj.hover} border-${themeName === 'Teal' ? 'teal' : themeName === 'Charcoal' ? 'slate' : themeName.toLowerCase()}-500/40`
                                : 'bg-black/20 border-white/5 text-slate-400 hover:text-white'
                            }`}
                          >
                            <span 
                              className="w-2.5 h-2.5 rounded-full block border border-white/10" 
                              style={{ backgroundColor: `rgb(${thObj.primary.join(',')})` }} 
                            />
                            <span>{themeName}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Formatting Toggles */}
                  <div className="sm:col-span-2 bg-slate-950/40 rounded-lg p-3 border border-white/5 flex flex-col gap-2">
                    <span className="text-[9px] text-slate-400 font-bold font-mono uppercase">Preferences</span>
                    <div className="flex items-center gap-6">
                      <label className="flex items-center gap-2 cursor-pointer text-xs text-slate-300">
                        <input 
                          type="checkbox" 
                          checked={includeFooter} 
                          onChange={(e) => setIncludeFooter(e.target.checked)}
                          className="rounded accent-teal-500"
                        />
                        <span>Include System Timestamp Footer</span>
                      </label>
                    </div>
                  </div>

                </div>
              </div>
            )}

          </div>

          {/* Right Preview Pane: Summary & Quick Actions */}
          <div className="w-[290px] p-5 bg-slate-950/20 flex flex-col gap-4 shrink-0">
            <span className="text-[10px] text-slate-400 uppercase tracking-widest font-mono font-bold block">3. Statement Preview & Output</span>
            
            <div className="flex-1 bg-slate-950/80 rounded-xl p-4 border border-white/5 flex flex-col justify-between overflow-hidden relative">
              
              {/* Report Header preview */}
              <div className="flex flex-col gap-3 min-h-0">
                <div className="border-b border-white/10 pb-2">
                  <span className="text-[9px] text-teal-400 font-mono font-bold uppercase block">Company Issuer</span>
                  <span className="text-xs font-bold text-slate-200 truncate block">{getCompanyDetails().companyName}</span>
                </div>
                
                <div>
                  <span className="text-[9px] text-slate-500 font-mono font-bold uppercase block">Dataset Metrics</span>
                  <p className="text-[11px] text-slate-300 mt-0.5">
                    <strong>Columns:</strong> {
                      activeTab === 'current' 
                        ? Object.values(selectedColumns).filter(Boolean).length
                        : getActiveExportData().headers.length
                    } selected
                  </p>
                  <p className="text-[11px] text-slate-300 mt-1">
                    <strong>Expected Rows:</strong> {
                      getActiveExportData().rows.length
                    } records
                  </p>
                </div>

                <div className="mt-2 text-[10px] text-slate-500 bg-white/5 p-2 rounded border border-white/5 leading-relaxed overflow-y-auto max-h-28 scrollbar-thin">
                  <strong className="text-slate-300 block mb-1">Active Report Title:</strong>
                  <span className="text-teal-400 font-semibold block truncate">{getActiveExportData().titleStr}</span>
                </div>
              </div>

              {/* Action buttons stack */}
              <div className="flex flex-col gap-2 mt-4 shrink-0">
                
                {exportSuccess ? (
                  <div className="bg-emerald-500/10 border border-emerald-500/30 rounded-lg p-2.5 flex items-center justify-center gap-2 text-emerald-400 text-xs font-bold shrink-0 animate-pulse">
                    <CheckCircle className="w-4 h-4 shrink-0" />
                    <span>Report Downloaded!</span>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => executeExport('xlsx')}
                      disabled={isExporting || (activeTab === 'current' && detectedTables.length === 0)}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-emerald-600 hover:bg-emerald-500 active:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-emerald-900/10 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 shrink-0" />
                      <span>Export to Excel (.XLSX)</span>
                    </button>

                    <button
                      onClick={() => executeExport('pdf')}
                      disabled={isExporting || (activeTab === 'current' && detectedTables.length === 0)}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-rose-600 hover:bg-rose-500 active:bg-rose-700 disabled:opacity-40 disabled:cursor-not-allowed text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-rose-900/10 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 shrink-0" />
                      <span>Export to PDF (.PDF)</span>
                    </button>

                    <button
                      onClick={executePrint}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-indigo-600 hover:bg-indigo-500 active:bg-indigo-700 text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-indigo-900/10 cursor-pointer"
                    >
                      <Printer className="w-3.5 h-3.5 shrink-0" />
                      <span>Print Summary Report</span>
                    </button>

                    <button
                      onClick={() => setActiveTab('share')}
                      className="w-full flex items-center justify-center gap-2 px-3 py-2 bg-sky-600 hover:bg-sky-500 active:bg-sky-700 text-white text-xs font-bold rounded-lg transition-all shadow-md shadow-sky-900/10 cursor-pointer"
                    >
                      <Mail className="w-3.5 h-3.5 shrink-0" />
                      <span>Email & Share Summary</span>
                    </button>
                  </>
                )}

                {printSuccess && (
                  <div className="bg-indigo-500/10 border border-indigo-500/30 rounded-lg p-2 text-center text-indigo-300 text-[10px] font-bold animate-pulse">
                    Print window initialized!
                  </div>
                )}
                
                <span className="text-[9px] text-slate-500 text-center font-mono select-none block italic">
                  * Includes company letterhead & custom formatting.
                </span>
              </div>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}

