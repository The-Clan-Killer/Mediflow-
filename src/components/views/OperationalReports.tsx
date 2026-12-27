import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Search, 
  Printer, 
  Download, 
  Plus, 
  Trash2, 
  Calendar, 
  AlertTriangle, 
  Mail, 
  CheckCircle, 
  TrendingUp, 
  RefreshCw, 
  Percent, 
  Bookmark, 
  Layers, 
  CheckCircle2, 
  ShoppingBag, 
  FileCheck, 
  PlusCircle, 
  ArrowRight,
  TrendingDown,
  Activity,
  History,
  Sparkles,
  PackageSearch
} from 'lucide-react';
import { openBatchTraceability } from '../BatchVendorTraceabilityModal';
import { cn } from '../../lib/utils';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, PieChart, Pie, Cell } from 'recharts';

function formatCurrency(amount: number) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

// 1. DAILY SALES REPORT WORKING COMPONENT
export function DailySalesReport({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [sales, setSales] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState('2026-06-17'); 
  const [searchTerm, setSearchTerm] = useState('');
  const [showAddSaleModal, setShowAddSaleModal] = useState(false);
  const [newSale, setNewSale] = useState({
    customer: '',
    amount: 350,
    status: 'PAID',
    items: 2,
    profit: 80
  });

  const loadSales = () => {
    setSales(getStoreData(KEYS.SALES) || []);
  };

  useEffect(() => {
    loadSales();
    window.addEventListener('storage', loadSales);
    window.addEventListener('mediflow-data-update', loadSales);
    return () => {
      window.removeEventListener('storage', loadSales);
      window.removeEventListener('mediflow-data-update', loadSales);
    };
  }, []);

  const handleAddQuickSale = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newSale.customer.trim()) return;

    const parsedAmount = Number(newSale.amount) || 0;
    const profit = Math.round(parsedAmount * 0.25);

    const invoice = {
      bill_no: 'RT-' + (Math.floor(Math.random() * 90000) + 10000),
      date: selectedDate,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      customer: newSale.customer,
      amount: parsedAmount,
      status: newSale.status,
      items: Number(newSale.items) || 1,
      profit: profit
    };

    const updatedSales = [invoice, ...sales];
    updateStoreData(KEYS.SALES, updatedSales);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setShowAddSaleModal(false);
    setNewSale({ customer: '', amount: 350, status: 'PAID', items: 2, profit: 80 });
    triggerToast("Sales Transaction record saved to daily statements successfully.");
  };

  const handleDownloadCsv = () => {
    const dailySales = sales.filter(s => s.date === selectedDate);
    if (!dailySales.length) {
      triggerToast("No records available to export for this date.");
      return;
    }
    const headers = ['Invoice No', 'Date', 'Time', 'Customer', 'Amount (INR)', 'Payment Status', 'Items Count', 'Estimated Profit'];
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...dailySales.map(s => 
          [s.bill_no, s.date, s.time, `"${s.customer}"`, s.amount, s.status, s.items, s.profit].join(',')
        )].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Daily_Sales_Report_${selectedDate}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    triggerToast("Daily Sales Statement Excel/CSV download triggered.");
  };

  // Filter processes
  const filteredSales = sales.filter(s => {
    const matchesDate = s.date === selectedDate;
    const matchesSearch = s.customer?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          s.bill_no?.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesDate && matchesSearch;
  });

  const aggregateAmount = filteredSales.reduce((sum, s) => sum + Number(s.amount), 0);
  const aggregateProfit = filteredSales.reduce((sum, s) => sum + Number(s.profit || 0), 0);
  const aggregateQty = filteredSales.reduce((sum, s) => sum + Number(s.items || 0), 0);
  const countInvoices = filteredSales.length;

  const hourlyChartData = [
    { hour: '09:00 AM', sales: filteredSales.filter(s => s.time?.includes('08:') || s.time?.includes('09:')).reduce((acc, c) => acc + c.amount, 0) },
    { hour: '12:00 PM', sales: filteredSales.filter(s => s.time?.includes('11:') || s.time?.includes('12:') || s.time?.includes('10:')).reduce((acc, c) => acc + c.amount, 0) },
    { hour: '03:00 PM', sales: filteredSales.filter(s => s.time?.includes('13:') || s.time?.includes('14:') || s.time?.includes('15:') || s.time?.includes('01:') || s.time?.includes('02:') || s.time?.includes('03:')).reduce((acc, c) => acc + c.amount, 0) },
    { hour: '06:00 PM', sales: filteredSales.filter(s => s.time?.includes('16:') || s.time?.includes('17:') || s.time?.includes('18:') || s.time?.includes('04:') || s.time?.includes('05:') || s.time?.includes('06:')).reduce((acc, c) => acc + c.amount, 0) },
    { hour: '09:00 PM', sales: filteredSales.filter(s => s.time?.includes('19:') || s.time?.includes('20:') || s.time?.includes('21:') || s.time?.includes('07:') || s.time?.includes('08:') || s.time?.includes('09:')).reduce((acc, c) => acc + c.amount, 0) },
  ];

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl flex flex-col p-6 gap-6 shadow-2xl overflow-hidden h-full">
      {/* Top Controls Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <TrendingUp className="text-teal-400 w-5 h-5 animate-pulse" /> Daily Outward Sales Register
          </h3>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex items-center bg-black/40 border border-white/10 rounded-lg p-1">
            <button 
              type="button" 
              onClick={() => {
                const prev = new Date(selectedDate);
                prev.setDate(prev.getDate() - 1);
                setSelectedDate(prev.toISOString().split('T')[0]);
              }}
              className="text-xs text-slate-300 hover:text-white px-2 py-1 transition-colors"
            >
              ← Prev
            </button>
            <input 
              type="date" 
              value={selectedDate}
              onChange={e => setSelectedDate(e.target.value)}
              className="bg-transparent text-xs text-white outline-none text-center font-semibold cursor-pointer py-1 px-2 select-none"
            />
            <button 
              type="button" 
              onClick={() => {
                const next = new Date(selectedDate);
                next.setDate(next.getDate() + 1);
                setSelectedDate(next.toISOString().split('T')[0]);
              }}
              className="text-xs text-slate-300 hover:text-white px-2 py-1 transition-colors"
            >
              Next →
            </button>
          </div>

          <button 
            type="button"
            onClick={handleDownloadCsv}
            className="p-2 border border-white/10 rounded-lg hover:bg-white/5 text-slate-300 transition-all flex items-center gap-1.5 text-xs font-bold"
          >
            <Download className="w-3.5 h-3.5" /> CSV 
          </button>

          <button 
            type="button"
            onClick={() => setShowAddSaleModal(true)}
            className="px-3.5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-teal-900/40"
          >
            <Plus className="w-3.5 h-3.5" /> Quick Bill
          </button>
        </div>
      </div>

      {/* Aggregate Counters list */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest">Gross Sales</span>
          <span className="text-xl font-black text-teal-400 font-mono mt-1">{formatCurrency(aggregateAmount)}</span>
          <span className="text-[10px] text-slate-400 mt-2">Active Receipts: {countInvoices}</span>
        </div>
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest">Net Day Margin</span>
          <span className="text-xl font-black text-emerald-400 font-mono mt-1">{formatCurrency(aggregateProfit)}</span>
          <span className="text-[10px] text-emerald-500 mt-2">Avg. Margin: ~25.2%</span>
        </div>
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest">Items Sold</span>
          <span className="text-xl font-black text-slate-200 mt-1">{aggregateQty} units</span>
          <span className="text-[10px] text-slate-400 mt-2">Packets & blisters dispensed</span>
        </div>
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl flex flex-col justify-between">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest">Cash Collection</span>
          <span className="text-xl font-black text-indigo-400 font-mono mt-1">
            {formatCurrency(filteredSales.filter(s => s.status === 'PAID').reduce((sum, s) => sum + s.amount, 0))}
          </span>
          <span className="text-[10px] text-slate-400 mt-2">Outstanding credits: {filteredSales.filter(s => s.status !== 'PAID').length}</span>
        </div>
      </div>

      {/* Main View Grid: Left list table, Right hourly index chart */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        {/* Sales List Table */}
        <div className="bg-black/30 border border-white/15 rounded-xl flex flex-col overflow-hidden lg:col-span-2">
          <div className="px-4 py-3 bg-white/5 border-b border-white/10 flex items-center justify-between">
            <div className="relative w-60">
              <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2" />
              <input 
                type="text" 
                placeholder="Search direct receipt/customer..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="w-full bg-black/50 border border-white/10 rounded px-8 py-1 text-xs text-white outline-none focus:border-teal-500"
              />
            </div>
            <span className="text-[9px] text-slate-400 font-mono">Date: {selectedDate}</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredSales.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center p-6 text-slate-500 gap-2">
                <FileText className="w-8 h-8 opacity-20" />
                <span className="text-xs">No outward sales recorded yet for {selectedDate}.</span>
              </div>
            ) : (
              <table className="w-full text-left text-xs text-slate-200">
                <thead className="bg-white/5 border-b border-white/10 sticky top-0 uppercase tracking-wider text-[10px] text-slate-400">
                  <tr>
                    <th className="p-3">Ref No</th>
                    <th className="p-3">Customer</th>
                    <th className="p-3 text-right">Items</th>
                    <th className="p-3 text-right">Gross Total</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredSales.map((sale, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-mono font-bold text-teal-400">{sale.bill_no}</td>
                      <td className="p-3">
                        <div className="font-semibold text-slate-100">{sale.customer}</div>
                        <div className="text-[10px] text-slate-500">{sale.time}</div>
                      </td>
                      <td className="p-3 text-right text-slate-300 font-mono">{sale.items || 1}</td>
                      <td className="p-3 text-right font-mono font-extrabold text-slate-100">₹{sale.amount.toLocaleString()}</td>
                      <td className="p-3 text-center">
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-[8px] font-extrabold",
                          sale.status === 'PAID' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/20' : 'bg-amber-500/15 text-amber-400 border border-amber-500/20'
                        )}>
                          {sale.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        {/* Sales Timing Trend Graph */}
        <div className="bg-black/30 border border-white/15 rounded-xl p-5 flex flex-col justify-between">
          <div>
            <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">Outward Timing Load</h4>
            
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={hourlyChartData} margin={{ top: 0, right: 10, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="hour" tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid rgba(255,255,255,0.15)', fontSize: '10px', color: '#fff' }} />
                  <Area type="monotone" dataKey="sales" stroke="#14b8a6" fill="rgba(20, 184, 166, 0.15)" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="border-t border-white/5 pt-4 flex items-center justify-between">
            <span className="text-[10px] text-slate-500 font-bold uppercase tracking-wide">Closing Balance Cashier:</span>
            <span className="text-xs font-mono font-medium text-teal-400">₹{(aggregateAmount * 1.0).toLocaleString()} INR</span>
          </div>
        </div>
      </div>

      {/* Add sale dialog */}
      {showAddSaleModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleAddQuickSale} className="bg-slate-900 border border-white/10 rounded-2xl max-w-sm w-full p-6 flex flex-col gap-4 animate-in fade-in zoom-in duration-200">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <PlusCircle className="text-teal-400 w-5 h-5" /> Append Quick Sale Receipt
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Customer / Patient Name *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. Ramesh Patel"
                  value={newSale.customer}
                  onChange={e => setNewSale({...newSale, customer: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Total Bill (₹) *</label>
                  <input 
                    type="number" 
                    required
                    value={newSale.amount}
                    onChange={e => setNewSale({...newSale, amount: Number(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white font-mono outline-none focus:border-teal-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Dispensed Qty *</label>
                  <input 
                    type="number" 
                    required
                    value={newSale.items}
                    onChange={e => setNewSale({...newSale, items: Number(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white font-mono outline-none focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Fulfillment Status</label>
                <select 
                  value={newSale.status}
                  onChange={e => setNewSale({...newSale, status: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white outline-none focus:border-teal-500"
                >
                  <option value="PAID">PAID (Settled via counter)</option>
                  <option value="CREDIT">CREDIT (Added to Patient outstanding)</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setShowAddSaleModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-bold text-xs uppercase"
              >
                Save Registry Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// 2. PURCHASE REPORT WORKING COMPONENT
export function PurchaseReport({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [purchases, setPurchases] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [supplierFilter, setSupplierFilter] = useState('All');
  const [showAddPurchaseModal, setShowAddPurchaseModal] = useState(false);
  const [newPurchase, setNewPurchase] = useState({
    invoice_no: '',
    supplier: 'Medico Suppliers',
    amount: 15400,
    status: 'RECEIVED'
  });

  const loadData = () => {
    setPurchases(getStoreData(KEYS.PURCHASES) || []);
    setSuppliers(getStoreData(KEYS.SUPPLIERS) || []);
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

  const handleCreatePurchase = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPurchase.invoice_no.trim()) return;

    const purchaseRecord = {
      invoice_no: newPurchase.invoice_no.toUpperCase(),
      supplier: newPurchase.supplier,
      date: new Date().toISOString().split('T')[0],
      amount: Number(newPurchase.amount) || 0,
      status: newPurchase.status
    };

    // Update Purchases Register
    const updatedPurchases = [purchaseRecord, ...purchases];
    updateStoreData(KEYS.PURCHASES, updatedPurchases);

    // Update supplier outstanding ledger if status is PENDING
    if (newPurchase.status === 'PENDING') {
      const updatedSuppliers = suppliers.map(sup => {
        if (sup.name === newPurchase.supplier) {
          return { ...sup, outstanding: (sup.outstanding || 0) + Number(newPurchase.amount) };
        }
        return sup;
      });
      updateStoreData(KEYS.SUPPLIERS, updatedSuppliers);
    }

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setShowAddPurchaseModal(false);
    setNewPurchase({ invoice_no: '', supplier: 'Medico Suppliers', amount: 15400, status: 'RECEIVED' });
    triggerToast(`Supplier Purchase Ledger integrated. Invoice ${purchaseRecord.invoice_no} saved.`);
  };

  const filteredPurchases = purchases.filter(p => {
    if (supplierFilter === 'All') return true;
    return p.supplier === supplierFilter;
  });

  const totalProcured = filteredPurchases.reduce((sum, p) => sum + p.amount, 0);
  const pendingAmount = filteredPurchases.filter(p => p.status === 'PENDING').reduce((sum, p) => sum + p.amount, 0);
  const receivedAmount = filteredPurchases.filter(p => p.status === 'RECEIVED').reduce((sum, p) => sum + p.amount, 0);

  // Grouped purchase sum by supplier
  const supplierPurchaseSum = purchases.reduce((acc, p) => {
    acc[p.supplier] = (acc[p.supplier] || 0) + p.amount;
    return acc;
  }, {} as Record<string, number>);

  const chartData = Object.entries(supplierPurchaseSum).map(([name, value]) => ({
    name,
    amount: value
  }));

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl flex flex-col p-6 gap-6 shadow-2xl overflow-hidden h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <ShoppingBag className="text-indigo-400 w-5 h-5" /> Supplier Procurement Register
          </h3>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2">
            <span className="text-[10px] text-slate-500 font-extrabold uppercase">Supplier:</span>
            <select 
              value={supplierFilter}
              onChange={e => setSupplierFilter(e.target.value)}
              className="bg-black border border-white/10 rounded-md px-2.5 py-1 text-xs font-semibold text-white outline-none cursor-pointer"
            >
              <option value="All">All Registered Vendors</option>
              {suppliers.map(sup => (
                <option key={sup.id || sup.name} value={sup.name}>{sup.name}</option>
              ))}
            </select>
          </div>

          <button 
            type="button"
            onClick={() => setShowAddPurchaseModal(true)}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all shadow-md shadow-indigo-900/40"
          >
            <Plus className="w-3.5 h-3.5" /> Log Invoice
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Total Procured Volume</span>
          <span className="text-lg font-black text-slate-100 font-mono block mt-1">{formatCurrency(totalProcured)}</span>
          <span className="text-[10px] text-slate-500 mt-1 block">Inward registers parsed: {filteredPurchases.length}</span>
        </div>
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Settled Transactions</span>
          <span className="text-lg font-black text-emerald-400 font-mono block mt-1">{formatCurrency(receivedAmount)}</span>
          <span className="text-[10px] text-slate-500 mt-1 block">Fulfillment verified on GRN receipts</span>
        </div>
        <div className="bg-black/30 border border-white/10 p-4 rounded-xl">
          <span className="text-[10px] text-slate-500 font-extrabold uppercase tracking-widest block">Pending Supplier Credits</span>
          <span className="text-lg font-black text-rose-400 font-mono block mt-1">{formatCurrency(pendingAmount)}</span>
          <span className="text-[10px] text-rose-500/80 mt-1 block font-bold">Subject to supplier payment conditions</span>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 flex-1 min-h-0">
        <div className="bg-black/30 border border-white/15 rounded-xl flex flex-col overflow-hidden lg:col-span-2">
          <div className="px-4 py-2.5 bg-white/5 border-b border-white/10">
            <span className="text-xs font-bold text-slate-300">Procurement Ledgers List</span>
          </div>

          <div className="flex-1 overflow-y-auto">
            {filteredPurchases.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-500 text-xs gap-1.5 p-6">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                No matching supplier invoices logged.
              </div>
            ) : (
              <table className="w-full text-left text-xs text-slate-200">
                <thead className="bg-white/5 border-b border-white/10 sticky top-0 uppercase tracking-wider text-[10px] text-slate-400">
                  <tr>
                    <th className="p-3">Invoice No</th>
                    <th className="p-3">Vendor / Partner</th>
                    <th className="p-3 text-right">Inward Date</th>
                    <th className="p-3 text-right">Fulfillment Value</th>
                    <th className="p-3 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {filteredPurchases.map((purchase, idx) => (
                    <tr key={idx} className="hover:bg-white/5 transition-colors">
                      <td className="p-3 font-mono font-bold text-indigo-400">{purchase.invoice_no}</td>
                      <td className="p-3 font-semibold text-slate-100">{purchase.supplier}</td>
                      <td className="p-3 text-right font-mono text-slate-400">{purchase.date}</td>
                      <td className="p-3 text-right font-mono font-bold">₹{purchase.amount.toLocaleString()}</td>
                      <td className="p-3 text-center">
                        <span className={cn(
                          "px-1.5 py-0.5 rounded text-[8px] font-extrabold",
                          purchase.status === 'RECEIVED' ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/25' : 'bg-rose-500/15 text-rose-400 border border-rose-500/25'
                        )}>
                          {purchase.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>

        <div className="bg-black/30 border border-white/15 rounded-xl p-5 flex flex-col">
          <h4 className="text-xs font-extrabold text-slate-400 uppercase tracking-widest mb-4">Procurement Distribution</h4>

          <div className="flex-1 w-full min-h-[180px]">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-slate-500">No chart data</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData} margin={{ top: 0, right: 0, left: -25, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#222" vertical={false} />
                  <XAxis dataKey="name" tick={{ fill: '#64748b', fontSize: 9 }} />
                  <YAxis tick={{ fill: '#64748b', fontSize: 9 }} tickFormatter={(v) => `₹${v/1000}k`} />
                  <Tooltip contentStyle={{ backgroundColor: '#090d16', border: '1px solid rgba(255,255,255,0.15)', fontSize: '10px', color: '#fff' }} />
                  <Bar dataKey="amount" fill="#6366f1" barSize={30} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {showAddPurchaseModal && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleCreatePurchase} className="bg-slate-900 border border-white/10 rounded-2xl max-w-sm w-full p-6 flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <PlusCircle className="text-indigo-400 w-5 h-5" /> Integrate Supplier Invoice
            </h4>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Supplier Invoice Number *</label>
                <input 
                  type="text" 
                  required
                  placeholder="e.g. MS-9908"
                  value={newPurchase.invoice_no}
                  onChange={e => setNewPurchase({...newPurchase, invoice_no: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white uppercase font-mono outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Select Supplier Vendor *</label>
                <select 
                  value={newPurchase.supplier}
                  onChange={e => setNewPurchase({...newPurchase, supplier: e.target.value})}
                  className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white outline-none focus:border-indigo-500"
                >
                  {suppliers.map(sup => (
                    <option key={sup.name} value={sup.name}>{sup.name}</option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Invoice Amount (₹) *</label>
                  <input 
                    type="number" 
                    required
                    value={newPurchase.amount}
                    onChange={e => setNewPurchase({...newPurchase, amount: Number(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white font-mono outline-none focus:border-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Status</label>
                  <select 
                    value={newPurchase.status}
                    onChange={e => setNewPurchase({...newPurchase, status: e.target.value})}
                    className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white outline-none focus:border-indigo-500"
                  >
                    <option value="RECEIVED">RECEIVED (Assets in Hand)</option>
                    <option value="PENDING">PENDING (Credited to Outstanding)</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setShowAddPurchaseModal(false)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-xs uppercase"
              >
                Integrate Ledger
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// 3. STOCK & INVENTORY STATS & WORKFLOWS
export function StockAndInventory({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [securityFilter, setSecurityFilter] = useState('All');
  const [search, setSearch] = useState('');
  const [reorderItem, setReorderItem] = useState<any | null>(null);
  const [reorderQty, setReorderQty] = useState(500);

  const loadData = () => {
    setItems(getStoreData(KEYS.ITEMS) || []);
    setBatches(getStoreData(KEYS.BATCHES) || []);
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

  const handleApplyReorder = (e: React.FormEvent) => {
    e.preventDefault();
    if (!reorderItem) return;

    // Simulate ordering: creates a pending Purchase invoice
    const orderCost = Math.round(Number(reorderQty) * 12); // custom cost multiplier

    const purchaseRecord = {
      invoice_no: 'PO-' + (Math.floor(Math.random() * 90000) + 10000),
      supplier: reorderItem.preferredSupplier || 'Medico Suppliers',
      date: new Date().toISOString().split('T')[0],
      amount: orderCost,
      status: 'PENDING'
    };

    const existingPurchases = getStoreData(KEYS.PURCHASES) || [];
    updateStoreData(KEYS.PURCHASES, [purchaseRecord, ...existingPurchases]);

    // Also simulate creating an active replenishment batch in BATCHES record which is initially small/scheduled
    const currentBatches = getStoreData(KEYS.BATCHES) || [];
    const replenishmentBatch = {
      id: 'BCH-' + (Math.floor(Math.random() * 9000) + 1000),
      item_code: reorderItem.code,
      batch_no: 'BTR-' + (Math.floor(Math.random() * 900) + 100),
      exp_date: '2027-12-31',
      qty: Number(reorderQty),
      mrp: 35,
      supplier: reorderItem.preferredSupplier || 'Medico Suppliers'
    };
    updateStoreData(KEYS.BATCHES, [replenishmentBatch, ...currentBatches]);

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setReorderItem(null);
    triggerToast(`Replenishment order triggered! Generated PO and batch queue for ${reorderQty} units of ${reorderItem.name}.`);
  };

  // Compile item combined quantities
  const itemStockMap = batches.reduce((acc, b) => {
    acc[b.item_code] = (acc[b.item_code] || 0) + Number(b.qty);
    return acc;
  }, {} as Record<string, number>);

  const itemsJoined = items.map(itm => {
    const qty = itemStockMap[itm.code] || 0;
    const isUnderstocked = qty <= (itm.minLevel || 200);
    const status = qty === 0 ? 'OUT_OF_STOCK' : isUnderstocked ? 'LOW_STOCK' : 'IN_STOCK';
    
    // Choose sensible mock supplier
    let preferredSupplier = 'Medico Suppliers';
    if (itm.manufacturer === 'Cipla' || itm.manufacturer === 'Sun Pharma') {
      preferredSupplier = 'Pharma Distributors';
    } else if (itm.manufacturer === 'Lupin' || itm.manufacturer === 'Mankind') {
      preferredSupplier = 'Sun Pharma Direct';
    }

    return {
      ...itm,
      qty,
      status,
      preferredSupplier
    };
  });

  const categories = ['All', ...new Set(items.map(i => i.category))];

  const filteredItems = itemsJoined.filter(itm => {
    const matchesCategory = categoryFilter === 'All' ? true : itm.category === categoryFilter;
    const matchesSecurity = securityFilter === 'All' ? true : 
                            securityFilter === 'Low Stock' ? (itm.status === 'LOW_STOCK' || itm.status === 'OUT_OF_STOCK') :
                            itm.status === 'IN_STOCK';
    const matchesSearch = itm.name.toLowerCase().includes(search.toLowerCase()) || 
                          itm.code.toLowerCase().includes(search.toLowerCase()) ||
                          itm.salt.toLowerCase().includes(search.toLowerCase());
    return matchesCategory && matchesSecurity && matchesSearch;
  });

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl flex flex-col p-6 gap-6 shadow-2xl overflow-hidden h-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <Layers className="text-teal-400 w-5 h-5" /> Stock & Safety Level Register
          </h3>
        </div>

        <div className="flex gap-2.5 flex-wrap items-center">
          <div className="relative w-48">
            <Search className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-2.5" />
            <input 
              type="text" 
              placeholder="Filter by drug/code..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-black border border-white/10 rounded py-1.5 pl-8 pr-2.5 text-xs text-white outline-none focus:border-teal-500"
            />
          </div>

          <select 
            value={categoryFilter}
            onChange={e => setCategoryFilter(e.target.value)}
            className="bg-black border border-white/10 rounded px-2 py-1.5 text-xs text-slate-300 outline-none"
          >
            {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
          </select>

          <select 
            value={securityFilter}
            onChange={e => setSecurityFilter(e.target.value)}
            className="bg-black border border-white/10 rounded px-2 py-1.5 text-xs text-slate-300 outline-none"
          >
            <option value="All">All Stock Levels</option>
            <option value="Low Stock">Alert & Out of Stock</option>
            <option value="Safe">Sufficient Levels</option>
          </select>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left text-xs text-slate-200">
          <thead className="bg-white/5 border-b border-white/10 sticky top-0 uppercase tracking-wider text-[10px] text-slate-400">
            <tr>
              <th className="p-3">Drug Name / Code</th>
              <th className="p-3">Chemical Salt Formula</th>
              <th className="p-3">Therapeutic Category</th>
              <th className="p-3 text-right">Min Level</th>
              <th className="p-3 text-right">In Hand Qty</th>
              <th className="p-3 text-center">Status</th>
              <th className="p-3 text-center w-36">Replenish Order</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {filteredItems.map((itm, idx) => (
              <tr key={idx} className="hover:bg-white/5 transition-colors">
                <td className="p-3">
                  <div className="font-bold text-slate-100">{itm.name}</div>
                  <div className="text-[10px] text-teal-400 font-mono mt-0.5">{itm.code} | {itm.manufacturer}</div>
                </td>
                <td className="p-3 text-slate-300 italic font-mono">{itm.salt}</td>
                <td className="p-3">
                  <span className="px-2 py-0.5 rounded bg-white/5 text-[10px] text-slate-400 font-medium">
                    {itm.category}
                  </span>
                </td>
                <td className="p-3 text-right font-mono text-slate-400">{itm.minLevel || 200}</td>
                <td className="p-3 text-right font-mono font-bold text-slate-100">{itm.qty} units</td>
                <td className="p-3 text-center">
                  <span className={cn(
                    "px-2 py-0.5 rounded text-[8px] font-black tracking-wide uppercase",
                    itm.status === 'IN_STOCK' ? 'bg-emerald-500/10 text-emerald-400' : 
                    itm.status === 'LOW_STOCK' ? 'bg-amber-500/10 text-amber-400' : 
                    'bg-rose-500/10 text-rose-400 animate-pulse'
                  )}>
                    {itm.status.replace(/_/g, ' ')}
                  </span>
                </td>
                <td className="p-3 text-center">
                  <button 
                    type="button"
                    onClick={() => {
                      setReorderItem(itm);
                      setReorderQty((itm.minLevel || 200) * 2);
                    }}
                    className={cn(
                      "px-2.5 py-1 rounded text-[9px] font-bold uppercase transition-all",
                      itm.status !== 'IN_STOCK' 
                        ? 'bg-rose-500 hover:bg-rose-600 text-white shadow shadow-rose-950/40' 
                        : 'bg-white/5 hover:bg-white/10 text-slate-300'
                    )}
                  >
                    Procure / Order
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {reorderItem && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleApplyReorder} className="bg-slate-900 border border-white/10 rounded-2xl max-w-sm w-full p-6 flex flex-col gap-4">
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              <ShoppingBag className="text-teal-400 w-5 h-5" /> Trigger Replenishment Contract
            </h4>

            <p className="text-xs text-slate-400 leading-relaxed">
              Auto-negotiate procurement with {reorderItem.preferredSupplier} for drug <strong>{reorderItem.name}</strong>. Creates a pending ledger balance.
            </p>

            <div className="space-y-3">
              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Target Supplier</label>
                <input 
                  type="text" 
                  disabled
                  value={reorderItem.preferredSupplier}
                  className="w-full bg-black/40 border border-white/10 rounded py-1.5 px-2.5 text-xs text-slate-400 font-mono cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Order Quantity (Units) *</label>
                <input 
                  type="number" 
                  required
                  value={reorderQty}
                  onChange={e => setReorderQty(Math.max(10, Number(e.target.value)))}
                  className="w-full bg-black border border-white/10 rounded py-1.5 px-2.5 text-xs text-white font-mono outline-none"
                />
              </div>

              <div className="flex justify-between text-[11px] text-slate-400 mt-2 bg-black/30 p-2.5 rounded border border-white/5">
                <span>Estimated Landing Unit Cost:</span>
                <span className="font-mono text-emerald-400 font-bold">₹12.00 / unit</span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-3 border-t border-white/5">
              <button 
                type="button" 
                onClick={() => setReorderItem(null)}
                className="px-3 py-1.5 text-xs text-slate-400 hover:text-white transition-colors"
              >
                Cancel
              </button>
              <button 
                type="submit" 
                className="px-4 py-1.5 bg-teal-600 hover:bg-teal-500 text-white rounded font-bold text-xs uppercase"
              >
                Approve PO
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// 4. EXPIRY ALERTS & DECOMMISSIONING WORKFLOWS
export function ExpiryAlerts({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [batches, setBatches] = useState<any[]>([]);
  const [items, setItems] = useState<any[]>([]);
  const [filterBucket, setFilterBucket] = useState<'All' | 'Expired' | 'Near Expiry' | 'Safe'>('All');

  const loadData = () => {
    setBatches(getStoreData(KEYS.BATCHES) || []);
    setItems(getStoreData(KEYS.ITEMS) || []);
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

  const today = new Date('2026-06-17');

  const analysedBatches = batches.map(b => {
    const item = items.find(i => i.code === b.item_code || i.item_code === b.item_code) || { name: b.drug_name || 'Pharmaceutical Formulation', salt: 'N/A' };
    const expDateStr = b.expiry_date || b.exp_date || '2026-12-31';
    const exp = new Date(expDateStr);
    
    // Status metrics
    let type: 'Expired' | 'Near Expiry' | 'Safe' = 'Safe';
    if (exp <= today) {
      type = 'Expired';
    } else {
      const diffTime = Math.abs(exp.getTime() - today.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      if (diffDays <= 90) {
        type = 'Near Expiry';
      }
    }

    return {
      ...b,
      itemName: item.item_name || item.name || 'Pharmaceutical Formulation',
      salt: item.salt || 'API Active',
      exp_date: expDateStr,
      type
    };
  });

  const handleWriteOff = (batchId: string, itemName: string) => {
    const updated = batches.map(b => {
      if (b.id === batchId) {
        return { ...b, qty: 0 }; // write-off quantities to zero
      }
      return b;
    });

    updateStoreData(KEYS.BATCHES, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    triggerToast(`Batch write-off recorded. ${itemName} quantities written down to 0 units.`);
  };

  const handleClearanceDiscount = (batchId: string, itemName: string) => {
    // Reduce MRP by 40% for quick clearance
    const updated = batches.map(b => {
      if (b.id === batchId) {
        return { ...b, mrp: Math.round(Number(b.mrp) * 0.6) };
      }
      return b;
    });

    updateStoreData(KEYS.BATCHES, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    triggerToast(`Clearance campaign activated! 40% discount applied to ${itemName} batch.`);
  };

  const filteredBatches = analysedBatches.filter(b => {
    if (filterBucket === 'All') return true;
    return b.type === filterBucket;
  });

  const expiredCount = analysedBatches.filter(b => b.type === 'Expired' && b.qty > 0).length;
  const nearExpiryCount = analysedBatches.filter(b => b.type === 'Near Expiry' && b.qty > 0).length;

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl flex flex-col p-6 gap-6 shadow-2xl overflow-hidden h-full">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <AlertTriangle className="text-rose-400 w-5 h-5 animate-bounce" /> Expiry statutory compliance alerts
          </h3>
        </div>

        <div className="flex bg-black/60 border border-white/10 rounded-lg p-1 text-xs font-bold gap-1">
          {(['All', 'Expired', 'Near Expiry', 'Safe'] as const).map(bucket => (
            <button
              key={bucket}
              onClick={() => setFilterBucket(bucket)}
              className={cn(
                "px-3 py-1.5 rounded transition-colors whitespace-nowrap",
                filterBucket === bucket ? "bg-rose-600 text-white shadow shadow-rose-950" : "text-slate-400 hover:text-white"
              )}
            >
              {bucket}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-rose-950/20 border border-rose-500/20 p-4 rounded-xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-400 font-black font-sans shrink-0">
            {expiredCount}
          </div>
          <div>
            <span className="text-xs font-bold text-slate-300">Expired Batches Requiring Action</span>
            <p className="text-[10px] text-slate-500 mt-0.5">Drugs must be written off and quarantined immediately under Section 19 regulations.</p>
          </div>
        </div>

        <div className="bg-amber-950/20 border border-amber-500/20 p-4 rounded-xl flex items-center gap-4">
          <div className="w-10 h-10 rounded-full bg-amber-500/10 flex items-center justify-center text-amber-400 font-bold shrink-0">
            {nearExpiryCount}
          </div>
          <div>
            <span className="text-xs font-bold text-slate-300">Near Expiry Alerts (&lt; 90 Days)</span>
            <p className="text-[10px] text-slate-500 mt-0.5">Eligible for return-to-company credit notes or promotional discount clearance pools.</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        {filteredBatches.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-slate-500 gap-1.5 p-6">
            <CheckCircle className="w-5 h-5 text-emerald-400" />
            No drug batches matching this threshold.
          </div>
        ) : (
          <table className="w-full text-left text-xs text-slate-200">
            <thead className="bg-white/5 border-b border-white/10 sticky top-0 uppercase tracking-wider text-[10px] text-slate-400">
              <tr>
                <th className="p-3">Drug / Batch No</th>
                <th className="p-3">Supplier Source</th>
                <th className="p-3 text-right">Expiry Date</th>
                <th className="p-3 text-right">In Hand Qty</th>
                <th className="p-3 text-center">MRP (₹)</th>
                <th className="p-3 text-center">Alert Status</th>
                <th className="p-3 text-center w-56">Actions & Trace</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5">
              {filteredBatches.map((batch, idx) => (
                <tr 
                  key={idx} 
                  onClick={() => openBatchTraceability(batch.batch_no || batch.id)}
                  className="hover:bg-teal-500/5 transition-colors cursor-pointer group"
                  title="Click to track down to batch formulation and vendor details"
                >
                  <td className="p-3">
                    <div className="font-bold text-slate-100 group-hover:text-cyan-300 transition-colors">{batch.itemName}</div>
                    <div className="text-[10px] text-teal-400 font-mono mt-0.5">Batch: {batch.batch_no} | ID: {batch.id}</div>
                  </td>
                  <td className="p-3 text-slate-300 font-semibold">{batch.supplier}</td>
                  <td className="p-3 text-right font-mono font-medium">{batch.exp_date}</td>
                  <td className="p-3 text-right font-mono font-bold text-slate-300">{batch.qty} units</td>
                  <td className="p-3 text-center font-mono">₹{batch.mrp}</td>
                  <td className="p-3 text-center">
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[8px] font-black tracking-wide uppercase",
                      batch.type === 'Expired' ? 'bg-rose-500/20 text-rose-400 border border-rose-500/10' : 
                      batch.type === 'Near Expiry' ? 'bg-amber-500/20 text-amber-400 border border-amber-500/10' : 
                      'bg-emerald-500/10 text-emerald-400'
                    )}>
                      {batch.type}
                    </span>
                  </td>
                  <td className="p-3 text-center" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-center gap-1.5 flex-wrap">
                      <button
                        type="button"
                        onClick={() => openBatchTraceability(batch.batch_no || batch.id)}
                        className="px-2 py-1 bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-black rounded text-[9px] font-bold uppercase transition-all border border-cyan-500/20 flex items-center gap-1 shadow-sm"
                        title="Track down to batch and vendor details"
                      >
                        <PackageSearch className="w-3 h-3" /> Track
                      </button>

                      {batch.qty === 0 ? (
                        <span className="text-[10px] text-slate-600 italic">Decommissioned</span>
                      ) : batch.type === 'Expired' ? (
                        <button 
                          type="button"
                          onClick={() => handleWriteOff(batch.id, batch.itemName)}
                          className="px-2.5 py-1 bg-rose-600 hover:bg-rose-500 text-white rounded text-[9px] font-bold uppercase transition-all"
                        >
                          Write-Off
                        </button>
                      ) : batch.type === 'Near Expiry' ? (
                        <button 
                          type="button"
                          onClick={() => handleClearanceDiscount(batch.id, batch.itemName)}
                          className="px-2.5 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-[9px] font-bold uppercase transition-all"
                        >
                          40% Clearance
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500 font-medium font-sans">Active Safe</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

// 5. GST RECON COMPONENT
export function GstRecon({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [reconFilter, setReconFilter] = useState<'All' | 'Mismatch' | 'Matched'>('All');
  const [purchases, setPurchases] = useState<any[]>([]);

  useEffect(() => {
    const raw = getStoreData(KEYS.PURCHASES) || [];
    const ghostInvoices = new Set(['AP-99212/26', 'ZY-2026-10', 'AMT-1110', 'SUN-8842', 'GLX-4011', 'MIS-7721', 'APX-1099', 'AP-99212', 'INV-2026-081']);
    const clean = raw.filter((p: any) => !ghostInvoices.has(p.invoice_no));
    setPurchases(clean);
  }, []);

  const reconData = purchases.map((p: any) => {
    const amount = Number(p.amount || 0);
    return {
      supplier: p.supplier || 'Supplier',
      gstin: p.gstin || '27AAAAA0000A1Z0',
      portalAmount: amount,
      bookAmount: amount,
      match: 'Matched',
      action: ''
    };
  });

  const handleNudge = (supplier: string) => {
    triggerToast(`Emailed GSTR-2B compliance notice to tax manager of ${supplier}.`);
  };

  const filtered = reconData.filter(d => {
    if (reconFilter === 'Matched') return d.match === 'Matched';
    if (reconFilter === 'Mismatch') return d.match !== 'Matched';
    return true;
  });

  return (
    <div className="bg-slate-900 border border-white/10 rounded-2xl flex flex-col p-6 gap-6 shadow-2xl overflow-hidden h-full">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-white/5 pb-4">
        <div>
          <h3 className="text-lg font-bold text-white flex items-center gap-2 font-mono">
            <FileCheck className="text-indigo-400 w-5 h-5 animate-pulse" /> GSTR-2B Inward Matching reconciliations
          </h3>
        </div>

        <div className="flex bg-black/60 border border-white/10 rounded-lg p-1 text-xs shrink-0 font-bold">
           {(['All', 'Mismatch', 'Matched'] as const).map(f => (
             <button
               key={f}
               onClick={() => setReconFilter(f)}
               className={cn("px-3.5 py-1.5 rounded transition-colors", reconFilter === f ? "bg-indigo-600 text-white shadow shadow-indigo-950" : "text-slate-400 hover:text-white")}
             >
               {f}
             </button>
           ))}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
         <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase tracking-widest sticky top-0">
                <th className="p-3">Supplier Name & registered GSTIN</th>
                <th className="p-3 text-right">E-Portal GSTR-2B Tax Credit</th>
                <th className="p-3 text-right">Accounting Books Tax debit</th>
                <th className="p-3 text-center">Mismatch Delta</th>
                <th className="p-3 text-center w-40">Remedy Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item, idx) => {
                const variance = Math.abs(item.portalAmount - item.bookAmount);
                return (
                  <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-3">
                      <div className="font-semibold text-slate-200">{item.supplier}</div>
                      <div className="text-[10px] text-slate-500 font-mono mt-0.5">{item.gstin}</div>
                    </td>
                    <td className="p-3 text-right font-mono">₹{item.portalAmount.toLocaleString()}</td>
                    <td className="p-3 text-right font-mono">₹{item.bookAmount.toLocaleString()}</td>
                    <td className="p-3 text-center">
                      <div className="flex flex-col items-center gap-1">
                         <span className={cn(
                           "px-2.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider",
                           item.match === 'Matched' ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                         )}>
                           {item.match}
                         </span>
                         {variance > 0 && (
                           <span className="text-[10px] text-rose-400/80 font-mono font-bold">Diff: ₹{variance.toLocaleString()}</span>
                         )}
                      </div>
                    </td>
                    <td className="p-3 text-center">
                      {item.action ? (
                        <button 
                          type="button"
                          onClick={() => handleNudge(item.supplier)}
                          className="px-2.5 py-1.5 bg-rose-500/10 hover:bg-rose-500 hover:text-white border border-rose-500/20 text-rose-400 rounded text-[10px] font-bold uppercase transition-all flex items-center gap-1 mx-auto"
                        >
                           <Mail className="w-3 h-3" /> {item.action}
                        </button>
                      ) : (
                        <span className="text-[10px] text-slate-500 flex items-center justify-center gap-1 font-semibold">
                          <CheckCircle className="w-3.5 h-3.5 text-emerald-500" /> Compliant
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
         </table>
      </div>
    </div>
  );
}
