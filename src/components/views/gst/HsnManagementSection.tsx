import React, { useState, useEffect } from 'react';
import { Search, Plus, Trash2, Tag } from 'lucide-react';
import { getStoreData, updateStoreData, KEYS } from '../../../lib/dataStore';
import { motion } from 'motion/react';

export function HsnManagementSection({ triggerToast }: { triggerToast: (msg: string) => void }) {
  const [hsnList, setHsnList] = useState<any[]>([]);
  const [newHsn, setNewHsn] = useState({ hsn: '', name: '', cgst: 6, sgst: 6, igst: 12, cess: 0 });
  const [search, setSearch] = useState('');

  const loadData = () => {
    setHsnList(getStoreData(KEYS.HSN_MASTER) || []);
  };

  useEffect(() => {
    loadData();
    window.addEventListener('storage', loadData);
    window.addEventListener('mediflow-data-update', loadData);
    return () => {
      window.removeEventListener('storage', loadData);
      window.removeEventListener('mediflow-data-update', loadData);
    };
  }, []);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newHsn.hsn || !newHsn.name) return;
    
    const updated = [...hsnList, newHsn];
    updateStoreData(KEYS.HSN_MASTER, updated);
    setHsnList(updated);
    setNewHsn({ hsn: '', name: '', cgst: 6, sgst: 6, igst: 12, cess: 0 });
    triggerToast("HSN master tariff registered successfully!");
  };

  const handleDelete = (hsnCode: string) => {
    const updated = hsnList.filter(item => item.hsn !== hsnCode);
    updateStoreData(KEYS.HSN_MASTER, updated);
    setHsnList(updated);
    triggerToast("HSN code tariff removed.");
  };

  const filteredHsn = hsnList.filter(h => 
    h.hsn.includes(search) || 
    h.name.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <motion.div 
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0 }}
      className="flex-1 flex flex-col md:flex-row min-h-0 bg-slate-950 divide-y md:divide-y-0 md:divide-x divide-white/10"
    >
      {/* Code Registration Form (Left) */}
      <form onSubmit={handleAdd} className="w-full md:w-80 p-6 flex flex-col justify-between bg-slate-900/40 shrink-0">
        <div className="space-y-5">
          <div className="flex items-center gap-2 pb-2.5 border-b border-white/5">
            <Plus className="w-4 h-4 text-indigo-400" />
            <h4 className="text-xs font-bold text-slate-300 uppercase tracking-widest font-mono">Register HSN Code</h4>
          </div>
          
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">HSN System Code *</label>
            <input 
              type="text" 
              required
              maxLength={8}
              placeholder="8-digit numeric code"
              value={newHsn.hsn}
              onChange={e => setNewHsn({...newHsn, hsn: e.target.value.replace(/\D/g,'')})}
              className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white font-mono outline-none focus:border-indigo-500 transition-all"
            />
          </div>

          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Description *</label>
            <input 
              type="text" 
              required
              placeholder="Medicament or item description"
              value={newHsn.name}
              onChange={e => setNewHsn({...newHsn, name: e.target.value})}
              className="w-full bg-black/60 border border-white/10 rounded-lg px-3 py-2 text-xs text-white outline-none focus:border-indigo-500 transition-all font-semibold"
            />
          </div>

          <div className="bg-slate-950/60 p-4 rounded-xl border border-white/5 space-y-4">
            <span className="text-[9px] uppercase font-bold text-indigo-400 tracking-wider block font-mono">
              Auto-Syncing Tax Slabs
            </span>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">CGST Rate</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required
                    min={0}
                    max={20}
                    step={0.1}
                    value={newHsn.cgst}
                    onChange={e => {
                      const val = Number(e.target.value);
                      setNewHsn({...newHsn, cgst: val, sgst: val, igst: val * 2});
                    }}
                    className="w-full bg-black border border-white/10 rounded-md px-2 py-1.5 text-xs text-white font-mono focus:border-indigo-500 text-right pr-6"
                  />
                  <span className="absolute right-2 top-2 text-[10px] font-semibold text-slate-500">%</span>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">SGST Rate</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required
                    disabled
                    value={newHsn.sgst}
                    className="w-full bg-black/30 border border-white/10 rounded-md px-2 py-1.5 text-xs text-slate-500 font-mono text-right pr-6 cursor-not-allowed"
                  />
                  <span className="absolute right-2 top-2 text-[10px] font-semibold text-slate-600">%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">IGST Rate</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required
                    value={newHsn.igst}
                    onChange={e => setNewHsn({...newHsn, igst: Number(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded-md px-2 py-1.5 text-xs text-white font-mono focus:border-indigo-500 text-right pr-6"
                  />
                  <span className="absolute right-2 top-2 text-[10px] font-semibold text-slate-500">%</span>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-semibold text-slate-400 mb-1">Cess Rate</label>
                <div className="relative">
                  <input 
                    type="number" 
                    required
                    value={newHsn.cess}
                    onChange={e => setNewHsn({...newHsn, cess: Number(e.target.value)})}
                    className="w-full bg-black border border-white/10 rounded-md px-2 py-1.5 text-xs text-white font-mono focus:border-indigo-500 text-right pr-6"
                  />
                  <span className="absolute right-2 top-2 text-[10px] font-semibold text-slate-500">%</span>
                </div>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 italic">
              * Setting CGST auto-synchronizes matching SGST and IGST totals correctly.
            </p>
          </div>
        </div>

        <button 
          type="submit" 
          className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold uppercase transition-all shadow-md active:scale-95 mt-4"
        >
          Add HSN Code to Master
        </button>
      </form>

      {/* Directory Viewer (Right) */}
      <div className="flex-1 flex flex-col min-h-0 bg-slate-950">
        <div className="p-3 bg-slate-900/20 border-b border-white/10 flex items-center justify-between">
          <div className="relative w-72">
            <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-500" />
            <input 
              type="text" 
              placeholder="Search by HSN code or description..."
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full pl-9 pr-3 py-2 bg-black border border-white/10 rounded-lg text-xs text-white outline-none focus:border-indigo-500 font-medium"
            />
          </div>
          <span className="text-[10px] text-slate-400 font-bold uppercase font-mono bg-slate-900 border border-white/5 px-2.5 py-1 rounded-md">
            Total Tariffs: {filteredHsn.length}
          </span>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredHsn.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center bg-black/10">
              <div className="bg-slate-900 border border-white/5 w-16 h-16 rounded-full flex items-center justify-center mb-4">
                <Tag className="w-8 h-8 text-indigo-400/40" />
              </div>
              <p className="text-sm font-bold text-slate-300">No HSN Codes Found</p>
              <p className="text-xs text-slate-500 mt-1">
                Try adjusting your search query, or add a new HSN master code via the left pane.
              </p>
            </div>
          ) : (
            <table className="w-full text-left text-xs text-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-900/50 border-b border-white/10 text-[10px] font-bold text-slate-400 uppercase tracking-widest sticky top-0 backdrop-blur-md">
                  <th className="p-4 w-32">HSN Code</th>
                  <th className="p-4">Tariff / Medicament Name</th>
                  <th className="p-4 text-center">CGST</th>
                  <th className="p-4 text-center">SGST</th>
                  <th className="p-4 text-center">IGST</th>
                  <th className="p-4 text-center">Cess</th>
                  <th className="p-4 text-center w-24">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredHsn.map((item, idx) => (
                  <tr key={idx} className="border-b border-white/5 hover:bg-white/5 transition-colors">
                    <td className="p-4 font-mono font-bold text-indigo-400 tracking-wider text-[13px]">{item.hsn}</td>
                    <td className="p-4 font-semibold text-slate-200">{item.name}</td>
                    <td className="p-4 text-center font-mono text-slate-300 text-[11px]">{item.cgst}%</td>
                    <td className="p-4 text-center font-mono text-slate-300 text-[11px]">{item.sgst}%</td>
                    <td className="p-4 text-center font-mono text-slate-300 text-[11px]">{item.igst}%</td>
                    <td className="p-4 text-center font-mono text-slate-300 text-[11px]">{item.cess ? `${item.cess}%` : '0%'}</td>
                    <td className="p-4 text-center">
                      <button 
                        onClick={() => handleDelete(item.hsn)}
                        className="p-1.5 text-slate-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors inline-block"
                        title="Remove tariff"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </motion.div>
  );
}
