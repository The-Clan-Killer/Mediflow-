import { Search, Plus, Filter, Download, MoreHorizontal } from 'lucide-react';
import React from 'react';

interface Column {
  key: string;
  header: string;
  render?: (val: any, row: any) => React.ReactNode;
}

interface DataGridProps {
  title: string;
  columns: Column[];
  data: any[];
  actionLabel?: string;
  onActionClick?: () => void;
  desc?: string;
  searchPlaceholder?: string;
}

export function DataGrid({ title, columns, data, actionLabel, onActionClick, desc, searchPlaceholder }: DataGridProps) {
  const [searchTerm, setSearchTerm] = React.useState('');
  const [currentPage, setCurrentPage] = React.useState(1);
  const itemsPerPage = 10;

  // Live search filtering
  const filteredData = React.useMemo(() => {
    if (!searchTerm.trim()) return data;
    const lower = searchTerm.toLowerCase();
    return data.filter(row => {
      return columns.some(col => {
        const val = row[col.key];
        if (val === null || val === undefined) return false;
        return String(val).toLowerCase().includes(lower);
      });
    });
  }, [data, searchTerm, columns]);

  // Reset page when search term changes
  React.useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm]);

  const totalPages = Math.ceil(filteredData.length / itemsPerPage) || 1;
  const paginatedData = React.useMemo(() => {
    const start = (currentPage - 1) * itemsPerPage;
    return filteredData.slice(start, start + itemsPerPage);
  }, [filteredData, currentPage]);

  const handleExportTrigger = () => {
    window.dispatchEvent(new CustomEvent('mediflow-trigger-export'));
  };

  return (
    <div className="flex flex-col h-full bg-transparent p-6 gap-6 w-full max-w-7xl mx-auto">
      {/* Header */}
      <div className="flex justify-between items-center shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight">{title}</h1>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={handleExportTrigger}
            className="flex items-center gap-2 px-3 py-1.5 bg-teal-500/10 border border-teal-500/30 text-teal-300 rounded text-sm hover:bg-teal-500 hover:text-black transition-all cursor-pointer font-semibold"
          >
            <Download className="w-4 h-4" /> Export Report Center
          </button>
          {actionLabel && (
            <button 
              onClick={onActionClick}
              className="flex items-center gap-2 px-3 py-1.5 bg-teal-600 text-white rounded text-sm font-bold hover:bg-teal-500 transition-colors shadow-lg shadow-teal-900/20 cursor-pointer"
            >
              <Plus className="w-4 h-4" /> {actionLabel}
            </button>
          )}
        </div>
      </div>

      {/* Toolbar / Search */}
      <div className="bg-white/5 border border-white/10 rounded-xl p-4 flex justify-between items-center shrink-0">
         <div className="relative w-64 max-w-md">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-slate-500" />
            </div>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="block w-full pl-10 pr-3 py-1.5 border border-white/10 rounded bg-slate-950/70 text-slate-100 placeholder-slate-500 focus:outline-none focus:border-teal-500/50 sm:text-sm transition-colors font-medium"
              placeholder={searchPlaceholder || `Search list...`}
            />
         </div>
      </div>

      {/* Table */}
      <div className="bg-white/5 border border-white/10 rounded-xl overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left text-sm whitespace-nowrap">
              <thead className="bg-[#0b0f19] text-slate-400 border-b border-white/10 font-bold sticky top-0 z-10">
                <tr>
                  {columns.map((col) => (
                    <th key={col.key} className="px-6 py-3 text-xs uppercase tracking-wider">{col.header}</th>
                  ))}
                  <th className="px-6 py-3 text-right text-xs uppercase tracking-wider">Option</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {paginatedData.map((row, idx) => (
                  <tr key={idx} className="hover:bg-white/5 transition-colors cursor-pointer">
                    {columns.map((col) => (
                      <td key={col.key} className="px-6 py-3 font-medium">
                        {col.render ? col.render(row[col.key], row) : row[col.key]}
                      </td>
                    ))}
                    <td className="px-6 py-3 text-right">
                      <button 
                        onClick={() => alert(`Registered record details: ${JSON.stringify(row, null, 2)}`)}
                        className="text-slate-400 hover:text-teal-400 transition-colors p-1.5 rounded hover:bg-white/5 text-xs font-mono"
                      >
                        [Inspect]
                      </button>
                    </td>
                  </tr>
                ))}
                {filteredData.length === 0 && (
                   <tr>
                     <td colSpan={columns.length + 1} className="px-6 py-12 text-center text-slate-500 font-medium">
                       No data records found. Create one to get started.
                     </td>
                   </tr>
                 )}
              </tbody>
            </table>
          </div>
          {filteredData.length > 0 && (
             <div className="p-4 border-t border-white/10 bg-black/10 flex justify-between items-center text-xs text-slate-400 shrink-0">
                <p>Showing {((currentPage - 1) * itemsPerPage) + 1} to {Math.min(currentPage * itemsPerPage, filteredData.length)} of {filteredData.length} entries</p>
                <div className="flex gap-2 font-mono">
                  <button 
                    disabled={currentPage === 1}
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    &larr; Prev
                  </button>
                  <span className="px-3 py-1 rounded bg-teal-500/10 border border-teal-500/20 text-teal-400 font-bold">
                    {currentPage} / {totalPages}
                  </span>
                  <button 
                    disabled={currentPage === totalPages}
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    className="px-2.5 py-1 rounded bg-white/5 hover:bg-white/10 text-slate-300 disabled:opacity-30 disabled:pointer-events-none transition-colors"
                  >
                    Next &rarr;
                  </button>
                </div>
             </div>
          )}
      </div>
    </div>
  );
}
