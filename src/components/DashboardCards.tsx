import { PackageSearch } from "lucide-react";
import { cn } from "../lib/utils";
import { getStoreData, KEYS } from "../lib/dataStore";
import { openBatchTraceability } from "./BatchVendorTraceabilityModal";

interface KpiProps {
  title: string;
  amount: string;
  trend: string;
  up?: boolean;
  icon: any;
  trendColor?: string;
  progressColor?: string;
  progressValue?: string;
  amountColor?: string;
}

export function KpiCard({ title, amount, trend, up: _up, icon: _Icon, trendColor, progressColor, progressValue, amountColor = "text-white" }: KpiProps) {
  const showProgress = progressColor && progressValue && progressValue !== "0%";
  return (
    <div 
      className="bg-white/5 border border-white/10 p-3 rounded-lg hover:bg-white/[0.08] transition-colors"
      title={`${title}: ${amount} (${trend || 'Current'})`}
    >
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-slate-400 uppercase tracking-wider">{title}</span>
        {trend && <span className={cn("text-[11px] font-mono font-medium", trendColor)}>{trend}</span>}
      </div>
      <div className="mt-1">
        <p className={cn("text-xl font-bold font-mono tabular-nums", amountColor)}>{amount}</p>
      </div>
      {showProgress && (
        <div className="mt-2 h-1 bg-white/10 rounded-full overflow-hidden">
          <div className={cn("h-full transition-all", progressColor)} style={{ width: progressValue }} />
        </div>
      )}
    </div>
  );
}

export function AlertsGrid({ summary = { lowStock: 0, nearExpiry: 0, expired: 0 } }: { summary?: { lowStock: number, nearExpiry: number, expired: number } }) {
  const alerts = [
    { title: "Low Stock", count: summary.lowStock, unit: "Items", tooltip: "Items below minimum safety reorder threshold", color: "bg-amber-500/10 border-amber-500/20", titleColor: "text-amber-400" },
    { title: "Near Expiry", count: summary.nearExpiry, unit: "Batches", tooltip: "Batches expiring within 90 days. Click to inspect batch dossier.", color: "bg-rose-500/10 border-rose-500/20 hover:border-rose-500/50 cursor-pointer", titleColor: "text-rose-400" },
    { title: "Expired Stock", count: summary.expired, unit: "Batches", tooltip: "Expired batches pending Return to Company (RTC). Click to inspect.", color: "bg-red-500/10 border-red-500/20 hover:border-red-500/50 cursor-pointer", titleColor: "text-red-400" },
  ];

  const handleAlertClick = (title: string) => {
    if (title === "Near Expiry" || title === "Expired Stock") {
      const batches = getStoreData(KEYS.BATCHES) || [];
      const today = new Date();
      const limit = new Date();
      limit.setDate(today.getDate() + 90);

      const target = batches.find((b: any) => {
        const exp = new Date(b.expiry_date || b.exp_date);
        if (title === "Expired Stock") return exp <= today && b.qty > 0;
        return exp > today && exp <= limit && b.qty > 0;
      }) || batches.find((b: any) => {
        const exp = new Date(b.expiry_date || b.exp_date);
        return title === "Expired Stock" ? exp <= today : exp <= limit;
      }) || batches[0];

      if (target?.batch_no) {
        openBatchTraceability(target.batch_no);
      }
    }
  };

  return (
    <div className="bg-white/5 border border-white/10 rounded-lg p-3">
      <div className="flex items-center justify-between mb-2">
        <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider">Inventory Health Alerts</h3>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        {alerts.map((alert) => (
          <div 
            key={alert.title} 
            onClick={() => handleAlertClick(alert.title)}
            className={cn("p-2.5 rounded border transition-all select-none", alert.color)}
            title={alert.tooltip}
          >
             <div className="flex items-center justify-between">
               <span className={cn("text-[10px] font-bold uppercase", alert.titleColor)}>{alert.title}</span>
               {(alert.title === "Near Expiry" || alert.title === "Expired Stock") && (
                 <PackageSearch className="w-3.5 h-3.5 text-slate-400" />
               )}
             </div>
             <p className="text-lg font-bold font-mono tabular-nums text-white mt-0.5">
               {alert.count} <span className="text-[11px] font-normal text-slate-400">{alert.unit}</span>
             </p>
          </div>
        ))}
      </div>
    </div>
  );
}
