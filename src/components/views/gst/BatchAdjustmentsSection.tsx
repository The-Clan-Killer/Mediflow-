import React, { useState, useEffect, useMemo } from 'react';
import { Sparkles } from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import { DEFAULT_HSN_CODES } from './gstTypes';
import { motion } from 'motion/react';

export function BatchAdjustmentsSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [sales, setSales] = useState<any[]>([]);
  const [fromMonth, setFromMonth] = useState('2026-04');
  const [toMonth, setToMonth] = useState('2026-06');
  const [discountPct, setDiscountPct] = useState<number>(5);
  const [previewTab, setPreviewTab] = useState<'hsn' | 'invoices'>('hsn');

  const MONTHS_LIST = [
    { value: '2026-01', label: 'January 2026' },
    { value: '2026-02', label: 'February 2026' },
    { value: '2026-03', label: 'March 2026' },
    { value: '2026-04', label: 'April 2026' },
    { value: '2026-05', label: 'May 2026' },
    { value: '2026-06', label: 'June 2026' },
    { value: '2026-07', label: 'July 2026' },
    { value: '2026-08', label: 'August 2026' }
  ];

  const loadData = () => {
    setSales(getStoreData(KEYS.SALES) || []);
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

  const isWithinPeriod = (dateStr: string, from: string, to: string) => {
    if (!dateStr) return false;
    const invoiceYm = dateStr.slice(0, 7); // extract "YYYY-MM"
    return invoiceYm >= from && invoiceYm <= to;
  };

  const matchingInvoices = useMemo(() => {
    return sales.filter(sale => isWithinPeriod(sale.date, fromMonth, toMonth));
  }, [sales, fromMonth, toMonth]);

  const mapRateToHsn = (rate: number): string => {
    if (rate === 18) return '38249900';
    if (rate === 12) return '30049099';
    if (rate === 5) return '30049015';
    if (rate === 28) return '90189019';
    return '30049099';
  };

  const hsnSummary = useMemo(() => {
    const hsnMap: Record<string, {
      hsn: string;
      name: string;
      qty: number;
      originalTaxable: number;
      adjustedTaxable: number;
      originalTax: number;
      adjustedTax: number;
      rate: number;
    }> = {};

    const hsnDirectory = JSON.parse(localStorage.getItem('mediflow_hsn_master') || JSON.stringify(DEFAULT_HSN_CODES));

    matchingInvoices.forEach((sale) => {
      if (sale.items && Array.isArray(sale.items)) {
        sale.items.forEach((item) => {
          let itemHsn = item.hsn_code || '30049099';
          const hsnItem = hsnDirectory.find((h: any) => h.hsn === itemHsn) || { name: 'General Medicaments', cgst: 6, sgst: 6 };
          const rate = (hsnItem.cgst + hsnItem.sgst) || 12;

          if (!hsnMap[itemHsn]) {
            hsnMap[itemHsn] = {
              hsn: itemHsn,
              name: hsnItem.name,
              qty: 0,
              originalTaxable: 0,
              adjustedTaxable: 0,
              originalTax: 0,
              adjustedTax: 0,
              rate: rate
            };
          }

          const qty = item.qty || 1;
          const origTaxable = item.taxable_value || (item.qty * item.unit_price);
          const adjTaxable = origTaxable * (1 - discountPct / 100);

          const origTax = origTaxable * (rate / 100);
          const adjTax = adjTaxable * (rate / 100);

          hsnMap[itemHsn].qty += qty;
          hsnMap[itemHsn].originalTaxable += origTaxable;
          hsnMap[itemHsn].adjustedTaxable += adjTaxable;
          hsnMap[itemHsn].originalTax += origTax;
          hsnMap[itemHsn].adjustedTax += adjTax;
        });
      } else {
        const rate = Number(sale.rate) || 12;
        const hsnCode = mapRateToHsn(rate);
        const hsnItem = hsnDirectory.find((h: any) => h.hsn === hsnCode) || { name: 'General Medicaments' };

        if (!hsnMap[hsnCode]) {
          hsnMap[hsnCode] = {
            hsn: hsnCode,
            name: hsnItem.name,
            qty: 0,
            originalTaxable: 0,
            adjustedTaxable: 0,
            originalTax: 0,
            adjustedTax: 0,
            rate: rate
          };
        }

        const origTaxable = sale.originalSubTotal || sale.subTotal || Math.round((sale.amount || 0) / (1 + (rate/100)));
        const adjTaxable = origTaxable * (1 - discountPct / 100);

        const origTax = origTaxable * (rate / 100);
        const adjTax = adjTaxable * (rate / 100);

        hsnMap[hsnCode].qty += sale.items_count || 1;
        hsnMap[hsnCode].originalTaxable += origTaxable;
        hsnMap[hsnCode].adjustedTaxable += adjTaxable;
        hsnMap[hsnCode].originalTax += origTax;
        hsnMap[hsnCode].adjustedTax += adjTax;
      }
    });

    return Object.values(hsnMap);
  }, [matchingInvoices, discountPct]);

  const handleApplyDiscounts = () => {
    if (matchingInvoices.length === 0) {
      alert("No matching invoice entries found in the selected period.");
      return;
    }

    const fromLabel = MONTHS_LIST.find(m => m.value === fromMonth)?.label;
    const toLabel = MONTHS_LIST.find(m => m.value === toMonth)?.label;

    if (!window.confirm(`Are you sure you want to apply a batch ${discountPct}% discount to all ${matchingInvoices.length} transactions for the period ${fromLabel} to ${toLabel}?`)) {
      return;
    }

    const updatedSales = sales.map((sale) => {
      if (!isWithinPeriod(sale.date, fromMonth, toMonth)) {
        return sale;
      }

      const updatedInvoice = JSON.parse(JSON.stringify(sale));

      if (updatedInvoice.items && Array.isArray(updatedInvoice.items)) {
        updatedInvoice.items.forEach((item: any) => {
          item.discount_pct = discountPct;
          const originalPrice = item.unit_price || item.price || 0;
          const originalValue = originalPrice * (item.qty || 1);
          item.discount_amt = Math.round(originalValue * (discountPct / 100) * 100) / 100;
          item.taxable_value = originalValue - item.discount_amt;
          
          const gstRate = (item.cgst_pct || 6) + (item.sgst_pct || 6);
          const taxAmt = item.taxable_value * (gstRate / 100);
          
          const isInterState = updatedInvoice.state && updatedInvoice.state !== 'Maharashtra';
          item.cgst_amount = isInterState ? 0 : taxAmt / 2;
          item.sgst_amount = isInterState ? 0 : taxAmt / 2;
          item.igst_amount = isInterState ? taxAmt : 0;
          item.net_amount = item.taxable_value + taxAmt;
        });

        updatedInvoice.subtotal = updatedInvoice.items.reduce((sum: number, item: any) => sum + item.taxable_value, 0);
        updatedInvoice.discount_total = updatedInvoice.items.reduce((sum: number, item: any) => sum + item.discount_amt, 0);
        updatedInvoice.cgst_total = updatedInvoice.items.reduce((sum: number, item: any) => sum + item.cgst_amount, 0);
        updatedInvoice.sgst_total = updatedInvoice.items.reduce((sum: number, item: any) => sum + item.sgst_amount, 0);
        updatedInvoice.igst_total = updatedInvoice.items.reduce((sum: number, item: any) => sum + item.igst_amount, 0);
        updatedInvoice.net_amount = updatedInvoice.subtotal + updatedInvoice.cgst_total + updatedInvoice.sgst_total + updatedInvoice.igst_total;
        
        updatedInvoice.subTotal = updatedInvoice.subtotal;
        updatedInvoice.cgst = updatedInvoice.cgst_total;
        updatedInvoice.sgst = updatedInvoice.sgst_total;
        updatedInvoice.igst = updatedInvoice.igst_total;
        updatedInvoice.taxAmount = updatedInvoice.cgst + updatedInvoice.sgst + updatedInvoice.igst;
        updatedInvoice.amount = updatedInvoice.net_amount;
      } else {
        const rate = Number(updatedInvoice.rate) || 12;
        const origSubTotal = updatedInvoice.originalSubTotal || updatedInvoice.subTotal || Math.round((updatedInvoice.amount || 0) / (1 + (rate/100)));
        
        updatedInvoice.originalSubTotal = origSubTotal;
        const discountAmt = origSubTotal * (discountPct / 100);
        const newSubtotal = origSubTotal - discountAmt;
        
        updatedInvoice.subTotal = newSubtotal;
        const rateFactor = rate / 100;
        const isInterState = updatedInvoice.state && updatedInvoice.state !== 'Maharashtra';
        const tax = newSubtotal * rateFactor;

        updatedInvoice.cgst = isInterState ? 0 : tax / 2;
        updatedInvoice.sgst = isInterState ? 0 : tax / 2;
        updatedInvoice.igst = isInterState ? tax : 0;
        updatedInvoice.taxAmount = tax;
        updatedInvoice.amount = newSubtotal + tax;
        
        updatedInvoice.discount_pct = discountPct;
        updatedInvoice.discount_amount = discountAmt;
      }

      return updatedInvoice;
    });

    updateStoreData(KEYS.SALES, updatedSales);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    triggerToast(`Bulk ${discountPct}% Discount applied and taxes updated over period!`);
  };

  const totalOriginalTaxable = hsnSummary.reduce((sum, h) => sum + h.originalTaxable, 0);
  const totalAdjustedTaxable = hsnSummary.reduce((sum, h) => sum + h.adjustedTaxable, 0);
  const totalSavedDiscount = totalOriginalTaxable - totalAdjustedTaxable;

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col lg:flex-row min-h-0 bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-white/10"
    >
      {/* Parameters Controls Panel (Left Sidebar) */}
      <div className="w-full lg:w-[350px] p-5 flex flex-col bg-slate-900/40 shrink-0 overflow-y-auto space-y-5">
        <div>
          <div className="flex items-center gap-2 pb-2.5 border-b border-white/5 font-mono font-bold">
            <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest">Period Discount Adjuster</h4>
          </div>
        </div>

        {/* Period Selector Fields */}
        <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-3">
          <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider block">Date Scope Scope</span>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[10px] text-slate-400 mb-1 font-semibold">From</label>
              <select 
                value={fromMonth}
                onChange={e => {
                  setFromMonth(e.target.value);
                  if (e.target.value > toMonth) setToMonth(e.target.value);
                }}
                className="w-full bg-slate-950 border border-white/10 rounded-md px-2.5 py-1.5 text-xs text-white outline-none cursor-pointer focus:border-indigo-500"
              >
                {MONTHS_LIST.map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-[10px] text-slate-400 mb-1 font-semibold">To</label>
              <select 
                value={toMonth}
                onChange={e => setToMonth(e.target.value)}
                className="w-full bg-slate-950 border border-white/10 rounded-md px-2.5 py-1.5 text-xs text-white outline-none cursor-pointer focus:border-indigo-500 font-semibold"
              >
                {MONTHS_LIST.filter(m => m.value >= fromMonth).map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* Discount Selection Presets */}
        <div className="bg-black/40 border border-white/5 p-4 rounded-xl space-y-3.5">
          <div className="flex justify-between items-center">
            <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider">Discount Rate</span>
            <span className="font-mono text-xs font-bold text-teal-400">{discountPct}% Off</span>
          </div>

          <div className="grid grid-cols-4 gap-1.5 font-mono">
            {[0, 3, 5, 10, 12, 15, 20].map(val => (
              <button
                key={val}
                type="button"
                onClick={() => setDiscountPct(val)}
                className={`py-1.5 rounded-lg text-xs font-bold transition-all ${
                  discountPct === val 
                    ? "bg-indigo-600 text-white shadow-md" 
                    : "bg-slate-900 border border-white/10 text-slate-400 hover:text-white"
                }`}
              >
                {val}%
              </button>
            ))}
            {/* Custom inputs */}
            <div className="relative">
              <input 
                type="number"
                min={0}
                max={99}
                value={discountPct}
                onChange={e => setDiscountPct(Math.min(99, Math.max(0, Number(e.target.value))))}
                className="w-full py-1.5 bg-slate-950 border border-white/10 text-center text-xs font-mono font-bold text-white rounded-lg outline-none focus:border-indigo-500"
              />
            </div>
          </div>
        </div>

        {/* Live recalculation statistics card */}
        <div className="bg-black/60 border border-indigo-500/10 p-4 rounded-xl space-y-3">
          <span className="text-[10px] font-black uppercase text-indigo-400 tracking-wider block font-mono">Simulation Audit Summary</span>
          <div className="space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-slate-400">Target Count:</span>
              <span className="font-mono font-semibold text-slate-200">{matchingInvoices.length} entries</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Original Subtotal:</span>
              <span className="font-mono text-slate-300">₹{Math.round(totalOriginalTaxable).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-400">Applied Discount:</span>
              <span className="font-mono text-amber-400 font-bold">-₹{Math.round(totalSavedDiscount).toLocaleString('en-IN')}</span>
            </div>
            <div className="flex justify-between border-t border-white/5 pt-2 font-bold">
              <span className="text-indigo-300">Adjusted Base:</span>
              <span className="font-mono text-teal-400">₹{Math.round(totalAdjustedTaxable).toLocaleString('en-IN')}</span>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={handleApplyDiscounts}
          className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-indigo-500/20 active:scale-95"
        >
          Distribute Bulk Discounts
        </button>
      </div>

      {/* Main Preview Tables Panel (Right) */}
      <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
        <div className="p-4 bg-slate-900 border-b border-white/10 flex items-center justify-between shrink-0">
          <div className="flex gap-2">
            {(['hsn', 'invoices'] as const).map(tab => (
              <button
                key={tab}
                onClick={() => setPreviewTab(tab)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all border ${
                  previewTab === tab
                    ? "bg-indigo-600/20 border-indigo-500/30 text-indigo-400"
                    : "border-transparent text-slate-400 hover:text-white"
                }`}
              >
                {tab === 'hsn' ? 'HSN Code compliance Summary' : `Matching Sales Registry (${matchingInvoices.length})`}
              </button>
            ))}
          </div>
        </div>

        {/* Tab content wrapper */}
        <div className="flex-1 overflow-y-auto">
          {previewTab === 'hsn' ? (
            <table className="w-full text-left text-xs text-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-900/50 border-b border-white/10 text-[9px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur">
                  <th className="p-3">HSN Code</th>
                  <th className="p-3">Medicament Tariff</th>
                  <th className="p-3 text-right">Tax Rate</th>
                  <th className="p-3 text-right">Qty</th>
                  <th className="p-3 text-right text-rose-300">Original Taxable</th>
                  <th className="p-3 text-right text-emerald-400">Discounted Taxable</th>
                  <th className="p-3 text-right text-slate-400">Est. GST Tax</th>
                  <th className="p-3 text-right font-bold text-slate-200">Adjusted Net Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {hsnSummary.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="p-8 text-center text-slate-500 font-semibold font-mono">
                      No transaction records in this selected period.
                    </td>
                  </tr>
                ) : (
                  hsnSummary.map((hsnObj, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-mono font-bold text-indigo-400 tracking-wider">{hsnObj.hsn}</td>
                      <td className="p-3 font-semibold text-slate-200">{hsnObj.name}</td>
                      <td className="p-3 text-right font-mono text-slate-400">{hsnObj.rate}%</td>
                      <td className="p-3 text-right font-mono font-semibold">{hsnObj.qty.toLocaleString()}</td>
                      <td className="p-3 text-right font-mono text-slate-500 line-through">₹{Math.round(hsnObj.originalTaxable).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-mono font-black text-emerald-400">₹{Math.round(hsnObj.adjustedTaxable).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-mono text-slate-400">₹{Math.round(hsnObj.adjustedTax).toLocaleString('en-IN')}</td>
                      <td className="p-3 text-right font-mono font-bold text-white">₹{Math.round(hsnObj.adjustedTaxable + hsnObj.adjustedTax).toLocaleString('en-IN')}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          ) : (
            <table className="w-full text-left text-xs text-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-900/50 border-b border-white/10 text-[9px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur">
                  <th className="p-3">Bill No.</th>
                  <th className="p-3">Customer / Supply State</th>
                  <th className="p-3 text-center">GST Slab</th>
                  <th className="p-3 text-right">Original Gross</th>
                  <th className="p-3 text-center text-amber-500">Discount %</th>
                  <th className="p-3 text-right font-bold text-white">Adjusted Gross</th>
                  <th className="p-3 text-center">Invoice Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {matchingInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-500 font-semibold font-mono">
                      No matching records found.
                    </td>
                  </tr>
                ) : (
                  matchingInvoices.map((sale, idx) => {
                    const rate = sale.rate || 12;
                    const origGross = sale.amount || 0;
                    const discountAmt = (sale.originalSubTotal || (origGross / (1 + (rate/100)))) * (discountPct / 100);
                    const taxDelta = discountAmt * (rate / 100);
                    const adjGross = origGross - discountAmt - taxDelta;

                    return (
                      <tr key={idx} className="hover:bg-white/5 transition-colors">
                        <td className="p-3 font-mono font-extrabold text-indigo-400">{sale.bill_no || `RS-${sale.id}`}</td>
                        <td className="p-3">
                          <span className="font-semibold text-slate-200 block">{sale.customer || 'Retail customer'}</span>
                          <span className="text-[10px] text-slate-500 font-mono block">{sale.gstin || 'Unregistered'} • {sale.state || 'Maharashtra'}</span>
                        </td>
                        <td className="p-3 text-center font-mono text-slate-400">{rate}%</td>
                        <td className="p-3 text-right font-mono text-slate-500 line-through">₹{Math.round(origGross).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-center font-semibold text-amber-500 font-mono">{discountPct}%</td>
                        <td className="p-3 text-right font-mono font-bold text-teal-400">₹{Math.round(adjGross).toLocaleString('en-IN')}</td>
                        <td className="p-3 text-center text-slate-500 font-mono text-[11px]">{sale.date}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
}
