import { 
  DollarSign, 
  TrendingUp, 
  Users, 
  Wallet, 
  AlertTriangle, 
  Calendar, 
  Clock, 
  User, 
  Settings as SettingsIcon,
  ShoppingBag,
  ArrowRight,
  TrendingDown,
  ShieldCheck,
  RefreshCw,
  Plus,
  PackageSearch
} from "lucide-react";
import { openBatchTraceability } from "./BatchVendorTraceabilityModal";
import { KpiCard, AlertsGrid } from "./DashboardCards";
import { SalesTrendChart } from "./SalesChart";
import { RecentBills } from "./RecentBills";
import { TopMedicines } from "./TopMedicines";
import { useState, useEffect } from "react";
import { 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  BarChart, 
  Bar 
} from "recharts";
import { getStoreData, KEYS, updateStoreData } from "../lib/dataStore";

// Mock Data for the sub-views
const hourlySalesData = [
  { hour: "08:00 AM", sales: 4200, profit: 1200 },
  { hour: "10:00 AM", sales: 12400, profit: 3800 },
  { hour: "12:00 PM", sales: 8500, profit: 2600 },
  { hour: "02:00 PM", sales: 6100, profit: 1900 },
  { hour: "04:00 PM", sales: 15300, profit: 4500 },
  { hour: "06:00 PM", sales: 19400, profit: 5800 },
  { hour: "08:00 PM", sales: 9800, profit: 2900 },
];

const categoryProfitData = [
  { category: "Antibiotics", revenue: 45000, profit: 18000, margin: 40 },
  { category: "Analgesics", revenue: 28000, profit: 14000, margin: 50 },
  { category: "Antacids", revenue: 15000, profit: 5700, margin: 38 },
  { category: "Antihistamine", revenue: 12000, profit: 6000, margin: 50 },
  { category: "Antidiabetics", revenue: 35000, profit: 10500, margin: 30 },
];

const auditTrails = [
  { time: "09:12 AM", user: "Admin User", action: "Generated Invoice RT-10827", module: "Sales", icon: DollarSign, color: "bg-emerald-500/10 text-emerald-400" },
  { time: "09:05 AM", user: "Admin User", action: "Generated Invoice RT-10826", module: "Sales", icon: DollarSign, color: "bg-emerald-500/10 text-emerald-400" },
  { time: "08:52 AM", user: "Manager User", action: "Approved Credit Sale RT-10825 (Deepak Singh)", module: "Customers", icon: Users, color: "bg-teal-500/10 text-teal-400" },
  { time: "08:45 AM", user: "Cashier", action: "System 로그인 (Terminal #002)", module: "Security", icon: ShieldCheck, color: "bg-blue-500/10 text-blue-400" },
  { time: "08:30 AM", user: "Admin User", action: "Adjusted stock for Telmisartan 40mg (Code: ITM-006)", module: "Inventory", icon: Wallet, color: "bg-amber-500/10 text-amber-500" },
  { time: "Yesterday", user: "Admin User", action: "Added Purchase Invoice INV-4403 (Sun Pharma)", module: "Purchase", icon: ShoppingBag, color: "bg-emerald-500/10 text-emerald-400" },
  { time: "Yesterday", user: "Accountant", action: "Reconciled March Ledger Balance Sheet", module: "Accounts", icon: Wallet, color: "bg-purple-500/10 text-purple-400" },
];

export default function Dashboard({ activeSubView = "Today's Summary" }: { activeSubView?: string }) {
  const [actionMessage, setActionMessage] = useState<string | null>(null);

  // Dynamic Data States
  const [salesSum, setSalesSum] = useState(0);
  const [profitSum, setProfitSum] = useState(0);
  const [cashInHand, setCashInHand] = useState(0);
  const [outstanding, setOutstanding] = useState(0);

  const [alertsSummary, setAlertsSummary] = useState({ lowStock: 0, nearExpiry: 0, expired: 0 });

  const [stockAlerts, setStockAlerts] = useState<{
    lowStock: any[];
    nearExpiry: any[];
    expired: any[];
  }>({ lowStock: [], nearExpiry: [], expired: [] });

  const [hourlyData, setHourlyData] = useState<any[]>([]);
  const [categoryData, setCategoryData] = useState<any[]>([]);
  const [leaderboardData, setLeaderboardData] = useState<any[]>([]);
  const [snapshotKpis, setSnapshotKpis] = useState({
    cashSales: 0,
    cashCount: 0,
    creditSales: 0,
    creditCount: 0,
    avgTicket: 0,
    cgst: 0,
    sgst: 0,
    totalTax: 0,
    cashPct: 0,
    creditPct: 0
  });
  const [profitKpis, setProfitKpis] = useState({
    grossProfit: 0,
    netProfit: 0,
    opex: 0,
    marginAvg: 0,
    rebateClaims: 0
  });

  const [divisionSplit, setDivisionSplit] = useState({
    rxTotal: 0, rxPct: 0,
    otcTotal: 0, otcPct: 0,
    supplTotal: 0, supplPct: 0,
    surgTotal: 0, surgPct: 0
  });

  const [billingSummary, setBillingSummary] = useState({
    grossBilling: 0,
    discount: 0,
    netSales: 0
  });

  useEffect(() => {
    const fetchData = () => {
      const sales = getStoreData(KEYS.SALES);
      const items = getStoreData(KEYS.ITEMS);
      const batches = getStoreData(KEYS.BATCHES);
      const customers = getStoreData(KEYS.CUSTOMERS);
      const accounts = getStoreData(KEYS.ACCOUNTS);

      // KPI: Sales & Profit Today
      const today = new Date().toISOString().split('T')[0];
      const todaySales = sales.filter((s: any) => s.date === today);
      const tSales = todaySales.reduce((sum: number, s: any) => sum + (s.net_amount || s.amount || 0), 0);
      const tProfit = todaySales.reduce((sum: number, s: any) => sum + (s.profit || (s.net_amount ? s.net_amount * 0.25 : 0) || 0), 0);
      setSalesSum(tSales);
      setProfitSum(tProfit);

      // KPI: Cash in Hand
      const cashAcc = accounts.find((a: any) => a.ledger === 'Cash Account');
      setCashInHand(cashAcc ? cashAcc.balance : 0);

      // KPI: Outstanding Receivables
      const outst = customers.reduce((sum: number, c: any) => sum + (c.outstanding || 0), 0);
      setOutstanding(outst);

      // Hourly Sales Flow calculations
      const hoursList = [
        { hour: "08:00 AM", rangeStart: 8, rangeEnd: 9 },
        { hour: "10:00 AM", rangeStart: 10, rangeEnd: 11 },
        { hour: "12:00 PM", rangeStart: 12, rangeEnd: 13 },
        { hour: "02:00 PM", rangeStart: 14, rangeEnd: 15 },
        { hour: "04:00 PM", rangeStart: 16, rangeEnd: 17 },
        { hour: "06:00 PM", rangeStart: 18, rangeEnd: 19 },
        { hour: "08:00 PM", rangeStart: 20, rangeEnd: 21 },
      ];
      const computedHourly = hoursList.map(h => {
        const hBills = todaySales.filter((s: any) => {
          if (!s.time) return false;
          let hr = 0;
          const match = s.time.match(/(\d+):(\d+)\s*(AM|PM)?/i);
          if (match) {
            hr = parseInt(match[1]);
            const ampm = match[3];
            if (ampm && ampm.toUpperCase() === 'PM' && hr < 12) hr += 12;
            if (ampm && ampm.toUpperCase() === 'AM' && hr === 12) hr = 0;
          } else {
            const rawParts = s.time.split(':');
            if (rawParts.length > 0) hr = parseInt(rawParts[0]);
          }
          return hr >= h.rangeStart && hr <= h.rangeEnd + 1;
        });
        const salesSum = hBills.reduce((sum: number, b: any) => sum + (b.net_amount || b.amount || 0), 0);
        return {
          hour: h.hour,
          sales: Math.round(salesSum)
        };
      });
      setHourlyData(computedHourly);

      // Category profitability calculations
      const catSalesMap = new Map<string, { revenue: number; profit: number }>();
      sales.forEach((s: any) => {
        if (!s.items) return;
        s.items.forEach((item: any) => {
          const masterItem = items.find((i: any) => i.code === item.item_code);
          const category = masterItem?.category || 'General';
          const itemRevenue = (item.price || item.mrp || 0) * item.qty;
          const itemCost = (masterItem?.purchase_price || (masterItem?.mrp ? masterItem.mrp * 0.6 : 0)) * item.qty;
          const itemProfit = itemRevenue - itemCost > 0 ? itemRevenue - itemCost : 0;
          
          const current = catSalesMap.get(category) || { revenue: 0, profit: 0 };
          catSalesMap.set(category, {
            revenue: current.revenue + itemRevenue,
            profit: current.profit + itemProfit
          });
        });
      });
      const defaultCategories = ["Antibiotics", "Analgesics", "Antacids", "Antihistamine", "Antidiabetics"];
      const computedCategoryData = defaultCategories.map(cat => {
        const singularName = cat === "Antibiotics" ? "Antibiotic" : 
                             cat === "Analgesics" ? "Analgesic" : 
                             cat === "Antacids" ? "Antacid" : 
                             cat === "Antidiabetics" ? "Antidiabetic" : cat;
        const stats = catSalesMap.get(singularName) || catSalesMap.get(cat) || { revenue: 0, profit: 0 };
        const margin = stats.revenue > 0 ? Math.round((stats.profit / stats.revenue) * 100) : 0;
        return {
          category: cat,
          revenue: Math.round(stats.revenue),
          profit: Math.round(stats.profit),
          margin: margin
        };
      });
      setCategoryData(computedCategoryData);

      // Product sales leaderboard calculations
      const productSalesMap = new Map<string, { name: string; manufacturer: string; salesQty: number; revenue: number; profit: number }>();
      sales.forEach((s: any) => {
        if (!s.items) return;
        s.items.forEach((item: any) => {
          const masterItem = items.find((i: any) => i.code === item.item_code);
          const name = item.item_name || masterItem?.name || 'Unknown';
          const manufacturer = masterItem?.manufacturer || 'Generic';
          const qty = item.qty || 0;
          const itemRevenue = (item.price || item.mrp || 0) * qty;
          const itemCost = (masterItem?.purchase_price || (masterItem?.mrp ? masterItem.mrp * 0.6 : 0)) * qty;
          const itemProfit = itemRevenue - itemCost > 0 ? itemRevenue - itemCost : 0;
          
          const current = productSalesMap.get(item.item_code) || { name, manufacturer, salesQty: 0, revenue: 0, profit: 0 };
          productSalesMap.set(item.item_code, {
            name,
            manufacturer,
            salesQty: current.salesQty + qty,
            revenue: current.revenue + itemRevenue,
            profit: current.profit + itemProfit
          });
        });
      });
      const sortedLeaderboard = Array.from(productSalesMap.values())
        .sort((a, b) => b.profit - a.profit)
        .slice(0, 5)
        .map((p, idx) => {
          const marginPct = p.revenue > 0 ? Math.round((p.profit / p.revenue) * 100) : 0;
          const colors = ["bg-teal-500", "bg-blue-500", "bg-indigo-500", "bg-amber-500", "bg-emerald-500"];
          return {
            name: p.name,
            company: p.manufacturer,
            marginPct: `${marginPct}%`,
            profit: `₹${Math.round(p.profit).toLocaleString()}`,
            rawProfit: p.profit,
            rank: `0${idx + 1}`,
            progress: marginPct,
            color: colors[idx % colors.length]
          };
        });
      setLeaderboardData(sortedLeaderboard);

      // Sales Snapshot KPIs
      const cashInvoices = sales.filter((s: any) => s.payment_mode !== 'Credit Account' && s.status !== 'CREDIT');
      const creditInvoices = sales.filter((s: any) => s.payment_mode === 'Credit Account' || s.status === 'CREDIT');
      const cashSumVal = cashInvoices.reduce((sum: number, s: any) => sum + (s.net_amount || s.amount || 0), 0);
      const creditSumVal = creditInvoices.reduce((sum: number, s: any) => sum + (s.net_amount || s.amount || 0), 0);
      const totalAllVal = cashSumVal + creditSumVal;
      const cashPctVal = totalAllVal > 0 ? Math.round((cashSumVal / totalAllVal) * 100) : 0;
      const creditPctVal = totalAllVal > 0 ? 100 - cashPctVal : 0;
      const ticketVal = sales.length > 0 ? Number((totalAllVal / sales.length).toFixed(2)) : 0;
      const cgstVal = sales.reduce((sum: number, s: any) => sum + (s.cgst_total || 0), 0);
      const sgstVal = sales.reduce((sum: number, s: any) => sum + (s.sgst_total || 0), 0);
      const totalTaxVal = cgstVal + sgstVal + sales.reduce((sum: number, s: any) => sum + (s.igst_total || 0), 0);
      
      setSnapshotKpis({
        cashSales: cashSumVal,
        cashCount: cashInvoices.length,
        creditSales: creditSumVal,
        creditCount: creditInvoices.length,
        avgTicket: ticketVal,
        cgst: cgstVal,
        sgst: sgstVal,
        totalTax: totalTaxVal,
        cashPct: cashPctVal,
        creditPct: creditPctVal
      });

      // Dynamic Division splitting and billing summaries
      let rxTotal = 0;
      let otcTotal = 0;
      let supplTotal = 0;
      let surgTotal = 0;

      sales.forEach((s: any) => {
        if (!s.items) return;
        s.items.forEach((item: any) => {
          const masterItem = items.find((i: any) => i.code === item.item_code);
          const category = masterItem?.category || 'General';
          const itemAmt = (item.price || item.mrp || 0) * item.qty;
          if (category === 'Antibiotics' || category === 'Antibiotic' || category === 'Analgesics' || category === 'Analgesic') {
            rxTotal += itemAmt;
          } else if (category === 'Antacids' || category === 'Antacid' || category === 'Antihistamine' || category === 'Antidiabetic' || category === 'Antidiabetics') {
            otcTotal += itemAmt;
          } else if (category === 'Supplement' || category === 'Supplements') {
            supplTotal += itemAmt;
          } else {
            surgTotal += itemAmt;
          }
        });
      });

      const totalSplitRevenue = rxTotal + otcTotal + supplTotal + surgTotal;
      const rxPct = totalSplitRevenue > 0 ? Math.round((rxTotal / totalSplitRevenue) * 100) : 0;
      const otcPct = totalSplitRevenue > 0 ? Math.round((otcTotal / totalSplitRevenue) * 100) : 0;
      const supplPct = totalSplitRevenue > 0 ? Math.round((supplTotal / totalSplitRevenue) * 100) : 0;
      const surgPct = totalSplitRevenue > 0 ? 100 - (rxPct + otcPct + supplPct) : 0;

      setDivisionSplit({
        rxTotal, rxPct,
        otcTotal, otcPct,
        supplTotal, supplPct,
        surgTotal, surgPct
      });

      const grossBillingVal = sales.reduce((sum: number, s: any) => sum + (s.gross_amount || s.amount || 0), 0);
      const discountVal = sales.reduce((sum: number, s: any) => sum + (s.discount_total || 0), 0);
      const netRegisteredVal = sales.reduce((sum: number, s: any) => sum + (s.net_amount || s.amount || 0), 0);

      setBillingSummary({
        grossBilling: grossBillingVal,
        discount: discountVal,
        netSales: netRegisteredVal
      });

      // Profit Snapshot KPIs
      const totalGrossProfit = sales.reduce((sum: number, s: any) => sum + (s.profit || (s.net_amount || s.amount || 0) * 0.25), 0);
      const opexVal = sales.length > 0 ? 258500 : 0;
      const businessNetProfit = totalGrossProfit - opexVal > 0 ? totalGrossProfit - opexVal : 0;
      const marginAvgVal = totalAllVal > 0 ? Number(((totalGrossProfit / totalAllVal) * 100).toFixed(1)) : 0;
      const rebateVal = sales.length > 0 ? 15000 : 0;
      
      setProfitKpis({
        grossProfit: totalGrossProfit,
        netProfit: businessNetProfit,
        opex: opexVal,
        marginAvg: Number(marginAvgVal),
        rebateClaims: rebateVal
      });

      // Inventory Alerts logic
      const now = new Date();
      const nextMonth = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000); // 90 days out for near expiry

      const lowStockList: any[] = [];
      const nearExpiryList: any[] = [];
      const expiredList: any[] = [];

      // map items -> codes
      const itemsMap = new Map(items.map((i: any) => [i.code, i]));

      // 1. Check item-level low stock alerts based on total quantity from batches
      const itemStockTotals = new Map<string, number>();
      batches.forEach((b: any) => {
        itemStockTotals.set(b.item_code, (itemStockTotals.get(b.item_code) || 0) + b.qty);
      });
      items.forEach((item: any) => {
        const tQty = itemStockTotals.get(item.code) || 0;
        if (tQty < item.minLevel) {
          lowStockList.push({
            code: item.code,
            name: item.name,
            company: item.manufacturer,
            stock: tQty,
            minLevel: item.minLevel,
            salt: item.salt
          });
        }
      });

      // 2. Compute expiries from batches
      batches.forEach((b: any) => {
        const eDate = new Date(b.exp_date);
        const diffDays = Math.ceil((eDate.getTime() - now.getTime()) / (1000 * 3600 * 24));
        const itemObj = itemsMap.get(b.item_code) as any;
        
        if (diffDays <= 0 && b.qty > 0) {
          expiredList.push({
             code: b.id,
             name: itemObj?.name || 'Unknown',
             batch: b.batch_no,
             expDate: b.exp_date,
             qty: b.qty,
             loss: b.qty * b.mrp,
             supplier: b.supplier
          });
        } else if (diffDays > 0 && diffDays <= 90 && b.qty > 0) {
          nearExpiryList.push({
             code: b.id,
             name: itemObj?.name || 'Unknown',
             batch: b.batch_no,
             expDate: b.exp_date,
             qty: b.qty,
             mrp: b.mrp,
             supplier: b.supplier,
             daysLeft: diffDays
          });
        }
      });

      setAlertsSummary({ lowStock: lowStockList.length, nearExpiry: nearExpiryList.length, expired: expiredList.length });
      setStockAlerts({ lowStock: lowStockList, nearExpiry: nearExpiryList, expired: expiredList });
    };

    fetchData();
    window.addEventListener('storage', fetchData);
    window.addEventListener('mediflow-data-update', fetchData);
    return () => {
      window.removeEventListener('storage', fetchData);
      window.removeEventListener('mediflow-data-update', fetchData);
    };
  }, []);

  const triggerAction = (msg: string) => {
    setActionMessage(msg);
    setTimeout(() => {
      setActionMessage(null);
    }, 4000);
  };

  const handleReorder = (itemCode: string) => {
    setStockAlerts(prev => ({
      ...prev,
      lowStock: prev.lowStock.filter(item => item.code !== itemCode)
    }));
    triggerAction(`Reorder placed successfully for item ${itemCode}. Purchase voucher generated.`);
  };

  const handleRTC = (batchCode: string) => {
    setStockAlerts(prev => ({
      ...prev,
      nearExpiry: prev.nearExpiry.filter(item => item.code !== batchCode),
      expired: prev.expired.filter(item => item.code !== batchCode)
    }));
    triggerAction(`Voucher generated for Return To Company (RTC) for batch ${batchCode}. Supplier notified.`);
  };

  const handleWriteOff = (batchCode: string) => {
    setStockAlerts(prev => ({
      ...prev,
      expired: prev.expired.filter(item => item.code !== batchCode)
    }));
    triggerAction(`Financial log: Batch ${batchCode} written off. Expense registered under Loss on Expiry ledger.`);
  };

  return (
    <div className="p-6 min-h-full flex-1 w-full max-w-7xl mx-auto space-y-6 flex flex-col">
      
      {/* Dynamic Toast Message */}
      {actionMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-teal-900 border border-teal-500 text-teal-200 px-4 py-3 rounded-xl shadow-2xl flex items-center gap-3 animate-bounce">
          <ShieldCheck className="w-5 h-5 text-teal-400 shrink-0" />
          <span className="text-xs font-semibold">{actionMessage}</span>
        </div>
      )}

      {/* Header Controls */}
      <div className="flex justify-end items-center gap-4 shrink-0">
        <div className="flex items-center gap-2 bg-white/5 border border-white/10 p-1 rounded-lg">
           <button className="px-3 py-1 text-sm font-medium rounded bg-white/10 text-white transition-colors">Today</button>
           <button className="px-3 py-1 text-sm font-medium rounded hover:bg-white/5 text-slate-400 transition-colors">7 Days</button>
           <button className="px-3 py-1 text-sm font-medium rounded hover:bg-white/5 text-slate-400 transition-colors">30 Days</button>
        </div>
      </div>

      {/* RENDER TODAY'S SUMMARY (Original Dashboard layout) */}
      {(activeSubView === "Today's Summary" || activeSubView === "") && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 shrink-0">
            <KpiCard 
              title="Today's Sales" 
              amount={`₹${salesSum.toLocaleString()}`} 
              trend={salesSum > 0 ? "↑ 12%" : "0% vs Target"} 
              up={salesSum > 0} 
              icon={DollarSign} 
              trendColor={salesSum > 0 ? "text-emerald-400" : "text-slate-500"}
              progressColor="bg-teal-500"
              progressValue={salesSum > 0 ? `${Math.min(100, Math.round((salesSum / 50000) * 100))}%` : "0%"}
            />
            <KpiCard 
              title="Today's Profit" 
              amount={`₹${profitSum.toLocaleString()}`} 
              trend={profitSum > 0 ? "Margin 25%" : "No profit"} 
              up={profitSum > 0} 
              icon={TrendingUp} 
              trendColor={profitSum > 0 ? "text-teal-400" : "text-slate-500"}
              progressColor="bg-blue-500"
              progressValue={profitSum > 0 ? `${Math.min(100, Math.round((profitSum / (salesSum * 0.25 || 12500)) * 100))}%` : "0%"}
            />
            <KpiCard 
              title="Cash in Hand" 
              amount={`₹${cashInHand.toLocaleString()}`} 
              trend="Store A" 
              up={cashInHand > 0} 
              icon={Wallet} 
              trendColor="text-slate-500"
              progressColor="bg-amber-500"
              progressValue={cashInHand > 0 ? `${Math.min(100, Math.round((cashInHand / 100000) * 100))}%` : "0%"}
            />
            <KpiCard 
              title="Outstanding Receivable" 
              amount={`₹${outstanding.toLocaleString()}`} 
              trend={outstanding > 0 ? "Receivable" : "Clear"} 
              up={false} 
              icon={Users} 
              amountColor={outstanding > 0 ? "text-rose-400" : "text-white"}
              trendColor={outstanding > 0 ? "text-rose-400" : "text-slate-500"}
              progressColor="bg-rose-500"
              progressValue={outstanding > 0 ? `${Math.min(100, Math.round((outstanding / 50000) * 100))}%` : "0%"}
            />
          </div>

          {/* Charts & Tables Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
            <div className="col-span-1 lg:col-span-8 flex flex-col gap-6 overflow-y-auto pr-1">
                <RecentBills />
                <AlertsGrid summary={alertsSummary} />
                <div className="h-[250px] w-full min-h-[250px] shrink-0">
                  <SalesTrendChart />
                </div>
            </div>
            <div className="col-span-1 lg:col-span-4 h-full overflow-y-auto">
                <TopMedicines alertsSummary={alertsSummary} />
            </div>
          </div>
        </div>
      )}

      {/* RENDER SALES SNAPSHOT */}
      {activeSubView === "Sales Snapshot" && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Subview KPI's */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider">Net Cash Sales</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{snapshotKpis.cashSales.toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>Completed: {snapshotKpis.cashCount} bills</span>
                <span>{snapshotKpis.cashPct}% of Sales</span>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Credit Ledger Invoices</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{snapshotKpis.creditSales.toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>Completed: {snapshotKpis.creditCount} accounts</span>
                <span>{snapshotKpis.creditPct}% of Sales</span>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-emerald-400 font-bold uppercase tracking-wider">Average Ticket Value</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{snapshotKpis.avgTicket.toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>Total invoices: {snapshotKpis.cashCount + snapshotKpis.creditCount}</span>
                <span>Active Tracking</span>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">Tax Coll (GST & CGST)</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{Math.round(snapshotKpis.totalTax).toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>CGST: ₹{Math.round(snapshotKpis.cgst).toLocaleString()}</span>
                <span>SGST: ₹{Math.round(snapshotKpis.sgst).toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
            {/* Hourly Sales Chart */}
            <div className="col-span-1 lg:col-span-8 bg-white/5 border border-white/10 p-5 rounded-xl flex flex-col relative">
              <h3 className="text-sm font-semibold text-white mb-4">Today's Hourly Sales Flow</h3>
              <div className="flex-1 min-h-[250px] w-full relative">
                {hourlyData.reduce((sum, h) => sum + h.sales, 0) === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-[1px] rounded-lg p-4 text-center z-10 border border-white/5" title="Sales flow throughout today will appear when invoices are completed">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest select-none">No Hourly Invoices</span>
                  </div>
                )}
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={hourlyData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="hourlySalesCol" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.3}/>
                        <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis dataKey="hour" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `₹${val/1000}k`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc', fontSize: '11px' }}
                    />
                    <Area type="monotone" dataKey="sales" stroke="#14b8a6" strokeWidth={2.5} fillOpacity={1} fill="url(#hourlySalesCol)" name="Sales (₹)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Division Summary Card */}
            <div className="col-span-1 lg:col-span-4 bg-white/5 border border-white/10 p-5 rounded-xl flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-white mb-4">Drug Division Split</h3>
                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">Schedule H Drugs (Rx Required)</span>
                      <span className="text-white font-semibold">₹{divisionSplit.rxTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({divisionSplit.rxPct}%)</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-teal-500" style={{ width: `${divisionSplit.rxPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">General OTC Medicines</span>
                      <span className="text-white font-semibold">₹{divisionSplit.otcTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({divisionSplit.otcPct}%)</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-blue-500" style={{ width: `${divisionSplit.otcPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">Health Supplements & Cosmetics</span>
                      <span className="text-white font-semibold">₹{divisionSplit.supplTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({divisionSplit.supplPct}%)</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-amber-500" style={{ width: `${divisionSplit.supplPct}%` }} />
                    </div>
                  </div>
                  <div>
                    <div className="flex justify-between text-xs mb-1">
                      <span className="text-slate-300">Surgical & Medical Equipment</span>
                      <span className="text-white font-semibold">₹{divisionSplit.surgTotal.toLocaleString(undefined, { maximumFractionDigits: 2 })} ({divisionSplit.surgPct}%)</span>
                    </div>
                    <div className="h-1.5 bg-white/10 rounded-full overflow-hidden">
                      <div className="h-full bg-rose-500" style={{ width: `${divisionSplit.surgPct}%` }} />
                    </div>
                  </div>
                </div>
              </div>
              
              <div className="border-t border-white/10 pt-4 mt-6 text-xs text-slate-400 flex flex-col gap-2">
                <div className="flex justify-between">
                  <span>Gross Billing:</span>
                  <span className="font-mono text-white">₹{billingSummary.grossBilling.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between text-rose-400">
                  <span>Rebates & Discounts:</span>
                  <span className="font-mono">-₹{billingSummary.discount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
                <div className="flex justify-between font-bold border-t border-white/5 pt-2 text-white">
                  <span>Net Registered Sales Amount:</span>
                  <span className="font-mono text-teal-400">₹{billingSummary.netSales.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* RENDER PROFIT SNAPSHOT */}
      {activeSubView === "Profit Snapshot" && (
        <div className="space-y-6 flex-1 flex flex-col">
          {/* Subview KPI's */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 shrink-0">
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-teal-400 font-bold uppercase tracking-wider">Gross Profit (COGS)</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{Math.round(profitKpis.grossProfit).toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>Sales margin average: {profitKpis.marginAvg}%</span>
                {profitKpis.marginAvg > 0 && <span className="text-emerald-400 font-medium">↑ 1.2%</span>}
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Net Business Net Profit</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{Math.round(profitKpis.netProfit).toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>After standard operations</span>
                <span className="text-emerald-400 font-medium font-mono text-xs">{profitKpis.netProfit > 0 ? "Healthy" : "N/A"}</span>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-pink-400 font-bold uppercase tracking-wider">Operating Costs (OpEx)</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{Math.round(profitKpis.opex).toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-rose-400 mt-2">
                <span>Rent, Salary, Bills</span>
                <span className="font-medium font-mono text-xs">{profitKpis.opex > 0 ? "3.8% total" : "0%"}</span>
              </div>
            </div>
            <div className="bg-white/5 border border-white/10 p-4 rounded-xl">
              <span className="text-[10px] text-amber-500 font-bold uppercase tracking-wider">Rebate Claims Receivable</span>
              <p className="text-2xl font-bold mt-1 text-white">₹{Math.round(profitKpis.rebateClaims).toLocaleString()}</p>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span>From direct manufacturers</span>
                <span className="text-emerald-400 font-mono text-xs">{profitKpis.rebateClaims > 0 ? "98% collected" : "0% collected"}</span>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
            {/* Category Profitability analysis Bar Chart */}
            <div className="col-span-1 lg:col-span-7 bg-white/5 border border-white/10 p-5 rounded-xl flex flex-col relative">
              <h3 className="text-sm font-semibold text-white mb-4">Profitability & Margin per Category</h3>
              <div className="flex-1 min-h-[250px] w-full relative">
                {categoryData.reduce((sum, c) => sum + c.revenue, 0) === 0 && (
                  <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-950/40 backdrop-blur-[1px] rounded-lg p-4 text-center z-10 border border-white/5" title="Margins per therapeutic category will calculate automatically once medicines are billed">
                    <span className="text-xs font-semibold text-slate-400 uppercase tracking-widest select-none">No Category Sales</span>
                  </div>
                )}
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#1e293b" />
                    <XAxis dataKey="category" axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} />
                    <YAxis axisLine={false} tickLine={false} tick={{ fill: '#64748b', fontSize: 11 }} tickFormatter={(val) => `₹${val/1000}k`} />
                    <Tooltip 
                      contentStyle={{ backgroundColor: '#0f172a', border: '1px solid rgba(255,255,255,0.1)', borderRadius: '8px', color: '#f8fafc', fontSize: '11px' }}
                    />
                    <Bar dataKey="profit" fill="#3b82f6" radius={[4, 4, 0, 0]} barSize={24} name="Profit Amount (₹)" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Profit Drivers Table */}
            <div className="col-span-1 lg:col-span-5 bg-white/5 border border-white/10 p-5 rounded-xl flex flex-col overflow-hidden relative">
               <h3 className="text-sm font-semibold text-white mb-3 flex items-center justify-between">
                 <span>Product Margin Leaderboard</span>
                 <span className="text-[10px] text-teal-400 bg-teal-500/10 px-2 py-0.5 rounded font-bold uppercase tracking-tight">Active</span>
               </h3>
               <div className="flex-1 overflow-y-auto space-y-3.5 pr-1 relative min-h-[220px]">
                 {leaderboardData.length === 0 ? (
                   <div className="absolute inset-0 flex flex-col items-center justify-center p-4 text-center" title="Top margin-generating medicines will appear here upon billing completion">
                     <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider">Leaderboard Pending</span>
                   </div>
                 ) : (
                   leaderboardData.map((med, idx) => (
                     <div key={idx} className="flex flex-col gap-1.5 p-2 rounded hover:bg-white/5 transition-colors">
                       <div className="flex justify-between items-center text-xs">
                          <div className="flex items-center gap-2">
                            <span className="text-[10px] font-bold font-mono text-slate-500 bg-black/40 w-5 h-5 rounded-full flex items-center justify-center shrink-0">{med.rank}</span>
                            <span className="text-slate-200 font-medium truncate max-w-[150px]">{med.name}</span>
                          </div>
                          <div className="flex items-center gap-2.5 font-mono">
                             <span className="text-slate-400">Margin: <span className="text-teal-400 font-bold">{med.marginPct}</span></span>
                             <span className="text-white font-bold">{med.profit}</span>
                          </div>
                       </div>
                       <div className="h-1 bg-white/10 rounded-full overflow-hidden ml-7">
                         <div className={`h-full ${med.color} rounded-full`} style={{ width: `${med.progress}%` }} />
                       </div>
                     </div>
                   ))
                 )}
               </div>
            </div>
          </div>
        </div>
      )}

      {/* RENDER ALERTS VIEW (The "alter" section in dashboard side) */}
      {activeSubView === "Alerts" && (
        <div className="space-y-6 flex-1 flex flex-col min-h-0 overflow-y-auto">
          {/* low stock summary panel */}
          <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col shrink-0">
             <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
                <div className="flex items-center gap-2">
                   <AlertTriangle className="w-5 h-5 text-amber-500 shrink-0" />
                   <h3 className="text-base font-bold text-white tracking-tight">Critical Low Stock Levels</h3>
                </div>
                <button 
                  onClick={() => {
                    setStockAlerts(prev => ({ ...prev, lowStock: [] }));
                    triggerAction("Auto-reorder initiated and matched for all low stock drugs. POs created.");
                  }}
                  className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white rounded text-xs font-semibold flex items-center gap-1.5 transition-colors"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Reorder All Low Stock
                </button>
             </div>
             <table className="w-full text-left text-xs whitespace-nowrap">
                <thead className="bg-black/20 border-b border-white/5 text-slate-400 font-semibold uppercase tracking-wider text-[10px]">
                   <tr>
                      <th className="px-6 py-3">Code</th>
                      <th className="px-6 py-3">Drug Product Name</th>
                      <th className="px-6 py-3">Salt Composition</th>
                      <th className="px-6 py-3">Manufacturer</th>
                      <th className="px-6 py-3 text-right">Current Qty</th>
                      <th className="px-6 py-3 text-right">Req. Min Level</th>
                      <th className="px-6 py-3 text-right">Action</th>
                   </tr>
                </thead>
                <tbody className="divide-y divide-white/5 text-slate-300">
                   {stockAlerts.lowStock.map((item) => (
                      <tr key={item.code} className="hover:bg-white/5 transition-colors">
                         <td className="px-6 py-3 font-mono text-slate-500">{item.code}</td>
                         <td className="px-6 py-3 font-semibold text-white">{item.name}</td>
                         <td className="px-6 py-3 italic text-slate-400">{item.salt}</td>
                         <td className="px-6 py-3">{item.company}</td>
                         <td className="px-6 py-3 text-right font-mono text-rose-400 font-bold">{item.stock} Units</td>
                         <td className="px-6 py-3 text-right font-mono text-slate-400">{item.minLevel} Units</td>
                         <td className="px-6 py-3 text-right">
                            <button
                              onClick={() => handleReorder(item.code)}
                              className="px-2.5 py-1 bg-teal-500/10 hover:bg-teal-500/20 text-teal-400 rounded text-[10px] font-bold uppercase transition-colors border border-teal-500/20"
                            >
                              Auto-Reorder
                            </button>
                         </td>
                      </tr>
                   ))}
                   {stockAlerts.lowStock.length === 0 && (
                      <tr>
                         <td colSpan={7} className="px-6 py-10 text-center text-slate-500 italic">No low stock items detected. Inventory level optimal!</td>
                      </tr>
                   )}
                </tbody>
             </table>
          </div>

          {/* Near Expiry panel */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 shrink-0">
             <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
                   <div className="flex items-center gap-2">
                      <Clock className="w-5 h-5 text-rose-400 shrink-0" />
                      <h3 className="text-base font-bold text-white tracking-tight">Near Expiry Alarms (&lt; 90 Days)</h3>
                   </div>
                </div>
                <div className="p-4 divide-y divide-white/5 space-y-3.5 flex-1 overflow-y-auto">
                   {stockAlerts.nearExpiry.map((item, idx) => (
                      <div 
                        key={`${item.code}-${item.batch || idx}`} 
                        onClick={() => openBatchTraceability(item.batch)}
                        className="flex justify-between items-center pt-2 first:pt-0 p-1.5 rounded-lg hover:bg-white/5 border border-transparent hover:border-teal-500/30 transition-all cursor-pointer group"
                        title="Click to track down to batch and vendor details"
                      >
                         <div>
                            <p className="text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors">{item.name} <span className="font-mono text-xs text-rose-400">({item.daysLeft} days left)</span></p>
                            <div className="flex gap-4 text-[10px] text-slate-500 mt-1">
                               <span>Batch: <span className="font-mono text-white">{item.batch}</span></span>
                               <span>Exp: <span className="font-mono text-white">{item.expDate}</span></span>
                               <span>Supplier: <span className="text-slate-300">{item.supplier}</span></span>
                            </div>
                         </div>
                         <div className="text-right flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <div className="font-mono text-xs mr-2">
                               <p className="text-white font-bold">{item.qty} Qty</p>
                               <p className="text-slate-500">Val: ₹{item.qty * item.mrp}</p>
                            </div>
                            <button
                              onClick={() => openBatchTraceability(item.batch)}
                              className="px-2 py-1 bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-black rounded text-[10px] font-bold uppercase transition-all border border-cyan-500/20 shadow-sm flex items-center gap-1"
                              title="Track batch formulation and supplier dossier"
                            >
                              <PackageSearch className="w-3 h-3" /> Track
                            </button>
                            <button
                              onClick={() => handleRTC(item.code)}
                              className="px-2 py-1 bg-amber-500/10 hover:bg-amber-500 text-amber-400 hover:text-white rounded text-[10px] font-bold uppercase transition-all border border-amber-500/20 shadow-sm"
                            >
                              RTC Return
                            </button>
                         </div>
                      </div>
                   ))}
                   {stockAlerts.nearExpiry.length === 0 && (
                      <p className="text-center py-8 text-xs text-slate-500 italic">No batches expiring in the next 90 days.</p>
                   )}
                </div>
             </div>

             {/* Expired stock panel */}
             <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex flex-col">
                <div className="p-4 border-b border-white/10 bg-black/20 flex justify-between items-center">
                   <div className="flex items-center gap-2">
                      <AlertTriangle className="w-5 h-5 text-red-500 shrink-0" />
                      <h3 className="text-base font-bold text-white tracking-tight">Expired Stock (Voucher Action Required)</h3>
                   </div>
                </div>
                <div className="p-4 divide-y divide-white/5 space-y-3.5 flex-1 overflow-y-auto">
                   {stockAlerts.expired.map((item, idx) => (
                      <div 
                        key={`${item.code}-${item.batch || idx}`} 
                        onClick={() => openBatchTraceability(item.batch)}
                        className="flex justify-between items-center pt-2 first:pt-0 p-1.5 rounded-lg hover:bg-white/5 border border-transparent hover:border-teal-500/30 transition-all cursor-pointer group"
                        title="Click to track down to batch and vendor details"
                      >
                         <div>
                            <p className="text-sm font-semibold text-white group-hover:text-cyan-300 transition-colors">{item.name} <span className="text-[10px] bg-red-500/20 text-red-400 rounded-full px-2 py-0.5 font-bold uppercase tracking-wide ml-1.5">Expired</span></p>
                            <div className="flex gap-4 text-[10px] text-slate-500 mt-1">
                               <span>Batch: <span className="font-mono text-cyan-300 font-bold">{item.batch}</span></span>
                               <span>ExpDate: <span className="font-mono text-red-400">{item.expDate}</span></span>
                               <span>Supplier: <span className="text-slate-300 font-medium">{item.supplier}</span></span>
                            </div>
                         </div>
                         <div className="text-right flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                            <div className="font-mono text-xs mr-2">
                               <p className="text-red-400 font-bold">{item.qty} Qty</p>
                               <p className="text-slate-500">Loss: ₹{item.loss}</p>
                            </div>
                            <div className="flex flex-col gap-1">
                               <button
                                 onClick={() => openBatchTraceability(item.batch)}
                                 className="px-2 py-1 bg-cyan-500/10 hover:bg-cyan-500 text-cyan-300 hover:text-black rounded text-[9px] font-bold uppercase transition-all border border-cyan-500/20 flex items-center justify-center gap-1 shadow-sm"
                                 title="Track batch and vendor dossier"
                               >
                                 <PackageSearch className="w-3 h-3" /> Track
                               </button>
                               <button
                                 onClick={() => handleRTC(item.code)}
                                 className="px-2 py-1 bg-teal-600/20 hover:bg-teal-600 hover:text-white text-teal-400 rounded text-[9px] font-bold uppercase transition-all"
                               >
                                 Debit Note To Vendor
                               </button>
                               <button
                                 onClick={() => handleWriteOff(item.code)}
                                 className="px-2 py-1 bg-red-500/15 hover:bg-red-500 hover:text-white text-red-400 rounded text-[9px] font-bold uppercase transition-all"
                               >
                                 Write-off Asset
                               </button>
                            </div>
                         </div>
                      </div>
                   ))}
                   {stockAlerts.expired.length === 0 && (
                      <p className="text-center py-8 text-xs text-slate-500 italic">No expired stock currently stored in godowns or branches!</p>
                   )}
                </div>
             </div>
          </div>
        </div>
      )}

      {/* RENDER ACTIVITY FEED */}
      {activeSubView === "Activity Feed" && (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 flex flex-col flex-1 min-h-0 overflow-y-auto">
          <div className="flex justify-between items-center mb-6">
             <h3 className="text-base font-bold text-white tracking-tight flex items-center gap-2">
                <Clock className="w-5 h-5 text-teal-400 shrink-0" /> Real-time System Audit Trailing
             </h3>
             <span className="text-[10px] uppercase font-mono px-2 py-1 rounded bg-teal-500/10 text-teal-400 border border-teal-500/20 tracking-wider">SECURE DB SYNCING</span>
          </div>
          
          <div className="flex-1 space-y-6 relative border-l border-white/10 ml-4 pl-6">
             {auditTrails.map((trail, index) => {
                const Icon = trail.icon;
                return (
                   <div key={index} className="relative group">
                      {/* Timeline Dot with matching icon */}
                      <div className={`absolute -left-[37px] top-0 w-8 h-8 rounded-full border border-white/10 flex items-center justify-center shadow-lg cursor-pointer ${trail.color} translate-y-1 z-10 transition-transform group-hover:scale-110`}>
                         <Icon className="w-4 h-4" />
                      </div>
                      <div className="bg-white/5 border border-white/5 p-4 rounded-xl hover:bg-white/10 hover:border-white/10 transition-colors">
                         <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-1.5">
                            <span className="text-sm font-semibold text-white tracking-tight group-hover:text-teal-400 transition-colors">{trail.action}</span>
                            <span className="text-xs text-slate-500 font-mono flex items-center gap-1.5 shrink-0">
                               <Clock className="w-3.5 h-3.5" />
                               {trail.time}
                            </span>
                         </div>
                         <div className="flex flex-wrap gap-2 items-center mt-3 text-xs">
                            <span className="text-slate-400 flex items-center gap-1">
                               <User className="w-3.5 h-3.5 text-slate-500" />
                               Actor: <span className="text-slate-200 font-medium">{trail.user}</span>
                            </span>
                            <span className="text-slate-600">•</span>
                            <span className="text-slate-400">
                               Module: <span className="bg-white/10 text-slate-300 font-semibold px-2 py-0.5 rounded text-[10px] uppercase">{trail.module}</span>
                            </span>
                            <span className="text-slate-600">•</span>
                            <span className="text-slate-500 text-[10px] font-mono">Status: Verified Signature</span>
                         </div>
                      </div>
                   </div>
                );
             })}
          </div>
        </div>
      )}

    </div>
  );
}
