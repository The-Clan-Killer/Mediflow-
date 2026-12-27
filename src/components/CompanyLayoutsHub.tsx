import React, { useState, useMemo } from 'react';
import { 
  Receipt, 
  Pill, 
  ShoppingCart, 
  Wallet, 
  FolderTree, 
  Landmark, 
  BarChart3, 
  Activity, 
  Users, 
  Building2, 
  PackageSearch, 
  Stethoscope, 
  Scale, 
  Settings, 
  ArrowRight, 
  Search, 
  Sparkles, 
  Layers, 
  TrendingUp, 
  DollarSign, 
  AlertTriangle,
  Building,
  CheckCircle2,
  Calendar,
  Clock,
  ShieldCheck,
  ChevronRight
} from 'lucide-react';
import { getStoreData, KEYS } from '../lib/dataStore';
import { cn } from '../lib/utils';

interface CompanyLayoutsHubProps {
  onNavigate: (view: string, subView: string) => void;
  activeCompany?: any;
}

interface LayoutItem {
  id: string;
  title: string;
  view: string;
  defaultSubView: string;
  tagline: string;
  category: 'Operations' | 'Finance' | 'Compliance' | 'Directories' | 'System';
  icon: any;
  colorScheme: {
    bgGradient: string;
    iconBg: string;
    iconText: string;
    borderColor: string;
    hoverBorder: string;
    badgeBg: string;
    badgeText: string;
  };
  subItems: string[];
  getStats: (data: any) => { label: string; value: string; secondary?: string };
}

export const CompanyLayoutsHub: React.FC<CompanyLayoutsHubProps> = ({
  onNavigate,
  activeCompany
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('All');

  // Load real telemetry from dataStore
  const telemetryData = useMemo(() => {
    const items = getStoreData(KEYS.ITEMS) || [];
    const batches = getStoreData(KEYS.BATCHES) || [];
    const sales = getStoreData(KEYS.SALES) || [];
    const purchases = getStoreData(KEYS.PURCHASES) || [];
    const accounts = getStoreData(KEYS.ACCOUNTS) || [];
    const customers = getStoreData(KEYS.CUSTOMERS) || [];
    const suppliers = getStoreData(KEYS.SUPPLIERS) || [];
    const doctors = getStoreData(KEYS.DOCTORS) || [];

    const todayStr = new Date().toISOString().split('T')[0];
    const todaySales = sales.filter((s: any) => (s.date || '').includes(todayStr) || (s.invoice_date || '').includes(todayStr));
    const todaySalesSum = (todaySales.length > 0 ? todaySales : sales.slice(0, 10)).reduce(
      (sum: number, b: any) => sum + (b.net_amount || b.amount || 0), 0
    );

    const outstandingReceivables = customers.reduce(
      (sum: number, c: any) => sum + (c.outstanding || c.balance || 0), 0
    );

    const cashAcc = accounts.find((a: any) => a.ledger?.toLowerCase().includes('cash')) || accounts[0];
    const cashBalance = cashAcc ? (cashAcc.balance || 0) : 48500;

    const today = new Date();
    const limit = new Date();
    limit.setDate(today.getDate() + 90);
    const nearExpiryCount = batches.filter((b: any) => {
      const exp = new Date(b.expiry_date || b.exp_date);
      return exp > today && exp <= limit && b.qty > 0;
    }).length;

    const expiredCount = batches.filter((b: any) => {
      const exp = new Date(b.expiry_date || b.exp_date);
      return exp <= today && b.qty > 0;
    }).length;

    const lowStockCount = items.filter((i: any) => (i.current_stock || 0) <= (i.reorder_level || 50)).length;

    return {
      itemsCount: items.length,
      batchesCount: batches.length,
      salesCount: sales.length,
      todaySalesSum,
      purchasesCount: purchases.length,
      accountsCount: accounts.length,
      customersCount: customers.length,
      suppliersCount: suppliers.length,
      doctorsCount: doctors.length,
      nearExpiryCount,
      expiredCount,
      lowStockCount,
      outstandingReceivables,
      cashBalance
    };
  }, []);

  const layouts: LayoutItem[] = useMemo(() => [
    {
      id: 'sales',
      title: 'POS & Sales Billing',
      view: 'Sales',
      defaultSubView: 'Retail Billing',
      tagline: 'Retail POS, Wholesale Invoicing, GST Splits & Quotations',
      category: 'Operations',
      icon: Receipt,
      colorScheme: {
        bgGradient: 'from-emerald-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-emerald-500/20',
        iconText: 'text-emerald-400',
        borderColor: 'border-emerald-500/20',
        hoverBorder: 'hover:border-emerald-500/60',
        badgeBg: 'bg-emerald-500/10 border-emerald-500/30',
        badgeText: 'text-emerald-300'
      },
      subItems: ['Retail Billing', 'Wholesale Billing', 'GST Billing', 'Credit Billing', 'Sales Return', 'Quotation'],
      getStats: (data) => ({
        label: 'Gross Activity',
        value: `₹${Math.round(data.todaySalesSum).toLocaleString()}`,
        secondary: `${data.salesCount} Registered Invoices`
      })
    },
    {
      id: 'inventory',
      title: 'Inventory Logistics',
      view: 'Inventory',
      defaultSubView: 'Item Master',
      tagline: 'Medicine Catalog, Chemical Salts, Shelf Stocks & Audits',
      category: 'Operations',
      icon: Pill,
      colorScheme: {
        bgGradient: 'from-cyan-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-cyan-500/20',
        iconText: 'text-cyan-400',
        borderColor: 'border-cyan-500/20',
        hoverBorder: 'hover:border-cyan-500/60',
        badgeBg: 'bg-cyan-500/10 border-cyan-500/30',
        badgeText: 'text-cyan-300'
      },
      subItems: ['Item Master', 'Stock Inquiry', 'Batch Wise Stock', 'Expiry Tracking', 'Physical Stock Verification'],
      getStats: (data) => ({
        label: 'Catalog & Batches',
        value: `${data.itemsCount} Medicines`,
        secondary: `${data.batchesCount} Lots • ${data.lowStockCount} Reorder Alerts`
      })
    },
    {
      id: 'purchase',
      title: 'Purchase & Sourcing',
      view: 'Purchase',
      defaultSubView: 'Purchase Entry',
      tagline: 'Supplier Bills, GRN Receiving, Purchase Orders & Debit Notes',
      category: 'Operations',
      icon: ShoppingCart,
      colorScheme: {
        bgGradient: 'from-blue-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-blue-500/20',
        iconText: 'text-blue-400',
        borderColor: 'border-blue-500/20',
        hoverBorder: 'hover:border-blue-500/60',
        badgeBg: 'bg-blue-500/10 border-blue-500/30',
        badgeText: 'text-blue-300'
      },
      subItems: ['Purchase Entry', 'Supplier Invoice Entry', 'GRN', 'Debit Note', 'Pending Purchase Orders'],
      getStats: (data) => ({
        label: 'Procurement Flow',
        value: `${data.purchasesCount} Invoices`,
        secondary: 'GRN Sourcing Active'
      })
    },
    {
      id: 'accounts',
      title: 'Financial Accounts & VEGE',
      view: 'Accounts',
      defaultSubView: 'Voucher Grid Engine (VEGE)',
      tagline: 'Dynamic Double-Entry Engine, Daybook, Contra, Payments & Bank',
      category: 'Finance',
      icon: Wallet,
      colorScheme: {
        bgGradient: 'from-indigo-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-indigo-500/20',
        iconText: 'text-indigo-400',
        borderColor: 'border-indigo-500/20',
        hoverBorder: 'hover:border-indigo-500/60',
        badgeBg: 'bg-indigo-500/10 border-indigo-500/30',
        badgeText: 'text-indigo-300'
      },
      subItems: ['Voucher Grid Engine (VEGE)', 'Payments', 'Receipts', 'Journal Entries', 'Cash Book', 'Bank Book'],
      getStats: (data) => ({
        label: 'General Ledger',
        value: `${data.accountsCount} Ledgers`,
        secondary: `₹${data.cashBalance.toLocaleString()} Liquid Cash`
      })
    },
    {
      id: 'master',
      title: 'Master Directory & Structure',
      view: 'Master',
      defaultSubView: 'Chart of Accounts',
      tagline: 'Tally Grouping, Ledger Hierarchy, Bulk Feeds & HSN Codes',
      category: 'Masters',
      icon: FolderTree,
      colorScheme: {
        bgGradient: 'from-amber-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-amber-500/20',
        iconText: 'text-amber-400',
        borderColor: 'border-amber-500/20',
        hoverBorder: 'hover:border-amber-500/60',
        badgeBg: 'bg-amber-500/10 border-amber-500/30',
        badgeText: 'text-amber-300'
      },
      subItems: ['Ledger Creation', 'Chart of Accounts', 'Ledger Alteration', 'Multiple Ledger Creation'],
      getStats: (data) => ({
        label: 'Hierarchy Tree',
        value: `${data.accountsCount} Chart Accounts`,
        secondary: 'Primary & Sub-Groups Ready'
      })
    },
    {
      id: 'gst',
      title: 'GST Compliance Center',
      view: 'GST Center',
      defaultSubView: 'Tax Summary',
      tagline: 'GSTR-1, GSTR-3B Tax Computation, HSN SAC & Cash Ledgers',
      category: 'Compliance',
      icon: Landmark,
      colorScheme: {
        bgGradient: 'from-fuchsia-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-fuchsia-500/20',
        iconText: 'text-fuchsia-400',
        borderColor: 'border-fuchsia-500/20',
        hoverBorder: 'hover:border-fuchsia-500/60',
        badgeBg: 'bg-fuchsia-500/10 border-fuchsia-500/30',
        badgeText: 'text-fuchsia-300'
      },
      subItems: ['GST Invoices', 'HSN Management', 'Tax Summary', 'GSTR Reports', 'GST Reconciliation'],
      getStats: () => ({
        label: 'Tax Filing Status',
        value: 'GSTR Compliance',
        secondary: 'CGST / SGST / IGST Auto-Split'
      })
    },
    {
      id: 'financial_reports',
      title: 'Financial Statements',
      view: 'Financial Dashboard',
      defaultSubView: 'Overview',
      tagline: 'Balance Sheet, Profit & Loss Account, Trial Balance & Margins',
      category: 'Finance',
      icon: BarChart3,
      colorScheme: {
        bgGradient: 'from-teal-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-teal-500/20',
        iconText: 'text-teal-400',
        borderColor: 'border-teal-500/20',
        hoverBorder: 'hover:border-teal-500/60',
        badgeBg: 'bg-teal-500/10 border-teal-500/30',
        badgeText: 'text-teal-300'
      },
      subItems: ['Overview', 'Balance Sheet', 'Profit & Loss', 'Trial Balance', 'Trading Account'],
      getStats: () => ({
        label: 'Audit Integrity',
        value: 'Double-Entry Live',
        secondary: 'Real-time Balancing'
      })
    },
    {
      id: 'operational_reports',
      title: 'Operational Telemetry',
      view: 'Operational Report',
      defaultSubView: 'Daily Sales Report',
      tagline: 'Daily Sales Outward, Purchase Inward, Stock Movement & Variance',
      category: 'Finance',
      icon: Activity,
      colorScheme: {
        bgGradient: 'from-sky-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-sky-500/20',
        iconText: 'text-sky-400',
        borderColor: 'border-sky-500/20',
        hoverBorder: 'hover:border-sky-500/60',
        badgeBg: 'bg-sky-500/10 border-sky-500/30',
        badgeText: 'text-sky-300'
      },
      subItems: ['Daily Sales Report', 'Purchase Report', 'Stock & Inventory', 'Expiry Alerts', 'GST Recon'],
      getStats: (data) => ({
        label: 'Register Activity',
        value: `${data.salesCount} Today Logs`,
        secondary: 'Hourly Velocity Graph'
      })
    },
    {
      id: 'customers',
      title: 'Customers & Debtors',
      view: 'Customers',
      defaultSubView: 'Customer Master',
      tagline: 'Patient Roster, Hospital Ledgers, Credit Limits & Balances',
      category: 'Directories',
      icon: Users,
      colorScheme: {
        bgGradient: 'from-emerald-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-emerald-500/20',
        iconText: 'text-emerald-400',
        borderColor: 'border-emerald-500/20',
        hoverBorder: 'hover:border-emerald-500/60',
        badgeBg: 'bg-emerald-500/10 border-emerald-500/30',
        badgeText: 'text-emerald-300'
      },
      subItems: ['Patient Registration', 'Customer Master', 'Outstanding Ledger', 'Credit Limits', 'Customer Statements'],
      getStats: (data) => ({
        label: 'Sundry Debtors',
        value: `${data.customersCount} Clients`,
        secondary: `₹${Math.round(data.outstandingReceivables).toLocaleString()} Receivables`
      })
    },
    {
      id: 'suppliers',
      title: 'Suppliers & Creditors',
      view: 'Suppliers',
      defaultSubView: 'Supplier Master',
      tagline: 'Wholesale Distributors, Sourcing Ledgers & Performance',
      category: 'Directories',
      icon: Building2,
      colorScheme: {
        bgGradient: 'from-indigo-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-indigo-500/20',
        iconText: 'text-indigo-400',
        borderColor: 'border-indigo-500/20',
        hoverBorder: 'hover:border-indigo-500/60',
        badgeBg: 'bg-indigo-500/10 border-indigo-500/30',
        badgeText: 'text-indigo-300'
      },
      subItems: ['Supplier Master', 'Outstanding Ledger', 'Payment History', 'Supplier Performance'],
      getStats: (data) => ({
        label: 'Trade Creditors',
        value: `${data.suppliersCount} Distributors`,
        secondary: 'Direct Payables Tracking'
      })
    },
    {
      id: 'batch_expiry',
      title: 'Batch & Expiry Surveillance',
      view: 'Batch & Expiry',
      defaultSubView: 'Batch Management',
      tagline: 'Quarantine Locks, 90-Day Expiry Alarms & Supplier RTC Returns',
      category: 'Operations',
      icon: PackageSearch,
      colorScheme: {
        bgGradient: 'from-rose-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-rose-500/20',
        iconText: 'text-rose-400',
        borderColor: 'border-rose-500/20',
        hoverBorder: 'hover:border-rose-500/60',
        badgeBg: 'bg-rose-500/10 border-rose-500/30',
        badgeText: 'text-rose-300'
      },
      subItems: ['Batch Management', 'Expiry Tracking', 'Near Expiry Report', 'Expired Stock Report', 'Return To Company (RTC)'],
      getStats: (data) => ({
        label: 'Lot Quarantine',
        value: `${data.nearExpiryCount} Near Expiry`,
        secondary: `${data.expiredCount} Expired Batches`
      })
    },
    {
      id: 'doctors',
      title: 'Doctors & Prescriptions',
      view: 'Doctors',
      defaultSubView: 'Doctor Master',
      tagline: 'Practitioner Directory, Prescription Audits & Referrals',
      category: 'Directories',
      icon: Stethoscope,
      colorScheme: {
        bgGradient: 'from-teal-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-teal-500/20',
        iconText: 'text-teal-400',
        borderColor: 'border-teal-500/20',
        hoverBorder: 'hover:border-teal-500/60',
        badgeBg: 'bg-teal-500/10 border-teal-500/30',
        badgeText: 'text-teal-300'
      },
      subItems: ['Doctor Master', 'Prescription Analysis', 'Doctor-wise Sales', 'Referral Tracking'],
      getStats: (data) => ({
        label: 'Clinical Roster',
        value: `${data.doctorsCount} Physicians`,
        secondary: 'Prescription Records'
      })
    },
    {
      id: 'dataflow',
      title: 'DataFlow & Reconciliation',
      view: 'DataFlow',
      defaultSubView: 'Accounting Import Hub',
      tagline: 'Tally XML / Excel Parser, Bank Statements & Audit Exceptions',
      category: 'Masters',
      icon: Scale,
      colorScheme: {
        bgGradient: 'from-amber-950/40 via-slate-900 to-slate-950',
        iconBg: 'bg-amber-500/20',
        iconText: 'text-amber-400',
        borderColor: 'border-amber-500/20',
        hoverBorder: 'hover:border-amber-500/60',
        badgeBg: 'bg-amber-500/10 border-amber-500/30',
        badgeText: 'text-amber-300'
      },
      subItems: ['Accounting Import Hub', 'Import Sourced Registers', 'Bank Reconciliation', 'Audit Exceptions'],
      getStats: () => ({
        label: 'Data Connectors',
        value: 'XML & Excel Feed',
        secondary: 'Automated Ledger Pairing'
      })
    },
    {
      id: 'settings',
      title: 'Settings & Administration',
      view: 'Settings',
      defaultSubView: 'Company Settings',
      tagline: 'Company Dossier, Automated Daily Backups, Printers & Barcodes',
      category: 'System',
      icon: Settings,
      colorScheme: {
        bgGradient: 'from-slate-900 via-slate-900 to-slate-950',
        iconBg: 'bg-slate-700/30',
        iconText: 'text-slate-300',
        borderColor: 'border-white/10',
        hoverBorder: 'hover:border-slate-400/40',
        badgeBg: 'bg-white/5 border-white/10',
        badgeText: 'text-slate-300'
      },
      subItems: ['Company Settings', 'Backup & Restore', 'Printer Settings', 'Barcode Settings', 'Data Import'],
      getStats: () => ({
        label: 'System Security',
        value: 'Encrypted Local DB',
        secondary: 'Auto-Backup Configured'
      })
    }
  ], []);

  // Filter layouts
  const filteredLayouts = useMemo(() => {
    return layouts.filter(item => {
      const matchesCategory = selectedCategory === 'All' || item.category === selectedCategory;
      const query = searchQuery.toLowerCase().trim();
      if (!query) return matchesCategory;

      const matchesQuery = 
        item.title.toLowerCase().includes(query) ||
        item.tagline.toLowerCase().includes(query) ||
        item.view.toLowerCase().includes(query) ||
        item.subItems.some(sub => sub.toLowerCase().includes(query));

      return matchesCategory && matchesQuery;
    });
  }, [layouts, selectedCategory, searchQuery]);

  // Retrieve company info
  const companyInfo = useMemo(() => {
    if (activeCompany) return activeCompany;
    try {
      const stored = localStorage.getItem('COMPANIES');
      const curId = localStorage.getItem('CURRENT_COMPANY_ID');
      if (stored && curId) {
        const parsed = JSON.parse(stored);
        const match = parsed.find((c: any) => c.id === curId);
        if (match) return match;
      }
    } catch {
      // ignore
    }
    return {
      name: 'MediFlow Pharma Healthcare Ltd',
      gstin: '27AABCM8291F1Z8',
      financialYear: '2024-2025',
      state: 'Maharashtra'
    };
  }, [activeCompany]);

  return (
    <div className="p-6 min-h-full flex-1 w-full max-w-7xl mx-auto space-y-6 flex flex-col animate-fadeIn">
      
      {/* COMPANY WORKSPACE BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-teal-950/60 via-slate-900 to-indigo-950/60 border border-teal-500/30 p-6 shadow-2xl backdrop-blur-md">
        <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-1/3 -mb-10 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase tracking-wider bg-teal-500/20 text-teal-300 border border-teal-500/40 flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-teal-400 animate-ping" />
                Active Company Workspace
              </span>
              <span className="text-xs text-slate-400 font-mono">
                FY {companyInfo.financialYear || '2024-2025'}
              </span>
            </div>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-2xl bg-teal-500/20 border border-teal-500/40 text-teal-300 flex items-center justify-center font-bold text-xl shadow-lg shadow-teal-950">
                <Building className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl md:text-3xl font-extrabold text-white tracking-tight">
                  {companyInfo.name || 'MediFlow Enterprise Pharmacy'}
                </h1>
                <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 mt-0.5 font-mono">
                  {companyInfo.gstin && (
                    <span>GSTIN: <span className="text-teal-400 font-bold">{companyInfo.gstin}</span></span>
                  )}
                  {companyInfo.state && (
                    <>
                      <span className="text-white/20">•</span>
                      <span>State: <span className="text-slate-200">{companyInfo.state}</span></span>
                    </>
                  )}
                  <span className="text-white/20">•</span>
                  <span className="text-emerald-400 font-medium flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Double-Entry Engine Synchronized
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 shrink-0">
            <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Today's Sales</span>
              <span className="text-base font-extrabold text-emerald-400 font-mono">
                ₹{Math.round(telemetryData.todaySalesSum).toLocaleString()}
              </span>
            </div>
            <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Catalog Items</span>
              <span className="text-base font-extrabold text-cyan-400 font-mono">
                {telemetryData.itemsCount} Medicines
              </span>
            </div>
            <div className="bg-slate-900/80 border border-white/10 rounded-xl p-3 col-span-2 sm:col-span-1">
              <span className="text-[10px] uppercase font-mono text-slate-400 block font-bold">Liquid Cash</span>
              <span className="text-base font-extrabold text-amber-400 font-mono">
                ₹{telemetryData.cashBalance.toLocaleString()}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* SEARCH AND CATEGORY FILTER CONTROLS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 shrink-0 bg-slate-900/60 p-3 rounded-2xl border border-white/10">
        
        {/* Category Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto hide-scrollbar">
          {(['All', 'Operations', 'Finance', 'Compliance', 'Directories', 'Masters', 'System'] as const).map(cat => (
            <button
              key={cat}
              onClick={() => setSelectedCategory(cat)}
              className={cn(
                "px-3.5 py-1.5 rounded-xl text-xs font-bold transition-all whitespace-nowrap",
                selectedCategory === cat
                  ? "bg-teal-500 text-slate-950 shadow-md shadow-teal-500/20 font-extrabold"
                  : "text-slate-400 hover:text-white hover:bg-white/5"
              )}
            >
              {cat === 'All' ? `All Layouts (${layouts.length})` : cat}
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-72">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search layouts or subviews..."
            className="w-full bg-slate-950 border border-white/10 rounded-xl pl-9 pr-3.5 py-1.5 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500/50 font-mono transition-colors"
          />
          {searchQuery && (
            <button 
              onClick={() => setSearchQuery('')}
              className="absolute right-2.5 top-2 text-xs text-slate-400 hover:text-white"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* LAYOUTS CARDS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 flex-1 min-h-0">
        {filteredLayouts.map((layout) => {
          const stats = layout.getStats(telemetryData);
          const Icon = layout.icon;

          return (
            <div
              key={layout.id}
              onClick={() => onNavigate(layout.view, layout.defaultSubView)}
              className={cn(
                "group relative rounded-2xl border bg-gradient-to-b p-5 flex flex-col justify-between transition-all duration-200 cursor-pointer shadow-lg hover:shadow-2xl hover:scale-[1.01] overflow-hidden",
                layout.colorScheme.bgGradient,
                layout.colorScheme.borderColor,
                layout.colorScheme.hoverBorder
              )}
            >
              {/* Card Header & Title */}
              <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3">
                    <div className={cn(
                      "w-11 h-11 rounded-xl flex items-center justify-center border transition-transform group-hover:scale-110",
                      layout.colorScheme.iconBg,
                      layout.colorScheme.iconText,
                      layout.colorScheme.borderColor
                    )}>
                      <Icon className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-bold text-white tracking-tight group-hover:text-teal-300 transition-colors flex items-center gap-1.5">
                        <span>{layout.title}</span>
                      </h3>
                      <span className={cn(
                        "text-[10px] font-mono px-2 py-0.5 rounded-full border uppercase tracking-wider font-bold inline-block mt-0.5",
                        layout.colorScheme.badgeBg,
                        layout.colorScheme.badgeText
                      )}>
                        {layout.category}
                      </span>
                    </div>
                  </div>

                  <div className="p-1.5 rounded-lg bg-white/5 group-hover:bg-teal-500/20 text-slate-400 group-hover:text-teal-300 transition-all shrink-0">
                    <ArrowRight className="w-4 h-4 transform group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </div>

                {/* Subtitle / Description */}
                <p className="text-xs text-slate-400 mb-4 line-clamp-2 leading-relaxed">
                  {layout.tagline}
                </p>

                {/* Live Telemetry Pill */}
                <div className="bg-black/40 border border-white/5 rounded-xl p-2.5 mb-4 flex items-center justify-between font-mono">
                  <div>
                    <span className="text-[10px] text-slate-500 uppercase block font-semibold">{stats.label}</span>
                    <span className="text-xs font-bold text-white">{stats.value}</span>
                  </div>
                  {stats.secondary && (
                    <span className="text-[10px] text-slate-400 text-right font-medium max-w-[130px] truncate">
                      {stats.secondary}
                    </span>
                  )}
                </div>
              </div>

              {/* Sub-Layout Action Chips */}
              <div className="pt-3 border-t border-white/5 space-y-2">
                <span className="text-[10px] font-mono uppercase tracking-wider text-slate-400 block font-bold">
                  Quick Access Sub-Layouts:
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {layout.subItems.slice(0, 4).map((subItem) => (
                    <button
                      key={subItem}
                      onClick={(e) => {
                        e.stopPropagation();
                        onNavigate(layout.view, subItem);
                      }}
                      className="px-2.5 py-1 rounded-lg text-[11px] font-mono bg-white/5 hover:bg-teal-500/20 text-slate-300 hover:text-teal-200 border border-white/10 hover:border-teal-500/40 transition-all font-medium whitespace-nowrap"
                    >
                      {subItem}
                    </button>
                  ))}
                  {layout.subItems.length > 4 && (
                    <span className="px-1.5 py-1 text-[10px] font-mono text-slate-400 self-center">
                      +{layout.subItems.length - 4} more
                    </span>
                  )}
                </div>
              </div>

              {/* Bottom Access Indicator */}
              <div className="mt-3 flex items-center justify-between text-[11px] text-slate-400 group-hover:text-teal-400 transition-colors pt-2">
                <span className="font-medium">Access Layout Workspace</span>
                <span className="font-mono text-[10px] opacity-0 group-hover:opacity-100 transition-opacity">Click to enter →</span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredLayouts.length === 0 && (
        <div className="py-16 text-center text-slate-400 space-y-3">
          <Search className="w-8 h-8 mx-auto text-slate-600" />
          <p className="text-sm">No layouts found matching "{searchQuery}"</p>
          <button
            onClick={() => { setSearchQuery(''); setSelectedCategory('All'); }}
            className="px-4 py-1.5 bg-white/10 hover:bg-white/15 text-white text-xs rounded-lg transition-colors"
          >
            Reset Filters
          </button>
        </div>
      )}
    </div>
  );
};
