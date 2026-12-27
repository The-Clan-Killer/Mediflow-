import { 
  Plus, 
  UserPlus, 
  Box, 
  CreditCard, 
  FileText, 
  Download, 
  Calendar, 
  PanelLeft, 
  PanelLeftClose,
  Keyboard,
  ChevronRight
} from 'lucide-react';
import { ErpKeyBadge } from './common/ErpKeyBadge';

interface QuickActionItem {
  label: string;
  view: string;
  subView: string;
  keyLabel: string;
  modifier: 'none' | 'alt' | 'ctrl';
  shortcutModal: string;
  tooltip: string;
  highlight?: boolean;
}

const quickActions: QuickActionItem[] = [
  { 
    label: 'New Bill', 
    view: 'Sales', 
    subView: 'Retail Billing', 
    keyLabel: 'F1', 
    modifier: 'none', 
    shortcutModal: 'F1', 
    highlight: true, 
    tooltip: 'F1: Retail Billing POS Workspace' 
  },
  { 
    label: 'Date', 
    view: 'Settings', 
    subView: 'Company Settings', 
    keyLabel: 'F2', 
    modifier: 'none', 
    shortcutModal: 'CHANGE_DATE', 
    tooltip: 'F2 (Direct Key): Workstation Date Selector' 
  },
  { 
    label: 'Period', 
    view: 'Settings', 
    subView: 'Company Settings', 
    keyLabel: 'F2', 
    modifier: 'alt', 
    shortcutModal: 'CHANGE_PERIOD', 
    tooltip: 'Alt+F2 (Single Underline): Change Financial Period & Date Range' 
  },
  { 
    label: 'Customer', 
    view: 'Customers', 
    subView: 'Customer Master', 
    keyLabel: 'F3', 
    modifier: 'none', 
    shortcutModal: 'F3', 
    tooltip: 'F3: Customer Master Registration' 
  },
  { 
    label: 'Stock', 
    view: 'Inventory', 
    subView: 'Item Master', 
    keyLabel: 'F4', 
    modifier: 'none', 
    shortcutModal: 'F4', 
    tooltip: 'F4: Medicine Stock & Item Master' 
  },
  { 
    label: 'Vouchers', 
    view: 'Vouchers', 
    subView: 'All Vouchers Register', 
    keyLabel: 'F10', 
    modifier: 'none', 
    shortcutModal: '', 
    tooltip: 'F10: Dedicated Voucher Management Suite' 
  },
  { 
    label: 'Reports', 
    view: 'Financial Dashboard', 
    subView: 'Overview', 
    keyLabel: 'F6', 
    modifier: 'none', 
    shortcutModal: 'F6', 
    tooltip: 'F6: Financial Reports & Ledger Preview' 
  },
];

export default function Topbar({ 
  activeView = 'Dashboard',
  activeSubView = "Today's Summary",
  setActiveView,
  setActiveSubView,
  isSidebarOpen = false,
  setIsSidebarOpen
}: { 
  activeView?: string;
  activeSubView?: string;
  setActiveView: (view: string) => void;
  setActiveSubView: (sub: string) => void;
  isSidebarOpen?: boolean;
  setIsSidebarOpen?: (open: boolean | ((prev: boolean) => boolean)) => void;
}) {

  return (
    <div className="flex flex-col shrink-0 z-10 sticky top-0 border-b border-white/10 bg-[#0d1527]">
      {/* High-Density Desktop Function Bar & Breadcrumb Strip */}
      <div className="h-9 px-3 flex items-center justify-between gap-3 text-xs">
        
        {/* Left: Navigation Toggle & Breadcrumb */}
        <div className="flex items-center gap-2 min-w-0">
          {setIsSidebarOpen && (
            <button
              onClick={() => setIsSidebarOpen(prev => !prev)}
              className={`flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-medium border transition-colors cursor-pointer shrink-0 ${
                isSidebarOpen
                  ? 'bg-white/10 text-slate-200 border-white/15 hover:bg-white/15'
                  : 'bg-teal-500/20 text-teal-300 border-teal-500/40 hover:bg-teal-500/30'
              }`}
              title="Toggle sidebar menu: Alt+M (Single Underline M) or Ctrl+B"
            >
              {isSidebarOpen ? <PanelLeftClose className="w-3.5 h-3.5 text-teal-400" /> : <PanelLeft className="w-3.5 h-3.5 text-teal-400" />}
              <span className="hidden sm:inline">Nav</span>
              <ErpKeyBadge keyLabel="M" modifier="alt" size="xs" />
            </button>
          )}

          {/* Clean Breadcrumb (no unnecessary pills) */}
          <div className="flex items-center gap-1 text-[11px] font-mono text-slate-400 truncate">
            <span className="text-slate-300 font-semibold">{activeView}</span>
            {activeSubView && activeSubView !== activeView && (
              <>
                <ChevronRight className="w-3 h-3 text-slate-600 shrink-0" />
                <span className="text-teal-300 truncate">{activeSubView}</span>
              </>
            )}
          </div>
        </div>

        {/* Center: Function Key Strip with ERP Standard Notation */}
        <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar py-0.5">
          {quickActions.map((action, idx) => (
            <button
              key={`${action.keyLabel}-${action.modifier}-${idx}`}
              onClick={() => {
                if (action.shortcutModal === 'CHANGE_DATE' || action.shortcutModal === 'CHANGE_PERIOD') {
                  window.dispatchEvent(new CustomEvent('mediflow-trigger-modal', { detail: { shortcut: action.shortcutModal } }));
                } else {
                  setActiveView(action.view);
                  setActiveSubView(action.subView);
                  if (action.shortcutModal) {
                    window.dispatchEvent(new CustomEvent('mediflow-trigger-modal', { detail: { shortcut: action.shortcutModal } }));
                  }
                }
              }}
              title={action.tooltip}
              className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-sans font-medium transition-colors whitespace-nowrap cursor-pointer ${
                action.highlight 
                  ? 'bg-teal-600 text-white shadow-sm hover:bg-teal-500' 
                  : 'bg-white/5 border border-white/10 text-slate-300 hover:bg-white/15'
              }`}
            >
              <ErpKeyBadge 
                keyLabel={action.keyLabel} 
                modifier={action.modifier} 
                size="xs"
              />
              <span className="text-white text-[11px]">{action.label}</span>
            </button>
          ))}
        </div>

        {/* Right: Quick Utility Actions */}
        <div className="flex items-center gap-1.5 shrink-0">
          <button 
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mediflow-trigger-modal', { detail: { shortcut: 'SHORTCUTS' } }))}
            className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono text-slate-300 bg-white/5 hover:bg-white/10 border border-white/10 transition-colors cursor-pointer"
            title="Master keyboard shortcuts directory: Alt+K (Single Underline K)"
          >
            <Keyboard className="w-3 h-3 text-cyan-400" />
            <span className="hidden md:inline">Keys</span>
            <ErpKeyBadge keyLabel="K" modifier="alt" size="xs" />
          </button>

          <button 
            type="button"
            onClick={() => window.dispatchEvent(new CustomEvent('mediflow-trigger-export'))}
            className="flex items-center gap-1.5 px-2 py-1 rounded text-[11px] font-mono font-semibold bg-teal-500/20 hover:bg-teal-500 text-teal-300 hover:text-black border border-teal-500/30 transition-colors cursor-pointer"
            title="Export reports, ledgers & statements (F7)"
          >
            <Download className="w-3 h-3" />
            <span>Export</span>
            <ErpKeyBadge keyLabel="F7" modifier="none" size="xs" />
          </button>
        </div>
      </div>
    </div>
  );
}
