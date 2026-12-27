import React, { useState, useEffect, useMemo } from 'react';
import { 
  Landmark, 
  Receipt, 
  Tag, 
  Sparkles, 
  FileSpreadsheet, 
  Percent, 
  FileText, 
  FileCheck,
  CheckCircle,
  Building2,
  Calendar
} from 'lucide-react';
import { getStoreData, KEYS } from '../../lib/dataStore';
import { GstInvoicesSection } from './gst/GstInvoicesSection';
import { HsnManagementSection } from './gst/HsnManagementSection';
import { BatchAdjustmentsSection } from './gst/BatchAdjustmentsSection';
import { ExcelImportHubSection } from './gst/ExcelImportHubSection';
import { TaxSummarySection } from './gst/TaxSummarySection';
import { GstrReportsSection } from './gst/GstrReportsSection';
import { GstReconciliationSection } from './gst/GstReconciliationSection';

export function GstCenterView({ activeSubView: parentActiveSubView }: { activeSubView?: string }) {
  const [activeTab, setActiveTab] = useState('GST Invoices');
  const [toast, setToast] = useState<string | null>(null);

  // Storage states for live global metrics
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

  // Sync with parent active subview
  useEffect(() => {
    if (parentActiveSubView) {
      if (parentActiveSubView === 'GSTR Reports' || parentActiveSubView === 'GST Report') {
        setActiveTab('GSTR Reports');
      } else if (parentActiveSubView === 'Spreadsheet Import' || parentActiveSubView === 'Excel Import') {
        setActiveTab('Spreadsheet Import');
      } else {
        setActiveTab(parentActiveSubView);
      }
    }
  }, [parentActiveSubView]);

  const triggerToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  // Real-time calculated global tax statistics
  const globalGstMetrics = useMemo(() => {
    const outputTax = sales.reduce((sum, s) => sum + (Number(s.taxAmount) || 0), 0);
    const sourcedItc = purchases.reduce((sum, p) => sum + (Number(p.cgst) || 0) + (Number(p.sgst) || 0) + (Number(p.igst) || 0), 0);
    const netPayable = Math.max(0, outputTax - sourcedItc);

    return {
      outputTax,
      sourcedItc,
      netPayable
    };
  }, [sales, purchases]);

  const navItems = [
    { id: 'GST Invoices', label: 'GST Invoices', icon: Receipt, badge: sales.length ? String(sales.length) : undefined, group: 'Invoicing' },
    { id: 'HSN Management', label: 'HSN Directory', icon: Tag, group: 'Invoicing' },
    { id: 'Spreadsheet Import', label: 'Excel Import Hub', icon: FileSpreadsheet, group: 'Automation' },
    { id: 'Batch Adjustments', label: 'Period Discounts', icon: Sparkles, group: 'Automation' },
    { id: 'Tax Summary', label: 'Tax Liability & ITC', icon: Percent, group: 'Compliance' },
    { id: 'GST Reconciliation', label: 'GSTR-2B ITC Recon', icon: FileCheck, badge: 'Match', group: 'Compliance' },
    { id: 'GSTR Reports', label: 'GSTR Return Filing', icon: FileText, group: 'Compliance' }
  ];

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 overflow-hidden relative">
      {/* Toast Alert overlay */}
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-indigo-950/90 border border-indigo-500/50 text-indigo-300 font-bold px-4 py-2 rounded-xl shadow-2xl flex items-center gap-2 text-xs backdrop-blur-md animate-fade-in font-mono">
          <CheckCircle className="w-4 h-4 text-indigo-400" />
          {toast}
        </div>
      )}

      {/* Top Horizontal Bar (Minimal Space Navigation & Summary) */}
      <div className="bg-slate-900 border-b border-white/10 px-4 py-2 flex flex-col lg:flex-row items-center justify-between gap-3 shrink-0 shadow-lg">
        
        {/* Left Identity & Company Info */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-indigo-600/20 border border-indigo-500/30 flex items-center justify-center shrink-0">
            <Landmark className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="leading-tight">
            <h2 className="text-xs font-black uppercase tracking-wider text-white font-mono">GST Center</h2>
          </div>
        </div>

        {/* Center: Horizontal Navigation Tabs */}
        <div className="flex items-center gap-1 bg-black/40 border border-white/5 p-1 rounded-lg overflow-x-auto max-w-full hide-scrollbar">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-all whitespace-nowrap group ${
                  isActive 
                    ? "bg-indigo-600 text-white shadow-md font-bold" 
                    : "text-slate-400 hover:text-white hover:bg-white/5"
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'}`} />
                <span>{item.label}</span>
                {item.badge && (
                  <span className={`px-1.5 py-0.2 rounded text-[9px] font-black uppercase tracking-wider ${
                    isActive ? "bg-white/20 text-white" : "bg-white/10 text-slate-400"
                  }`}>
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Right: Compact Real-time KPI Ribbon */}
        <div className="flex items-center gap-2 font-mono text-[10px] bg-black/40 border border-white/5 px-2 py-1 rounded-lg shrink-0">
          <div className="px-2 border-r border-white/10 text-right">
            <span className="text-[8px] text-slate-500 block uppercase font-bold">Output</span>
            <span className="text-rose-400 font-extrabold">₹{Math.round(globalGstMetrics.outputTax).toLocaleString('en-IN')}</span>
          </div>
          <div className="px-2 border-r border-white/10 text-right">
            <span className="text-[8px] text-slate-500 block uppercase font-bold">ITC</span>
            <span className="text-emerald-400 font-extrabold">₹{Math.round(globalGstMetrics.sourcedItc).toLocaleString('en-IN')}</span>
          </div>
          <div className="px-2 text-right">
            <span className="text-[8px] text-slate-500 block uppercase font-bold">Net Due</span>
            <span className="text-white font-extrabold">₹{Math.round(globalGstMetrics.netPayable).toLocaleString('en-IN')}</span>
          </div>
        </div>
      </div>

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
        <div className="flex-1 flex flex-col min-h-0 overflow-y-auto">
          {activeTab === 'GST Invoices' && (
            <GstInvoicesSection triggerToast={triggerToast} />
          )}
          {activeTab === 'HSN Management' && (
            <HsnManagementSection triggerToast={triggerToast} />
          )}
          {activeTab === 'Batch Adjustments' && (
            <BatchAdjustmentsSection triggerToast={triggerToast} />
          )}
          {activeTab === 'Spreadsheet Import' && (
            <ExcelImportHubSection triggerToast={triggerToast} />
          )}
          {activeTab === 'Tax Summary' && (
            <TaxSummarySection />
          )}
          {activeTab === 'GST Reconciliation' && (
            <GstReconciliationSection triggerToast={triggerToast} />
          )}
          {activeTab === 'GSTR Reports' && (
            <GstrReportsSection triggerToast={triggerToast} />
          )}
        </div>
      </div>
    </div>
  );
}
