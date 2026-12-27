import React, { useState, useEffect, useMemo } from 'react';
import { Search, Plus, Receipt } from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import { motion } from 'motion/react';

export function GstInvoicesSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [sales, setSales] = useState<any[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'CREDIT'>('ALL');
  const [showAddModal, setShowAddModal] = useState(false);

  // New Invoice Form State
  const [newInvoice, setNewInvoice] = useState({
    customer: 'Apex General Store',
    gstin: '27AABB1234L1Z9',
    state: 'Maharashtra', // Intrastate Maharashtra vs Interstate others
    subTotal: 10000,
    rate: 18,
    status: 'PAID'
  });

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

  // Real-time live calculations based on current state of the form
  const liveCalculations = useMemo(() => {
    const subTotal = Number(newInvoice.subTotal) || 0;
    const rateFactor = Number(newInvoice.rate) / 100;
    const isInterState = newInvoice.state !== 'Maharashtra';
    const totalTax = subTotal * rateFactor;

    const cgst = isInterState ? 0 : totalTax / 2;
    const sgst = isInterState ? 0 : totalTax / 2;
    const igst = isInterState ? totalTax : 0;
    const total = subTotal + totalTax;

    return {
      subTotal,
      cgst,
      sgst,
      igst,
      total,
      isInterState
    };
  }, [newInvoice.subTotal, newInvoice.rate, newInvoice.state]);

  const handleCreateInvoice = (e: React.FormEvent) => {
    e.preventDefault();
    const { subTotal, cgst, sgst, igst, total } = liveCalculations;

    const formattedSalesRecord = {
      bill_no: 'GST-' + (Math.floor(Math.random() * 90000) + 10000),
      date: new Date().toISOString().split('T')[0],
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      customer: newInvoice.customer,
      gstin: newInvoice.gstin || 'Unregistered',
      amount: total,
      subTotal: subTotal,
      taxAmount: cgst + sgst + igst,
      cgst: cgst,
      sgst: sgst,
      igst: igst,
      rate: newInvoice.rate,
      state: newInvoice.state,
      status: newInvoice.status,
      items: 1,
      profit: Math.round(subTotal * 0.25)
    };

    const existingSales = getStoreData(KEYS.SALES) || [];
    updateStoreData(KEYS.SALES, [formattedSalesRecord, ...existingSales]);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setShowAddModal(false);
    triggerToast("Tax Invoice generated and added to GST records!");
  };

  const filteredSales = sales.filter(s => {
    const matchesSearch = 
      (s.bill_no?.toLowerCase().includes(search.toLowerCase()) || '') ||
      (s.customer?.toLowerCase().includes(search.toLowerCase()) || '');
    const matchesStatus = statusFilter === 'ALL' || s.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col min-h-0 bg-slate-950"
    >
      {/* Search Toolbar */}
      <div className="p-4 border-b border-white/10 bg-slate-900/60 border-t border-t-white/5 flex flex-col md:flex-row justify-between items-center gap-4 shrink-0">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3 w-full md:w-auto">
          <div className="relative w-full md:w-80">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search invoice number or customer name..." 
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-black/60 border border-white/10 rounded-lg text-xs text-white focus:border-indigo-500 hover:border-white/20 transition-all outline-none font-medium"
            />
          </div>

          {/* Quick status toggle */}
          <div className="flex bg-black/40 border border-white/10 rounded-lg p-1 text-xs font-semibold">
            {(['ALL', 'PAID', 'CREDIT'] as const).map(f => (
              <button
                key={f}
                type="button"
                onClick={() => setStatusFilter(f)}
                className={`px-3 py-1 rounded-md transition-colors ${
                  statusFilter === f 
                    ? 'bg-indigo-600/30 border border-indigo-500/30 text-indigo-400 font-bold' 
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <button 
          onClick={() => setShowAddModal(true)}
          className="flex items-center justify-center gap-2 px-5 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-lg shadow-indigo-500/20 active:scale-[0.98]"
        >
          <Plus className="w-4 h-4" /> Issue New Tax Invoice
        </button>
      </div>

      {/* Main Table Grid */}
      <div className="flex-1 overflow-y-auto">
        {filteredSales.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-black/10">
            <div className="bg-slate-900 border border-white/5 w-16 h-16 rounded-full flex items-center justify-center mb-4">
              <Receipt className="w-8 h-8 text-indigo-400/40" />
            </div>
            <p className="text-sm font-bold text-slate-300">No Tax Invoices found</p>
            <p className="text-xs text-slate-500 max-w-sm mt-1">
              Either your search parameters returned empty results, or you haven't issued any invoices yet. Click "Issue New Tax Invoice" to begin.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead>
              <tr className="bg-slate-900/80 border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur-md z-10">
                <th className="p-4">Invoice No.</th>
                <th className="p-4">Date / Customer</th>
                <th className="p-4">Recipient GSTIN</th>
                <th className="p-4 text-right">Taxable Amount</th>
                <th className="p-4 text-right">CGST</th>
                <th className="p-4 text-right">SGST</th>
                <th className="p-4 text-right">IGST</th>
                <th className="p-4 text-right">Invoice Total</th>
                <th className="p-4 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {filteredSales.map((sale, idx) => {
                const taxable = sale.subTotal || Math.round(sale.amount / 1.12);
                const cgst = sale.cgst !== undefined ? sale.cgst : Math.round((sale.amount - taxable) / 2);
                const sgst = sale.sgst !== undefined ? sale.sgst : Math.round((sale.amount - taxable) / 2);
                const igst = sale.igst !== undefined ? sale.igst : 0;
                const gstinNo = sale.gstin || (sale.customer?.toLowerCase().includes("trader") ? '27AABB1234L1Z9' : 'Unregistered');

                return (
                  <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono font-bold text-indigo-400 tracking-wide">{sale.bill_no || `RS-${sale.id}`}</td>
                    <td className="p-4">
                      <div className="font-semibold text-slate-200">{sale.customer}</div>
                      <div className="text-[10px] text-slate-500">{sale.date} ({sale.time || '12:00 PM'})</div>
                    </td>
                    <td className="p-4 font-mono text-slate-400 text-[11px]">{gstinNo}</td>
                    <td className="p-4 text-right font-mono text-slate-300">₹{taxable.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-right font-mono text-slate-400">₹{cgst.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-right font-mono text-slate-400">₹{sgst.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-right font-mono text-slate-400">₹{igst.toLocaleString('en-IN')}</td>
                    <td className="p-4 text-right font-bold text-white font-mono text-sm">₹{(sale.amount || 0).toLocaleString('en-IN')}</td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[9px] font-black uppercase tracking-wider ${
                        sale.status === 'PAID' 
                          ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' 
                          : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${sale.status === 'PAID' ? 'bg-emerald-400' : 'bg-amber-400'}`} />
                        {sale.status}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* New Invoice Dialog / Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <form 
            onSubmit={handleCreateInvoice} 
            className="bg-slate-900 border border-white/10 p-6 rounded-2xl max-w-md w-full shadow-2xl flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex justify-between items-center pb-2 border-b border-white/5">
              <h3 className="text-sm font-bold text-white flex items-center gap-2 uppercase tracking-wider font-mono">
                <Receipt className="text-indigo-400 w-5 h-5" /> Issue GST Tax Invoice
              </h3>
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="text-slate-400 hover:text-white font-black text-sm"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Recipient/Customer Name *</label>
                <input 
                  type="text" 
                  required
                  value={newInvoice.customer} 
                  onChange={e => setNewInvoice({...newInvoice, customer: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 transition-all font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Recipient GSTIN</label>
                  <input 
                    type="text" 
                    placeholder="e.g. 27AABB1234L1Z9"
                    value={newInvoice.gstin} 
                    onChange={e => setNewInvoice({...newInvoice, gstin: e.target.value.toUpperCase()})}
                    className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white uppercase font-mono outline-none focus:border-indigo-500 transition-all"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Place of Supply</label>
                  <select 
                    value={newInvoice.state} 
                    onChange={e => setNewInvoice({...newInvoice, state: e.target.value})}
                    className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
                  >
                    <option value="Maharashtra">Maharashtra (Intrastate)</option>
                    <option value="Karnataka">Karnataka (Interstate)</option>
                    <option value="Delhi">Delhi (Interstate)</option>
                    <option value="Gujarat">Gujarat (Interstate)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Taxable Subtotal (₹) *</label>
                  <input 
                    type="number" 
                    required
                    min={1}
                    value={newInvoice.subTotal} 
                    onChange={e => setNewInvoice({...newInvoice, subTotal: Math.max(0, Number(e.target.value))})}
                    className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Tax Slab Rate %</label>
                  <select 
                    value={newInvoice.rate} 
                    onChange={e => setNewInvoice({...newInvoice, rate: Number(e.target.value)})}
                    className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer font-bold text-indigo-400"
                  >
                    <option value={18}>18% Standard Slabs</option>
                    <option value={12}>12% Medicines / Devices</option>
                    <option value={5}>5% Critical Lifesaving</option>
                    <option value={28}>28% Luxury / Cess</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-1.5">Status</label>
                <select 
                  value={newInvoice.status} 
                  onChange={e => setNewInvoice({...newInvoice, status: e.target.value})}
                  className="w-full bg-black/60 border border-white/10 rounded-lg p-2 text-xs text-white outline-none focus:border-indigo-500 cursor-pointer"
                >
                  <option value="PAID">PAID (Clear Ledger)</option>
                  <option value="CREDIT">CREDIT (Pending Ledger)</option>
                </select>
              </div>

              {/* Dynamic Live Pre-calculation Box */}
              <div className="bg-slate-950 p-4 rounded-xl border border-indigo-500/10 space-y-2 mt-2 font-mono">
                <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-wider block mb-1">
                  Live Compliance Pre-Calculation
                </span>
                <div className="flex justify-between text-xs text-slate-400">
                  <span>Base Taxable Subtotal:</span>
                  <span>₹{liveCalculations.subTotal.toLocaleString('en-IN')}</span>
                </div>
                {liveCalculations.isInterState ? (
                  <div className="flex justify-between text-xs text-slate-400">
                    <span>IGST ({newInvoice.rate}%):</span>
                    <span>₹{liveCalculations.igst.toLocaleString('en-IN')}</span>
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>CGST ({newInvoice.rate / 2}%):</span>
                      <span>₹{liveCalculations.cgst.toLocaleString('en-IN')}</span>
                    </div>
                    <div className="flex justify-between text-xs text-slate-400">
                      <span>SGST ({newInvoice.rate / 2}%):</span>
                      <span>₹{liveCalculations.sgst.toLocaleString('en-IN')}</span>
                    </div>
                  </>
                )}
                <div className="flex justify-between text-xs font-bold text-emerald-400 border-t border-white/5 pt-2 mt-1">
                  <span>Grand Total Amount:</span>
                  <span>₹{liveCalculations.total.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-white/5 mt-1">
              <button 
                type="button" 
                onClick={() => setShowAddModal(false)}
                className="px-4 py-2 text-xs font-bold text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold uppercase tracking-wider transition-all shadow-md active:scale-95"
              >
                Authorize & Post
              </button>
            </div>
          </form>
        </div>
      )}
    </motion.div>
  );
}
