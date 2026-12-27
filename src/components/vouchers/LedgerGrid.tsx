import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Trash2, 
  Save, 
  RotateCcw, 
  Printer, 
  CheckCircle2, 
  AlertTriangle,
  Building2
} from 'lucide-react';
import { VoucherType, GridRow, CompleteVoucher } from '../vege/vegeTypes';
import { VOUCHER_CONFIGS } from './voucherConstants';
import { getStoreData, KEYS } from '../../lib/dataStore';
import { ErpKeyBadge } from '../common/ErpKeyBadge';

export interface LedgerGridProps {
  key?: React.Key;
  voucherType: 'Contra' | 'Payment' | 'Receipt' | 'Journal';
  voucherData?: CompleteVoucher | null;
  onSave: (voucher: CompleteVoucher) => void;
  onPrint?: (voucher: CompleteVoucher) => void;
  onReset?: () => void;
  isSaving?: boolean;
}

export function LedgerGrid({
  voucherType,
  voucherData,
  onSave,
  onPrint,
  onReset,
  isSaving = false
}: LedgerGridProps) {
  const config = VOUCHER_CONFIGS[voucherType];

  const [voucherNo, setVoucherNo] = useState<string>('');
  const [voucherDate, setVoucherDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [primaryAccount, setPrimaryAccount] = useState<string>('State Bank of India');
  const [refNo, setRefNo] = useState<string>('');
  const [narration, setNarration] = useState<string>('');

  const [accountsMaster, setAccountsMaster] = useState<any[]>([]);
  const [rows, setRows] = useState<GridRow[]>([]);

  useEffect(() => {
    const accs = getStoreData(KEYS.ACCOUNTS) || [];
    setAccountsMaster(accs);

    if (voucherData) {
      setVoucherNo(voucherData.voucherNo);
      setVoucherDate(voucherData.voucherDate);
      setPrimaryAccount(voucherData.partyName || accs[0]?.name || 'State Bank of India');
      setRefNo(voucherData.refNo || '');
      setNarration(voucherData.globalNarration || '');
      setRows(voucherData.rows && voucherData.rows.length > 0 ? voucherData.rows : createDefaultRows(accs));
    } else {
      const txns = getStoreData(KEYS.TRANSACTIONS) || [];
      const count = txns.filter((t: any) => t.voucherType === voucherType).length + 1;
      setVoucherNo(`${config.prefix}-${String(count).padStart(3, '0')}`);
      setVoucherDate(new Date().toISOString().split('T')[0]);
      setPrimaryAccount(accs[0]?.name || 'State Bank of India');
      setRefNo('');
      setNarration(`${config.label} posted in ledger accounts.`);
      setRows(createDefaultRows(accs));
    }
  }, [voucherType, voucherData]);

  const createDefaultRows = (accs: any[]): GridRow[] => {
    const acc1 = accs[0]?.name || 'Cash in Hand';
    const acc2 = accs[1]?.name || 'HDFC Bank Operational A/c';
    return [
      {
        id: `r-1-${Date.now()}`,
        type: voucherType === 'Payment' ? 'Dr' : voucherType === 'Receipt' ? 'Dr' : 'Dr',
        ledgerName: voucherType === 'Payment' ? (accs[2]?.name || 'Pharmacy Trade Vendor') : acc1,
        debitAmount: 5000,
        creditAmount: 0,
        narration: 'Being transaction amount entered'
      },
      {
        id: `r-2-${Date.now()}`,
        type: 'Cr',
        ledgerName: voucherType === 'Payment' ? acc1 : acc2,
        debitAmount: 0,
        creditAmount: 5000,
        narration: 'Offset entry'
      }
    ];
  };

  const handleRowChange = (index: number, field: keyof GridRow, value: any) => {
    setRows(prev => {
      const next = [...prev];
      const cur = { ...next[index], [field]: value };
      
      if (field === 'type') {
        if (value === 'Dr') {
          cur.debitAmount = cur.creditAmount || cur.debitAmount;
          cur.creditAmount = 0;
        } else {
          cur.creditAmount = cur.debitAmount || cur.creditAmount;
          cur.debitAmount = 0;
        }
      }
      next[index] = cur;
      return next;
    });
  };

  const handleAddRow = () => {
    const totalDr = rows.reduce((a, b) => a + (Number(b.debitAmount) || 0), 0);
    const totalCr = rows.reduce((a, b) => a + (Number(b.creditAmount) || 0), 0);
    const diff = totalDr - totalCr;

    // Auto balance helper!
    const newType = diff > 0 ? 'Cr' : 'Dr';
    const newAmount = Math.abs(diff) || 0;

    const newRow: GridRow = {
      id: `row-${Date.now()}`,
      type: newType,
      ledgerName: accountsMaster[0]?.name || 'General Expense A/c',
      debitAmount: newType === 'Dr' ? newAmount : 0,
      creditAmount: newType === 'Cr' ? newAmount : 0,
      narration: ''
    };
    setRows(prev => [...prev, newRow]);
  };

  const handleDeleteRow = (index: number) => {
    if (rows.length <= 1) return;
    setRows(prev => prev.filter((_, i) => i !== index));
  };

  const totalDebit = rows.reduce((a, b) => a + (Number(b.debitAmount) || 0), 0);
  const totalCredit = rows.reduce((a, b) => a + (Number(b.creditAmount) || 0), 0);
  const isBalanced = Math.abs(totalDebit - totalCredit) < 0.01;

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();

    if (!isBalanced) {
      alert(`Voucher is unbalanced. Total Debit (₹${totalDebit.toFixed(2)}) must equal Total Credit (₹${totalCredit.toFixed(2)}).`);
      return;
    }

    const v: CompleteVoucher = {
      id: voucherData?.id || `vch-fin-${Date.now()}`,
      voucherType,
      voucherNo,
      voucherDate,
      partyName: primaryAccount,
      refNo,
      rows,
      totalDebit,
      totalCredit,
      totalAmount: totalDebit,
      globalNarration: narration,
      status: 'Posted',
      createdAt: voucherData?.createdAt || new Date().toISOString()
    };

    onSave(v);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col h-full bg-[#0a0f1d] text-slate-200 select-text">
      
      {/* 1. Header Bar */}
      <div className="p-3 bg-slate-950/80 border-b border-white/10 shrink-0">
        <div className="flex flex-wrap items-center justify-between gap-2.5 pb-2 border-b border-white/5">
          <div className="flex items-center gap-2">
            <span className={`px-2 py-0.5 rounded text-[11px] font-mono font-bold uppercase border ${config.badgeClass}`}>
              {config.tag}
            </span>
            <div className="flex flex-col">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-bold text-white tracking-tight">{config.label}</span>
                <ErpKeyBadge keyLabel={config.keyLabel} modifier={config.modifier} size="xs" />
              </div>
              <span className="text-[10px] text-slate-400 font-sans">{config.description}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onReset && (
              <button
                type="button"
                onClick={onReset}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset</span>
              </button>
            )}
            {onPrint && (
              <button
                type="button"
                onClick={() => {
                  const temp: CompleteVoucher = {
                    id: 'temp',
                    voucherType,
                    voucherNo,
                    voucherDate,
                    partyName: primaryAccount,
                    rows,
                    totalDebit,
                    totalCredit,
                    totalAmount: totalDebit,
                    globalNarration: narration,
                    createdAt: new Date().toISOString()
                  };
                  onPrint(temp);
                }}
                className="flex items-center gap-1 px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-cyan-200 text-xs font-mono transition-colors cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Print</span>
              </button>
            )}
            <button
              type="submit"
              disabled={isSaving || !isBalanced}
              data-shortcut="accept"
              className="flex items-center gap-1.5 px-4 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-xs shadow-md shadow-teal-500/20 border border-teal-400/30 transition-all cursor-pointer disabled:opacity-40"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save [Ctrl+A]</span>
            </button>
          </div>
        </div>

        {/* Parameters Grid */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-2 text-xs">
          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Number</label>
            <input
              type="text"
              value={voucherNo}
              onChange={e => setVoucherNo(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono font-bold text-teal-300 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Voucher Date</label>
            <input
              type="date"
              value={voucherDate}
              onChange={e => setVoucherDate(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">{config.partyLabel}</label>
            <select
              value={primaryAccount}
              onChange={e => setPrimaryAccount(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs text-white focus:outline-none font-sans"
            >
              {accountsMaster.map((a, i) => (
                <option key={a.id || i} value={a.name}>
                  {a.name} ({a.group || 'Ledger'})
                </option>
              ))}
              {accountsMaster.length === 0 && (
                <option value="Cash / Main Bank">Cash / Main Bank A/c</option>
              )}
            </select>
          </div>

          <div>
            <label className="block text-[10px] font-mono text-slate-400 mb-0.5">Cheque / UTR / Ref No</label>
            <input
              type="text"
              placeholder="e.g. UTR-98214"
              value={refNo}
              onChange={e => setRefNo(e.target.value)}
              className="w-full bg-slate-900 border border-white/10 rounded px-2 py-1 text-xs font-mono text-white focus:outline-none"
            />
          </div>
        </div>
      </div>

      {/* 2. Double-Entry Gridlines Table */}
      <div className="flex-1 overflow-auto p-2 bg-[#060a14]">
        <div className="border border-white/15 rounded-md overflow-hidden bg-slate-950/60 shadow-xl">
          <table className="w-full text-left border-collapse text-[11px] font-sans">
            <thead className="bg-[#0b1329] border-b border-white/15 text-slate-300 font-mono text-[10px] uppercase select-none">
              <tr>
                <th className="py-1.5 px-2 w-8 text-center border-r border-white/10">#</th>
                <th className="py-1.5 px-2 w-16 text-center border-r border-white/10">Dr / Cr</th>
                <th className="py-1.5 px-2 min-w-[260px] border-r border-white/10">Particulars (Ledger Account)</th>
                <th className="py-1.5 px-2 w-32 text-right border-r border-white/10">Debit Amount (₹)</th>
                <th className="py-1.5 px-2 w-32 text-right border-r border-white/10">Credit Amount (₹)</th>
                <th className="py-1.5 px-2 min-w-[200px] border-r border-white/10">Line Narration</th>
                <th className="py-1.5 px-2 w-10 text-center">Del</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-white/10">
              {rows.map((r, idx) => (
                <tr key={r.id} className="hover:bg-white/5 transition-colors">
                  <td className="py-1 px-1.5 text-center font-mono text-slate-500 border-r border-white/10">
                    {idx + 1}
                  </td>
                  
                  {/* Dr / Cr Selector */}
                  <td className="p-0.5 border-r border-white/10 text-center">
                    <select
                      value={r.type}
                      onChange={e => handleRowChange(idx, 'type', e.target.value as any)}
                      className={`w-full bg-transparent px-1 py-1 text-xs font-mono font-bold text-center focus:outline-none focus:bg-slate-900 cursor-pointer ${
                        r.type === 'Dr' ? 'text-teal-400' : 'text-amber-400'
                      }`}
                    >
                      <option value="Dr" className="bg-slate-900 text-teal-400 font-bold">Dr (By)</option>
                      <option value="Cr" className="bg-slate-900 text-amber-400 font-bold">Cr (To)</option>
                    </select>
                  </td>

                  {/* Ledger Account Name */}
                  <td className="p-0.5 border-r border-white/10">
                    <select
                      value={r.ledgerName}
                      onChange={e => handleRowChange(idx, 'ledgerName', e.target.value)}
                      className="w-full bg-transparent px-2 py-1 text-xs text-white focus:outline-none focus:bg-slate-900 font-medium cursor-pointer"
                    >
                      {accountsMaster.map((acc, i) => (
                        <option key={acc.id || i} value={acc.name} className="bg-slate-900 text-white">
                          {acc.name} · {acc.group || 'Ledger'} (₹{Number(acc.balance || 0).toFixed(2)})
                        </option>
                      ))}
                      {accountsMaster.length === 0 && (
                        <option value={r.ledgerName} className="bg-slate-900 text-white">{r.ledgerName}</option>
                      )}
                    </select>
                  </td>

                  {/* Debit Amount */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={r.type === 'Cr'}
                      value={r.type === 'Dr' ? r.debitAmount : ''}
                      placeholder={r.type === 'Cr' ? '-' : '0.00'}
                      onChange={e => handleRowChange(idx, 'debitAmount', Number(e.target.value))}
                      className={`w-full bg-transparent px-2 py-1 text-xs font-mono text-right focus:outline-none focus:bg-slate-900 font-semibold tabular-nums ${
                        r.type === 'Dr' ? 'text-teal-300' : 'text-slate-600 bg-black/20'
                      }`}
                    />
                  </td>

                  {/* Credit Amount */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      disabled={r.type === 'Dr'}
                      value={r.type === 'Cr' ? r.creditAmount : ''}
                      placeholder={r.type === 'Dr' ? '-' : '0.00'}
                      onChange={e => handleRowChange(idx, 'creditAmount', Number(e.target.value))}
                      className={`w-full bg-transparent px-2 py-1 text-xs font-mono text-right focus:outline-none focus:bg-slate-900 font-semibold tabular-nums ${
                        r.type === 'Cr' ? 'text-amber-300' : 'text-slate-600 bg-black/20'
                      }`}
                    />
                  </td>

                  {/* Line Narration */}
                  <td className="p-0.5 border-r border-white/10">
                    <input
                      type="text"
                      placeholder="Line remark..."
                      value={r.narration || ''}
                      onChange={e => handleRowChange(idx, 'narration', e.target.value)}
                      className="w-full bg-transparent px-2 py-1 text-xs text-slate-300 focus:outline-none focus:bg-slate-900"
                    />
                  </td>

                  {/* Delete */}
                  <td className="p-1 text-center">
                    <button
                      type="button"
                      onClick={() => handleDeleteRow(idx)}
                      className="p-1 rounded text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>

            {/* Table Footer Totals & Balance Check */}
            <tfoot className="bg-[#091124] border-t-2 border-white/20 text-slate-300 font-mono text-xs">
              <tr>
                <td colSpan={3} className="py-2 px-3 border-r border-white/10">
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleAddRow}
                      className="flex items-center gap-1.5 px-2.5 py-1 rounded bg-teal-500/20 hover:bg-teal-500/30 text-teal-300 border border-teal-500/40 text-[11px] font-mono transition-colors cursor-pointer font-bold"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Ledger Line [Enter]</span>
                    </button>

                    {isBalanced ? (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 font-bold">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Voucher Balanced (Dr = Cr)</span>
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-[11px] font-mono text-rose-400 font-bold">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Unbalanced: Diff ₹{Math.abs(totalDebit - totalCredit).toFixed(2)}</span>
                      </span>
                    )}
                  </div>
                </td>
                
                {/* Total Debit */}
                <td className="py-2 px-2 text-right font-mono font-bold text-teal-300 border-r border-white/10 tabular-nums text-sm">
                  ₹{totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>

                {/* Total Credit */}
                <td className="py-2 px-2 text-right font-mono font-bold text-amber-300 border-r border-white/10 tabular-nums text-sm">
                  ₹{totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                </td>

                <td colSpan={2}></td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>

      {/* 3. Global Narration & Commit */}
      <div className="p-3 bg-slate-950 border-t border-white/10 shrink-0">
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex-1 w-full">
            <input
              type="text"
              value={narration}
              onChange={e => setNarration(e.target.value)}
              placeholder="Enter global accounting narration / voucher remarks..."
              className="w-full bg-slate-900 border border-white/10 rounded px-2.5 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-teal-500 font-sans"
            />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="submit"
              disabled={isSaving || !isBalanced}
              className="px-5 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-xs shadow-md shadow-teal-500/20 border border-teal-400/30 transition-all cursor-pointer disabled:opacity-40"
            >
              Post Journal to General Ledger [Ctrl+A]
            </button>
          </div>
        </div>
      </div>

    </form>
  );
}
