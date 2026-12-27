import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

export function SalesTrendChart() {
  const [range, setRange] = useState('this_week');
  const [bills, setBills] = useState<any[]>([]);

  useEffect(() => {
    const fetchSales = () => {
      const companyId = localStorage.getItem('CURRENT_COMPANY_ID');
      const prefix = companyId ? `${companyId}_` : '';
      let dataStr = localStorage.getItem(`${prefix}mediflow_sales_bills`);
      if (!dataStr) {
        dataStr = localStorage.getItem('mediflow_sales_bills');
      }
      if (dataStr) {
        try {
          setBills(JSON.parse(dataStr));
        } catch (e) {
          setBills([]);
        }
      } else {
        setBills([]);
      }
    };

    fetchSales();
    window.addEventListener('storage', fetchSales);
    window.addEventListener('mediflow-data-update', fetchSales);
    return () => {
      window.removeEventListener('storage', fetchSales);
      window.removeEventListener('mediflow-data-update', fetchSales);
    };
  }, []);

  const getChartData = () => {
    const now = new Date();
    
    if (range === 'this_week') {
      const currentDay = now.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
      const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
      const monday = new Date();
      monday.setHours(0, 0, 0, 0);
      monday.setDate(now.getDate() - distanceToMonday);

      const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return daysOfWeek.map((dayName, idx) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + idx);
        const yyyymmdd = d.toISOString().split('T')[0];

        const dayBills = bills.filter((b: any) => b.date === yyyymmdd);
        const sales = dayBills.reduce((sum, b) => sum + (b.net_amount || b.amount || 0), 0);
        const profit = dayBills.reduce((sum, b) => sum + (b.profit || (b.net_amount ? b.net_amount * 0.25 : 0) || 0), 0);

        return {
          name: dayName,
          sales: Math.round(sales),
          profit: Math.round(profit)
        };
      });
      
    } else if (range === 'last_week') {
      const currentDay = now.getDay();
      const distanceToMonday = currentDay === 0 ? 6 : currentDay - 1;
      const monday = new Date();
      monday.setHours(0, 0, 0, 0);
      monday.setDate(now.getDate() - distanceToMonday - 7);

      const daysOfWeek = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
      return daysOfWeek.map((dayName, idx) => {
        const d = new Date(monday);
        d.setDate(monday.getDate() + idx);
        const yyyymmdd = d.toISOString().split('T')[0];

        const dayBills = bills.filter((b: any) => b.date === yyyymmdd);
        const sales = dayBills.reduce((sum, b) => sum + (b.net_amount || b.amount || 0), 0);
        const profit = dayBills.reduce((sum, b) => sum + (b.profit || (b.net_amount ? b.net_amount * 0.25 : 0) || 0), 0);

        return {
          name: dayName,
          sales: Math.round(sales),
          profit: Math.round(profit)
        };
      });
      
    } else {
      // range === 'this_month'
      const year = now.getFullYear();
      const month = now.getMonth();
      
      const intervals = [
        { label: '1-6', start: 1, end: 6 },
        { label: '7-12', start: 7, end: 12 },
        { label: '13-18', start: 13, end: 18 },
        { label: '19-24', start: 19, end: 24 },
        { label: '25-31', start: 25, end: 31 }
      ];

      return intervals.map(interval => {
        const intervalBills = bills.filter((b: any) => {
          if (!b.date) return false;
          const bDate = new Date(b.date);
          return bDate.getFullYear() === year && bDate.getMonth() === month && bDate.getDate() >= interval.start && bDate.getDate() <= interval.end;
        });

        const sales = intervalBills.reduce((sum, b) => sum + (b.net_amount || b.amount || 0), 0);
        const profit = intervalBills.reduce((sum, b) => sum + (b.profit || (b.net_amount ? b.net_amount * 0.25 : 0) || 0), 0);

        return {
          name: interval.label,
          sales: Math.round(sales),
          profit: Math.round(profit)
        };
      });
    }
  };

  const chartData = getChartData();
  const totalSales = chartData.reduce((sum, item) => sum + item.sales, 0);
  const isEmpty = totalSales === 0;

  return (
    <div className="bg-white/5 p-5 rounded-xl border border-white/10 flex flex-col h-full w-full">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-white">Weekly Sales Trend</h3>
        <select 
          value={range} 
          onChange={e => setRange(e.target.value)}
          className="text-xs border border-white/10 rounded bg-white/5 text-slate-300 py-1 pl-2 pr-6 outline-none cursor-pointer focus:border-teal-500/50"
        >
          <option value="this_week">This Week</option>
          <option value="last_week">Last Week</option>
          <option value="this_month">This Month</option>
        </select>
      </div>
      <div className="flex-1 w-full min-h-[200px] relative">
        {isEmpty && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-[1px] rounded-lg p-4 text-center z-10 border border-white/5">
            <span className="text-xs font-semibold text-teal-400 uppercase tracking-widest mb-1 select-none">No Transactions Found</span>
            <p className="text-[10px] text-slate-400 max-w-xs select-none leading-relaxed">
              Weekly trend responds instantly to real billing data. Use the <strong className="text-white">Sales tab</strong> to check out an invoice.
            </p>
          </div>
        )}
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
            <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} dy={10} />
            <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `₹${val/1000}k`} />
            <Tooltip 
              cursor={{ fill: 'rgba(255, 255, 255, 0.05)' }}
              contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc', fontSize: '12px' }}
            />
            <Bar dataKey="sales" fill="#14b8a6" radius={[4, 4, 0, 0]} barSize={24} name="Sales (₹)" />
            <Bar dataKey="profit" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={24} name="Profit (₹)" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
