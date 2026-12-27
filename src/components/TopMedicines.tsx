import { getStoreData, KEYS } from '../lib/dataStore';
import { openBatchTraceability } from './BatchVendorTraceabilityModal';

export function TopMedicines({ alertsSummary = { lowStock: 0, nearExpiry: 0, expired: 0 } }: { alertsSummary?: { lowStock: number, nearExpiry: number, expired: number } }) {
  const alerts = [];
  if (alertsSummary.lowStock > 0) {
    alerts.push({ type: 'Stock Out', text: `${alertsSummary.lowStock} items are currently running critically low.`, color: 'text-rose-400', bg: 'bg-rose-500/10 border-rose-500' });
  }
  if (alertsSummary.nearExpiry > 0) {
    alerts.push({ type: 'Near Expiry', text: `${alertsSummary.nearExpiry} batches are expiring in the next 90 days. Click to trace.`, color: 'text-amber-400', bg: 'bg-amber-500/10 border-amber-500 cursor-pointer hover:bg-amber-500/20 transition-colors' });
  }
  if (alertsSummary.expired > 0) {
    alerts.push({ type: 'Action Required', text: `${alertsSummary.expired} expired batches need immediate return/write-off. Click to trace.`, color: 'text-red-400', bg: 'bg-red-500/20 border-red-500 cursor-pointer hover:bg-red-500/30 transition-colors' });
  }
  if (alerts.length === 0) {
    alerts.push({ type: 'All Clear', text: 'Inventory is healthy. No critical alerts today.', color: 'text-teal-400', bg: 'bg-teal-500/10 border-teal-500' });
  }

  const handleAlertClick = (type: string) => {
    if (type === 'Near Expiry' || type === 'Action Required') {
      const batches = getStoreData(KEYS.BATCHES) || [];
      const today = new Date();
      const limit = new Date();
      limit.setDate(today.getDate() + 90);
      const target = batches.find((b: any) => {
        const exp = new Date(b.expiry_date || b.exp_date);
        if (type === 'Action Required') return exp <= today && b.qty > 0;
        return exp > today && exp <= limit && b.qty > 0;
      }) || batches.find((b: any) => {
        const exp = new Date(b.expiry_date || b.exp_date);
        return type === 'Action Required' ? exp <= today : exp <= limit;
      }) || batches[0];

      if (target?.batch_no) {
        openBatchTraceability(target.batch_no);
      }
    }
  };

  // Calculate dynamic top sellers from sales entries
  const sales = getStoreData(KEYS.SALES) || [];
  const salesMap: Record<string, number> = {};

  sales.forEach((bill: any) => {
    if (bill.items && Array.isArray(bill.items)) {
      bill.items.forEach((item: any) => {
        const name = item.item_name || 'Unknown item';
        salesMap[name] = (salesMap[name] || 0) + (item.qty || 0);
      });
    }
  });

  const sortedSellers = Object.entries(salesMap)
    .map(([name, units]) => ({ name, units }))
    .sort((a, b) => b.units - a.units)
    .slice(0, 4);

  const topSellers = sortedSellers.length > 0 ? sortedSellers : [
    { name: "No products sold yet", units: 0 }
  ];

  return (
    <div className="flex flex-col gap-6 h-full w-full">
      <div className="bg-white/5 border border-white/10 rounded-xl p-5">
        <h3 className="text-sm font-semibold mb-4 text-white">Critical Alerts</h3>
        <div className="space-y-3">
          {alerts.map((alert, idx) => (
             <div 
               key={idx} 
               onClick={() => handleAlertClick(alert.type)}
               className={`flex gap-3 p-2 ${alert.bg} border-l-2 rounded-r`}
               title={(alert.type === 'Near Expiry' || alert.type === 'Action Required') ? "Click to track down to batch and vendor details" : undefined}
             >
               <div>
                  <p className="text-[11px] font-bold text-white">{alert.type}</p>
                  <p className="text-[10px] text-slate-400">{alert.text}</p>
               </div>
             </div>
          ))}
        </div>
      </div>
      <div className="bg-teal-500/5 border border-teal-500/10 rounded-xl p-5 flex-1 w-full">
        <h3 className="text-sm font-semibold mb-4 text-white">Top Sellers (Today)</h3>
        <div className="space-y-3">
          {topSellers.map((item, idx) => (
             <div key={idx} className="flex justify-between items-center text-[11px]">
               <span className="text-slate-300">{item.name}</span>
               <span className="font-mono text-white">{item.units} Units</span>
             </div>
          ))}
        </div>
      </div>
    </div>
  );
}
