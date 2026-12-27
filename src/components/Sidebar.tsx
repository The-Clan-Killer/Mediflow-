import { 
  Building2, 
  FileText, 
  LayoutDashboard, 
  Users, 
  Pill, 
  ShoppingCart, 
  Receipt, 
  PackageSearch,
  Wallet,
  BarChart3,
  Landmark,
  Stethoscope,
  ShieldCheck,
  Settings,
  ChevronRight,
  FolderTree,
  Activity,
  LogOut,
  Scale,
  PanelLeftClose,
  Layers
} from 'lucide-react';
import { useState, useEffect } from 'react';
import { cn } from '../lib/utils';
import { getStoreData, KEYS } from '../lib/dataStore';

export const navItems = [
  {
    title: 'Dashboard',
    icon: LayoutDashboard,
    subItems: ["Today's Summary", 'Sales Snapshot', 'Profit Snapshot', 'Alerts', 'Activity Feed']
  },
  {
    title: 'Master',
    icon: FolderTree,
    subItems: ['Ledger Creation', 'Ledger Alteration', 'Chart of Accounts', 'Multiple Ledger Creation']
  },
  {
    title: 'Inventory',
    icon: Pill,
    subItems: ['Item Master', 'Stock Inquiry', 'Batch Wise Stock', 'Expiry Tracking', 'Reorder Levels', 'Stock Adjustment', 'Stock Transfer', 'Physical Stock Verification']
  },
  {
    title: 'Purchase',
    icon: ShoppingCart,
    subItems: ['Purchase Entry', 'Purchase Return', 'Debit Note', 'Supplier Invoice Entry', 'GRN', 'Pending Purchase Orders']
  },
  {
    title: 'Sales',
    icon: Receipt,
    subItems: ['Retail Billing', 'Wholesale Billing', 'GST Billing', 'Credit Billing', 'Sales Return', 'Quotation', 'Delivery Challan']
  },
  {
    title: 'Vouchers',
    icon: Layers,
    subItems: [
      'All Vouchers Register',
      'Sales (F8)',
      'Purchase (F9)',
      'Sales Return (Alt+F8)',
      'Purchase Return (Alt+F9)',
      'Contra (F4)',
      'Payment (F5)',
      'Receipt (F6)',
      'Journal (F7)',
      'Stock Journal (Alt+F7)',
      'Physical Journal (Alt+F10)'
    ]
  },
  {
    title: 'Customers',
    icon: Users,
    subItems: ['Patient Registration', 'Customer Master', 'Outstanding Ledger', 'Credit Limits', 'Payment History', 'Customer Statements']
  },
  {
    title: 'Suppliers',
    icon: Building2,
    subItems: ['Supplier Master', 'Outstanding Ledger', 'Payment History', 'Purchase Analysis', 'Supplier Performance']
  },
  {
    title: 'Batch & Expiry',
    icon: PackageSearch,
    subItems: ['Batch Management', 'Expiry Tracking', 'Near Expiry Report', 'Expired Stock Report', 'Return To Company (RTC)']
  },
  {
    title: 'Accounts',
    icon: Wallet,
    subItems: ['Voucher Grid Engine (VEGE)', 'Import Vouchers/Masters', 'Journal Entries', 'Contra Entries', 'Receipts', 'Payments', 'Cash Book', 'Bank Book', 'Ledger Accounts']
  },
  {
    title: 'DataFlow',
    icon: Scale,
    subItems: ['Accounting Import Hub', 'Import Sourced Registers', 'Bank Reconciliation', 'Audit Exceptions']
  },
  {
    title: 'Financial Dashboard',
    icon: BarChart3,
    subItems: [
      'Overview', 
      'Trading Account', 
      'Profit & Loss', 
      'Trial Balance', 
      'Balance Sheet'
    ]
  },
  {
    title: 'Operational Report',
    icon: Activity,
    subItems: [
      'Daily Sales Report',
      'Purchase Report',
      'Stock & Inventory',
      'Expiry Alerts',
      'GST Recon'
    ]
  },
  {
    title: 'GST Center',
    icon: Landmark,
    subItems: ['GST Invoices', 'HSN Management', 'Tax Summary', 'GSTR Reports', 'GST Reconciliation']
  },
  {
    title: 'Doctors',
    icon: Stethoscope,
    subItems: ['Doctor Master', 'Prescription Analysis', 'Doctor-wise Sales', 'Referral Tracking']
  },
  {
    title: 'Users & Security',
    icon: ShieldCheck,
    subItems: ['User Management', 'Roles', 'Permissions', 'Login Logs', 'Audit Trail']
  },
  {
    title: 'Settings',
    icon: Settings,
    subItems: ['Company Settings', 'Printer Settings', 'Barcode Settings', 'Backup & Restore', 'Database Settings', 'User Profile', 'Data Import']
  }
];

export default function Sidebar({ 
  activeItem, 
  setActiveItem,
  activeSubView,
  setActiveSubView,
  onSwitchCompany,
  onClose
}: { 
  activeItem: string; 
  setActiveItem: (item: string) => void;
  activeSubView: string;
  setActiveSubView: (sub: string) => void;
  onSwitchCompany?: () => void;
  onClose?: () => void;
}) {
  const [expandedItem, setExpandedItem] = useState<string | null>('Dashboard');
  const [profileData, setProfileData] = useState(() => {
    const saved = getStoreData(KEYS.USER_PROFILE) || {};
    return {
      displayName: saved.displayName || 'Admin User',
      role: saved.role || 'Super Admin',
      avatarUrl: saved.avatarUrl || null,
    };
  });

  useEffect(() => {
    const loadProfile = () => {
      const saved = getStoreData(KEYS.USER_PROFILE) || {};
      setProfileData({
        displayName: saved.displayName || 'Admin User',
        role: saved.role || 'Super Admin',
        avatarUrl: saved.avatarUrl || null,
      });
    };
    
    window.addEventListener('profileUpdated', loadProfile);
    return () => window.removeEventListener('profileUpdated', loadProfile);
  }, []);

  return (
    <aside className="w-60 bg-[#090e1a] h-full flex flex-col text-slate-100 font-sans border-r border-white/10 shrink-0 z-30 transition-all select-none">
      <div className="h-9 flex items-center px-3 border-b border-white/10 bg-white/[0.02] justify-between">
        <div className="flex items-center gap-1.5 cursor-pointer" onClick={onSwitchCompany} title="Switch Company / Log Out">
          <span className="text-teal-400 font-bold text-[11px] font-mono tracking-wider">MODULE TREE</span>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="p-1 text-slate-400 hover:text-white rounded hover:bg-white/10 transition-colors cursor-pointer"
            title="Hide Module Navigation (Alt+M)"
          >
            <PanelLeftClose className="w-3.5 h-3.5 text-slate-400 hover:text-teal-400" />
          </button>
        )}
      </div>
      
      <div className="flex-1 overflow-y-auto py-2 scrollbar-thin scrollbar-thumb-white/10">
        <nav className="space-y-0.5 px-2">
          {navItems.map((item) => {
            const isActive = activeItem === item.title;
            const isExpanded = expandedItem === item.title;
            
            return (
              <div key={item.title}>
                <button
                  onClick={() => {
                    if (expandedItem === item.title) {
                      setExpandedItem(null);
                    } else {
                      setExpandedItem(item.title);
                      setActiveItem(item.title);
                      if (item.subItems && item.subItems.length > 0) {
                        setActiveSubView(item.subItems[0]);
                      }
                    }
                  }}
                  className={cn(
                    "w-full flex items-center justify-between px-2.5 py-1.5 text-xs font-medium transition-colors rounded",
                    isActive 
                      ? "bg-teal-500/10 text-teal-300 font-semibold border-l-2 border-teal-500" 
                      : "text-slate-400 hover:bg-white/5 hover:text-white border-l-2 border-transparent"
                  )}
                >
                  <div className="flex items-center gap-2">
                    <item.icon className="w-4 h-4 shrink-0 text-slate-400" />
                    <span>{item.title}</span>
                  </div>
                  {item.subItems && (
                    <ChevronRight className={cn(
                      "w-3.5 h-3.5 transition-transform", 
                      isExpanded ? "rotate-90" : ""
                    )} />
                  )}
                </button>
                
                {item.subItems && isExpanded && (
                  <div className="mt-0.5 mb-1 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                    {item.subItems.map((sub) => (
                      <button
                        key={sub}
                        onClick={() => {
                          if (item.title === 'Operational Report' && sub === 'GST Recon') {
                            setActiveItem('GST Center');
                            setActiveSubView('GST Reconciliation');
                          } else {
                            setActiveItem(item.title);
                            setActiveSubView(sub);
                          }
                        }}
                        className={cn(
                          "w-full text-left px-2 py-1 text-[11px] font-mono rounded transition-colors truncate",
                          activeItem === item.title && activeSubView === sub 
                            ? "text-teal-300 font-bold bg-teal-500/15 border-l-2 border-teal-400 pl-1.5" 
                            : "text-slate-400 hover:text-slate-200 hover:bg-white/5 border-l-2 border-transparent"
                        )}
                      >
                        {sub}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </nav>
      </div>
      <div className="p-2.5 border-t border-white/10 bg-transparent flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 min-w-0">
            {profileData.avatarUrl ? (
              <img src={profileData.avatarUrl} alt="Avatar" className="w-6 h-6 rounded-full object-cover border border-teal-500/40 shrink-0" />
            ) : (
              <div className="w-6 h-6 rounded-full bg-teal-500/20 border border-teal-500/40 flex items-center justify-center font-bold text-[10px] text-teal-400 shrink-0">
                {profileData.displayName.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div className="overflow-hidden min-w-0">
              <p className="text-[11px] font-semibold truncate text-white leading-tight">{profileData.displayName}</p>
              <p className="text-[9px] text-slate-400 truncate leading-tight">{profileData.role}</p>
            </div>
          </div>
          <button 
            onClick={onSwitchCompany}
            className="p-1 rounded bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-400 transition-colors cursor-pointer"
            title="Switch Company / Log Out"
          >
            <LogOut className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </aside>
  );
}
