import React, { useState } from 'react';
import { X, Plus, Building2, Check, Sparkles } from 'lucide-react';
import { ACCOUNT_GROUPS, LedgerAccount } from './vegeTypes';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';

interface InlineLedgerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLedgerCreated: (newLedgerName: string) => void;
  initialName?: string;
}

export const InlineLedgerModal: React.FC<InlineLedgerModalProps> = ({
  isOpen,
  onClose,
  onLedgerCreated,
  initialName = ''
}) => {
  const [ledgerName, setLedgerName] = useState(initialName);
  const [group, setGroup] = useState('Indirect Expenses');
  const [openingBalance, setOpeningBalance] = useState<number>(0);
  const [type, setType] = useState<'Dr' | 'Cr'>('Dr');
  const [gstin, setGstin] = useState('');
  const [state, setState] = useState('Maharashtra');
  const [mobile, setMobile] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    if (!ledgerName.trim()) {
      setError('Ledger Name is required');
      return;
    }

    const currentAccounts: LedgerAccount[] = getStoreData(KEYS.ACCOUNTS) || [];
    
    // Check duplicate name
    const exists = currentAccounts.some(
      a => a.ledger.toLowerCase().trim() === ledgerName.toLowerCase().trim()
    );

    if (exists) {
      setError(`Ledger account "${ledgerName}" already exists.`);
      return;
    }

    const newLedger: LedgerAccount = {
      ledger: ledgerName.trim(),
      group,
      balance: Number(openingBalance) || 0,
      type,
      gstin: gstin.toUpperCase().trim(),
      state,
      mobile
    };

    updateStoreData(KEYS.ACCOUNTS, [...currentAccounts, newLedger]);
    window.dispatchEvent(new Event('mediflow-data-update'));

    onLedgerCreated(newLedger.ledger);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#0b1329] border border-cyan-500/30 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-slate-100 relative">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Fast Inline Ledger Creation</span>
                <span className="text-[10px] bg-cyan-500/20 text-cyan-300 border border-cyan-500/30 px-2 py-0.5 rounded-full font-mono uppercase">Alt + C</span>
              </h3>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {error && (
          <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl text-rose-300 text-xs font-medium flex items-center justify-between">
            <span>{error}</span>
            <button onClick={() => setError(null)}><X className="w-3.5 h-3.5" /></button>
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 font-mono">
              Ledger Account Name *
            </label>
            <input
              type="text"
              required
              autoFocus
              value={ledgerName}
              onChange={e => {
                setLedgerName(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Medilabs Pharma Supplies, Rent Expense, HDFC Bank A/c"
              className="w-full bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono shadow-inner"
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 font-mono">
                Under Account Group *
              </label>
              <select
                value={group}
                onChange={e => setGroup(e.target.value)}
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
              >
                {ACCOUNT_GROUPS.map(g => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 font-mono">
                Opening Balance (₹)
              </label>
              <div className="flex gap-2">
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={openingBalance || ''}
                  onChange={e => setOpeningBalance(Number(e.target.value))}
                  placeholder="0.00"
                  className="w-full bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
                />
                <select
                  value={type}
                  onChange={e => setType(e.target.value as 'Dr' | 'Cr')}
                  className="bg-slate-900 border border-white/10 rounded-xl px-3 py-2.5 text-xs font-mono font-bold text-cyan-300 focus:outline-none focus:border-cyan-400"
                >
                  <option value="Dr">Dr</option>
                  <option value="Cr">Cr</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 font-mono">
                GSTIN (Optional)
              </label>
              <input
                type="text"
                value={gstin}
                onChange={e => setGstin(e.target.value)}
                placeholder="27AAAAA0000A1Z5"
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white uppercase font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-300 uppercase tracking-wider mb-1 font-mono">
                Mobile / Phone (Optional)
              </label>
              <input
                type="text"
                value={mobile}
                onChange={e => setMobile(e.target.value)}
                placeholder="9820098200"
                className="w-full bg-slate-900 border border-white/10 rounded-xl px-3.5 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-cyan-400"
              />
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-white/10">
            <span className="text-[11px] text-slate-400 flex items-center gap-1 font-mono">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" /> Auto-binds to active row
            </span>
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-400 hover:text-white hover:bg-white/5 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 text-white rounded-xl font-bold text-xs shadow-lg shadow-cyan-500/20 flex items-center gap-2 transition-all"
              >
                <Check className="w-4 h-4" /> Save Ledger & Continue
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
