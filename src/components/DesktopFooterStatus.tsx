import React from 'react';
import { 
  Plus, 
  Calendar, 
  UserPlus, 
  Box, 
  CreditCard, 
  Receipt, 
  Download, 
  ShoppingCart, 
  Truck, 
  Layers, 
  Settings, 
  Sliders, 
  Building2, 
  PanelLeft, 
  Search, 
  Keyboard, 
  Check, 
  Printer, 
  X,
  HelpCircle
} from 'lucide-react';
import { ErpKeyBadge } from './common/ErpKeyBadge';

export interface ShortcutAction {
  keyLabel: string;
  modifier: 'none' | 'alt' | 'ctrl' | 'esc';
  label: string;
  tooltip: string;
  icon?: React.ElementType;
  onClick: () => void;
}

interface DesktopFooterStatusProps {
  onNavigateView: (view: string, subView?: string) => void;
  onToggleSidebar?: () => void;
  isSidebarOpen?: boolean;
}

export function DesktopFooterStatus({
  onNavigateView,
  onToggleSidebar,
  isSidebarOpen = false
}: DesktopFooterStatusProps) {

  const triggerModal = (shortcut: string) => {
    window.dispatchEvent(new CustomEvent('mediflow-trigger-modal', { detail: { shortcut } }));
  };

  const triggerExport = () => {
    window.dispatchEvent(new CustomEvent('mediflow-trigger-export'));
  };

  const triggerPrint = () => {
    window.dispatchEvent(new CustomEvent('mediflow-trigger-print'));
  };

  const triggerSave = () => {
    window.dispatchEvent(new CustomEvent('mediflow-fast-save'));
  };

  const focusSearch = () => {
    const searchInput = document.getElementById('global-search-input');
    if (searchInput) {
      searchInput.focus();
    }
  };

  const triggerEscape = () => {
    // Close any open modals or clear selection
    window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', code: 'Escape', bubbles: true }));
  };

  const shortcuts: ShortcutAction[] = [
    {
      keyLabel: 'F1',
      modifier: 'none',
      label: 'Bill',
      tooltip: 'F1: Retail Billing POS Workspace',
      icon: Plus,
      onClick: () => {
        onNavigateView('Sales', 'Retail Billing');
        triggerModal('F1');
      }
    },
    {
      keyLabel: 'F2',
      modifier: 'none',
      label: 'Date',
      tooltip: 'F2 (Direct Key): Workstation Date Selector',
      icon: Calendar,
      onClick: () => triggerModal('CHANGE_DATE')
    },
    {
      keyLabel: 'F2',
      modifier: 'alt',
      label: 'Period',
      tooltip: 'Alt+F2 (Single Underline): Change Financial Period & Date Range',
      icon: Calendar,
      onClick: () => triggerModal('CHANGE_PERIOD')
    },
    {
      keyLabel: 'F3',
      modifier: 'none',
      label: 'Customer',
      tooltip: 'F3: Customer Master Registration',
      icon: UserPlus,
      onClick: () => triggerModal('F3')
    },
    {
      keyLabel: 'F4',
      modifier: 'none',
      label: 'Stock',
      tooltip: 'F4: Medicine Stock & Item Master',
      icon: Box,
      onClick: () => triggerModal('F4')
    },
    {
      keyLabel: 'F5',
      modifier: 'none',
      label: 'Payment',
      tooltip: 'F5: Payment Voucher Entry (VEGE)',
      icon: CreditCard,
      onClick: () => triggerModal('F5')
    },
    {
      keyLabel: 'F6',
      modifier: 'none',
      label: 'Receipt',
      tooltip: 'F6: Receipt Voucher Entry (VEGE)',
      icon: Receipt,
      onClick: () => triggerModal('F6_RECEIPT')
    },
    {
      keyLabel: 'F7',
      modifier: 'none',
      label: 'Export',
      tooltip: 'F7: Global Export & Reports Utility',
      icon: Download,
      onClick: triggerExport
    },
    {
      keyLabel: 'F8',
      modifier: 'none',
      label: 'Sales',
      tooltip: 'F8: Sales Invoices & Billing Register',
      icon: ShoppingCart,
      onClick: () => onNavigateView('Sales', 'Invoices & Billing')
    },
    {
      keyLabel: 'F9',
      modifier: 'none',
      label: 'Purchase',
      tooltip: 'F9: Purchase Sourcing & Inward GRN',
      icon: Truck,
      onClick: () => onNavigateView('Purchase', 'Purchase Invoices')
    },
    {
      keyLabel: 'F10',
      modifier: 'none',
      label: 'Vouchers',
      tooltip: 'F10: Dedicated Voucher Management Suite',
      icon: Layers,
      onClick: () => onNavigateView('Vouchers', 'All Vouchers Register')
    },
    {
      keyLabel: 'F11',
      modifier: 'none',
      label: 'Settings',
      tooltip: 'F11: Company Settings & Preferences',
      icon: Settings,
      onClick: () => onNavigateView('Settings', 'Company Settings')
    },
    {
      keyLabel: 'F12',
      modifier: 'none',
      label: 'Config',
      tooltip: 'F12: ERP Hardware & Barcode Configuration',
      icon: Sliders,
      onClick: () => triggerModal('F12')
    },
    {
      keyLabel: 'C',
      modifier: 'alt',
      label: '+Ledger',
      tooltip: 'Alt+C (Single Underline): Fast Inline Ledger Creation',
      icon: Building2,
      onClick: () => triggerModal('INLINE_LEDGER')
    },
    {
      keyLabel: 'M',
      modifier: 'alt',
      label: 'Nav',
      tooltip: 'Alt+M (Single Underline): Toggle Collapsible Left Navigation',
      icon: PanelLeft,
      onClick: () => {
        if (onToggleSidebar) onToggleSidebar();
        else window.dispatchEvent(new CustomEvent('mediflow-toggle-sidebar'));
      }
    },
    {
      keyLabel: 'S',
      modifier: 'alt',
      label: 'Search',
      tooltip: 'Alt+S (Single Underline): Focus Global Search',
      icon: Search,
      onClick: focusSearch
    },
    {
      keyLabel: 'A',
      modifier: 'ctrl',
      label: 'Save',
      tooltip: 'Ctrl+A (Double Underline): Fast Accept & Save Active Voucher / Record',
      icon: Check,
      onClick: triggerSave
    },
    {
      keyLabel: 'P',
      modifier: 'ctrl',
      label: 'Print',
      tooltip: 'Ctrl+P (Double Underline): Print Current Document / Voucher Slip',
      icon: Printer,
      onClick: triggerPrint
    },
    {
      keyLabel: 'K',
      modifier: 'alt',
      label: 'Keys',
      tooltip: 'Alt+K (Single Underline): Master Keyboard Accelerator Directory',
      icon: Keyboard,
      onClick: () => triggerModal('SHORTCUTS')
    },
    {
      keyLabel: 'Esc',
      modifier: 'esc',
      label: 'Close',
      tooltip: 'Esc: Close Active Dialog or Return to Dashboard',
      icon: X,
      onClick: triggerEscape
    }
  ];

  return (
    <footer 
      role="toolbar" 
      aria-label="Desktop shortcut and status bar"
      className="h-8 bg-[#050811] border-t border-white/10 px-2 flex items-center justify-between text-xs select-none z-30 shrink-0 font-sans"
    >
      {/* Left: System Status Badge */}
      <div 
        className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-mono font-medium text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 shrink-0 cursor-default"
        title="System status: Local Storage DB online and auto-synchronized"
      >
        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
        <span className="hidden sm:inline">Online · DB Synced</span>
        <span className="sm:hidden">Online</span>
      </div>

      {/* Center: High-Contrast Function Key Strip (Single-Line Desktop Ribbon) */}
      <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar py-0.5 px-2 min-w-0 flex-1">
        {shortcuts.map((item, idx) => {
          return (
            <button
              key={`${item.keyLabel}-${item.modifier}-${idx}`}
              type="button"
              onClick={item.onClick}
              title={item.tooltip}
              className="group flex items-center gap-1.5 px-1.5 py-0.5 rounded text-[11px] font-sans font-medium text-slate-300 hover:text-white bg-white/5 hover:bg-white/10 active:scale-95 border border-white/5 hover:border-white/20 transition-all cursor-pointer whitespace-nowrap shrink-0"
            >
              {/* Universal ERP Key Badge (Plain = Direct, Single Underline = Alt, Double Underline = Ctrl) */}
              <ErpKeyBadge 
                keyLabel={item.keyLabel} 
                modifier={item.modifier} 
                size="xs"
              />

              {/* Action Label */}
              <span className="text-[10px] sm:text-[11px] font-medium tracking-tight text-slate-200 group-hover:text-white">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Right: ERP Notation Guide & System Version */}
      <div className="hidden lg:flex items-center gap-2 pl-2 text-[10px] font-mono text-slate-400 shrink-0 border-l border-white/10">
        <button
          type="button"
          onClick={() => triggerModal('SHORTCUTS')}
          className="flex items-center gap-1 px-1.5 py-0.5 rounded hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors cursor-pointer"
          title="ERP Notation: Plain = Direct Key | Single Underline = Alt+Key | Double Underline = Ctrl+Key. Click to view all shortcuts."
        >
          <span className="text-teal-400">Plain</span>
          <span className="text-slate-600">/</span>
          <span className="text-amber-400 underline decoration-amber-400 decoration-1 underline-offset-2">Alt</span>
          <span className="text-slate-600">/</span>
          <span className="text-cyan-400 underline decoration-double decoration-cyan-400 decoration-1 underline-offset-2">Ctrl</span>
          <HelpCircle className="w-3 h-3 text-slate-500 ml-0.5" />
        </button>
        <span className="text-slate-600">|</span>
        <span className="text-slate-300 font-semibold">MediFlow ERP</span>
        <span>v2.4</span>
      </div>
    </footer>
  );
}
