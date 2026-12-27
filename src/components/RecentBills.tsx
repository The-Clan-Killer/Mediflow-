import { useEffect, useState } from "react";
import { getStoreData, KEYS } from "../lib/dataStore";

export function RecentBills() {
  const [bills, setBills] = useState<any[]>([]);

  useEffect(() => {
    const fetchBills = () => {
      const sales = getStoreData(KEYS.SALES) || [];
      // Clone before reversing to avoid mutating store array
      const reversed = Array.isArray(sales) ? [...sales].reverse() : [];
      setBills(reversed.slice(0, 5));
    };
    fetchBills();
    
    // Listen for custom event if we implement it, otherwise run once
    const handleStorage = () => fetchBills();
    window.addEventListener('storage', handleStorage);
    window.addEventListener('mediflow-data-update', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
      window.removeEventListener('mediflow-data-update', handleStorage);
    };
  }, []);

  return (
    <div className="bg-white/5 border border-white/10 rounded-xl p-5 w-full overflow-hidden">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-sm font-semibold text-white">Recent Bills</h3>
        <button className="text-xs text-teal-400 hover:underline">View All Bills</button>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-xs text-left">
          <thead className="text-slate-500 uppercase tracking-tighter">
            <tr className="border-b border-white/5">
              <th className="py-2 px-1">Bill #</th>
              <th className="py-2 px-1">Customer</th>
              <th className="py-2 px-1">Time</th>
              <th className="py-2 px-1">Amount</th>
              <th className="py-2 px-1 text-right">Status</th>
            </tr>
          </thead>
          <tbody className="text-slate-300">
            {bills.map((bill, index) => {
              const uniqueKey = bill.bill_no ? `${bill.bill_no}-${index}` : `recent-bill-${index}`;
              return (
                <tr key={uniqueKey} className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                  <td className="py-2.5 px-1 font-mono">{bill.bill_no || 'N/A'}</td>
                  <td className="py-2.5 px-1">{bill.customer_name || bill.customer || 'Cash Customer'} <span className="text-[10px] text-slate-500 ml-1">({bill.items?.length || 0} items)</span></td>
                  <td className="py-2.5 px-1 text-slate-400">{bill.time || bill.date || ''}</td>
                  <td className="py-2.5 px-1 font-medium text-white">₹{Number(bill.net_amount || bill.amount || 0).toLocaleString()}</td>
                  <td className="py-2.5 px-1 text-right">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold tracking-tight ${
                      bill.status === 'PAID' ? 'bg-emerald-500/20 text-emerald-400' : 'bg-amber-500/20 text-amber-400'
                    }`}>
                      {bill.status || 'PAID'}
                    </span>
                  </td>
                </tr>
              );
            })}
            {bills.length === 0 && (
              <tr>
                <td colSpan={5} className="py-4 text-center text-slate-500">No recent bills</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
