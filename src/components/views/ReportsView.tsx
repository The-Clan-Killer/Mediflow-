import React, { useState, useEffect } from 'react';
import { calculateFinancialData, FinancialStatements, isDateInPeriodRange } from '../../lib/financialEngine';
import { getStoreData, KEYS, getActivePeriod } from '../../lib/dataStore';
import { parseDateToIso } from '../../lib/gstPeriodUtils';
import { ArrowRight, Download, FileText, Search, Printer, TrendingUp, PieChart, Activity, Landmark, CheckCircle, ChevronDown, ChevronRight, Calendar } from 'lucide-react';
import { cn } from '../../lib/utils';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, AreaChart, Area } from 'recharts';
import { 
  DailySalesReport, 
  PurchaseReport, 
  StockAndInventory, 
  ExpiryAlerts, 
  GstRecon 
} from './OperationalReports';

function formatCurrency(amount: number | null) {
  if (amount === null) return '-';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
}

function AccountTable({ title, leftTitle, rightTitle, leftData, rightData, total }: any) {
  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col">
      <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
        <h3 className="text-lg font-bold text-white tracking-tight">{title}</h3>
        <div className="flex gap-2">
           <button className="p-1.5 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-slate-300 transition-colors"><Printer className="w-4 h-4" /></button>
           <button className="p-1.5 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-slate-300 transition-colors"><Download className="w-4 h-4" /></button>
        </div>
      </div>
      
      <div className="flex-1 grid grid-cols-2 divide-x divide-white/10 p-0 text-sm">
        {/* Debit Side */}
        <div className="flex flex-col">
          <div className="grid grid-cols-4 bg-teal-900/20 text-teal-400 font-semibold uppercase tracking-wider text-[10px] py-2 px-4 border-b border-white/10">
            <span className="col-span-3">{leftTitle}</span>
            <span className="text-right">Amount</span>
          </div>
          <div className="flex-1 p-4 space-y-2">
            {leftData.map((item: any, idx: number) => (
              <div 
                key={idx} 
                className={cn(
                  "grid grid-cols-4 items-center group cursor-pointer rounded px-2 mb-1",
                  item.isHighlight ? "font-bold text-teal-400 py-2 border-t border-white/10 mt-2 bg-teal-500/5" : "text-slate-300",
                  item.isSubtotal ? "font-semibold text-white border-t border-white/5 pt-1 mt-1" : "",
                  item.indent ? "pl-4 text-slate-400" : ""
                )}
              >
                <div className="col-span-3 flex items-center gap-2">
                  <span className="group-hover:text-teal-300 transition-colors">{item.name}</span>
                  {!item.isHighlight && !item.isSubtotal && (
                     <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-teal-500 transition-opacity" />
                  )}
                </div>
                <span className="text-right font-mono">{formatCurrency(item.amount)}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 bg-white/5 font-bold text-white py-3 px-6 border-t border-white/10">
            <span className="col-span-3 uppercase tracking-wider text-xs">Total</span>
            <span className="text-right font-mono">{formatCurrency(total)}</span>
          </div>
        </div>

        {/* Credit Side */}
        <div className="flex flex-col">
          <div className="grid grid-cols-4 bg-teal-900/20 text-teal-400 font-semibold uppercase tracking-wider text-[10px] py-2 px-4 border-b border-white/10">
            <span className="col-span-3">{rightTitle}</span>
            <span className="text-right">Amount</span>
          </div>
          <div className="flex-1 p-4 space-y-2">
            {rightData.map((item: any, idx: number) => (
              <div 
                key={idx} 
                className={cn(
                  "grid grid-cols-4 items-center group cursor-pointer rounded px-2 mb-1",
                  item.isHighlight ? "font-bold text-teal-400 py-2 border-t border-white/10 mt-2 bg-teal-500/5" : "text-slate-300",
                  item.isSubtotal ? "font-semibold text-white border-t border-white/5 pt-1 mt-1" : "",
                  item.indent ? "pl-4 text-slate-400" : ""
                )}
              >
                <div className="col-span-3 flex items-center gap-2">
                  <span className="group-hover:text-teal-300 transition-colors">{item.name}</span>
                  {!item.isHighlight && !item.isSubtotal && (
                     <ArrowRight className="w-3 h-3 opacity-0 group-hover:opacity-100 text-teal-500 transition-opacity" />
                  )}
                </div>
                <span className="text-right font-mono">{formatCurrency(item.amount)}</span>
              </div>
            ))}
          </div>
          <div className="grid grid-cols-4 bg-white/5 font-bold text-white py-3 px-6 border-t border-white/10">
            <span className="col-span-3 uppercase tracking-wider text-xs">Total</span>
            <span className="text-right font-mono">{formatCurrency(total)}</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function TrialBalance({ data }: { data: FinancialStatements }) {
  const totalDr = data.trialBalance.reduce((acc, curr) => acc + (curr.debit || 0), 0);
  const totalCr = data.trialBalance.reduce((acc, curr) => acc + (curr.credit || 0), 0);

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col h-full">
      <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
        <h3 className="text-lg font-bold text-white tracking-tight">Trial Balance</h3>
        <div className="flex gap-2">
           <button className="p-1.5 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-slate-300 transition-colors"><Printer className="w-4 h-4" /></button>
           <button className="p-1.5 bg-white/5 border border-white/10 rounded hover:bg-white/10 text-slate-300 transition-colors"><Download className="w-4 h-4" /></button>
        </div>
      </div>
      <div className="flex-1 overflow-y-auto">
        <table className="w-full text-left text-sm whitespace-nowrap">
          <thead className="bg-teal-900/20 text-teal-400 border-b border-white/10 font-semibold text-[10px] uppercase tracking-wider sticky top-0 z-10 backdrop-blur-md">
            <tr>
              <th className="px-6 py-3">Ledger Name</th>
              <th className="px-6 py-3 text-right">Debit (₹)</th>
              <th className="px-6 py-3 text-right">Credit (₹)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5 text-slate-200">
            {data.trialBalance.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-6 py-8 text-center text-slate-400">
                  No vouchers or ledger records found. Import data to view live Trial Balance.
                </td>
              </tr>
            ) : (
              data.trialBalance.map((row, idx) => (
                <tr key={idx} className="hover:bg-white/5 transition-colors cursor-pointer">
                  <td className="px-6 py-2.5 font-medium">{row.ledger}</td>
                  <td className="px-6 py-2.5 text-right font-mono">{formatCurrency(row.debit)}</td>
                  <td className="px-6 py-2.5 text-right font-mono">{formatCurrency(row.credit)}</td>
                </tr>
              ))
            )}
          </tbody>
          <tfoot className="sticky bottom-0 bg-white/5 border-t border-white/10 font-bold text-white backdrop-blur-md">
             <tr>
               <td className="px-6 py-4 uppercase tracking-wider text-xs">Grand Total</td>
               <td className="px-6 py-4 text-right font-mono text-teal-400">{formatCurrency(totalDr)}</td>
               <td className="px-6 py-4 text-right font-mono text-teal-400">{formatCurrency(totalCr)}</td>
             </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

function FinancialDashboard({ data }: { data: FinancialStatements }) {
  const [viewByName, setViewByName] = useState('Consolidated Group');

  const activePeriod = getActivePeriod();
  const rawSales = getStoreData(KEYS.SALES) || [];
  const periodSales = rawSales.filter((s: any) => isDateInPeriodRange(s.date || s.bill_date || s.created_at, activePeriod.fromDate, activePeriod.toDate));

  const grossProfit = data.tradingAccount.grossProfit;
  const revenue = data.tradingAccount.credit.reduce((a, b) => a + b.amount, 0);
  const netProfit = data.profitAndLoss.netProfit;
  
  const currentAssets = data.balanceSheet.assets.filter(a => a.isCurrent).reduce((a, b) => a + b.amount, 0);
  const currentLiabilities = data.balanceSheet.liabilities.filter(l => l.isCurrent).reduce((a, b) => a + b.amount, 0);
  const workingCapital = currentAssets - currentLiabilities;

  const stats = [
    { label: 'Gross Profit', value: formatCurrency(grossProfit), sub: 'From trading activities' },
    { label: 'Total Revenue', value: formatCurrency(revenue), sub: 'For current period' },
    { label: 'Net Profit', value: formatCurrency(netProfit), sub: 'Post expenses & tax' },
    { label: 'Working Capital', value: formatCurrency(workingCapital), sub: 'Current Assets - Liabilities' },
  ];

  const monthNames = ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'];
  const trendData = monthNames.map((mName, idx) => {
    const monthNum = idx < 9 ? idx + 4 : idx - 8;
    const mStr = String(monthNum).padStart(2, '0');

    const mSales = periodSales.filter((s: any) => {
      const iso = parseDateToIso(s.date || s.bill_date || s.created_at);
      return iso && iso.split('-')[1] === mStr;
    });

    const mRev = mSales.reduce((acc: number, s: any) => acc + Number(s.net_amount || s.amount || 0), 0);
    const mProf = mSales.reduce((acc: number, s: any) => acc + Number(s.profit || (s.net_amount || s.amount || 0) * 0.25), 0);

    return {
      month: mName,
      revenue: mRev,
      profit: mProf
    };
  });

  const indirectExps = data.profitAndLoss.debit.filter(d => !d.isHighlight);
  const totalExp = indirectExps.reduce((a, b) => a + b.amount, 0);

  return (
    <div className="flex flex-col gap-6 h-full">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Activity className="w-5 h-5 text-teal-400" /> Financial Overview
          </h2>
        </div>
        <select 
          value={viewByName} 
          onChange={(e) => setViewByName(e.target.value)}
          className="bg-black border border-white/10 rounded-md px-3 py-1.5 text-sm font-semibold text-white focus:border-indigo-500 hover:border-white/20 transition-colors outline-none cursor-pointer"
        >
            <option>Consolidated Group</option>
            <option>ABC Traders Pvt Ltd</option>
            <option>Maharashtra Branch</option>
            <option>Pune Branch</option>
        </select>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((stat, i) => (
          <div key={i} className="bg-white/5 border border-white/10 p-4 rounded-xl hover:bg-white/10 transition-colors">
            <p className="text-xs text-slate-400">{stat.label}</p>
            <div className="flex items-baseline gap-2 mt-1">
              <p className="text-2xl font-bold text-white">{stat.value}</p>
            </div>
            <div className="mt-4 flex items-center justify-between text-xs text-slate-400">
              <span>{stat.sub}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 flex-1 min-h-0">
         <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col">
            <h3 className="text-sm font-semibold text-white mb-4">Revenue vs Profit Trend</h3>
            <div className="flex-1 w-full min-h-[250px]">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={trendData} margin={{ top: 5, right: 0, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                    </linearGradient>
                    <linearGradient id="colorProfit" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `₹${val/1000}k`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
                  />
                  <Area type="monotone" dataKey="revenue" stroke="#14b8a6" strokeWidth={2} fillOpacity={1} fill="url(#colorRevenue)" name="Revenue" />
                  <Area type="monotone" dataKey="profit" stroke="#3b82f6" strokeWidth={2} fillOpacity={1} fill="url(#colorProfit)" name="Net Profit" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
         </div>

         <div className="bg-white/5 border border-white/10 rounded-xl p-5 flex flex-col">
            <h3 className="text-sm font-semibold text-white mb-4">Expense Analysis</h3>
            <div className="flex-1 overflow-y-auto space-y-4">
               {indirectExps.length === 0 ? (
                 <p className="text-xs text-slate-400">No expense records found in current statements.</p>
               ) : (
                 indirectExps.map((item, idx) => {
                   const percent = totalExp > 0 ? (item.amount / totalExp) * 100 : 0;
                   return (
                     <div key={idx} className="flex flex-col gap-1.5">
                       <div className="flex justify-between text-xs">
                          <span className="text-slate-300 font-medium">{item.name}</span>
                          <div className="flex gap-3">
                             <span className="text-teal-400">{percent.toFixed(1)}%</span>
                             <span className="text-white font-mono">{formatCurrency(item.amount)}</span>
                          </div>
                       </div>
                       <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                         <div className="h-full bg-teal-500 rounded-full" style={{ width: `${percent}%` }} />
                       </div>
                     </div>
                   );
                 })
               )}
            </div>
         </div>
      </div>
    </div>
  );
}

export function ReportsView({ 
  moduleType,
  activeSubView, 
  setActiveSubView,
  setActiveView
 }: { 
  moduleType?: string;
  activeSubView: string; 
  setActiveSubView: (sub: string) => void;
  setActiveView?: (view: string) => void;
}) {
  const [toast, setToast] = useState<string | null>(null);
  const [activePeriod, setActivePeriodState] = useState(getActivePeriod());
  const [finData, setFinData] = useState<FinancialStatements>(() => calculateFinancialData());

  const refreshData = () => {
    const currentPeriod = getActivePeriod();
    setActivePeriodState(currentPeriod);
    setFinData(calculateFinancialData(currentPeriod));
  };

  useEffect(() => {
    refreshData();
    window.addEventListener('storage', refreshData);
    window.addEventListener('mediflow-store-update', refreshData);
    window.addEventListener('mediflow-data-update', refreshData);
    return () => {
      window.removeEventListener('storage', refreshData);
      window.removeEventListener('mediflow-store-update', refreshData);
      window.removeEventListener('mediflow-data-update', refreshData);
    };
  }, []);

  const handlePeriodChange = (selectedFy: string) => {
    let fromDate = '2026-04-01';
    let toDate = '2027-03-31';
    let displayFrom = '1-4-2026';
    let displayTo = '31-3-2027';

    if (selectedFy === '2025-26') {
      fromDate = '2025-04-01';
      toDate = '2026-03-31';
      displayFrom = '1-4-2025';
      displayTo = '31-3-2026';
    } else if (selectedFy === '2024-25') {
      fromDate = '2024-04-01';
      toDate = '2025-03-31';
      displayFrom = '1-4-2024';
      displayTo = '31-3-2025';
    } else if (selectedFy === 'ALL') {
      fromDate = '2000-01-01';
      toDate = '2099-12-31';
      displayFrom = '1-1-2000';
      displayTo = '31-12-2099';
    }

    const periodData = {
      financialYear: selectedFy,
      fromDate,
      toDate,
      displayFrom,
      displayTo,
      updatedAt: new Date().toISOString()
    };

    localStorage.setItem('ACTIVE_PERIOD', JSON.stringify(periodData));
    setActivePeriodState(periodData);
    setFinData(calculateFinancialData(periodData));

    // Broadcast change across system
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    window.dispatchEvent(new CustomEvent('mediflow-store-update'));

    triggerToast(`Financial Period updated to ${selectedFy} (${displayFrom} to ${displayTo})`);
  };

  const tabs = [
    { name: 'Overview', icon: Activity },
    { name: 'Trading Account', icon: TrendingUp },
    { name: 'Profit & Loss', icon: PieChart },
    { name: 'Balance Sheet', icon: FileText },
    { name: 'Trial Balance', icon: FileText }
  ];

  const operationalTabs = [
    'Daily Sales Report', 
    'Purchase Report', 
    'Stock & Inventory', 
    'Expiry Alerts', 
    'GST Recon'
  ];

  let activeTab = activeSubView;
  if (moduleType === 'Financial Dashboard' && !tabs.find(t => t.name === activeTab)) {
    activeTab = 'Overview';
  } else if (moduleType === 'Operational Report' && !operationalTabs.includes(activeTab)) {
    activeTab = 'Daily Sales Report';
  }

  useEffect(() => {
    if (activeSubView === 'GST Recon' && setActiveView) {
      setActiveView('GST Center');
      setActiveSubView('GST Reconciliation');
    }
  }, [activeSubView, setActiveView, setActiveSubView]);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const periodLabelText = activePeriod.financialYear === 'ALL' 
    ? 'All Time / Consolidated' 
    : `FY ${activePeriod.financialYear || '2026-27'} (${activePeriod.displayFrom || activePeriod.fromDate} to ${activePeriod.displayTo || activePeriod.toDate})`;

  return (
    <div className="flex flex-col h-full w-full max-w-7xl mx-auto p-4 gap-4 min-h-0 relative">
      {/* Toast Overlay */}
      {toast && (
        <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50 bg-teal-950/95 border border-teal-500/50 text-teal-300 font-bold px-5 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 text-xs backdrop-blur-md animate-in fade-in duration-200">
          <CheckCircle className="w-4 h-4 text-teal-400" />
          {toast}
        </div>
      )}

      {/* Horizontal Top Header & Minimal Navigation Bar */}
      <div className="bg-slate-900 border border-white/10 p-2.5 rounded-xl flex flex-col md:flex-row items-center justify-between gap-3 shadow-lg shrink-0">
        
        {/* Horizontal Navigation Pills */}
        <div className="flex items-center gap-3 w-full md:w-auto overflow-x-auto hide-scrollbar">
          <span className="text-xs font-bold uppercase tracking-wider text-teal-400 bg-teal-500/10 border border-teal-500/20 px-2.5 py-1 rounded-md shrink-0">
            {moduleType === 'Operational Report' ? 'Operational Reports' : 'Financial Statements'}
          </span>

          <div className="flex items-center gap-1 bg-black/40 border border-white/5 p-1 rounded-lg shrink-0">
            {moduleType !== 'Operational Report' && tabs.map(tab => (
              <button 
                key={tab.name}
                onClick={() => setActiveSubView(tab.name)}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap",
                  activeTab === tab.name 
                    ? "bg-teal-500 text-black shadow-md font-bold" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                <tab.icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.name}</span>
              </button>
            ))}

            {moduleType === 'Operational Report' && operationalTabs.map(report => (
              <button 
                key={report}
                onClick={() => {
                  if (report === 'GST Recon' && setActiveView) {
                    setActiveView('GST Center');
                    setActiveSubView('GST Reconciliation');
                  } else {
                    setActiveSubView(report);
                  }
                }}
                className={cn(
                  "flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all whitespace-nowrap",
                  activeTab === report 
                    ? "bg-teal-500 text-black shadow-md font-bold" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                )}
              >
                <FileText className="w-3.5 h-3.5 shrink-0" />
                <span>{report}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Right: Filters & Active Period Selector */}
        <div className="flex items-center gap-2 shrink-0 self-end md:self-auto">
          <div className="flex items-center gap-1.5 bg-black/50 border border-white/10 rounded-md px-2 py-1">
            <Search className="w-3 h-3 text-slate-400 shrink-0" />
            <select className="bg-transparent text-xs font-medium text-slate-200 outline-none cursor-pointer">
              <option className="bg-slate-900">Consolidated Group</option>
              <option className="bg-slate-900">Company (ABC Traders Pvt Ltd)</option>
              <option className="bg-slate-900">GST Registration (Maharashtra)</option>
              <option className="bg-slate-900">Branch (Pune)</option>
            </select>
          </div>
          
          <div className="flex items-center gap-1.5 bg-black/60 border border-teal-500/30 rounded-md px-2.5 py-1">
            <Calendar className="w-3.5 h-3.5 text-teal-400 shrink-0" />
            <select 
              value={activePeriod.financialYear || '2026-27'}
              onChange={(e) => handlePeriodChange(e.target.value)}
              className="bg-transparent text-xs font-bold text-teal-300 outline-none cursor-pointer"
            >
              <option value="2026-27" className="bg-slate-900 text-white">FY 2026-27 (1-Apr-2026 to 31-Mar-2027)</option>
              <option value="2025-26" className="bg-slate-900 text-white">FY 2025-26 (1-Apr-2025 to 31-Mar-2026)</option>
              <option value="2024-25" className="bg-slate-900 text-white">FY 2024-25 (1-Apr-2024 to 31-Mar-2025)</option>
              <option value="ALL" className="bg-slate-900 text-white">All Time / Consolidated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      <div className="flex-1 min-h-0 overflow-y-auto custom-scrollbar">
         {activeTab === 'Overview' && <FinancialDashboard data={finData} />}
         {activeTab === 'Trading Account' && 
            <AccountTable 
              title={`Trading Account for Period (${periodLabelText})`} 
              leftTitle="Particulars" rightTitle="Particulars" 
              leftData={finData.tradingAccount.debit} 
              rightData={finData.tradingAccount.credit} 
              total={finData.tradingAccount.total} 
            />
         }
         {activeTab === 'Profit & Loss' && 
            <AccountTable 
              title={`Profit & Loss A/c for Period (${periodLabelText})`} 
              leftTitle="Particulars" rightTitle="Particulars" 
              leftData={finData.profitAndLoss.debit} 
              rightData={finData.profitAndLoss.credit} 
              total={finData.profitAndLoss.total} 
            />
         }
         {activeTab === 'Balance Sheet' && 
            <AccountTable 
              title={`Balance Sheet as of (${activePeriod.displayTo || activePeriod.toDate})`} 
              leftTitle="Liabilities" rightTitle="Assets" 
              leftData={finData.balanceSheet.liabilities} 
              rightData={finData.balanceSheet.assets} 
              total={finData.balanceSheet.total} 
            />
         }
         {activeTab === 'Trial Balance' && <TrialBalance data={finData} />}

         {/* Live Operational Reports */}
         {activeTab === 'Daily Sales Report' && <DailySalesReport triggerToast={triggerToast} />}
         {activeTab === 'Purchase Report' && <PurchaseReport triggerToast={triggerToast} />}
         {activeTab === 'Stock & Inventory' && <StockAndInventory triggerToast={triggerToast} />}
         {activeTab === 'Expiry Alerts' && <ExpiryAlerts triggerToast={triggerToast} />}
         {activeTab === 'GST Recon' && <GstRecon triggerToast={triggerToast} />}
      </div>
    </div>
  );
}
