import React, { useState, useMemo, useEffect } from 'react';
import { 
  Calculator, 
  ArrowRight, 
  HelpCircle, 
  AlertCircle, 
  Percent, 
  TrendingUp, 
  PiggyBank, 
  CheckCircle2, 
  FileSpreadsheet,
  Info,
  ShieldAlert
} from 'lucide-react';
import { getStoreData, KEYS } from '../../../lib/dataStore';
import { isDateInPeriod } from '../../../lib/gstPeriodUtils';

interface Gstr3BPreviewProps {
  filingPeriod: string; // "2026-06", "2026-07", etc.
  onGenerated: () => void;
}

export function Gstr3BPreview({ filingPeriod, onGenerated }: Gstr3BPreviewProps) {
  const [activeTab, setActiveTab] = useState<'3.1' | '4' | '5' | '6.1'>('3.1');

  // Interactive user-adjustable inputs for items not present in store
  const [rcmTaxable, setRcmTaxable] = useState<number>(0);
  const [rcmIgst, setRcmIgst] = useState<number>(0);
  const [rcmCgst, setRcmCgst] = useState<number>(0);
  const [rcmSgst, setRcmSgst] = useState<number>(0);

  const [zeroRatedTaxable, setZeroRatedTaxable] = useState<number>(0);
  const [zeroRatedIgst, setZeroRatedIgst] = useState<number>(0);

  const [nilExemptTaxable, setNilExemptTaxable] = useState<number>(0);
  const [nonGstTaxable, setNonGstTaxable] = useState<number>(0);

  const [importGoodsIgst, setImportGoodsIgst] = useState<number>(0);
  const [importServicesIgst, setImportServicesIgst] = useState<number>(0);
  
  const [interestLateFees, setInterestLateFees] = useState({
    igstInterest: 0,
    cgstInterest: 0,
    sgstInterest: 0,
    cgstLateFee: 0,
    sgstLateFee: 0
  });

  // Load from local storage
  const [sales, setSales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);
  const [creditNotes, setCreditNotes] = useState<any[]>([]);
  const [debitNotes, setDebitNotes] = useState<any[]>([]);

  const loadData = () => {
    setSales(getStoreData(KEYS.SALES) || []);
    setPurchases(getStoreData(KEYS.PURCHASES) || []);
    setCreditNotes(getStoreData(KEYS.CREDIT_NOTES) || getStoreData(KEYS.RETURNS) || []);
    setDebitNotes(getStoreData(KEYS.DEBIT_NOTES) || getStoreData(KEYS.PURCHASE_RETURNS) || []);
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    window.addEventListener('mediflow-data-update', loadData);
    return () => {
      window.removeEventListener('storage', loadData);
      window.removeEventListener('mediflow-data-update', loadData);
    };
  }, []);

  // Compute values for selected period
  const metrics = useMemo(() => {
    // 1. Filter raw lists by selected period
    const periodSales = sales.filter(s => isDateInPeriod(s.date, filingPeriod));
    const periodPurchases = purchases.filter(p => isDateInPeriod(p.date || p.invoice_date, filingPeriod));
    const periodCreditNotes = creditNotes.filter(cn => isDateInPeriod(cn.date, filingPeriod));
    const periodDebitNotes = debitNotes.filter(dn => isDateInPeriod(dn.date, filingPeriod));

    // 2. Outward supplies from Sales
    const outward_taxable = periodSales.reduce((sum, s) => {
      return sum + Number(s.subtotal || s.subTotal || s.taxable_value || Math.round((s.net_amount || s.total || s.amount || 0) / 1.12));
    }, 0);
    const outward_cgst = periodSales.reduce((sum, s) => sum + Number(s.cgst_total !== undefined ? s.cgst_total : (s.cgst !== undefined ? s.cgst : 0)), 0);
    const outward_sgst = periodSales.reduce((sum, s) => sum + Number(s.sgst_total !== undefined ? s.sgst_total : (s.sgst !== undefined ? s.sgst : 0)), 0);
    const outward_igst = periodSales.reduce((sum, s) => sum + Number(s.igst_total !== undefined ? s.igst_total : (s.igst !== undefined ? s.igst : 0)), 0);

    // 3. Deductions from Credit Notes
    const cn_taxable = periodCreditNotes.reduce((sum, cn) => {
      return sum + Number(cn.subtotal || cn.subTotal || cn.taxable_value || Math.round((cn.net_amount || cn.amount || 0) / 1.12));
    }, 0);
    const cn_cgst = periodCreditNotes.reduce((sum, cn) => sum + Number(cn.cgst || cn.cgst_total || 0), 0);
    const cn_sgst = periodCreditNotes.reduce((sum, cn) => sum + Number(cn.sgst || cn.sgst_total || 0), 0);
    const cn_igst = periodCreditNotes.reduce((sum, cn) => sum + Number(cn.igst || cn.igst_total || 0), 0);

    const net_outward_taxable = Math.max(0, outward_taxable - cn_taxable);
    const net_outward_cgst = Math.max(0, outward_cgst - cn_cgst);
    const net_outward_sgst = Math.max(0, outward_sgst - cn_sgst);
    const net_outward_igst = Math.max(0, outward_igst - cn_igst);

    // 4. Sourced ITC from Purchases
    const purchase_cgst = periodPurchases.reduce((sum, p) => sum + Number(p.cgst !== undefined ? p.cgst : (p.cgst_amount || 0)), 0);
    const purchase_sgst = periodPurchases.reduce((sum, p) => sum + Number(p.sgst !== undefined ? p.sgst : (p.sgst_amount || 0)), 0);
    const purchase_igst = periodPurchases.reduce((sum, p) => sum + Number(p.igst !== undefined ? p.igst : (p.igst_amount || 0)), 0);

    // 5. Deductions from Debit Notes
    const dn_cgst = periodDebitNotes.reduce((sum, dn) => sum + Number(dn.cgst || dn.cgst_total || 0), 0);
    const dn_sgst = periodDebitNotes.reduce((sum, dn) => sum + Number(dn.sgst || dn.sgst_total || 0), 0);
    const dn_igst = periodDebitNotes.reduce((sum, dn) => sum + Number(dn.igst || dn.igst_total || 0), 0);

    const net_itc_cgst = Math.max(0, purchase_cgst - dn_cgst);
    const net_itc_sgst = Math.max(0, purchase_sgst - dn_sgst);
    const net_itc_igst = Math.max(0, purchase_igst - dn_igst);

    // Section 17(5) Blocked ITC Calculation (Explicit audit, not 5% guessing)
    const sec17_5_settings = getStoreData(KEYS.SEC17_5_SETTINGS) || {};
    let blocked_17_5_cgst = 0;
    let blocked_17_5_sgst = 0;
    let blocked_17_5_igst = 0;

    if (sec17_5_settings.manual_override) {
      blocked_17_5_cgst = Number(sec17_5_settings.override_cgst || 0);
      blocked_17_5_sgst = Number(sec17_5_settings.override_sgst || 0);
      blocked_17_5_igst = Number(sec17_5_settings.override_igst || 0);
    } else {
      periodPurchases.forEach((p: any) => {
        if (p.is_blocked_itc || p.blocked_itc || p.ineligible_itc) {
          blocked_17_5_cgst += Number(p.cgst !== undefined ? p.cgst : (p.cgst_amount || 0));
          blocked_17_5_sgst += Number(p.sgst !== undefined ? p.sgst : (p.sgst_amount || 0));
          blocked_17_5_igst += Number(p.igst !== undefined ? p.igst : (p.igst_amount || 0));
        }
      });
    }

    const blocked_17_5_total = blocked_17_5_cgst + blocked_17_5_sgst + blocked_17_5_igst;

    // Consolidated Output Liability (Outward net + zero-rated + RCM)
    const liability_igst = net_outward_igst + Number(zeroRatedIgst) + Number(rcmIgst);
    const liability_cgst = net_outward_cgst + Number(rcmCgst);
    const liability_sgst = net_outward_sgst + Number(rcmSgst);

    // Total Available ITC
    const total_itc_igst = net_itc_igst + Number(importGoodsIgst) + Number(importServicesIgst);
    const total_itc_cgst = net_itc_cgst;
    const total_itc_sgst = net_itc_sgst;

    // 6. Tax Offset Settlement simulation rules
    // Rule: IGST Credit offsets IGST liability first, then CGST liability, then SGST liability.
    // CGST Credit offsets CGST liability only. SGST Credit offsets SGST liability only.
    let remaining_itc_igst = total_itc_igst;
    let remaining_itc_cgst = total_itc_cgst;
    let remaining_itc_sgst = total_itc_sgst;

    // A. Settle IGST liability
    const paid_igst_by_igst = Math.min(liability_igst, remaining_itc_igst);
    remaining_itc_igst -= paid_igst_by_igst;
    const igst_due_after_igst = Math.max(0, liability_igst - paid_igst_by_igst);

    // IGST liability can ONLY be paid by IGST credit (no other credit can pay IGST by standard GSTR3B).
    const cash_due_igst = igst_due_after_igst;

    // B. Settle CGST liability
    // B1. Settle with CGST credit
    const paid_cgst_by_cgst = Math.min(liability_cgst, remaining_itc_cgst);
    remaining_itc_cgst -= paid_cgst_by_cgst;
    let cgst_due_after_cgst = Math.max(0, liability_cgst - paid_cgst_by_cgst);

    // B2. Settle remaining CGST with remaining IGST credit
    const paid_cgst_by_igst = Math.min(cgst_due_after_cgst, remaining_itc_igst);
    remaining_itc_igst -= paid_cgst_by_igst;
    const cash_due_cgst = Math.max(0, cgst_due_after_cgst - paid_cgst_by_igst);

    // C. Settle SGST liability
    // C1. Settle with SGST credit
    const paid_sgst_by_sgst = Math.min(liability_sgst, remaining_itc_sgst);
    remaining_itc_sgst -= paid_sgst_by_sgst;
    let sgst_due_after_sgst = Math.max(0, liability_sgst - paid_sgst_by_sgst);

    // C2. Settle remaining SGST with remaining IGST credit
    const paid_sgst_by_igst = Math.min(sgst_due_after_sgst, remaining_itc_igst);
    remaining_itc_igst -= paid_sgst_by_igst;
    const cash_due_sgst = Math.max(0, sgst_due_after_sgst - paid_sgst_by_igst);

    const total_cash_payable = cash_due_igst + cash_due_cgst + cash_due_sgst;

    return {
      net_outward_taxable,
      net_outward_igst,
      net_outward_cgst,
      net_outward_sgst,
      
      net_itc_igst,
      net_itc_cgst,
      net_itc_sgst,

      liability_igst,
      liability_cgst,
      liability_sgst,

      total_itc_igst,
      total_itc_cgst,
      total_itc_sgst,

      paid_igst_by_igst,
      paid_cgst_by_cgst,
      paid_cgst_by_igst,
      paid_sgst_by_sgst,
      paid_sgst_by_igst,

      cash_due_igst,
      cash_due_cgst,
      cash_due_sgst,
      total_cash_payable,

      blocked_17_5_cgst,
      blocked_17_5_sgst,
      blocked_17_5_igst,
      blocked_17_5_total,

      // Filtered sales and purchases lists
      salesCount: periodSales.length,
      purchasesCount: periodPurchases.length,
      creditNotesCount: periodCreditNotes.length,
      debitNotesCount: periodDebitNotes.length
    };
  }, [
    sales, purchases, creditNotes, debitNotes, filingPeriod,
    rcmTaxable, rcmIgst, rcmCgst, rcmSgst,
    zeroRatedTaxable, zeroRatedIgst,
    nilExemptTaxable, nonGstTaxable,
    importGoodsIgst, importServicesIgst
  ]);

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl overflow-hidden flex flex-col h-full shadow-2xl">
      {/* Interactive header block */}
      <div className="bg-slate-950 p-5 border-b border-white/10 flex flex-col md:flex-row justify-between items-start md:items-center gap-4 shrink-0">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-600/10 border border-indigo-500/20 flex items-center justify-center">
            <Calculator className="w-5 h-5 text-indigo-400" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-white uppercase tracking-wider font-mono">GSTR-3B Liability Calculator</h4>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[10px] bg-slate-900 border border-white/5 rounded-lg px-3 py-1.5 shrink-0 text-slate-400">
          <span>Active Period:</span>
          <span className="text-white font-bold uppercase">{filingPeriod}</span>
        </div>
      </div>

      {/* Real-time Ledger Quick Grid */}
      <div className="p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 bg-slate-900/60 border-b border-white/5 shrink-0">
        <div className="bg-slate-950/80 p-3.5 rounded-xl border border-white/5 space-y-1">
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block font-mono">Gross Output Liability</span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-black text-white font-mono">
              ₹{Math.round(metrics.liability_igst + metrics.liability_cgst + metrics.liability_sgst).toLocaleString('en-IN')}
            </span>
            <span className="text-[9px] text-rose-400 font-bold bg-rose-500/10 px-1.5 py-0.5 rounded">Tax Due</span>
          </div>
        </div>

        <div className="bg-slate-950/80 p-3.5 rounded-xl border border-white/5 space-y-1">
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block font-mono">Eligible Sourced ITC</span>
          <div className="flex items-baseline justify-between">
            <span className="text-lg font-black text-emerald-400 font-mono">
              ₹{Math.round(metrics.total_itc_igst + metrics.total_itc_cgst + metrics.total_itc_sgst).toLocaleString('en-IN')}
            </span>
            <span className="text-[9px] text-emerald-400 font-bold bg-emerald-500/10 px-1.5 py-0.5 rounded">ITC Available</span>
          </div>
        </div>

        <div className="bg-slate-950/80 p-3.5 rounded-xl border border-white/5 space-y-1">
          <span className="text-[9px] font-black text-slate-500 uppercase tracking-widest block font-mono">Net Cash Payable</span>
          <div className="flex items-baseline justify-between">
            <span className={`text-lg font-black font-mono ${metrics.total_cash_payable > 0 ? 'text-amber-400' : 'text-slate-300'}`}>
              ₹{Math.round(metrics.total_cash_payable).toLocaleString('en-IN')}
            </span>
            <span className="text-[9px] text-slate-400 font-bold bg-white/5 px-1.5 py-0.5 rounded">Cash Ledger</span>
          </div>
        </div>
      </div>

      {/* Tabs list matching official GSTR-3B format */}
      <div className="flex bg-slate-950 border-b border-white/5 shrink-0 overflow-x-auto">
        <button 
          onClick={() => setActiveTab('3.1')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider font-mono border-b-2 transition-all min-w-[120px] ${
            activeTab === '3.1' ? 'border-indigo-500 text-white bg-indigo-500/5' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          3.1 Outward Liability
        </button>
        <button 
          onClick={() => setActiveTab('4')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider font-mono border-b-2 transition-all min-w-[120px] ${
            activeTab === '4' ? 'border-indigo-500 text-white bg-indigo-500/5' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          4. Eligible ITC
        </button>
        <button 
          onClick={() => setActiveTab('5')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider font-mono border-b-2 transition-all min-w-[120px] ${
            activeTab === '5' ? 'border-indigo-500 text-white bg-indigo-500/5' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          5. Exempt Inward
        </button>
        <button 
          onClick={() => setActiveTab('6.1')}
          className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-wider font-mono border-b-2 transition-all min-w-[120px] ${
            activeTab === '6.1' ? 'border-indigo-500 text-white bg-indigo-500/5' : 'border-transparent text-slate-500 hover:text-slate-300'
          }`}
        >
          6.1 Tax Settlement
        </button>
      </div>

      {/* Tab Contents Panels */}
      <div className="flex-1 overflow-y-auto p-5 space-y-4">
        
        {/* Tab 3.1: Details of Outward Supplies & RCM */}
        {activeTab === '3.1' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-1.5 pb-1 text-slate-400 font-mono text-[11px] font-bold">
              <Info className="w-4 h-4 text-indigo-400" />
              <span>Table 3.1 Outward supplies and inward supplies liable to reverse charge</span>
            </div>

            <div className="space-y-3">
              {/* Row a: Taxable Outward */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-200">(a) Outward taxable supplies (Other than zero, nil, exempt)</span>
                  <span className="text-[10px] text-slate-500 font-mono">Auto-Calculated</span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">Taxable Value</span>
                    <span className="text-slate-200 font-bold font-mono">₹{metrics.net_outward_taxable.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">IGST</span>
                    <span className="text-slate-200 font-bold font-mono">₹{metrics.net_outward_igst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">CGST</span>
                    <span className="text-slate-200 font-bold font-mono">₹{metrics.net_outward_cgst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">SGST</span>
                    <span className="text-slate-200 font-bold font-mono">₹{metrics.net_outward_sgst.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Row b: Zero-rated supplies */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-200">(b) Outward taxable supplies (Zero rated)</span>
                  <span className="text-[10px] text-indigo-400 font-bold font-mono">Adjustable</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">Taxable Value</label>
                    <input 
                      type="number"
                      value={zeroRatedTaxable || ''}
                      onChange={e => setZeroRatedTaxable(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">Integrated Tax (IGST)</label>
                    <input 
                      type="number"
                      value={zeroRatedIgst || ''}
                      onChange={e => setZeroRatedIgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Row d: Inward Reverse Charge Supplies */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-200">(d) Inward supplies liable to Reverse Charge (RCM)</span>
                  <span className="text-[10px] text-indigo-400 font-bold font-mono">Adjustable</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">Taxable Value</label>
                    <input 
                      type="number"
                      value={rcmTaxable || ''}
                      onChange={e => setRcmTaxable(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">IGST</label>
                    <input 
                      type="number"
                      value={rcmIgst || ''}
                      onChange={e => setRcmIgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">CGST</label>
                    <input 
                      type="number"
                      value={rcmCgst || ''}
                      onChange={e => setRcmCgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">SGST</label>
                    <input 
                      type="number"
                      value={rcmSgst || ''}
                      onChange={e => setRcmSgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 4: Eligible Input Tax Credit (ITC) */}
        {activeTab === '4' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-1.5 pb-1 text-slate-400 font-mono text-[11px] font-bold">
              <Info className="w-4 h-4 text-indigo-400" />
              <span>Table 4 Eligible Input Tax Credit (ITC) available and reversed</span>
            </div>

            <div className="space-y-3">
              {/* Sourced Purchases ITC */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-200">(A)(5) All Other ITC (Auto-sourced from purchases)</span>
                  <span className="text-[10px] text-slate-500 font-mono">Auto-Calculated</span>
                </div>
                <div className="grid grid-cols-3 gap-3 text-[11px]">
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">IGST Available</span>
                    <span className="text-emerald-400 font-bold font-mono">₹{metrics.net_itc_igst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">CGST Available</span>
                    <span className="text-emerald-400 font-bold font-mono">₹{metrics.net_itc_cgst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">SGST Available</span>
                    <span className="text-emerald-400 font-bold font-mono">₹{metrics.net_itc_sgst.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Import of Goods / Services */}
              <div className="bg-slate-950/40 p-4 rounded-xl border border-white/5 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-[11px] font-bold text-slate-200">Import IGST Credits</span>
                  <span className="text-[10px] text-indigo-400 font-bold font-mono">Adjustable</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">(A)(1) Import of Goods (IGST)</label>
                    <input 
                      type="number"
                      value={importGoodsIgst || ''}
                      onChange={e => setImportGoodsIgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] text-slate-400 uppercase font-mono block mb-1">(A)(2) Import of Services (IGST)</label>
                    <input 
                      type="number"
                      value={importServicesIgst || ''}
                      onChange={e => setImportServicesIgst(Number(e.target.value))}
                      placeholder="0.00"
                      className="w-full bg-slate-950 border border-white/10 rounded-lg p-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>
              </div>

              {/* Table 4(D) Section 17(5) Ineligible / Blocked ITC */}
              <div className="bg-amber-950/20 p-4 rounded-xl border border-amber-500/20 space-y-2">
                <div className="flex justify-between items-center">
                  <div className="flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4 text-amber-400" />
                    <span className="text-[11px] font-bold text-slate-200">
                      (D)(1) Ineligible ITC under Section 17(5)
                    </span>
                  </div>
                  <span className="text-[10px] text-amber-300 font-mono font-bold px-2 py-0.5 rounded bg-amber-500/10 border border-amber-500/20">
                    {metrics.blocked_17_5_total > 0 ? `₹${metrics.blocked_17_5_total.toFixed(2)} Blocked` : "0.00 Blocked"}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 leading-relaxed">
                  Statutory reversal under Section 17(5)(h) on expired stock written off, damaged goods, or non-business inputs. No arbitrary 5% deduction applied.
                </p>
                <div className="grid grid-cols-3 gap-3 text-[11px] pt-1">
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">Blocked IGST</span>
                    <span className="text-amber-300 font-bold font-mono">₹{metrics.blocked_17_5_igst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">Blocked CGST</span>
                    <span className="text-amber-300 font-bold font-mono">₹{metrics.blocked_17_5_cgst.toFixed(2)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block uppercase text-[9px] font-bold font-mono">Blocked SGST</span>
                    <span className="text-amber-300 font-bold font-mono">₹{metrics.blocked_17_5_sgst.toFixed(2)}</span>
                  </div>
                </div>
              </div>

              {/* Net Available Summary */}
              <div className="bg-indigo-950/20 p-4 rounded-xl border border-indigo-500/20 flex justify-between items-center">
                <div>
                  <span className="text-xs font-bold text-indigo-300 block">(C) Net Consolidated ITC Available (A - B)</span>
                  <span className="text-[10px] text-slate-400 block font-mono">Ready for offsetting liabilities.</span>
                </div>
                <div className="text-right font-mono font-bold text-emerald-400">
                  ₹{Math.round(metrics.total_itc_igst + metrics.total_itc_cgst + metrics.total_itc_sgst).toLocaleString('en-IN')}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Tab 5: Exempt Supplies / Nil Rated Inward */}
        {activeTab === '5' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-1.5 pb-1 text-slate-400 font-mono text-[11px] font-bold">
              <Info className="w-4 h-4 text-indigo-400" />
              <span>Table 5 Values of exempt, nil-rated and non-GST inward supplies</span>
            </div>

            <div className="bg-slate-950/40 p-5 rounded-2xl border border-white/5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Composition supplies & exempt purchases</label>
                  <input 
                    type="number"
                    value={nilExemptTaxable || ''}
                    onChange={e => setNilExemptTaxable(Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="text-[10px] text-slate-400 uppercase font-mono block mb-1">Non-GST outward/inward supplies</label>
                  <input 
                    type="number"
                    value={nonGstTaxable || ''}
                    onChange={e => setNonGstTaxable(Number(e.target.value))}
                    placeholder="0.00"
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
              </div>
              <p className="text-[10px] text-slate-500 leading-relaxed font-mono">
                * Supplying under Composition schemes or obtaining nil-rated, non-GST products doesn't attract taxes, but is required to be disclosed consolidated.
              </p>
            </div>
          </div>
        )}

        {/* Tab 6.1: Tax Settlement Offset Simulation */}
        {activeTab === '6.1' && (
          <div className="space-y-4 animate-fade-in">
            <div className="flex items-center gap-1.5 pb-1 text-slate-400 font-mono text-[11px] font-bold">
              <TrendingUp className="w-4 h-4 text-emerald-400" />
              <span>System Ledger Settle Sheet (CGST Section 49 Tax rules)</span>
            </div>

            <div className="space-y-3">
              {/* Detailed offset breakdown table */}
              <div className="border border-white/5 rounded-xl overflow-hidden text-xs">
                <div className="grid grid-cols-3 bg-slate-950/80 p-3 font-bold border-b border-white/5 font-mono text-[9px] uppercase tracking-wider text-slate-500">
                  <span>Tax ledger</span>
                  <span className="text-right">Tax liability</span>
                  <span className="text-right">Offset cash due</span>
                </div>

                {/* IGST ledger row */}
                <div className="grid grid-cols-3 p-3 bg-slate-950/20 border-b border-white/5 font-mono">
                  <span className="font-bold text-slate-300">IGST Ledger</span>
                  <span className="text-right text-slate-400">₹{metrics.liability_igst.toFixed(2)}</span>
                  <span className="text-right text-white font-bold">₹{metrics.cash_due_igst.toFixed(2)}</span>
                </div>

                {/* CGST ledger row */}
                <div className="grid grid-cols-3 p-3 bg-slate-950/20 border-b border-white/5 font-mono">
                  <span className="font-bold text-slate-300">CGST Ledger</span>
                  <span className="text-right text-slate-400">₹{metrics.liability_cgst.toFixed(2)}</span>
                  <span className="text-right text-white font-bold">₹{metrics.cash_due_cgst.toFixed(2)}</span>
                </div>

                {/* SGST ledger row */}
                <div className="grid grid-cols-3 p-3 bg-slate-950/20 font-mono">
                  <span className="font-bold text-slate-300">SGST Ledger</span>
                  <span className="text-right text-slate-400">₹{metrics.liability_sgst.toFixed(2)}</span>
                  <span className="text-right text-white font-bold">₹{metrics.cash_due_sgst.toFixed(2)}</span>
                </div>
              </div>

              {/* Offset Logic Details */}
              <div className="bg-black/30 p-4 rounded-xl border border-white/5 space-y-2 text-[10px] leading-relaxed text-slate-400 font-mono">
                <div className="text-indigo-400 font-bold uppercase text-[9px]">Offset Rules Applied:</div>
                <div className="flex gap-2">
                  <span className="text-emerald-400">●</span>
                  <span>Integrated Tax (IGST) credit used to pay IGST liability of <span className="text-slate-200">₹{metrics.paid_igst_by_igst.toFixed(2)}</span> first.</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-emerald-400">●</span>
                  <span>CGST credit paid CGST of <span className="text-slate-200">₹{metrics.paid_cgst_by_cgst.toFixed(2)}</span>, remaining IGST credit offset <span className="text-slate-200">₹{metrics.paid_cgst_by_igst.toFixed(2)}</span>.</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-emerald-400">●</span>
                  <span>SGST credit paid SGST of <span className="text-slate-200">₹{metrics.paid_sgst_by_sgst.toFixed(2)}</span>, remaining IGST credit offset <span className="text-slate-200">₹{metrics.paid_sgst_by_igst.toFixed(2)}</span>.</span>
                </div>
              </div>
            </div>
          </div>
        )}

      </div>

      {/* Compile spreadsheet CTA block */}
      <div className="p-5 bg-slate-950 border-t border-white/10 shrink-0 flex flex-col sm:flex-row justify-between items-center gap-4">
        <div className="space-y-0.5 text-center sm:text-left">
          <span className="text-[10px] font-black uppercase tracking-widest text-indigo-400 font-mono">Ready to compile?</span>
          <p className="text-[11px] text-slate-400">Verified net cash payable is ₹{Math.round(metrics.total_cash_payable).toLocaleString('en-IN')}</p>
        </div>
        <button 
          onClick={onGenerated}
          className="w-full sm:w-auto px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 active:scale-95 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-xl flex items-center justify-center gap-2"
        >
          <FileSpreadsheet className="w-4 h-4" />
          <span>Compile GSTR-3B Spreadsheet</span>
        </button>
      </div>
    </div>
  );
}
