import React, { useState, useEffect, useCallback } from 'react';
import { 
  Layers, 
  Plus, 
  Printer, 
  FileText, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Download, 
  PanelLeftClose, 
  PanelLeft
} from 'lucide-react';
import { CompleteVoucher, VoucherType } from '../vege/vegeTypes';
import { ALL_VOUCHER_TYPES, VOUCHER_CONFIGS, VoucherConfig } from './voucherConstants';
import { VoucherRegisterList } from './VoucherRegisterList';
import { TradeItemGrid } from './TradeItemGrid';
import { StockMovementGrid } from './StockMovementGrid';
import { LedgerGrid } from './LedgerGrid';
import { ErpKeyBadge } from '../common/ErpKeyBadge';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { INITIAL_SAMPLE_VOUCHERS } from './sampleVouchers';

interface VoucherModuleProps {
  activeSubView?: string;
}

export function VoucherModule({ activeSubView }: VoucherModuleProps) {
  // Active Voucher Type
  const [activeType, setActiveType] = useState<VoucherType>('Sales');

  // Register state
  const [vouchers, setVouchers] = useState<CompleteVoucher[]>([]);
  const [selectedVoucher, setSelectedVoucher] = useState<CompleteVoucher | null>(null);

  // Layout UI state
  const [isRegisterOpen, setIsRegisterOpen] = useState<boolean>(true);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Print slip state
  const [printVoucher, setPrintVoucher] = useState<CompleteVoucher | null>(null);

  // Show Toast
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  // Map subView to voucher type if user selected from sidebar
  useEffect(() => {
    if (!activeSubView) return;
    const sub = activeSubView.toLowerCase();
    if (sub.includes('contra')) setActiveType('Contra');
    else if (sub.includes('payment')) setActiveType('Payment');
    else if (sub.includes('receipt')) setActiveType('Receipt');
    else if (sub.includes('sales return')) setActiveType('Sales Return');
    else if (sub.includes('purchase return')) setActiveType('Purchase Return');
    else if (sub.includes('stock journal')) setActiveType('Stock Journal');
    else if (sub.includes('physical')) setActiveType('Physical Journal');
    else if (sub.includes('sales')) setActiveType('Sales');
    else if (sub.includes('purchase')) setActiveType('Purchase');
    else if (sub.includes('journal')) setActiveType('Journal');
  }, [activeSubView]);

  // Load vouchers from dataStore
  const loadVouchers = useCallback(() => {
    let rawTxns: any[] = getStoreData(KEYS.TRANSACTIONS) || [];
    if (rawTxns.length === 0) {
      updateStoreData(KEYS.TRANSACTIONS, INITIAL_SAMPLE_VOUCHERS);
      rawTxns = INITIAL_SAMPLE_VOUCHERS;
    }
    // Ensure all transactions have voucherType
    const formatted: CompleteVoucher[] = rawTxns.map((t: any) => ({
      ...t,
      voucherType: t.voucherType || (t.type === 'Payment' ? 'Payment' : t.type === 'Receipt' ? 'Receipt' : 'Journal'),
      totalAmount: Number(t.totalAmount || t.amount || t.totalDebit || 0)
    }));
    setVouchers(formatted);
  }, []);

  useEffect(() => {
    loadVouchers();
    window.addEventListener('mediflow-data-update', loadVouchers);
    window.addEventListener('storage', loadVouchers);
    return () => {
      window.removeEventListener('mediflow-data-update', loadVouchers);
      window.removeEventListener('storage', loadVouchers);
    };
  }, [loadVouchers]);

  // Handle Voucher Selection from list
  const handleSelectVoucher = (v: CompleteVoucher) => {
    setSelectedVoucher(v);
    setActiveType(v.voucherType);
  };

  // Start new voucher
  const handleNewVoucher = (type: VoucherType) => {
    setSelectedVoucher(null);
    setActiveType(type);
  };

  // Delete voucher
  const handleDeleteVoucher = (id: string) => {
    const rawTxns = getStoreData(KEYS.TRANSACTIONS) || [];
    const updated = rawTxns.filter((t: any) => t.id !== id);
    updateStoreData(KEYS.TRANSACTIONS, updated);
    if (selectedVoucher?.id === id) {
      setSelectedVoucher(null);
    }
    loadVouchers();
    showToast('Voucher deleted successfully');
  };

  // Real Stock and Ledger Update Engine on Save
  const handleSaveVoucher = (voucher: CompleteVoucher) => {
    setIsSaving(true);
    try {
      const rawTxns = getStoreData(KEYS.TRANSACTIONS) || [];
      const batches = getStoreData(KEYS.BATCHES) || [];

      // 1. Inventory Stock adjustments for trade/stock vouchers
      if (voucher.itemRows && voucher.itemRows.length > 0) {
        voucher.itemRows.forEach(row => {
          if (!row.batchNo) return;
          const matchedBatch = batches.find((b: any) => b.batchNo === row.batchNo);
          if (matchedBatch) {
            if (voucher.voucherType === 'Sales') {
              matchedBatch.quantity = Math.max(0, (matchedBatch.quantity || 0) - (row.qty || 0));
            } else if (voucher.voucherType === 'Purchase') {
              matchedBatch.quantity = (matchedBatch.quantity || 0) + (row.qty || 0);
            } else if (voucher.voucherType === 'Sales Return') {
              matchedBatch.quantity = (matchedBatch.quantity || 0) + (row.qty || 0);
            } else if (voucher.voucherType === 'Purchase Return') {
              matchedBatch.quantity = Math.max(0, (matchedBatch.quantity || 0) - (row.qty || 0));
            }
          }
        });
        updateStoreData(KEYS.BATCHES, batches);
      }

      // 2. Physical Stock Journal adjustments
      if (voucher.voucherType === 'Physical Journal' && voucher.physicalRows) {
        voucher.physicalRows.forEach(auditRow => {
          if (!auditRow.batchNo) return;
          const matchedBatch = batches.find((b: any) => b.batchNo === auditRow.batchNo);
          if (matchedBatch) {
            matchedBatch.quantity = auditRow.physicalQty;
          }
        });
        updateStoreData(KEYS.BATCHES, batches);
      }

      // 3. Upsert into transactions
      const existingIdx = rawTxns.findIndex((t: any) => t.id === voucher.id);
      let updatedTxns: any[];
      if (existingIdx >= 0) {
        updatedTxns = [...rawTxns];
        updatedTxns[existingIdx] = voucher;
      } else {
        updatedTxns = [voucher, ...rawTxns];
      }
      updateStoreData(KEYS.TRANSACTIONS, updatedTxns);

      // Trigger update events
      window.dispatchEvent(new Event('storage'));
      window.dispatchEvent(new CustomEvent('mediflow-data-update'));

      setSelectedVoucher(voucher);
      showToast(`Voucher ${voucher.voucherNo} posted & recorded to Central Ledger.`);
    } catch (err) {
      console.error(err);
      alert('Error saving voucher. Check browser storage permissions.');
    } finally {
      setIsSaving(false);
    }
  };

  const currentConfig = VOUCHER_CONFIGS[activeType] || VOUCHER_CONFIGS.Sales;

  return (
    <div className="flex flex-col h-[calc(100vh-6.5rem)] bg-[#070c18] text-slate-200 select-text font-sans">
      
      {/* Toast Alert */}
      {toastMessage && (
        <div className="fixed top-12 right-6 z-[120] max-w-sm bg-teal-950/95 border border-teal-500/50 text-slate-100 text-xs px-3.5 py-2.5 rounded-lg shadow-2xl flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* 1. Top Voucher Type Selection Bar (ERP High-Density Ribbon) */}
      <div className="h-10 bg-[#091124] border-b border-white/10 px-3 flex items-center justify-between gap-2 shrink-0 z-20">
        
        {/* Left: Register Toggle Button & Title */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setIsRegisterOpen(prev => !prev)}
            className="flex items-center gap-1.5 px-2 py-1 rounded bg-white/5 hover:bg-white/10 border border-white/10 text-slate-300 text-xs font-mono transition-colors cursor-pointer"
            title="Toggle Voucher Register Sidebar"
          >
            {isRegisterOpen ? <PanelLeftClose className="w-3.5 h-3.5 text-teal-400" /> : <PanelLeft className="w-3.5 h-3.5 text-teal-400" />}
            <span className="hidden sm:inline">Register</span>
          </button>

          <div className="flex items-center gap-1.5 pl-2 border-l border-white/10">
            <span className="text-white font-bold text-xs uppercase tracking-wider">Voucher Suite:</span>
            <span className="text-teal-400 font-mono text-xs font-semibold">{currentConfig.label}</span>
          </div>
        </div>

        {/* Center: All 10 Voucher Types with Authentic Underline Badges */}
        <div className="flex items-center gap-1 overflow-x-auto hide-scrollbar py-0.5 min-w-0">
          {ALL_VOUCHER_TYPES.map(type => {
            const cfg = VOUCHER_CONFIGS[type];
            const isActive = activeType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => handleNewVoucher(type)}
                className={`flex items-center gap-1.5 px-2 py-0.5 rounded text-[11px] font-sans font-medium transition-all cursor-pointer whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'bg-teal-600 text-white font-bold shadow-sm'
                    : 'bg-white/5 text-slate-300 hover:bg-white/10 hover:text-white border border-white/5'
                }`}
                title={`${cfg.label} (${cfg.hotkey})`}
              >
                <ErpKeyBadge 
                  keyLabel={cfg.keyLabel} 
                  modifier={cfg.modifier} 
                  size="xs" 
                />
                <span className="text-[11px]">{cfg.tag}</span>
              </button>
            );
          })}
        </div>

        {/* Right: Quick Stats */}
        <div className="hidden xl:flex items-center gap-2 text-[10px] font-mono text-slate-400 shrink-0 border-l border-white/10 pl-2">
          <span>Total Vouchers: <strong className="text-slate-200">{vouchers.length}</strong></span>
        </div>
      </div>

      {/* 2. Main Split-Pane Layout */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        
        {/* Left Pane: Searchable Voucher Register (340px) */}
        {isRegisterOpen && (
          <div className="w-80 md:w-96 shrink-0 h-full overflow-hidden border-r border-white/10">
            <VoucherRegisterList
              vouchers={vouchers}
              selectedVoucherId={selectedVoucher?.id || null}
              onSelectVoucher={handleSelectVoucher}
              onNewVoucher={handleNewVoucher}
              onDeleteVoucher={handleDeleteVoucher}
              onPrintVoucher={setPrintVoucher}
              activeFilterType={activeType}
              onFilterChange={(filter) => {
                if (filter !== 'ALL' && filter !== 'RETURNS' && filter !== 'STOCK' && filter !== 'FINANCIAL') {
                  setActiveType(filter as VoucherType);
                }
              }}
            />
          </div>
        )}

        {/* Right Pane: Active Voucher Workspace */}
        <div className="flex-1 flex flex-col min-w-0 h-full overflow-hidden bg-[#070c18]">
          {/* Mode Routing: Trade Item Grid vs Stock Grid vs Financial Ledger Grid */}
          {currentConfig.category === 'trade' ? (
            <TradeItemGrid
              key={`${activeType}-${selectedVoucher?.id || 'new'}`}
              voucherType={activeType}
              voucherData={selectedVoucher}
              onSave={handleSaveVoucher}
              onPrint={setPrintVoucher}
              onReset={() => setSelectedVoucher(null)}
              isSaving={isSaving}
            />
          ) : currentConfig.category === 'stock' ? (
            <StockMovementGrid
              key={`${activeType}-${selectedVoucher?.id || 'new'}`}
              voucherType={activeType as any}
              voucherData={selectedVoucher}
              onSave={handleSaveVoucher}
              onPrint={setPrintVoucher}
              onReset={() => setSelectedVoucher(null)}
              isSaving={isSaving}
            />
          ) : (
            <LedgerGrid
              key={`${activeType}-${selectedVoucher?.id || 'new'}`}
              voucherType={activeType as any}
              voucherData={selectedVoucher}
              onSave={handleSaveVoucher}
              onPrint={setPrintVoucher}
              onReset={() => setSelectedVoucher(null)}
              isSaving={isSaving}
            />
          )}
        </div>

      </div>

      {/* 3. Printable Voucher Slip Modal (Thermal POS / Laser Preview) */}
      {printVoucher && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-xs flex items-center justify-center z-[200] p-4">
          <div className="bg-slate-900 border border-white/15 rounded-xl max-w-lg w-full max-h-[90vh] flex flex-col shadow-2xl overflow-hidden">
            
            {/* Modal Header */}
            <div className="p-3 border-b border-white/10 flex items-center justify-between bg-slate-950">
              <div className="flex items-center gap-2">
                <Printer className="w-4 h-4 text-cyan-400" />
                <h3 className="text-xs font-bold text-white font-mono">
                  Print Slip: {printVoucher.voucherNo}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPrintVoucher(null)}
                className="p-1 rounded text-slate-400 hover:text-white hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Thermal / Laser Printable Paper Preview */}
            <div className="p-4 overflow-y-auto bg-white text-black font-mono text-xs select-text">
              <div className="text-center pb-2 border-b border-black">
                <h2 className="text-sm font-bold uppercase tracking-tight">HIND MEDILAB PHARMA LTD</h2>
                <p className="text-[10px] text-gray-700">Central Pharma ERP · Station POS-01</p>
                <p className="text-[10px] font-bold text-gray-900 uppercase pt-1">
                  *** {printVoucher.voucherType.toUpperCase()} VOUCHER ***
                </p>
              </div>

              <div className="py-2 border-b border-black/50 text-[11px] flex justify-between">
                <span>Vch No: <strong>{printVoucher.voucherNo}</strong></span>
                <span>Date: <strong>{printVoucher.voucherDate}</strong></span>
              </div>

              <div className="py-1 text-[11px] border-b border-black/50">
                <span>Party: <strong>{printVoucher.partyName || 'Cash / Counter'}</strong></span>
                {printVoucher.refNo && <span className="block text-[10px]">Ref: {printVoucher.refNo}</span>}
              </div>

              {/* Items Breakdown if Trade Voucher */}
              {printVoucher.itemRows && printVoucher.itemRows.length > 0 && (
                <div className="py-2 border-b border-black">
                  <table className="w-full text-left text-[10px]">
                    <thead>
                      <tr className="border-b border-gray-400">
                        <th className="py-0.5">Item</th>
                        <th className="text-center py-0.5">Batch</th>
                        <th className="text-right py-0.5">Qty</th>
                        <th className="text-right py-0.5">Rate</th>
                        <th className="text-right py-0.5">Amt</th>
                      </tr>
                    </thead>
                    <tbody>
                      {printVoucher.itemRows.map((item, idx) => (
                        <tr key={idx} className="border-b border-gray-200">
                          <td className="py-0.5 font-bold">{item.itemName}</td>
                          <td className="text-center py-0.5">{item.batchNo}</td>
                          <td className="text-right py-0.5">{item.qty}</td>
                          <td className="text-right py-0.5">₹{item.rate}</td>
                          <td className="text-right py-0.5 font-bold">₹{item.lineTotal.toFixed(2)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Totals */}
              <div className="py-2 text-right text-xs">
                {printVoucher.subtotal !== undefined && (
                  <p>Taxable: ₹{printVoucher.subtotal.toFixed(2)}</p>
                )}
                {printVoucher.totalTax !== undefined && (
                  <p>GST Total: ₹{printVoucher.totalTax.toFixed(2)}</p>
                )}
                <p className="text-sm font-bold pt-1 border-t border-black">
                  NET TOTAL: ₹{(Number(printVoucher.totalAmount) || 0).toFixed(2)}
                </p>
              </div>

              <div className="pt-2 text-[10px] text-center border-t border-dashed border-gray-500">
                <p>Narration: {printVoucher.globalNarration || 'Verified & Committed.'}</p>
                <p className="pt-2">Computer Generated ERP Document · No Signature Required</p>
              </div>
            </div>

            {/* Modal Actions */}
            <div className="p-3 border-t border-white/10 flex items-center justify-between bg-slate-950">
              <button
                type="button"
                onClick={() => setPrintVoucher(null)}
                className="px-3 py-1.5 rounded bg-white/5 hover:bg-white/10 text-xs text-slate-300"
              >
                Close (Esc)
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>Send to Printer</span>
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
