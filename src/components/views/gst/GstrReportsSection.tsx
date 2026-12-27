import React, { useState, useMemo } from 'react';
import { 
  Download, 
  FileText, 
  CheckCircle2, 
  Code2, 
  Copy, 
  Check, 
  X, 
  Terminal, 
  ExternalLink,
  ShieldAlert,
  Sliders,
  FileCheck2,
  AlertTriangle,
  Play
} from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import { generateGSTR1 } from '../../../lib/gstr1Engine';
import { generateGSTR2 } from '../../../lib/gstr2Engine';
import { generateGSTR3B } from '../../../lib/gstr3bEngine';
import { isDateInPeriod } from '../../../lib/gstPeriodUtils';
import { PYTHON_GSTR_SCRIPT } from '../../../lib/pythonScriptTemplate';
import { motion, AnimatePresence } from 'motion/react';
import { Gstr3BPreview } from './Gstr3BPreview';
import { GstPeriodSelector } from './GstPeriodSelector';

export function GstrReportsSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [selectedReturn, setSelectedReturn] = useState<'GSTR1' | 'GSTR2' | 'GSTR3B'>('GSTR1');
  const [filingPeriod, setFilingPeriod] = useState('2026-06');
  const [periodLabel, setPeriodLabel] = useState('June 2026');
  const [showCodeViewer, setShowCodeViewer] = useState(false);
  const [showSec17Modal, setShowSec17Modal] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [copiedCli, setCopiedCli] = useState(false);

  // Section 17(5) state
  const [sec17Settings, setSec17Settings] = useState(() => {
    return getStoreData(KEYS.SEC17_5_SETTINGS) || {
      manual_override: false,
      override_igst: 0,
      override_cgst: 0,
      override_sgst: 0,
      notes: ''
    };
  });

  const FILING_RETURNS = [
    { 
      id: 'GSTR1' as const, 
      label: 'GSTR-1 Outward Sales Return', 
      badge: 'Portal Ready',
      desc: 'Detailed outward invoice register containing B2B, B2C Large, B2C Small, and HSN summary registries.' 
    },
    { 
      id: 'GSTR2' as const, 
      label: 'Inward Purchase Register (for GSTR-2B / 3B Reconciliation)', 
      badge: 'Audit & Recon',
      desc: 'Comprehensive inward purchase and ITC register in statutory format for CA verification and GSTR-2B matching.' 
    },
    { 
      id: 'GSTR3B' as const, 
      label: 'GSTR-3B Monthly Consolidated Summary', 
      badge: 'Tax Settlement',
      desc: 'Consolidated summary of outward sales liability, input tax credit eligibility, and cash settlement status.' 
    }
  ];

  const handlePeriodChange = (pStr: string, label: string) => {
    setFilingPeriod(pStr);
    setPeriodLabel(label);
  };

  const handleGenerateExcel = async () => {
    try {
      if (selectedReturn === 'GSTR1') {
        await generateGSTR1(filingPeriod);
        triggerToast(`GSTR-1 Excel compiled for ${periodLabel}!`);
      } else if (selectedReturn === 'GSTR2') {
        await generateGSTR2(filingPeriod);
        triggerToast(`Inward Purchase Register Excel compiled for ${periodLabel}!`);
      } else {
        await generateGSTR3B(filingPeriod);
        triggerToast(`GSTR-3B Excel compiled for ${periodLabel}!`);
      }
    } catch (err: any) {
      alert("Filing generation failed: " + err.message);
    }
  };

  // Compute canonical pre-calculated summary totals to guarantee Unified Source of Truth
  const canonicalSummary = useMemo(() => {
    const sales = (getStoreData(KEYS.SALES) || []).filter((s: any) => isDateInPeriod(s.date, filingPeriod));
    const purchases = (getStoreData(KEYS.PURCHASES) || []).filter((p: any) => isDateInPeriod(p.date || p.invoice_date, filingPeriod));
    const debitNotes = (getStoreData(KEYS.DEBIT_NOTES) || []).filter((dn: any) => isDateInPeriod(dn.date, filingPeriod));
    const creditNotes = (getStoreData(KEYS.CREDIT_NOTES) || []).filter((cn: any) => isDateInPeriod(cn.date, filingPeriod));

    const outwardTaxable = sales.reduce((sum: number, s: any) => sum + Number(s.subtotal || s.subTotal || s.taxable_value || Math.round((s.amount || 0) / 1.12)), 0);
    const outwardCgst = sales.reduce((sum: number, s: any) => sum + Number(s.cgst_total !== undefined ? s.cgst_total : (s.cgst || 0)), 0);
    const outwardSgst = sales.reduce((sum: number, s: any) => sum + Number(s.sgst_total !== undefined ? s.sgst_total : (s.sgst || 0)), 0);
    const outwardIgst = sales.reduce((sum: number, s: any) => sum + Number(s.igst_total !== undefined ? s.igst_total : (s.igst || 0)), 0);

    const cnTaxable = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.subtotal || cn.subTotal || Math.round((cn.amount || 0) / 1.12)), 0);
    const cnCgst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.cgst || 0), 0);
    const cnSgst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.sgst || 0), 0);
    const cnIgst = creditNotes.reduce((sum: number, cn: any) => sum + Number(cn.igst || 0), 0);

    const netOutwardTaxable = Math.max(0, outwardTaxable - cnTaxable);
    const netOutwardCgst = Math.max(0, outwardCgst - cnCgst);
    const netOutwardSgst = Math.max(0, outwardSgst - cnSgst);
    const netOutwardIgst = Math.max(0, outwardIgst - cnIgst);

    const purchaseCgst = purchases.reduce((sum: number, p: any) => sum + Number(p.cgst !== undefined ? p.cgst : (p.cgst_amount || 0)), 0);
    const purchaseSgst = purchases.reduce((sum: number, p: any) => sum + Number(p.sgst !== undefined ? p.sgst : (p.sgst_amount || 0)), 0);
    const purchaseIgst = purchases.reduce((sum: number, p: any) => sum + Number(p.igst !== undefined ? p.igst : (p.igst_amount || 0)), 0);

    const dnCgst = debitNotes.reduce((sum: number, dn: any) => sum + Number(dn.cgst || 0), 0);
    const dnSgst = debitNotes.reduce((sum: number, dn: any) => sum + Number(dn.sgst || 0), 0);
    const dnIgst = debitNotes.reduce((sum: number, dn: any) => sum + Number(dn.igst || 0), 0);

    const eligibleCgst = Math.max(0, purchaseCgst - dnCgst);
    const eligibleSgst = Math.max(0, purchaseSgst - dnSgst);
    const eligibleIgst = Math.max(0, purchaseIgst - dnIgst);

    // Section 17(5) blocked ITC calculation
    let blockedCgst = 0;
    let blockedSgst = 0;
    let blockedIgst = 0;

    if (sec17Settings.manual_override) {
      blockedCgst = Number(sec17Settings.override_cgst || 0);
      blockedSgst = Number(sec17Settings.override_sgst || 0);
      blockedIgst = Number(sec17Settings.override_igst || 0);
    } else {
      purchases.forEach((p: any) => {
        if (p.is_blocked_itc || p.blocked_itc || p.ineligible_itc) {
          blockedCgst += Number(p.cgst !== undefined ? p.cgst : (p.cgst_amount || 0));
          blockedSgst += Number(p.sgst !== undefined ? p.sgst : (p.sgst_amount || 0));
          blockedIgst += Number(p.igst !== undefined ? p.igst : (p.igst_amount || 0));
        }
      });
    }

    const cashCgst = Math.max(0, netOutwardCgst - eligibleCgst);
    const cashSgst = Math.max(0, netOutwardSgst - eligibleSgst);
    const cashIgst = Math.max(0, netOutwardIgst - eligibleIgst);

    return {
      filing_period: filingPeriod,
      outward: {
        taxable_value: Math.round(netOutwardTaxable * 100) / 100,
        igst: Math.round(netOutwardIgst * 100) / 100,
        cgst: Math.round(netOutwardCgst * 100) / 100,
        sgst: Math.round(netOutwardSgst * 100) / 100
      },
      inward_itc: {
        eligible_igst: Math.round(eligibleIgst * 100) / 100,
        eligible_cgst: Math.round(eligibleCgst * 100) / 100,
        eligible_sgst: Math.round(eligibleSgst * 100) / 100,
        blocked_17_5_igst: Math.round(blockedIgst * 100) / 100,
        blocked_17_5_cgst: Math.round(blockedCgst * 100) / 100,
        blocked_17_5_sgst: Math.round(blockedSgst * 100) / 100
      },
      cash_payable: {
        igst: Math.round(cashIgst * 100) / 100,
        cgst: Math.round(cashCgst * 100) / 100,
        sgst: Math.round(cashSgst * 100) / 100,
        total: Math.round((cashIgst + cashCgst + cashSgst) * 100) / 100
      }
    };
  }, [filingPeriod, sec17Settings]);

  const handleExportJsonData = () => {
    try {
      const sales = getStoreData(KEYS.SALES) || [];
      const purchases = getStoreData(KEYS.PURCHASES) || [];
      const debitNotes = getStoreData(KEYS.DEBIT_NOTES) || [];
      const creditNotes = getStoreData(KEYS.CREDIT_NOTES) || [];
      
      // Enriched JSON with canonical pre-calculated summary totals
      const combined = { 
        summary_totals: canonicalSummary,
        period_metrics: {
          period: filingPeriod,
          period_label: periodLabel,
          section_17_5: {
            is_manual_override: sec17Settings.manual_override,
            blocked_igst: canonicalSummary.inward_itc.blocked_17_5_igst,
            blocked_cgst: canonicalSummary.inward_itc.blocked_17_5_cgst,
            blocked_sgst: canonicalSummary.inward_itc.blocked_17_5_sgst,
            rule: "Section 17(5) of CGST Act (Blocked ITC: Expired/written-off stock, damaged goods, non-business supplies)"
          }
        },
        sales, 
        purchases, 
        debit_notes: debitNotes, 
        credit_notes: creditNotes, 
        generatedAt: new Date().toISOString() 
      };
      
      const blob = new Blob([JSON.stringify(combined, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `mediflow_gst_compliance_data_${filingPeriod}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      triggerToast(`Compliance dataset JSON exported with canonical sums for ${periodLabel}!`);
    } catch (err: any) {
      alert("Export failed: " + err.message);
    }
  };

  const handleDownloadFile = (fileName: string, mimeType: string, content?: string) => {
    try {
      let blob: Blob;
      if (fileName === 'gstr_report_generator.py') {
        blob = new Blob([PYTHON_GSTR_SCRIPT], { type: 'text/x-python;charset=utf-8' });
      } else {
        const link = document.createElement('a');
        link.href = `/${fileName}`;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        triggerToast(`Downloaded '${fileName}'!`);
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      triggerToast(`Downloaded '${fileName}'!`);
    } catch (err: any) {
      alert("Download failed: " + err.message);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(PYTHON_GSTR_SCRIPT);
      setCopiedCode(true);
      triggerToast("Python script copied to clipboard!");
      setTimeout(() => setCopiedCode(false), 2500);
    } catch (err) {
      triggerToast("Failed to copy code to clipboard.");
    }
  };

  const handleSaveSec17Settings = (newSettings: any) => {
    setSec17Settings(newSettings);
    updateStoreData(KEYS.SEC17_5_SETTINGS, newSettings);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setShowSec17Modal(false);
    triggerToast("Section 17(5) Blocked ITC audit settings saved!");
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col lg:flex-row min-h-0 bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-white/10"
    >
      {/* Cards Panel (Left) */}
      <div className="flex-1 p-6 space-y-6 overflow-y-auto">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono">Filing Reports & Registers</h4>
          </div>

          <button
            onClick={() => setShowSec17Modal(true)}
            className="px-3 py-1.5 bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/30 text-xs font-bold rounded-xl transition-all flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
            <span>Section 17(5) Blocked ITC Settings</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {FILING_RETURNS.map((ret) => (
            <div 
              key={ret.id}
              onClick={() => setSelectedReturn(ret.id)}
              className={`p-4 rounded-2xl cursor-pointer border transition-all space-y-3 ${
                selectedReturn === ret.id 
                  ? "bg-indigo-950/40 border-indigo-500/50 shadow-lg" 
                  : "bg-slate-900/20 border-white/5 hover:border-white/10 hover:bg-slate-900/30"
              }`}
            >
              <div className="flex justify-between items-center">
                <FileText className={`w-5 h-5 ${selectedReturn === ret.id ? 'text-indigo-400' : 'text-slate-500'}`} />
                <span className={`text-[9px] px-2 py-0.5 rounded-full font-mono font-bold ${
                  selectedReturn === ret.id 
                    ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30' 
                    : 'bg-white/5 text-slate-400 border border-white/10'
                }`}>
                  {ret.badge}
                </span>
              </div>
              <h5 className="text-[11px] font-black text-slate-200 uppercase tracking-wider leading-snug">{ret.label}</h5>
              <p className="text-[10px] text-slate-400 leading-relaxed">{ret.desc}</p>
            </div>
          ))}
        </div>

        {/* Global Period Selector for Export */}
        <GstPeriodSelector periodValue={filingPeriod} onPeriodChange={handlePeriodChange} />

        {/* Section 17(5) Active Policy Banner */}
        <div className="bg-amber-950/20 border border-amber-500/20 rounded-2xl p-4 flex items-start gap-3">
          <div className="p-2 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 shrink-0 mt-0.5">
            <AlertTriangle className="w-4 h-4" />
          </div>
          <div className="flex-1 space-y-1">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-amber-300 font-mono">
                Section 17(5) Statutory Reversal Policy
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded bg-amber-500/10 text-amber-300 border border-amber-500/20 font-mono">
                {sec17Settings.manual_override ? 'Manual CA Override' : 'Item-Level Flagged Mode'}
              </span>
            </div>
            <p className="text-[11px] text-slate-400 leading-relaxed">
              In accordance with Section 17(5)(h) of the CGST Act, ITC on expired stock written off or damaged pharmaceutical goods is strictly blocked. Current calculated reversal for {periodLabel}:
              <span className="text-amber-300 font-bold ml-1 font-mono">
                IGST: ₹{canonicalSummary.inward_itc.blocked_17_5_igst.toLocaleString('en-IN')}, CGST: ₹{canonicalSummary.inward_itc.blocked_17_5_cgst.toLocaleString('en-IN')}, SGST: ₹{canonicalSummary.inward_itc.blocked_17_5_sgst.toLocaleString('en-IN')}
              </span>.
            </p>
          </div>
        </div>

        {/* Offline Compliance & PEP 668 Virtualenv Block */}
        <div className="bg-slate-900/40 border border-white/5 rounded-2xl p-6 space-y-5">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <div>
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block font-mono">Isolated offline Python compiler</span>
              <h5 className="text-xs font-bold text-slate-200 mt-0.5 flex items-center gap-1.5 font-mono">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                gstr_report_generator.py
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-300 border border-emerald-500/20 font-normal">
                  Native Float Cells • PEP 668 Compliant
                </span>
              </h5>
            </div>
            <div className="flex items-center gap-2">
              <button 
                onClick={() => setShowCodeViewer(true)}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Code2 className="w-3.5 h-3.5 text-indigo-400" />
                View Code
              </button>
              <button 
                onClick={handleCopyCode}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-semibold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                {copiedCode ? "Copied" : "Copy"}
              </button>
            </div>
          </div>

          <p className="text-xs text-slate-400 leading-relaxed">
            Run compliance calculations locally on your workstation to generate GSTR-1, Inward Purchase Register (for GSTR-2B / 3B Recon), and GSTR-3B multi-sheet Excel workbooks. Writes pure numeric float cells formatted with <code className="text-indigo-300 font-mono">#,##0.00</code> for seamless Excel formulas (=SUM), pivot tables, and GST offline utilities.
          </p>

          {/* 1-Click Launchers Bar */}
          <div className="p-4 bg-slate-950/80 border border-white/10 rounded-xl space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-mono flex items-center gap-1.5">
                <Play className="w-3.5 h-3.5 text-indigo-400" />
                PEP 668 Isolated Virtualenv Launchers (1-Click Run)
              </span>
              <span className="text-[10px] text-slate-500 font-mono">Zero host contamination</span>
            </div>

            <p className="text-[11px] text-slate-400">
              Modern Linux (Ubuntu 23+, Debian 12+) and macOS Homebrew enforce PEP 668 preventing global pip installations. Our launcher automatically sets up a local <code className="text-slate-300 font-mono">.venv</code>, activates it, installs <code className="text-slate-300 font-mono">pandas</code> & <code className="text-slate-300 font-mono">openpyxl</code>, and runs the generator in one click.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <button 
                onClick={() => handleDownloadFile('run_gstr_compiler.sh', 'application/x-sh')}
                className="px-3 py-1.5 bg-indigo-600/20 hover:bg-indigo-600/30 border border-indigo-500/40 text-indigo-300 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-indigo-400" />
                run_gstr_compiler.sh (macOS / Linux)
              </button>

              <button 
                onClick={() => handleDownloadFile('run_gstr_compiler.bat', 'application/x-bat')}
                className="px-3 py-1.5 bg-sky-600/20 hover:bg-sky-600/30 border border-sky-500/40 text-sky-300 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-sky-400" />
                run_gstr_compiler.bat (Windows 1-Click)
              </button>

              <button 
                onClick={() => handleDownloadFile('gstr_report_generator.py', 'text/x-python')}
                className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-300 text-xs font-bold rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 text-slate-400" />
                gstr_report_generator.py
              </button>
            </div>
          </div>

          <div className="bg-slate-950/80 border border-white/10 rounded-xl p-3 font-mono text-[11px] text-slate-300 space-y-2">
            <span className="text-[9px] text-slate-500 uppercase tracking-wider block">Terminal CLI Execution</span>
            <div className="flex items-center justify-between text-indigo-300">
              <code>./run_gstr_compiler.sh mediflow_gst_compliance_data_{filingPeriod}.json</code>
              <button 
                onClick={() => {
                  navigator.clipboard.writeText(`./run_gstr_compiler.sh mediflow_gst_compliance_data_${filingPeriod}.json`);
                  setCopiedCli(true);
                  triggerToast("Command copied!");
                  setTimeout(() => setCopiedCli(false), 2000);
                }}
                className="p-1 hover:bg-white/10 rounded text-slate-400 hover:text-white"
              >
                {copiedCli ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button 
              onClick={handleExportJsonData}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg transition-all shadow flex items-center gap-2 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Export Compliant Dataset JSON ({periodLabel})
            </button>
          </div>
        </div>
      </div>

      {/* Code Viewer Modal */}
      <AnimatePresence>
        {showCodeViewer && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-5xl h-[85vh] flex flex-col shadow-2xl overflow-hidden"
            >
              {/* Modal Header */}
              <div className="px-6 py-4 border-b border-white/10 bg-slate-950 flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400">
                    <Code2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                      gstr_report_generator.py
                      <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-sans font-normal">
                        Native Floats • Unified Truth
                      </span>
                    </h3>
                    <p className="text-xs text-slate-400">Offline Python Utility • GSTR-1, Inward Purchase Register, GSTR-3B</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button 
                    onClick={handleCopyCode}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-white/10 text-slate-200 text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    {copiedCode ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5 text-slate-400" />}
                    {copiedCode ? "Copied" : "Copy Code"}
                  </button>
                  <button 
                    onClick={() => handleDownloadFile('gstr_report_generator.py', 'text/x-python')}
                    className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium rounded-lg transition-all flex items-center gap-1.5 cursor-pointer shadow"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download .py
                  </button>
                  <button 
                    onClick={() => setShowCodeViewer(false)}
                    className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg transition-all cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Code Content */}
              <div className="flex-1 bg-slate-950 p-4 overflow-auto font-mono text-xs leading-relaxed text-slate-300">
                <pre className="whitespace-pre overflow-x-auto selection:bg-indigo-600/40">
                  <code>{PYTHON_GSTR_SCRIPT}</code>
                </pre>
              </div>

              {/* Modal Footer */}
              <div className="px-6 py-3 border-t border-white/10 bg-slate-900/90 flex items-center justify-between text-xs text-slate-400 shrink-0">
                <span className="font-mono text-[11px]">Usage: ./run_gstr_compiler.sh [input_data.json]</span>
                <span className="text-[11px] text-slate-500">Outputs: gstr1_report.xlsx, inward_purchase_register_gstr2b_recon.xlsx, gstr3b_report.xlsx</span>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Section 17(5) Configurator Modal */}
      <AnimatePresence>
        {showSec17Modal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in">
            <motion.div 
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-slate-900 border border-white/10 rounded-2xl w-full max-w-xl flex flex-col shadow-2xl overflow-hidden"
            >
              <div className="px-6 py-4 border-b border-white/10 bg-slate-950 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
                    <ShieldAlert className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white">Section 17(5) Blocked ITC Policy</h3>
                  </div>
                </div>
                <button 
                  onClick={() => setShowSec17Modal(false)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-white/5 rounded-lg"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="p-6 space-y-5 overflow-y-auto max-h-[70vh]">
                <div className="bg-amber-950/20 border border-amber-500/20 rounded-xl p-3.5 text-xs text-amber-200/90 leading-relaxed">
                  Under Section 17(5)(h), goods lost, stolen, destroyed, written off (such as expired medicine write-offs) or personal consumption items are ineligible for Input Tax Credit.
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between p-3 rounded-xl bg-slate-950 border border-white/5">
                    <div>
                      <span className="text-xs font-bold text-white block">Manual CA Audit Reversal Override</span>
                      <span className="text-[11px] text-slate-400 block">Override automated flagged items with explicit audited amounts</span>
                    </div>
                    <input 
                      type="checkbox"
                      checked={sec17Settings.manual_override}
                      onChange={e => setSec17Settings({ ...sec17Settings, manual_override: e.target.checked })}
                      className="w-4 h-4 accent-indigo-600 rounded cursor-pointer"
                    />
                  </div>

                  {sec17Settings.manual_override && (
                    <div className="space-y-3 p-4 rounded-xl bg-slate-950 border border-white/10 animate-fade-in">
                      <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-wider block font-mono">
                        Audited Blocked ITC Amounts (₹)
                      </span>
                      <div className="grid grid-cols-3 gap-3">
                        <div>
                          <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Blocked IGST</label>
                          <input 
                            type="number"
                            value={sec17Settings.override_igst || ''}
                            onChange={e => setSec17Settings({ ...sec17Settings, override_igst: Number(e.target.value) })}
                            placeholder="0.00"
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Blocked CGST</label>
                          <input 
                            type="number"
                            value={sec17Settings.override_cgst || ''}
                            onChange={e => setSec17Settings({ ...sec17Settings, override_cgst: Number(e.target.value) })}
                            placeholder="0.00"
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Blocked SGST</label>
                          <input 
                            type="number"
                            value={sec17Settings.override_sgst || ''}
                            onChange={e => setSec17Settings({ ...sec17Settings, override_sgst: Number(e.target.value) })}
                            placeholder="0.00"
                            className="w-full bg-slate-900 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                          />
                        </div>
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Audit Notes / Reason for Reversal</label>
                    <textarea 
                      value={sec17Settings.notes || ''}
                      onChange={e => setSec17Settings({ ...sec17Settings, notes: e.target.value })}
                      placeholder="e.g., Loss on expiry batch batch-write offs, personal consumption items, sample distribution..."
                      rows={2}
                      className="w-full bg-slate-950 border border-white/10 rounded-xl p-2.5 text-xs text-white placeholder-slate-600 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              <div className="px-6 py-3 border-t border-white/10 bg-slate-950 flex justify-end gap-2">
                <button 
                  onClick={() => setShowSec17Modal(false)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold rounded-lg"
                >
                  Cancel
                </button>
                <button 
                  onClick={() => handleSaveSec17Settings(sec17Settings)}
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow"
                >
                  Save Policy Settings
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Compiler Trigger Block / GSTR-3B Preview Panel (Right Sidebar) */}
      {selectedReturn === 'GSTR3B' ? (
        <div className="w-full lg:w-[540px] xl:w-[580px] p-6 shrink-0 bg-slate-950 flex flex-col min-h-0 border-t lg:border-t-0 lg:border-l border-white/10">
          <Gstr3BPreview filingPeriod={filingPeriod} onGenerated={handleGenerateExcel} />
        </div>
      ) : (
        <div className="w-full lg:w-[350px] p-6 bg-slate-900/40 shrink-0 flex flex-col justify-between overflow-y-auto space-y-6">
          <div className="space-y-5">
            <div className="flex items-center gap-1.5 pb-2.5 border-b border-white/5 font-mono font-bold text-indigo-400">
              <Download className="w-4 h-4" />
              <h4 className="text-xs uppercase tracking-widest">Compile Workbook</h4>
            </div>

            <div className="space-y-4">
              <div className="bg-slate-950 border border-white/10 p-3.5 rounded-xl space-y-1.5">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest block font-mono">Selected Period</span>
                <p className="text-xs font-bold text-teal-300 font-mono">{periodLabel}</p>
                <p className="text-[10px] text-slate-500">Filters all sales and purchase registers for statutory statement generation.</p>
              </div>

              <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-2">
                <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest block font-mono">Statutory Audit Verification</span>
                <div className="flex gap-2 items-center text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>Pure numeric float cells (data_type 'n')</span>
                </div>
                <div className="flex gap-2 items-center text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>Section 17(5) explicit blocked ITC checked</span>
                </div>
                <div className="flex gap-2 items-center text-[11px] text-slate-400">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                  <span>Aligned with GSTR-2B & GSTR-3B registries</span>
                </div>
              </div>
            </div>
          </div>

          <button 
            onClick={handleGenerateExcel}
            className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg active:scale-95 animate-pulse cursor-pointer"
          >
            Compile {selectedReturn === 'GSTR2' ? 'Inward Register' : selectedReturn} Return ({periodLabel})
          </button>
        </div>
      )}
    </motion.div>
  );
}
