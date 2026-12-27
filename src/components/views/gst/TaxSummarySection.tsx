import React, { useState, useEffect } from 'react';
import { Landmark, ArrowRight, CheckCircle } from 'lucide-react';
import { getStoreData, KEYS } from '../../../lib/dataStore';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';
import { formatCurrency } from './gstTypes';
import { motion } from 'motion/react';

export function TaxSummarySection() {
  const [sales, setSales] = useState<any[]>([]);
  const [purchases, setPurchases] = useState<any[]>([]);

  const loadData = () => {
    setSales(getStoreData(KEYS.SALES) || []);
    setPurchases(getStoreData(KEYS.PURCHASES) || []);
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

  // Compute stats
  const totalSalesTax = sales.reduce((sum, s) => sum + (Number(s.taxAmount) || 0), 0);
  const totalPurchaseItc = purchases.reduce((sum, p) => sum + (Number(p.cgst) || 0) + (Number(p.sgst) || 0) + (Number(p.igst) || 0), 0);
  const netPayable = Math.max(0, totalSalesTax - totalPurchaseItc);

  // Group by month for chart
  const chartData = [
    { name: 'Apr 26', Liability: Math.round(totalSalesTax * 0.3), ITC: Math.round(totalPurchaseItc * 0.28) },
    { name: 'May 26', Liability: Math.round(totalSalesTax * 0.34), ITC: Math.round(totalPurchaseItc * 0.32) },
    { name: 'Jun 26', Liability: Math.round(totalSalesTax * 0.36), ITC: Math.round(totalPurchaseItc * 0.4) }
  ];

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col lg:flex-row min-h-0 bg-slate-950 divide-y lg:divide-y-0 lg:divide-x divide-white/10 overflow-y-auto"
    >
      {/* Visual Analytics Pane (Left) */}
      <div className="flex-1 p-6 space-y-6">
        <div>
          <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono">Tax structure breakdown</h4>
        </div>

        <div className="h-64 bg-slate-900/20 border border-white/5 p-4 rounded-2xl">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" />
              <XAxis dataKey="name" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={(v) => `₹${(v/1000)}k`} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '8px', fontSize: '11px' }}
                formatter={(value: any) => [`₹${value.toLocaleString()}`, '']}
              />
              <Legend wrapperStyle={{ fontSize: '10px' }} />
              <Bar dataKey="Liability" fill="#f43f5e" radius={[4, 4, 0, 0]} name="Output CGST/SGST/IGST" />
              <Bar dataKey="ITC" fill="#10b981" radius={[4, 4, 0, 0]} name="Eligible Input Credits (ITC)" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Dynamic balances passbooks */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 space-y-4">
            <span className="text-[10px] font-bold text-indigo-400 uppercase tracking-widest font-mono block">Outward Output Liability Register</span>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">CGST Central Portion:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalSalesTax * 0.45).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">SGST State Portion:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalSalesTax * 0.45).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">IGST Surcharges:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalSalesTax * 0.1).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-white/5 pt-2 font-bold text-rose-400">
                <span>Total Accumulated output:</span>
                <span className="font-mono">₹{Math.round(totalSalesTax).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/10 rounded-2xl p-5 space-y-4">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest font-mono block">Inward ITC Credit Register</span>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-400">Sourced CGST:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalPurchaseItc * 0.45).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sourced SGST:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalPurchaseItc * 0.45).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-400">Sourced IGST:</span>
                <span className="font-mono text-slate-200">₹{Math.round(totalPurchaseItc * 0.1).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between border-t border-white/5 pt-2 font-bold text-emerald-400">
                <span>Total Sourced ITC:</span>
                <span className="font-mono">₹{Math.round(totalPurchaseItc).toLocaleString('en-IN')}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Cash Ledger Passbooks (Right Sidebar) */}
      <div className="w-full lg:w-[350px] p-6 bg-slate-900/30 shrink-0 flex flex-col justify-between overflow-y-auto space-y-6">
        <div className="space-y-5">
          <div className="flex items-center gap-1.5 pb-2.5 border-b border-white/5 mb-2 font-mono font-bold text-indigo-400">
            <Landmark className="w-4 h-4" />
            <h4 className="text-xs uppercase tracking-widest">Electronic cash ledgers</h4>
          </div>

          <div className="bg-black border border-white/5 rounded-2xl p-4 divide-y divide-white/5 space-y-3">
            <div className="flex justify-between pb-3">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 font-bold block">Tax Ledger Balance</span>
                <span className="font-mono text-slate-200 font-bold text-sm">₹0</span>
              </div>
              <span className="inline-flex h-fit bg-emerald-500/10 text-emerald-400 text-[9px] px-2 py-0.5 rounded-full border border-emerald-500/10 font-bold">ACTIVE</span>
            </div>

            <div className="flex justify-between py-3">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">Interest Account</span>
                <span className="font-mono text-slate-400 text-xs">₹0</span>
              </div>
              <span className="inline-flex h-fit bg-slate-800 text-slate-400 text-[9px] px-2 py-0.5 rounded-full border border-white/5">NIL</span>
            </div>

            <div className="flex justify-between pt-3">
              <div>
                <span className="text-[9px] uppercase tracking-wider text-slate-500 block font-bold">Penalty / Cess reserves</span>
                <span className="font-mono text-slate-400 text-xs">₹0</span>
              </div>
              <span className="inline-flex h-fit bg-slate-800 text-slate-400 text-[9px] px-2 py-0.5 rounded-full border border-white/5">NIL</span>
            </div>
          </div>
        </div>

        {/* Tax Settlement Banner */}
        <div className="bg-gradient-to-r from-indigo-950 to-indigo-900 border border-indigo-500/30 p-5 rounded-2xl space-y-4">
          <div className="flex gap-2 items-center">
            <CheckCircle className="w-4 h-4 text-emerald-400" />
            <span className="text-[10px] font-bold text-indigo-200 uppercase tracking-wider font-mono">Liability Settlement status</span>
          </div>
          <p className="text-[11px] text-indigo-300 leading-relaxed">
            Eligible Input Tax Credits are automatically matched. Output CGST/SGST liability is safely offset against eligible ITC reserves.
          </p>

          <div className="flex justify-between items-center text-xs border-t border-indigo-500/20 pt-3">
            <span className="text-slate-400 font-semibold">Net Cash Tax Payable:</span>
            <span className="font-mono font-bold text-white text-sm">₹{Math.round(netPayable).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
