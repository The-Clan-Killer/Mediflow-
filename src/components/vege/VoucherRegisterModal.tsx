import React, { useState, useEffect } from 'react';
import { X, Search, FileText, Printer, Trash2, Edit, Calendar, Sparkles, Filter } from 'lucide-react';
import { CompleteVoucher } from './vegeTypes';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';

interface VoucherRegisterModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPrintVoucher: (v: CompleteVoucher) => void;
  onEditVoucher?: (v: CompleteVoucher) => void;
}

export const VoucherRegisterModal: React.FC<VoucherRegisterModalProps> = ({
  isOpen,
  onClose,
  onPrintVoucher,
  onEditVoucher
}) => {
  const [vouchers, setVouchers] = useState<CompleteVoucher[]>([]);
  const [search, setSearch] = useState('');
  const [filterType, setFilterType] = useState<string>('ALL');

  const loadVouchers = () => {
    const rawTxns = getStoreData(KEYS.TRANSACTIONS) || [];
    const vegeVouchers: CompleteVoucher[] = rawTxns.map((tx: any, idx: number) => {
      if (tx.rows && Array.isArray(tx.rows)) {
        return tx as CompleteVoucher;
      }
      // Adapt legacy single-line transaction to CompleteVoucher
      return {
        id: tx.id || `TX-${idx}`,
        voucherType: (tx.type || 'Journal') as any,
        voucherNo: tx.voucherNo || tx.bill_no || `JV-2026-${String(idx + 1).padStart(3, '0')}`,
        voucherDate: tx.date || new Date().toISOString().split('T')[0],
        rows: [
          {
            id: `r1-${idx}`,
            type: 'Dr',
            ledgerName: tx.drLedger || tx.party_name || 'Cash Account',
            debitAmount: Number(tx.amount || tx.netAmount || 0),
            creditAmount: 0
          },
          {
            id: `r2-${idx}`,
            type: 'Cr',
            ledgerName: tx.crLedger || 'Sales Account',
            debitAmount: 0,
            creditAmount: Number(tx.amount || tx.netAmount || 0)
          }
        ],
        totalDebit: Number(tx.amount || tx.netAmount || 0),
        totalCredit: Number(tx.amount || tx.netAmount || 0),
        globalNarration: tx.narration || tx.remarks || '',
        createdAt: tx.created_at || new Date().toISOString()
      };
    });

    setVouchers(vegeVouchers.reverse()); // most recent first
  };

  useEffect(() => {
    if (isOpen) {
      loadVouchers();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleDelete = (id: string) => {
    if (confirm('Are you sure you want to delete this accounting voucher?')) {
      const rawTxns = getStoreData(KEYS.TRANSACTIONS) || [];
      const updated = rawTxns.filter((t: any) => t.id !== id && t.voucherNo !== id);
      updateStoreData(KEYS.TRANSACTIONS, updated);
      window.dispatchEvent(new Event('mediflow-data-update'));
      loadVouchers();
    }
  };

  const filtered = vouchers.filter(v => {
    const matchesSearch =
      v.voucherNo.toLowerCase().includes(search.toLowerCase()) ||
      v.voucherType.toLowerCase().includes(search.toLowerCase()) ||
      v.globalNarration.toLowerCase().includes(search.toLowerCase()) ||
      v.rows.some(r => r.ledgerName.toLowerCase().includes(search.toLowerCase()));

    const matchesType = filterType === 'ALL' || v.voucherType.toUpperCase() === filterType.toUpperCase();
    return matchesSearch && matchesType;
  });

  return (
    <div className="fixed inset-0 z-[120] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
      <div className="bg-[#0b1329] border border-cyan-500/30 rounded-2xl max-w-4xl w-full h-[85vh] p-6 shadow-2xl flex flex-col text-slate-100 relative">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-cyan-500/20 text-cyan-400 flex items-center justify-center border border-cyan-500/30">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                <span>Voucher Day Book & Register</span>
                <span className="text-xs text-cyan-400 bg-cyan-500/10 border border-cyan-500/20 px-2 py-0.5 rounded-full font-mono">
                  {filtered.length} Vouchers
                </span>
              </h3>
              <p className="text-xs text-slate-400">Audited log of double-entry accounting vouchers</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Toolbar */}
        <div className="my-4 flex flex-col sm:flex-row gap-3 items-center justify-between shrink-0">
          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search voucher no, ledger, narration..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-slate-900 border border-white/10 rounded-xl text-xs text-white focus:outline-none focus:border-cyan-400 font-mono"
            />
          </div>

          <div className="flex gap-1.5 overflow-x-auto max-w-full pb-1 sm:pb-0">
            {['ALL', 'Journal', 'Payment', 'Receipt', 'Contra', 'Sales', 'Purchase'].map(t => (
              <button
                key={t}
                onClick={() => setFilterType(t)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-mono font-bold transition-all ${
                  filterType === t
                    ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 shadow-inner'
                    : 'bg-white/5 text-slate-400 hover:text-white border border-transparent'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>

        {/* List Table */}
        <div className="flex-1 min-h-0 overflow-y-auto border border-white/10 rounded-xl bg-slate-950/60 custom-scrollbar">
          <table className="w-full text-left text-xs text-slate-300 border-collapse">
            <thead className="sticky top-0 bg-[#080d1d] border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase font-mono z-10">
              <tr>
                <th className="p-3">Date</th>
                <th className="p-3">Voucher No</th>
                <th className="p-3">Type</th>
                <th className="p-3">Primary Ledgers</th>
                <th className="p-3 text-right">Amount (₹)</th>
                <th className="p-3 text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/5 font-mono">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-slate-500">
                    No vouchers matching search parameters
                  </td>
                </tr>
              ) : (
                filtered.map(v => (
                  <tr key={v.id} className="hover:bg-white/5 transition-colors group">
                    <td className="p-3 whitespace-nowrap text-slate-400">{v.voucherDate}</td>
                    <td className="p-3 font-bold text-white whitespace-nowrap">{v.voucherNo}</td>
                    <td className="p-3">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                        v.voucherType === 'Payment' ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30' :
                        v.voucherType === 'Receipt' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                        v.voucherType === 'Contra' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                        v.voucherType === 'Sales' ? 'bg-cyan-500/20 text-cyan-300 border border-cyan-500/30' :
                        'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                      }`}>
                        {v.voucherType}
                      </span>
                    </td>
                    <td className="p-3 max-w-xs truncate text-slate-300 font-sans">
                      {v.rows.map(r => `${r.type}: ${r.ledgerName}`).join(' | ')}
                    </td>
                    <td className="p-3 text-right font-bold text-white">
                      ₹{v.totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    <td className="p-3 text-center whitespace-nowrap">
                      <div className="flex items-center justify-center gap-1.5">
                        <button
                          onClick={() => onPrintVoucher(v)}
                          className="p-1.5 text-cyan-400 hover:text-white hover:bg-cyan-500/20 rounded-lg transition-colors"
                          title="Print / View Voucher"
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                        {onEditVoucher && (
                          <button
                            onClick={() => {
                              onEditVoucher(v);
                              onClose();
                            }}
                            className="p-1.5 text-amber-400 hover:text-white hover:bg-amber-500/20 rounded-lg transition-colors"
                            title="Edit in VEGE Grid"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                        )}
                        <button
                          onClick={() => handleDelete(v.id)}
                          className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/20 rounded-lg transition-colors"
                          title="Delete Voucher"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

      </div>
    </div>
  );
};
