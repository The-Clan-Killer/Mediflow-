import React, { useState, useEffect } from 'react';
import { Plus, Search, Wallet, Save, X, Edit, FolderOpen, CheckCircle2, Layers } from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../lib/dataStore';
import { VoucherEntryGridEngine } from '../vege/VoucherEntryGridEngine';
import { VoucherType } from '../vege/vegeTypes';
import { AccountingImportSystem } from './import/AccountingImportSystem';

export function AccountsView({ activeSubView: parentActiveSubView }: { activeSubView?: string }) {
  const [activeSubView, setActiveSubView] = useState(parentActiveSubView || 'Voucher Grid Engine (VEGE)');
  const [accounts, setAccounts] = useState<any[]>([]);
  const [editingLedger, setEditingLedger] = useState<any | null>(null);

  useEffect(() => {
    if (parentActiveSubView) setActiveSubView(parentActiveSubView);
  }, [parentActiveSubView]);

  useEffect(() => {
    const loadAccs = () => setAccounts(getStoreData(KEYS.ACCOUNTS) || []);
    loadAccs();
    window.addEventListener('storage', loadAccs);
    window.addEventListener('mediflow-data-update', loadAccs);
    return () => {
      window.removeEventListener('storage', loadAccs);
      window.removeEventListener('mediflow-data-update', loadAccs);
    };
  }, []);

  const [toast, setToast] = useState<string | null>(null);
  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 3000);
  };

  const handleEditLedger = (ledger: any) => {
    setEditingLedger(ledger);
    setActiveSubView('Create Ledger');
  };

  // Helper to determine initial voucher type for VEGE
  const getVoucherTypeForSubView = (sub: string): VoucherType => {
    if (sub === 'Payments') return 'Payment';
    if (sub === 'Receipts') return 'Receipt';
    if (sub === 'Contra Entries') return 'Contra';
    if (sub === 'Journal Entries') return 'Journal';
    return 'Journal';
  };

  const isVegeSubView = [
    'Voucher Grid Engine (VEGE)',
    'Journal Entries',
    'Contra Entries',
    'Receipts',
    'Payments'
  ].includes(activeSubView);

  return (
    <div className={`h-full flex flex-col relative ${isVegeSubView ? 'p-0' : 'pt-6 px-6 pb-6'}`}>
      {toast && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 bg-teal-900 border border-teal-500 text-white px-4 py-2 rounded-lg text-sm z-50 shadow-xl shadow-teal-950/50">
          {toast}
        </div>
      )}
      {!isVegeSubView && (
        <div className="mb-5 flex flex-col xl:flex-row justify-between items-start xl:items-center gap-4 shrink-0">
          <div>
            <h2 className="text-xl font-black font-mono tracking-tight text-white mb-1 flex items-center gap-2.5">
              <Wallet className="w-5 h-5 text-indigo-400" />
              Financial Accounts & Voucher Grid Engine
            </h2>
          </div>
          
          <div className="flex items-center gap-1.5 bg-slate-900/80 p-1.5 border border-white/10 rounded-2xl overflow-x-auto max-w-full custom-scrollbar">
            {['Voucher Grid Engine (VEGE)', 'Import Vouchers/Masters', 'Journal Entries', 'Contra Entries', 'Receipts', 'Payments', 'Chart of Accounts', 'Ledger Accounts', 'Cash Book', 'Bank Book', 'Create Ledger', 'Multi Creation'].map(v => (
              <button
                key={v}
                onClick={() => {
                  if (v !== 'Create Ledger') setEditingLedger(null);
                  setActiveSubView(v);
                }}
                className={`px-3.5 py-2 whitespace-nowrap rounded-xl text-xs font-mono font-bold transition-all ${
                  activeSubView === v ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-600/30' : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'
                }`}
              >
                {v}
              </button>
            ))}
          </div>
        </div>
      )}
      
	  <div className={`flex-1 min-h-0 bg-slate-950 overflow-hidden flex flex-col ${isVegeSubView ? 'border-0 rounded-none shadow-none' : 'border border-white/10 rounded-2xl shadow-2xl'}`}>
        {activeSubView === 'Import Vouchers/Masters' && (
          <AccountingImportSystem 
            triggerToast={showToast} 
            defaultCategory="VOUCHERS"
            onNavigateToAccounts={() => setActiveSubView('Voucher Grid Engine (VEGE)')}
          />
        )}
        {isVegeSubView && (
          <VoucherEntryGridEngine
            initialVoucherType={getVoucherTypeForSubView(activeSubView)}
            onSaveSuccess={v => {
              setAccounts(getStoreData(KEYS.ACCOUNTS));
              showToast(`Voucher ${v.voucherNo} posted & ledger balances updated!`);
            }}
            onNavigateAccounts={setActiveSubView}
          />
        )}
        {activeSubView === 'Chart of Accounts' && <ChartOfAccounts accounts={accounts} />}
        {activeSubView === 'Ledger Accounts' && <LedgerMaster accounts={accounts} onEdit={handleEditLedger} />}
        {activeSubView === 'Cash Book' && <CashBankBook accounts={accounts} type="Cash" onSave={() => { setAccounts(getStoreData(KEYS.ACCOUNTS)); showToast('Transaction saved successfully!'); }} />}
        {activeSubView === 'Bank Book' && <CashBankBook accounts={accounts} type="Bank" onSave={() => { setAccounts(getStoreData(KEYS.ACCOUNTS)); showToast('Transaction saved successfully!'); }} />}
        {activeSubView === 'Create Ledger' && <CreateLedger initialData={editingLedger} onSave={() => { setAccounts(getStoreData(KEYS.ACCOUNTS)); showToast(editingLedger ? 'Ledger altered successfully!' : 'Ledger created successfully!'); setActiveSubView('Ledger Accounts'); setEditingLedger(null); }} />}
        {activeSubView === 'Multi Creation' && <MultipleLedgerCreation accounts={accounts} onSave={() => { setAccounts(getStoreData(KEYS.ACCOUNTS)); showToast('Ledgers created successfully!'); setActiveSubView('Ledger Accounts'); }} />}
	  </div>
    </div>
  );
}

function ChartOfAccounts({ accounts }: { accounts: any[] }) {
  const groups = Array.from(new Set(accounts.map(a => a.group)));
  
  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950 p-6 overflow-y-auto">
      <h3 className="text-lg font-bold text-white mb-6 border-b border-white/10 pb-4">Chart of Accounts - Hierarchy</h3>
      <div className="space-y-6 max-w-3xl">
        {groups.map(group => (
          <div key={group} className="bg-slate-900 border border-white/10 p-5 rounded-lg shadow-lg">
            <div className="flex items-center gap-2 mb-3">
              <FolderOpen className="w-5 h-5 text-amber-500" />
              <h4 className="font-bold text-sm text-slate-200 uppercase tracking-wider">{group}</h4>
            </div>
            <div className="pl-6 space-y-2 border-l border-white/5 ml-2 mt-2">
              {accounts.filter(a => a.group === group).map(acc => (
                <div key={acc.ledger} className="flex justify-between items-center text-sm py-1.5 px-3 rounded hover:bg-white/5 transition-colors">
                  <span className="font-medium text-slate-300">{acc.ledger}</span>
                  <span className="font-mono text-xs text-slate-500">{acc.type} | ₹{acc.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function LedgerMaster({ accounts, onEdit }: { accounts: any[], onEdit: (ledger: any) => void }) {
  const [search, setSearch] = useState('');
  const filtered = accounts.filter(a => 
    a.ledger.toLowerCase().includes(search.toLowerCase()) || 
    a.group.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="flex-1 flex flex-col bg-slate-950">
      <div className="p-4 border-b border-white/10 flex justify-between items-center bg-slate-900 border-t border-t-white/5">
        <div className="relative w-64">
          <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
          <input 
            type="text" 
            placeholder="Search ledgers..." 
            value={search}
            onChange={e => setSearch(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-black border border-white/10 rounded-lg text-sm text-white focus:border-indigo-500 outline-none"
          />
        </div>
      </div>
      <div className="flex-1 overflow-auto p-4">
        <table className="w-full text-left text-sm text-slate-300 border-collapse">
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <th className="p-3">Ledger Name</th>
              <th className="p-3">Group</th>
              <th className="p-3 text-right">Balance</th>
              <th className="p-3 text-center">Type</th>
              <th className="p-3 text-center">Actions</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((acc, i) => (
              <tr key={i} className="border-b border-white/5 hover:bg-white/5 transition-colors cursor-pointer">
                <td className="p-3 font-medium text-white">{acc.ledger}</td>
                <td className="p-3"><span className="bg-white/10 px-2 py-0.5 rounded text-[10px] text-slate-300 uppercase">{acc.group}</span></td>
                <td className="p-3 text-right font-mono">₹{acc.balance.toLocaleString()}</td>
                <td className="p-3 text-center"><span className={`px-2 py-0.5 rounded text-[10px] uppercase font-bold \${acc.type === 'Dr' ? 'bg-rose-500/20 text-rose-400' : 'bg-emerald-500/20 text-emerald-400'}`}>{acc.type}</span></td>
                <td className="p-3 text-center">
                  <button onClick={() => onEdit(acc)} className="text-indigo-400 hover:text-indigo-300 p-1">
                    <Edit className="w-4 h-4" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function CreateLedger({ onSave, initialData }: { onSave: () => void, initialData?: any }) {
  const [formData, setFormData] = useState({
    ledger: initialData?.ledger || '', 
    alias: initialData?.alias || '', 
    group: initialData?.group || 'Sundry Debtors', 
    openingBalance: initialData?.balance || 0, 
    type: initialData?.type || 'Dr', 
    gstin: initialData?.gstin || '', 
    registrationType: initialData?.registrationType || 'Regular', 
    bankName: initialData?.bankName || '', 
    accNum: initialData?.accNum || '', 
    ifsc: initialData?.ifsc || ''
  });

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const existing = getStoreData(KEYS.ACCOUNTS) || [];
    
    // If altering, we find index and replace it. Otherwise push new.
    let updated = [...existing];
    const newRecord = {
      ledger: formData.ledger,
      group: formData.group,
      balance: Number(formData.openingBalance),
      type: formData.type,
      ...formData
    };

    if (initialData?.ledger) {
      const idx = updated.findIndex(a => a.ledger === initialData.ledger);
      if (idx >= 0) updated[idx] = newRecord;
      else updated.push(newRecord);
    } else {
      updated.push(newRecord);
    }

    updateStoreData(KEYS.ACCOUNTS, updated);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    onSave();
  };

  return (
    <form onSubmit={onSubmit} className="p-6 overflow-y-auto w-full max-w-4xl mx-auto space-y-6">
      <h3 className="text-lg font-bold text-white border-b border-white/10 pb-3 flex items-center gap-2">
        <Edit className="w-5 h-5 text-indigo-400" /> Ledger Alteration / Creation
      </h3>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-slate-900 border border-white/10 p-5 rounded-lg space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Basic Details</h4>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Ledger Name *</label>
            <input required type="text" value={formData.ledger} onChange={e => setFormData({...formData, ledger: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Alias</label>
            <input type="text" value={formData.alias} onChange={e => setFormData({...formData, alias: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-400 mb-1">Under (Group) *</label>
            <select value={formData.group} onChange={e => setFormData({...formData, group: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white">
              <optgroup label="Assets">
                <option value="Cash-in-hand">Cash-in-hand</option>
                <option value="Bank Accounts">Bank Accounts</option>
                <option value="Sundry Debtors">Sundry Debtors</option>
                <option value="Current Assets">Current Assets</option>
              </optgroup>
              <optgroup label="Liabilities">
                <option value="Sundry Creditors">Sundry Creditors</option>
                <option value="Current Liabilities">Current Liabilities</option>
                <option value="Loans">Loans</option>
                <option value="Capital Account">Capital Account</option>
              </optgroup>
              <optgroup label="Income & Expenses">
                <option value="Sales Accounts">Sales Accounts</option>
                <option value="Purchase Accounts">Purchase Accounts</option>
                <option value="Direct Expenses">Direct Expenses</option>
                <option value="Indirect Expenses">Indirect Expenses</option>
              </optgroup>
            </select>
          </div>
        </div>

        <div className="bg-slate-900 border border-white/10 p-5 rounded-lg space-y-4">
          <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">Opening Balance</h4>
          <div className="flex gap-4">
            <div className="flex-1">
              <label className="block text-xs font-semibold text-slate-400 mb-1">Amount (₹)</label>
              <input type="number" value={formData.openingBalance} onChange={e => setFormData({...formData, openingBalance: Number(e.target.value)})} className="w-full flex-1 bg-black border border-white/10 rounded px-3 py-2 text-sm text-white focus:border-indigo-500 outline-none" />
            </div>
            <div className="w-24">
              <label className="block text-xs font-semibold text-slate-400 mb-1">Dr/Cr</label>
              <select value={formData.type} onChange={e => setFormData({...formData, type: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white">
                <option value="Dr">Dr</option>
                <option value="Cr">Cr</option>
              </select>
            </div>
          </div>
        </div>

        {(formData.group === 'Sundry Debtors' || formData.group === 'Sundry Creditors') && (
          <div className="md:col-span-2 bg-slate-900 border border-white/10 p-5 rounded-lg grid grid-cols-1 md:grid-cols-2 gap-4">
             <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 md:col-span-2">Tax Registration Details</h4>
             <div>
               <label className="block text-xs font-semibold text-slate-400 mb-1">GST Registration Type</label>
               <select value={formData.registrationType} onChange={e => setFormData({...formData, registrationType: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white">
                 <option>Regular</option>
                 <option>Composition</option>
                 <option>Unregistered</option>
                 <option>Consumer</option>
               </select>
             </div>
             <div>
               <label className="block text-xs font-semibold text-slate-400 mb-1">GSTIN/UIN</label>
               <input type="text" maxLength={15} value={formData.gstin} onChange={e => setFormData({...formData, gstin: e.target.value.toUpperCase()})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white uppercase" placeholder="e.g. 29ABCDE1234F1Z5" />
             </div>
          </div>
        )}

        {formData.group === 'Bank Accounts' && (
          <div className="md:col-span-2 bg-slate-900 border border-white/10 p-5 rounded-lg grid grid-cols-1 md:grid-cols-3 gap-4">
             <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-2 md:col-span-3">Bank Details</h4>
             <div>
               <label className="block text-xs font-semibold text-slate-400 mb-1">Bank Name</label>
               <input type="text" value={formData.bankName} onChange={e => setFormData({...formData, bankName: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-slate-400 mb-1">Account No.</label>
               <input type="text" value={formData.accNum} onChange={e => setFormData({...formData, accNum: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white" />
             </div>
             <div>
               <label className="block text-xs font-semibold text-slate-400 mb-1">IFSC Code</label>
               <input type="text" value={formData.ifsc} onChange={e => setFormData({...formData, ifsc: e.target.value.toUpperCase()})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white uppercase" />
             </div>
          </div>
        )}
      </div>

      <div className="flex justify-end pt-4 border-t border-white/10">
        <button type="submit" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded-lg flex items-center gap-2 shadow-lg shadow-indigo-500/20 transition-all">
          <Save className="w-4 h-4" /> Save Ledger (Ctrl+A)
        </button>
      </div>
    </form>
  )
}

function MultipleLedgerCreation({ accounts, onSave }: { accounts: any[], onSave: () => void }) {
  const [underGroup, setUnderGroup] = useState('Sundry Debtors');
  const [rows, setRows] = useState<{ledger: string, balance: number, type: string}[]>([
    { ledger: '', balance: 0, type: 'Dr' },
    { ledger: '', balance: 0, type: 'Dr' },
    { ledger: '', balance: 0, type: 'Dr' },
  ]);

  const addRow = () => setRows([...rows, { ledger: '', balance: 0, type: 'Dr' }]);

  const onSubmit = () => {
    const validRows = rows.filter(r => r.ledger.trim() !== '');
    if (validRows.length === 0) return;

    const existing = getStoreData(KEYS.ACCOUNTS) || [];
    const created = validRows.map(r => ({
      ledger: r.ledger.trim(),
      group: underGroup,
      balance: Number(r.balance),
      type: r.type,
    }));
    
    updateStoreData(KEYS.ACCOUNTS, [...existing, ...created]);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    onSave();
  };

  return (
    <div className="p-6 flex flex-col h-full overflow-y-auto">
      <div className="mb-6 max-w-sm">
        <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">Under Group</label>
        <select value={underGroup} onChange={e => setUnderGroup(e.target.value)} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white font-semibold">
          <option value="Sundry Debtors">Sundry Debtors</option>
          <option value="Sundry Creditors">Sundry Creditors</option>
          <option value="Indirect Expenses">Indirect Expenses</option>
          <option value="Bank Accounts">Bank Accounts</option>
        </select>
      </div>

      <div className="bg-slate-900 border border-white/10 rounded-lg overflow-hidden shadow-xl mb-6">
        <table className="w-full text-left text-sm text-slate-300">
          <thead>
            <tr className="bg-white/5 border-b border-white/10 text-xs font-semibold text-slate-400 uppercase tracking-wider">
              <th className="p-3 w-16 text-center">S.No</th>
              <th className="p-3">Name of Ledger</th>
              <th className="p-3 w-48 text-right">Opening Balance</th>
              <th className="p-3 w-24">Dr/Cr</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, idx) => (
              <tr key={idx} className="border-b border-white/5">
                <td className="p-3 text-center text-slate-500 font-mono text-xs">{idx + 1}</td>
                <td className="p-2">
                  <input 
                    type="text" 
                    value={row.ledger} 
                    onChange={e => {
                      const newRows = [...rows];
                      newRows[idx].ledger = e.target.value;
                      setRows(newRows);
                    }} 
                    placeholder="Enter ledger name..."
                    className="w-full bg-transparent border-none outline-none text-white focus:bg-white/10 px-2 py-1 rounded" 
                  />
                </td>
                <td className="p-2">
                  <input 
                    type="number" 
                    value={row.balance} 
                    onChange={e => {
                      const newRows = [...rows];
                      newRows[idx].balance = parseFloat(e.target.value) || 0;
                      setRows(newRows);
                    }} 
                    className="w-full bg-transparent border-none outline-none text-white text-right focus:bg-white/10 px-2 py-1 rounded font-mono" 
                  />
                </td>
                <td className="p-2">
                  <select 
                    value={row.type} 
                    onChange={e => {
                      const newRows = [...rows];
                      newRows[idx].type = e.target.value;
                      setRows(newRows);
                    }} 
                    className="w-full bg-transparent border border-white/10 outline-none text-white focus:bg-white/10 px-2 py-1 rounded appearance-none cursor-pointer"
                  >
                    <option value="Dr" className="bg-slate-900">Dr</option>
                    <option value="Cr" className="bg-slate-900">Cr</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      
      <div className="flex justify-between mt-auto">
        <button type="button" onClick={addRow} className="px-4 py-2 border border-white/10 text-white hover:bg-white/10 rounded font-bold text-xs transition-colors">
          + Add Row
        </button>
        <button onClick={onSubmit} className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-sm shadow-xl shadow-indigo-600/20 transition-colors flex items-center gap-2">
          <Save className="w-4 h-4" /> Save All
        </button>
      </div>
    </div>
  );
}

export function CashBankBook({ accounts, type, onSave }: { accounts: any[], type: 'Cash' | 'Bank', onSave: () => void }) {
  const [selectedLedger, setSelectedLedger] = useState('');
  const [transactions, setTransactions] = useState<any[]>([]);
  const [showAddTx, setShowAddTx] = useState(false);
  
  const [txForm, setTxForm] = useState({
    date: new Date().toISOString().split('T')[0],
    type: 'Receipt',
    particulars: '',
    amount: 0,
    narrration: ''
  });

  const relevantAccounts = accounts.filter(a => type === 'Cash' ? a.group === 'Cash-in-hand' : a.group === 'Bank Accounts');
  
  useEffect(() => {
    const relAccounts = accounts.filter(a => type === 'Cash' ? a.group === 'Cash-in-hand' : a.group === 'Bank Accounts');
    if (relAccounts.length > 0 && !selectedLedger) {
      setSelectedLedger(relAccounts[0].ledger);
    }
  }, [accounts, type, selectedLedger]);

  useEffect(() => {
    const loadTxs = () => {
      const txs = getStoreData(KEYS.TRANSACTIONS) || [];
      setTransactions(txs);
    };
    loadTxs();
    window.addEventListener('mediflow-data-update', loadTxs);
    return () => window.removeEventListener('mediflow-data-update', loadTxs);
  }, []);

  const activeAccount = accounts.find(a => a.ledger === selectedLedger);
  const ledgerTxs = transactions.filter(t => t.linked_ledger === selectedLedger).sort((a, b) => a.date.localeCompare(b.date));

  const handleSaveTx = (e: React.FormEvent) => {
    e.preventDefault();
    if (!txForm.amount || !txForm.particulars || !selectedLedger) return;

    const newTx = { ...txForm, id: `TX-${Date.now()}`, linked_ledger: selectedLedger };
    const allTxs = [...transactions, newTx];
    updateStoreData(KEYS.TRANSACTIONS, allTxs);

    // Update both ledger balances
    let updatedAccounts = [...accounts];

    // Update cash/bank ledger
    const ledgerIdx = updatedAccounts.findIndex(a => a.ledger === selectedLedger);
    if (ledgerIdx >= 0) {
      let bal = updatedAccounts[ledgerIdx].balance;
      const t = updatedAccounts[ledgerIdx].type; // 'Dr' or 'Cr'
      // If Receipt (cash coming in), it increases Dr. If Payment, decreases Dr.
      if (txForm.type === 'Receipt') {
         if (t === 'Dr') bal += txForm.amount; else bal -= txForm.amount;
      } else {
         if (t === 'Dr') bal -= txForm.amount; else bal += txForm.amount;
      }
      
      // Normalize negative balances
      if (bal < 0) {
        updatedAccounts[ledgerIdx].balance = Math.abs(bal);
        updatedAccounts[ledgerIdx].type = t === 'Dr' ? 'Cr' : 'Dr';
      } else {
        updatedAccounts[ledgerIdx].balance = bal;
      }
    }

    // Update particular ledger
    const partIdx = updatedAccounts.findIndex(a => a.ledger === txForm.particulars);
    if (partIdx >= 0) {
      let bal = updatedAccounts[partIdx].balance;
      const t = updatedAccounts[partIdx].type;
      
      if (txForm.type === 'Receipt') { 
         if (t === 'Cr') bal += txForm.amount; else bal -= txForm.amount;
      } else { 
         if (t === 'Dr') bal += txForm.amount; else bal -= txForm.amount;
      }
      if (bal < 0) {
         updatedAccounts[partIdx].balance = Math.abs(bal);
         updatedAccounts[partIdx].type = t === 'Dr' ? 'Cr' : 'Dr';
      } else {
         updatedAccounts[partIdx].balance = bal;
      }
    }

    updateStoreData(KEYS.ACCOUNTS, updatedAccounts);
    window.dispatchEvent(new CustomEvent('mediflow-data-update'));
    setTxForm({ ...txForm, amount: 0, narrration: '' });
    setShowAddTx(false);
    onSave();
  };

  return (
    <div className="flex-1 flex flex-col bg-slate-950 p-6 overflow-y-auto">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-lg font-bold text-white flex items-center gap-2">
          {type === 'Cash' ? <Wallet className="w-5 h-5 text-indigo-400" /> : <Wallet className="w-5 h-5 text-indigo-400" />}
          {type} Book
        </h3>
        {relevantAccounts.length > 0 && (
          <select 
            value={selectedLedger} 
            onChange={e => setSelectedLedger(e.target.value)}
            className="w-64 bg-black border border-white/10 rounded-lg px-3 py-2 text-sm text-white font-semibold outline-none focus:border-indigo-500"
          >
            {relevantAccounts.map(a => (
              <option key={a.ledger} value={a.ledger}>{a.ledger}</option>
            ))}
          </select>
        )}
      </div>

      {activeAccount ? (
        <>
          <div className="flex justify-between items-center mb-4 bg-slate-900 border border-white/10 p-4 rounded-lg">
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-bold mb-1">Current Balance</p>
              <p className={`text-2xl font-mono font-bold ${activeAccount.type === 'Dr' ? 'text-emerald-400' : 'text-rose-400'}`}>
                 ₹{activeAccount.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} {activeAccount.type}
              </p>
            </div>
            <button 
              onClick={() => setShowAddTx(true)}
              className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded font-bold text-sm flex items-center gap-2 shadow-lg transition-colors"
            >
              <Plus className="w-4 h-4" /> Add Entry
            </button>
          </div>

          <table className="w-full text-left text-sm text-slate-300 border-collapse bg-slate-900 border border-white/10 rounded-lg overflow-hidden shadow-xl">
            <thead>
              <tr className="bg-white/5 border-b border-white/10 text-xs font-semibold text-slate-400 uppercase tracking-wider">
                <th className="p-3">Date</th>
                <th className="p-3">Particulars (Account)</th>
                <th className="p-3">Vch Type</th>
                <th className="p-3">Narration</th>
                <th className="p-3 text-right text-emerald-400">Receipts (Dr)</th>
                <th className="p-3 text-right text-rose-400">Payments (Cr)</th>
              </tr>
            </thead>
            <tbody>
              {ledgerTxs.length === 0 ? (
                <tr><td colSpan={6} className="p-6 text-center text-slate-500 italic">No transactions found for this ledger.</td></tr>
              ) : (
                ledgerTxs.map(tx => (
                  <tr key={tx.id} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-3 whitespace-nowrap">{tx.date}</td>
                    <td className="p-3 font-medium text-white">{tx.particulars}</td>
                    <td className="p-3"><span className="bg-white/10 px-2 py-0.5 rounded text-[10px] text-slate-300 uppercase">{tx.type}</span></td>
                    <td className="p-3 max-w-xs truncate text-xs text-slate-400">{tx.narrration}</td>
                    <td className="p-3 text-right font-mono text-emerald-400">
                      {tx.type === 'Receipt' ? `+ ₹${tx.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-'}
                    </td>
                    <td className="p-3 text-right font-mono text-rose-400">
                      {tx.type === 'Payment' ? `- ₹${tx.amount.toLocaleString(undefined, {minimumFractionDigits: 2})}` : '-'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </>
      ) : (
         <div className="flex-1 flex items-center justify-center text-slate-500 italic">
           No {type} Accounts found. Please create one from 'Create Ledger'.
         </div>
      )}

      {showAddTx && (
        <div className="absolute inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <form onSubmit={handleSaveTx} className="bg-slate-900 border border-white/10 p-6 rounded-xl w-full max-w-lg shadow-2xl space-y-4">
            <div className="flex justify-between items-center mb-2">
              <h3 className="text-lg font-bold text-white">Record {type} Transaction</h3>
              <button type="button" onClick={() => setShowAddTx(false)} className="text-slate-400 hover:text-white p-1">
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Date</label>
                <input required type="date" value={txForm.date} onChange={e => setTxForm({...txForm, date: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white outline-none focus:border-indigo-500" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-400 mb-1">Voucher Type</label>
                <select required value={txForm.type} onChange={e => setTxForm({...txForm, type: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white font-semibold outline-none focus:border-indigo-500">
                  <option value="Receipt">Receipt (Cash In)</option>
                  <option value="Payment">Payment (Cash Out)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Particulars (Opposite Ledger) *</label>
              <select required value={txForm.particulars} onChange={e => setTxForm({...txForm, particulars: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white outline-none focus:border-indigo-500">
                <option value="">-- Select Ledger --</option>
                {accounts.filter(a => a.ledger !== selectedLedger).map(a => (
                  <option key={a.ledger} value={a.ledger}>{a.ledger}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Amount (₹) *</label>
              <input required type="number" min="0.01" step="0.01" value={txForm.amount || ''} onChange={e => setTxForm({...txForm, amount: parseFloat(e.target.value)})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white font-mono placeholder:text-slate-600 focus:border-indigo-500 outline-none" placeholder="0.00" />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-400 mb-1">Narration (Optional)</label>
              <textarea value={txForm.narrration} onChange={e => setTxForm({...txForm, narrration: e.target.value})} className="w-full bg-black border border-white/10 rounded px-3 py-2 text-sm text-white h-20 resize-none placeholder:text-slate-600 outline-none focus:border-indigo-500" placeholder="e.g. Paid towards electricity bill..." />
            </div>

            <div className="pt-4 border-t border-white/10 flex justify-end gap-3">
              <button type="button" onClick={() => setShowAddTx(false)} className="px-4 py-2 hover:bg-white/5 text-slate-300 font-bold text-sm rounded transition-colors">Cancel</button>
              <button type="submit" className="px-6 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-sm rounded transition-colors flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Save Entry
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

