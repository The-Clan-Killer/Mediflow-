import React, { useState, useEffect } from 'react';
import { DataGrid } from '../DataGrid';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { 
  Building2, 
  Phone, 
  MapPin, 
  Plus, 
  Save, 
  X, 
  FileText, 
  BookmarkCheck 
} from 'lucide-react';

export { SettingsView } from './SettingsView';
export { InventoryView } from './InventoryView';
export { PurchaseView } from './PurchaseView';
export { default as SalesView } from './SalesView';
export { CustomersView } from './CustomersView';
export { AccountsView } from './AccountsView';
export { ReconciliationWorkspace } from './ReconciliationWorkspace';
export { DoctorsView } from './DoctorsView';

export function SuppliersView({ activeSubView }: { activeSubView?: string }) {
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const loadSuppliers = () => {
    const liveS = getStoreData(KEYS.SUPPLIERS);
    setSuppliers(liveS || []);
  };

  useEffect(() => {
    loadSuppliers();
    window.addEventListener('storage', loadSuppliers);
    window.addEventListener('mediflow-data-update', loadSuppliers);
    return () => {
      window.removeEventListener('storage', loadSuppliers);
      window.removeEventListener('mediflow-data-update', loadSuppliers);
    };
  }, []);

  const [quickFormData, setQuickFormData] = useState({
    name: '',
    phone: '',
    gstin: '',
    credit_days: 30
  });

  const handleQuickAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickFormData.name.trim()) return;

    const newS = {
      name: quickFormData.name.trim(),
      phone: quickFormData.phone || 'N/A',
      gstin: quickFormData.gstin || 'Unregistered',
      credit_days: Number(quickFormData.credit_days) || 30,
      outstanding: 0.00
    };

    const updated = [...suppliers, newS];
    updateStoreData(KEYS.SUPPLIERS, updated);

    // Auto-create ledger account for this supplier (Sundry Creditors)
    const existingAccounts = getStoreData(KEYS.ACCOUNTS) || [];
    if (!existingAccounts.some((a: any) => a.ledger === newS.name)) {
      existingAccounts.push({
        ledger: newS.name,
        group: 'Sundry Creditors',
        balance: 0.00,
        type: 'Cr',
        gstin: newS.gstin !== 'Unregistered' ? newS.gstin : ''
      });
      updateStoreData(KEYS.ACCOUNTS, existingAccounts);
    }

    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setIsQuickAddOpen(false);
    setQuickFormData({ name: '', phone: '', gstin: '', credit_days: 30 });
    showToast(`Supplier "${newS.name}" registered and linked to Accounts Payable Ledger!`);
  };

  const columns = [
    { key: 'name', header: 'Supplier Name', render: (val: string) => <span className="font-bold text-teal-400">{val}</span> },
    { key: 'phone', header: 'Contact', render: (val: string) => <span className="font-mono text-slate-300">{val}</span> },
    { key: 'gstin', header: 'GSTIN', render: (val: string) => <span className="font-mono text-xs text-slate-400">{val || 'Unregistered'}</span> },
    { key: 'credit_days', header: 'Credit Limit (Days)', render: (val: number) => <span className="font-semibold text-slate-200">{val || 0} Days</span> },
    { key: 'outstanding', header: 'Payable Balance', render: (val: number) => (
      <span className={`font-mono font-bold ${val > 0 ? 'text-rose-400 font-extrabold' : 'text-slate-500'}`}>
        ₹{Number(val || 0).toLocaleString(undefined, {minimumFractionDigits: 2})}
      </span>
    )},
  ];

  return (
    <div className="h-full relative flex flex-col min-h-0">
      {toast && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 bg-teal-900 border border-teal-500 text-white px-5 py-2.5 rounded-lg text-sm z-50 shadow-xl flex items-center gap-2 animate-bounce">
          <BookmarkCheck className="w-5 h-5 text-teal-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      <div className="flex-1 min-h-0 overflow-y-auto">
        <DataGrid 
          title={`Wholesale Suppliers Registry`} 
          desc="Monitor suppliers invoices, ledger balances, and payment milestones (Accounts Payable)." 
          columns={columns} 
          data={suppliers} 
          actionLabel="Register Supplier" 
          onActionClick={() => setIsQuickAddOpen(true)}
          searchPlaceholder="Search suppliers by name, GSTIN..."
        />
      </div>

      {/* Modern Supplier Add Modal */}
      {isQuickAddOpen && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-[250] flex items-center justify-center p-4" id="modal-container">
          <div className="bg-slate-900 border border-white/10 w-full max-w-md rounded-xl shadow-2xl overflow-hidden animate-fade-in" id="modal">
            <div className="p-4 bg-slate-950 border-b border-white/10 flex items-center justify-between">
              <span className="text-xs font-bold font-mono text-teal-400 uppercase tracking-wider flex items-center gap-1.5">
                <Building2 className="w-4 h-4" />
                Register New Supplier
              </span>
              <button 
                onClick={() => setIsQuickAddOpen(false)}
                className="text-slate-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            
            <form onSubmit={handleQuickAddSubmit} className="p-4 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Company / Supplier Name *</label>
                <input 
                  required 
                  type="text" 
                  value={quickFormData.name} 
                  onChange={e => setQuickFormData({...quickFormData, name: e.target.value})}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-teal-500 outline-none transition-colors"
                  placeholder="e.g. Novartis Biotech"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Contact Phone</label>
                <input 
                  type="tel" 
                  value={quickFormData.phone} 
                  onChange={e => setQuickFormData({...quickFormData, phone: e.target.value})}
                  className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-sm text-white focus:border-teal-500 outline-none transition-colors"
                  placeholder="e.g. 022-29182371 or 9991112220"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">GSTIN (Optional)</label>
                  <input 
                    type="text" 
                    maxLength={15}
                    value={quickFormData.gstin} 
                    onChange={e => setQuickFormData({...quickFormData, gstin: e.target.value.toUpperCase()})}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:border-teal-500 outline-none transition-colors font-mono uppercase"
                    placeholder="27 Novartis Code"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase mb-1">Credit Limit (Days)</label>
                  <input 
                    type="number" 
                    value={quickFormData.credit_days} 
                    onChange={e => setQuickFormData({...quickFormData, credit_days: parseInt(e.target.value) || 30})}
                    className="w-full bg-slate-950 border border-white/10 rounded-lg p-2.5 text-xs text-white focus:border-teal-500 outline-none transition-colors font-mono"
                    placeholder="30"
                  />
                </div>
              </div>

              <button 
                type="submit"
                className="w-full mt-2 py-2.5 bg-teal-600 hover:bg-teal-500 text-white font-bold text-sm rounded-lg shadow-lg shadow-teal-900/20 flex items-center justify-center gap-2 cursor-pointer transition-colors"
                id="submit-form"
              >
                <Save className="w-4 h-4" />
                <span>Save Supplier Profile</span>
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
