import React, { useRef } from 'react';
import { X, Printer, Download, CheckCircle2, Building2 } from 'lucide-react';
import { CompleteVoucher } from './vegeTypes';
import { getStoreData, KEYS } from '../../lib/dataStore';

interface VoucherPrintModalProps {
  voucher: CompleteVoucher | null;
  onClose: () => void;
}

export const VoucherPrintModal: React.FC<VoucherPrintModalProps> = ({ voucher, onClose }) => {
  if (!voucher) return null;

  const company = getStoreData(KEYS.COMPANY_INFO) || {
    companyName: 'MEDIFLOW PHARMA ERP PVT LTD',
    address: 'Plot 42, Pharma Industrial Zone, Mumbai - 400001',
    gstin: '27AAAAA0000A1Z5',
    state: 'Maharashtra'
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[130] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-fadeIn overflow-y-auto">
      <div className="bg-[#0b1329] border border-cyan-500/30 rounded-2xl max-w-3xl w-full p-6 shadow-2xl space-y-6 text-slate-100 relative my-8">
        
        {/* Header toolbar */}
        <div className="flex items-center justify-between border-b border-white/10 pb-4 print:hidden">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
            <h3 className="text-lg font-bold text-white font-mono">
              Accounting Voucher Print Preview
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handlePrint}
              className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl font-bold text-xs shadow-lg flex items-center gap-2 transition-all cursor-pointer"
            >
              <Printer className="w-4 h-4" /> Print Voucher
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-white rounded-xl hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Slip Sheet */}
        <div className="bg-white text-slate-900 p-8 rounded-xl shadow-xl print:shadow-none print:p-0 font-sans border border-slate-200">
          
          {/* Company & Voucher Header */}
          <div className="flex justify-between items-start border-b-2 border-slate-800 pb-4 mb-4">
            <div>
              <h1 className="text-xl font-black text-slate-900 tracking-tight uppercase">
                {company.companyName || 'MEDIFLOW PHARMA ERP PVT LTD'}
              </h1>
              <p className="text-xs text-slate-600 mt-0.5 max-w-sm leading-relaxed">
                {company.address || 'Pharma Hub, Central Expressway, City Center'}
              </p>
              <p className="text-xs font-mono text-slate-700 mt-1">
                GSTIN: <span className="font-bold">{company.gstin || '27AAAAA0000A1Z5'}</span>
              </p>
            </div>
            <div className="text-right">
              <div className="inline-block bg-slate-900 text-white font-mono text-xs font-black uppercase px-3 py-1.5 rounded tracking-widest mb-1">
                {voucher.voucherType} Voucher
              </div>
              <p className="text-xs font-mono text-slate-800 font-bold">
                No: {voucher.voucherNo}
              </p>
              <p className="text-xs text-slate-600 font-mono">
                Date: {voucher.voucherDate}
              </p>
              {voucher.refNo && (
                <p className="text-[11px] text-slate-500 font-mono">
                  Ref: {voucher.refNo} ({voucher.refDate || 'N/A'})
                </p>
              )}
            </div>
          </div>

          {/* Double Entry Table */}
          <table className="w-full text-xs text-left border-collapse border border-slate-300 mb-4">
            <thead>
              <tr className="bg-slate-100 border-b border-slate-300 text-slate-800 font-bold uppercase font-mono">
                <th className="p-2 border-r border-slate-300 w-12 text-center">By/To</th>
                <th className="p-2 border-r border-slate-300">Particulars (Ledger Account)</th>
                <th className="p-2 border-r border-slate-300 text-right w-32">Debit (₹)</th>
                <th className="p-2 text-right w-32">Credit (₹)</th>
              </tr>
            </thead>
            <tbody>
              {voucher.rows.map((r, i) => (
                <tr key={r.id || i} className="border-b border-slate-200">
                  <td className="p-2 border-r border-slate-300 font-mono font-bold text-center">
                    {r.type}
                  </td>
                  <td className="p-2 border-r border-slate-300 font-medium">
                    <div className="font-bold text-slate-900">{r.ledgerName}</div>
                    {r.gstDetails && (
                      <div className="text-[10px] text-slate-500 font-mono">
                        GST Rate: {r.gstDetails.gstRate}% | CGST: ₹{r.gstDetails.cgst.toFixed(2)} | SGST: ₹{r.gstDetails.sgst.toFixed(2)}
                      </div>
                    )}
                    {r.costCentres && r.costCentres.length > 0 && (
                      <div className="text-[10px] text-slate-500 font-mono italic">
                        Cost Centre: {r.costCentres.map(c => `${c.costCentreName} (₹${c.amount})`).join(', ')}
                      </div>
                    )}
                  </td>
                  <td className="p-2 border-r border-slate-300 text-right font-mono font-semibold">
                    {r.debitAmount > 0 ? r.debitAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '-'}
                  </td>
                  <td className="p-2 text-right font-mono font-semibold">
                    {r.creditAmount > 0 ? r.creditAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 }) : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="bg-slate-100 font-bold font-mono text-slate-900 border-t-2 border-slate-800">
                <td colSpan={2} className="p-2 border-r border-slate-300 text-right uppercase">
                  Total Voucher Amount
                </td>
                <td className="p-2 border-r border-slate-300 text-right text-indigo-900">
                  ₹ {voucher.totalDebit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
                <td className="p-2 text-right text-indigo-900">
                  ₹ {voucher.totalCredit.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                </td>
              </tr>
            </tfoot>
          </table>

          {/* Narration */}
          {voucher.globalNarration && (
            <div className="bg-slate-50 border border-slate-200 p-3 rounded mb-6 text-xs text-slate-800">
              <strong className="font-mono uppercase text-slate-600 block text-[10px]">Narration:</strong>
              <p className="mt-0.5 italic">{voucher.globalNarration}</p>
            </div>
          )}

          {/* Signature Footer */}
          <div className="grid grid-cols-3 gap-4 pt-8 text-center text-xs text-slate-600 font-mono border-t border-slate-300">
            <div>
              <div className="border-b border-slate-400 mb-1 h-8"></div>
              <span>Prepared By</span>
            </div>
            <div>
              <div className="border-b border-slate-400 mb-1 h-8"></div>
              <span>Checked / Verified</span>
            </div>
            <div>
              <div className="border-b border-slate-400 mb-1 h-8"></div>
              <span>Authorised Signatory</span>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
};
