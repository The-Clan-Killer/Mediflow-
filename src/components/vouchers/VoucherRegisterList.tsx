import React, { useState, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Filter, 
  Trash2, 
  Printer, 
  ChevronRight, 
  Layers, 
  Calendar, 
  ArrowUpDown,
  FileText
} from 'lucide-react';
import { CompleteVoucher, VoucherType } from '../vege/vegeTypes';
import { VOUCHER_CONFIGS, ALL_VOUCHER_TYPES } from './voucherConstants';
import { ErpKeyBadge } from '../common/ErpKeyBadge';

interface VoucherRegisterListProps {
  vouchers: CompleteVoucher[];
  selectedVoucherId: string | null;
  onSelectVoucher: (voucher: CompleteVoucher) => void;
  onNewVoucher: (type: VoucherType) => void;
  onDeleteVoucher: (voucherId: string) => void;
  onPrintVoucher?: (voucher: CompleteVoucher) => void;
  activeFilterType?: string;
  onFilterChange?: (filterType: string) => void;
}

export function VoucherRegisterList({
  vouchers,
  selectedVoucherId,
  onSelectVoucher,
  onNewVoucher,
  onDeleteVoucher,
  onPrintVoucher,
  activeFilterType = 'ALL',
  onFilterChange
}: VoucherRegisterListProps) {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [internalFilter, setInternalFilter] = useState<string>(activeFilterType);
  const [showTypeMenu, setShowTypeMenu] = useState<boolean>(false);

  const activeFilter = onFilterChange ? activeFilterType : internalFilter;
  const setFilter = (type: string) => {
    if (onFilterChange) onFilterChange(type);
    else setInternalFilter(type);
  };

  // Filter and search vouchers
  const filteredVouchers = useMemo(() => {
    return vouchers.filter(v => {
      // 1. Category / Type filter
      if (activeFilter !== 'ALL') {
        if (activeFilter === 'RETURNS') {
          if (v.voucherType !== 'Sales Return' && v.voucherType !== 'Purchase Return' && v.voucherType !== 'Credit Note' && v.voucherType !== 'Debit Note') {
            return false;
          }
        } else if (activeFilter === 'STOCK') {
          if (v.voucherType !== 'Stock Journal' && v.voucherType !== 'Physical Journal') {
            return false;
          }
        } else if (activeFilter === 'FINANCIAL') {
          if (v.voucherType !== 'Contra' && v.voucherType !== 'Payment' && v.voucherType !== 'Receipt' && v.voucherType !== 'Journal') {
            return false;
          }
        } else if (v.voucherType !== activeFilter) {
          return false;
        }
      }

      // 2. Search query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchNo = (v.voucherNo || '').toLowerCase().includes(q);
        const matchParty = (v.partyName || '').toLowerCase().includes(q);
        const matchRef = (v.refNo || '').toLowerCase().includes(q);
        const matchNarration = (v.globalNarration || '').toLowerCase().includes(q);
        const matchType = (v.voucherType || '').toLowerCase().includes(q);
        const matchItems = (v.itemRows || []).some(item => (item.itemName || '').toLowerCase().includes(q));

        return matchNo || matchParty || matchRef || matchNarration || matchType || matchItems;
      }

      return true;
    });
  }, [vouchers, activeFilter, searchQuery]);

  // Total summary statistics
  const totalCount = filteredVouchers.length;
  const totalVolume = filteredVouchers.reduce((acc, v) => acc + (Number(v.totalAmount) || 0), 0);

  const filterTabs = [
    { id: 'ALL', label: 'All' },
    { id: 'Sales', label: 'Sales (F8)' },
    { id: 'Purchase', label: 'Purchase (F9)' },
    { id: 'FINANCIAL', label: 'Financial (F4-F7)' },
    { id: 'RETURNS', label: 'Returns' },
    { id: 'STOCK', label: 'Stock / Audit' }
  ];

  return (
    <div className="flex flex-col h-full bg-[#050812] border-r border-white/10 select-none text-slate-300">
      
      {/* 1. Header Toolbar */}
      <div className="p-2.5 border-b border-white/10 bg-slate-950 shrink-0">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div className="flex items-center gap-1.5">
            <Layers className="w-4 h-4 text-teal-400" />
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Voucher Register</h3>
            <span className="text-[10px] font-mono text-teal-400 bg-teal-500/10 px-1.5 py-0.2 rounded border border-teal-500/20">
              {vouchers.length}
            </span>
          </div>

          {/* "+ New Voucher" Dropdown Menu */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setShowTypeMenu(prev => !prev)}
              className="flex items-center gap-1 px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-500 text-white font-mono font-bold text-[11px] shadow-sm transition-all cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>+ New Voucher</span>
            </button>

            {showTypeMenu && (
              <div 
                className="absolute right-0 top-full mt-1 w-64 bg-slate-900 border border-white/15 rounded-lg shadow-2xl py-1 z-50 text-xs font-sans max-h-96 overflow-y-auto"
                onMouseLeave={() => setShowTypeMenu(false)}
              >
                <div className="px-2 py-1 text-[10px] font-mono text-slate-400 uppercase tracking-wider border-b border-white/5">
                  Select Voucher Type
                </div>
                {ALL_VOUCHER_TYPES.map(type => {
                  const cfg = VOUCHER_CONFIGS[type];
                  return (
                    <button
                      key={type}
                      type="button"
                      onClick={() => {
                        onNewVoucher(type);
                        setShowTypeMenu(false);
                      }}
                      className="w-full text-left px-2.5 py-1.5 hover:bg-teal-500/20 hover:text-white flex items-center justify-between text-[11px] transition-colors cursor-pointer group"
                    >
                      <div className="flex items-center gap-2">
                        <span className={`px-1.5 py-0.2 text-[9px] font-mono font-bold rounded border ${cfg.badgeClass}`}>
                          {cfg.tag}
                        </span>
                        <span className="text-slate-200 group-hover:text-white">{cfg.label}</span>
                      </div>
                      <ErpKeyBadge keyLabel={cfg.keyLabel} modifier={cfg.modifier} size="xs" />
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search voucher #, party, item, ref..."
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            className="w-full bg-slate-900 border border-white/10 rounded pl-8 pr-2.5 py-1 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-teal-500 font-sans"
          />
        </div>

        {/* Filter Tabs Strip */}
        <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar pt-2 text-[10px] font-mono">
          {filterTabs.map(tab => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-2 py-0.5 rounded whitespace-nowrap transition-colors cursor-pointer ${
                activeFilter === tab.id
                  ? 'bg-teal-500/25 text-teal-300 font-bold border border-teal-500/40'
                  : 'bg-white/5 text-slate-400 hover:text-slate-200 border border-transparent'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* 2. Scrollable Voucher List */}
      <div className="flex-1 overflow-y-auto divide-y divide-white/5">
        {filteredVouchers.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500 italic">
            No vouchers found matching filter criteria.
          </div>
        ) : (
          filteredVouchers.map(v => {
            const isSelected = v.id === selectedVoucherId;
            const cfg = VOUCHER_CONFIGS[v.voucherType] || VOUCHER_CONFIGS.Sales;
            const itemsCount = v.itemRows?.length || v.rows?.length || v.physicalRows?.length || v.stockSourceRows?.length || 0;

            return (
              <div
                key={v.id}
                onClick={() => onSelectVoucher(v)}
                className={`p-2.5 transition-all cursor-pointer group text-xs ${
                  isSelected 
                    ? 'bg-teal-500/15 border-l-2 border-teal-400 text-white' 
                    : 'hover:bg-white/5 border-l-2 border-transparent'
                }`}
              >
                {/* Top Row: Tag, Voucher No, Date */}
                <div className="flex items-center justify-between gap-1 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono font-bold border shrink-0 ${cfg.badgeClass}`}>
                      {cfg.tag}
                    </span>
                    <span className="font-mono font-bold text-white truncate text-[11px]" title={v.voucherNo}>
                      {v.voucherNo}
                    </span>
                  </div>

                  <span className="text-[10px] font-mono text-slate-400 shrink-0">
                    {v.voucherDate}
                  </span>
                </div>

                {/* Middle Row: Party / Account / Reason */}
                <div className="text-[11px] text-slate-300 truncate font-sans mb-1" title={v.partyName || v.globalNarration}>
                  {v.partyName || v.globalNarration || 'Unspecified Party'}
                </div>

                {/* Bottom Row: Amount & Actions */}
                <div className="flex items-center justify-between text-[10px] font-mono pt-0.5 border-t border-white/5">
                  <span className="text-slate-400">
                    {itemsCount} {v.mode === 'ledger' ? 'Lines' : 'Items'}
                    {v.refNo ? ` · Ref: ${v.refNo}` : ''}
                  </span>

                  <div className="flex items-center gap-2">
                    <span className="text-emerald-400 font-bold tabular-nums text-[11px]">
                      ₹{(Number(v.totalAmount) || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </span>

                    {/* Quick Delete on hover */}
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (confirm(`Delete voucher ${v.voucherNo}?`)) {
                          onDeleteVoucher(v.id);
                        }
                      }}
                      className="opacity-0 group-hover:opacity-100 p-0.5 text-slate-500 hover:text-rose-400 transition-opacity"
                      title="Delete Voucher"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 3. Footer Summary Bar */}
      <div className="p-2 border-t border-white/10 bg-slate-950/90 text-[10px] font-mono flex items-center justify-between shrink-0 text-slate-400">
        <span>Showing: <strong className="text-slate-200">{totalCount}</strong> Vouchers</span>
        <span>Net: <strong className="text-teal-300">₹{totalVolume.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</strong></span>
      </div>

    </div>
  );
}
