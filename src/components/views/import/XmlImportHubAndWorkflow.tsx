import React, { useState } from 'react';
import { 
  Upload, Download, FileCode, CheckCircle2, AlertCircle, Sparkles, 
  Copy, Check, RefreshCw, FileText, FileSpreadsheet, Layers, ArrowRight,
  Database, ShieldCheck, Eye, HelpCircle, Code2
} from 'lucide-react';
import { 
  ImportCategory, XmlTemplateOptions, generateXmlTemplate, exportTemplateFile, 
  parseXmlData, commitImportData, ImportResult, ParsedVoucher, ParsedMaster, ParsedBankTxn 
} from '../../../lib/xmlEngine';

interface XmlImportHubAndWorkflowProps {
  triggerToast: (msg: string) => void;
  defaultTab?: 'workflow' | 'import';
}

export function XmlImportHubAndWorkflow({ triggerToast, defaultTab = 'workflow' }: XmlImportHubAndWorkflowProps) {
  const [activeTab, setActiveTab] = useState<'workflow' | 'import'>(defaultTab);

  // Workflow Template Generator State
  const [category, setCategory] = useState<ImportCategory>('Transactions');
  const [includeSampleData, setIncludeSampleData] = useState<boolean>(true);
  const [includeGstFields, setIncludeGstFields] = useState<boolean>(true);
  const [includeLineItems, setIncludeLineItems] = useState<boolean>(true);
  const [format, setFormat] = useState<'xml' | 'xlsx' | 'csv'>('xml');
  const [copied, setCopied] = useState<boolean>(false);

  // Import & Validation Engine State
  const [rawInput, setRawInput] = useState<string>('');
  const [fileName, setFileName] = useState<string | null>(null);
  const [parseResult, setParseResult] = useState<ImportResult | null>(null);
  const [filterMode, setFilterMode] = useState<'ALL' | 'VALID' | 'INVALID'>('ALL');
  const [isCommitting, setIsCommitting] = useState<boolean>(false);

  // Live Template Preview
  const templateOptions: XmlTemplateOptions = {
    category,
    includeSampleData,
    includeGstFields,
    includeLineItems
  };

  const xmlPreview = generateXmlTemplate(templateOptions);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(xmlPreview);
    setCopied(true);
    triggerToast('Copied XML Template Schema to clipboard!');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadTemplate = () => {
    exportTemplateFile(templateOptions, format);
    triggerToast(`Downloaded ${category} ${format.toUpperCase()} import template!`);
  };

  // Handle File Upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setFileName(file.name);
    const reader = new FileReader();

    if (file.name.endsWith('.xml') || file.type.includes('xml') || file.name.endsWith('.txt')) {
      reader.onload = (event) => {
        const text = event.target?.result as string;
        setRawInput(text);
        const res = parseXmlData(text);
        setParseResult(res);
        if (res.generalErrors.length > 0) {
          triggerToast(`XML parse warning: ${res.generalErrors[0]}`);
        } else {
          triggerToast(`Parsed ${res.totalRecords} records from ${file.name}`);
        }
      };
      reader.readAsText(file);
    } else {
      triggerToast('For Excel/CSV files, please use standard JSON or XML text export or upload XML format file.');
    }
  };

  // Parse Raw Text input
  const handleParseRawText = () => {
    if (!rawInput.trim()) {
      triggerToast('Please paste XML content into the box first.');
      return;
    }
    const res = parseXmlData(rawInput);
    setParseResult(res);
    if (res.generalErrors.length > 0) {
      triggerToast(`Parse error: ${res.generalErrors[0]}`);
    } else {
      triggerToast(`Parsed ${res.totalRecords} XML records successfully!`);
    }
  };

  // Commit to Database
  const handleCommit = () => {
    if (!parseResult || parseResult.validRecords === 0) {
      triggerToast('No valid records available to commit.');
      return;
    }

    setIsCommitting(true);
    setTimeout(() => {
      const commitRes = commitImportData(parseResult);
      triggerToast(commitRes.message);
      setIsCommitting(false);
      // Reset
      setParseResult(null);
      setRawInput('');
      setFileName(null);
    }, 600);
  };

  return (
    <div className="h-full flex flex-col bg-slate-950 text-slate-100 rounded-xl overflow-hidden border border-white/10 shadow-2xl">
      {/* Header Bar */}
      <div className="bg-slate-900 border-b border-white/10 p-5 flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 bg-indigo-500/10 border border-indigo-500/20 rounded-lg">
              <Code2 className="w-5 h-5 text-indigo-400" />
            </div>
            <h2 className="text-lg font-bold font-mono tracking-tight text-white">
              PharmaSmart XML Data Import &amp; Template Creator
            </h2>
            <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 text-[10px] font-bold uppercase tracking-wider rounded border border-indigo-500/30">
              Custom Schema v2.0
            </span>
          </div>
          <p className="text-xs text-slate-400 mt-1">
            Generate custom structured XML templates and import Masters, Transactions &amp; Bank Statements seamlessly.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex bg-slate-950 border border-white/10 p-1 rounded-lg">
          <button
            onClick={() => setActiveTab('workflow')}
            className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'workflow'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" /> Template Workflow Generator
          </button>
          <button
            onClick={() => setActiveTab('import')}
            className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all flex items-center gap-2 ${
              activeTab === 'import'
                ? 'bg-indigo-600 text-white shadow-md'
                : 'text-slate-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Upload className="w-3.5 h-3.5" /> XML Data Import Engine
          </button>
        </div>
      </div>

      {/* Main Content View */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {activeTab === 'workflow' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Step-by-Step Workflow Configurator Controls */}
            <div className="lg:col-span-5 space-y-5">
              <div className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-4 shadow-lg">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <Layers className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                    Step 1: Select Import Category
                  </h3>
                </div>
                <div className="grid grid-cols-3 gap-2">
                  {(['Transactions', 'Masters', 'BankStatement'] as ImportCategory[]).map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategory(cat)}
                      className={`py-2.5 px-2 rounded-lg text-xs font-bold transition-all border text-center ${
                        category === cat
                          ? 'bg-indigo-600/30 border-indigo-500 text-white shadow-inner'
                          : 'bg-slate-950 border-white/10 text-slate-400 hover:text-slate-200 hover:border-slate-700'
                      }`}
                    >
                      {cat === 'BankStatement' ? 'Bank Statement' : cat}
                    </button>
                  ))}
                </div>
              </div>

              {/* Step 2: Configure Fields */}
              <div className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-4 shadow-lg">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                    Step 2: Schema Configuration
                  </h3>
                </div>

                <div className="space-y-3 text-xs">
                  <label className="flex items-center justify-between p-3 bg-slate-950 border border-white/5 rounded-lg cursor-pointer hover:border-white/20 transition-all">
                    <div>
                      <span className="font-bold text-slate-200 block">Include Sample Data</span>
                      <span className="text-[10px] text-slate-400">Populate with realistic example records</span>
                    </div>
                    <input
                      type="checkbox"
                      checked={includeSampleData}
                      onChange={(e) => setIncludeSampleData(e.target.checked)}
                      className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                    />
                  </label>

                  {category === 'Transactions' && (
                    <>
                      <label className="flex items-center justify-between p-3 bg-slate-950 border border-white/5 rounded-lg cursor-pointer hover:border-white/20 transition-all">
                        <div>
                          <span className="font-bold text-slate-200 block">Include GST &amp; Party GSTIN</span>
                          <span className="text-[10px] text-slate-400">Add PartyGstin and GstRate elements</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={includeGstFields}
                          onChange={(e) => setIncludeGstFields(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                        />
                      </label>

                      <label className="flex items-center justify-between p-3 bg-slate-950 border border-white/5 rounded-lg cursor-pointer hover:border-white/20 transition-all">
                        <div>
                          <span className="font-bold text-slate-200 block">Include Line Items Block</span>
                          <span className="text-[10px] text-slate-400">ItemCode, BatchNo, Qty, UnitPrice structure</span>
                        </div>
                        <input
                          type="checkbox"
                          checked={includeLineItems}
                          onChange={(e) => setIncludeLineItems(e.target.checked)}
                          className="w-4 h-4 rounded border-slate-700 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                        />
                      </label>
                    </>
                  )}
                </div>
              </div>

              {/* Step 3: Choose Format & Export */}
              <div className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-4 shadow-lg">
                <div className="flex items-center gap-2 border-b border-white/10 pb-3">
                  <Download className="w-4 h-4 text-indigo-400" />
                  <h3 className="text-sm font-bold text-white tracking-wide uppercase">
                    Step 3: Target Format &amp; Download
                  </h3>
                </div>

                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'xml', label: 'Custom XML', icon: FileCode, ext: '.xml' },
                    { id: 'xlsx', label: 'Excel Sheet', icon: FileSpreadsheet, ext: '.xlsx' },
                    { id: 'csv', label: 'CSV File', icon: FileText, ext: '.csv' }
                  ].map((fmt) => (
                    <button
                      key={fmt.id}
                      onClick={() => setFormat(fmt.id as any)}
                      className={`py-2.5 px-2 rounded-lg text-xs font-bold transition-all border flex flex-col items-center justify-center gap-1 ${
                        format === fmt.id
                          ? 'bg-emerald-600/30 border-emerald-500 text-white'
                          : 'bg-slate-950 border-white/10 text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <fmt.icon className="w-4 h-4" />
                      <span>{fmt.label}</span>
                      <span className="text-[9px] opacity-60">{fmt.ext}</span>
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleDownloadTemplate}
                  className="w-full py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-bold tracking-wide uppercase transition-all shadow-lg flex items-center justify-center gap-2"
                >
                  <Download className="w-4 h-4" /> Download {category} {format.toUpperCase()} Template
                </button>
              </div>
            </div>

            {/* Live Schema & Structure Preview */}
            <div className="lg:col-span-7 flex flex-col bg-slate-900 border border-white/10 rounded-xl overflow-hidden shadow-lg">
              <div className="bg-slate-950 p-4 border-b border-white/10 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Eye className="w-4 h-4 text-indigo-400" />
                  <span className="text-xs font-bold text-white font-mono uppercase tracking-wider">
                    Live XML Schema Structure Preview
                  </span>
                </div>

                <button
                  onClick={handleCopyCode}
                  className="px-3 py-1 bg-white/5 hover:bg-white/10 border border-white/10 rounded text-xs text-slate-300 font-medium transition-all flex items-center gap-1.5"
                >
                  {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  {copied ? 'Copied' : 'Copy XML'}
                </button>
              </div>

              <div className="flex-1 p-4 bg-slate-950 font-mono text-[11px] text-emerald-300 overflow-x-auto custom-scrollbar leading-relaxed">
                <pre>{xmlPreview}</pre>
              </div>

              <div className="p-3 bg-slate-900/80 border-t border-white/10 text-[11px] text-slate-400 flex items-center gap-2">
                <HelpCircle className="w-4 h-4 text-indigo-400 shrink-0" />
                <span>
                  This XML schema can be imported into PharmaSmart directly or generated by external software for accounting synchronization.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Tab 2: XML Data Import & Validation Engine */}
        {activeTab === 'import' && (
          <div className="space-y-6">
            {/* Upload & Raw Text Input Row */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* File Upload Drop Area */}
              <div className="bg-slate-900 border border-dashed border-white/20 rounded-xl p-6 text-center flex flex-col items-center justify-center space-y-3 relative hover:border-indigo-500/50 transition-colors">
                <div className="p-3 bg-indigo-500/10 border border-indigo-500/20 rounded-full">
                  <UploadCloud className="w-8 h-8 text-indigo-400" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Upload Custom XML File</h4>
                </div>
                <input
                  type="file"
                  accept=".xml,.txt"
                  onChange={handleFileUpload}
                  className="absolute inset-0 opacity-0 cursor-pointer"
                />
                <button className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold rounded-lg shadow pointer-events-none">
                  Select File from Computer
                </button>
                {fileName && (
                  <span className="text-xs text-emerald-400 font-mono flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> Loaded: {fileName}
                  </span>
                )}
              </div>

              {/* Direct XML Paste Area */}
              <div className="bg-slate-900 border border-white/10 rounded-xl p-4 flex flex-col justify-between space-y-3 shadow-lg">
                <div className="flex justify-between items-center border-b border-white/10 pb-2">
                  <span className="text-xs font-bold text-white font-mono uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-indigo-400" /> Paste Raw XML String
                  </span>
                  <button
                    onClick={() => { setRawInput(''); setParseResult(null); }}
                    className="text-[10px] text-slate-400 hover:text-rose-400 transition-colors"
                  >
                    Clear Input
                  </button>
                </div>

                <textarea
                  value={rawInput}
                  onChange={(e) => setRawInput(e.target.value)}
                  placeholder="Paste <?xml version='1.0'?> content here..."
                  className="w-full h-28 bg-slate-950 border border-white/10 rounded-lg p-2.5 font-mono text-[11px] text-slate-300 focus:outline-none focus:border-indigo-500 custom-scrollbar"
                />

                <button
                  onClick={handleParseRawText}
                  className="w-full py-2 bg-white/5 hover:bg-indigo-600 border border-white/10 hover:border-indigo-500 text-white rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-2"
                >
                  <RefreshCw className="w-3.5 h-3.5" /> Parse XML String
                </button>
              </div>
            </div>

            {/* Validation & Live Records Grid */}
            {parseResult && (
              <div className="bg-slate-900 border border-white/10 rounded-xl p-5 space-y-4 shadow-xl">
                {/* Summary Banner */}
                <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-950 border border-white/10 rounded-xl">
                  <div className="flex items-center gap-4">
                    <div className="p-2.5 bg-emerald-500/10 border border-emerald-500/20 rounded-lg">
                      <Database className="w-5 h-5 text-emerald-400" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-bold text-white">
                          Category: <span className="text-indigo-400">{parseResult.category}</span>
                        </span>
                        <span className="text-xs px-2 py-0.5 bg-slate-800 text-slate-300 rounded font-mono">
                          {parseResult.totalRecords} Records Found
                        </span>
                      </div>
                      <div className="flex gap-3 text-xs mt-1">
                        <span className="text-emerald-400 font-bold flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" /> {parseResult.validRecords} Valid
                        </span>
                        {parseResult.invalidRecords > 0 && (
                          <span className="text-rose-400 font-bold flex items-center gap-1">
                            <AlertCircle className="w-3.5 h-3.5" /> {parseResult.invalidRecords} Invalid
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Filter & Commit Controls */}
                  <div className="flex items-center gap-3">
                    <div className="flex bg-slate-900 border border-white/10 p-1 rounded-lg">
                      {(['ALL', 'VALID', 'INVALID'] as const).map((mode) => (
                        <button
                          key={mode}
                          onClick={() => setFilterMode(mode)}
                          className={`px-3 py-1 rounded text-[11px] font-bold transition-all ${
                            filterMode === mode
                              ? 'bg-indigo-600 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {mode}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={handleCommit}
                      disabled={isCommitting || parseResult.validRecords === 0}
                      className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 disabled:bg-slate-800 disabled:text-slate-500 text-white font-bold text-xs rounded-lg shadow-lg transition-all flex items-center gap-2"
                    >
                      {isCommitting ? (
                        <>
                          <RefreshCw className="w-4 h-4 animate-spin" /> Committing...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4" /> Commit {parseResult.validRecords} Records to ERP
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Record Details Table */}
                <div className="overflow-x-auto border border-white/10 rounded-lg max-h-96 custom-scrollbar">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-950 text-slate-400 border-b border-white/10 uppercase font-mono text-[10px]">
                        <th className="p-3">Status</th>
                        {parseResult.category === 'Transactions' && (
                          <>
                            <th className="p-3">Type</th>
                            <th className="p-3">Voucher No</th>
                            <th className="p-3">Date</th>
                            <th className="p-3">Party Name</th>
                            <th className="p-3 text-right">Amount (₹)</th>
                            <th className="p-3">Mode</th>
                          </>
                        )}
                        {parseResult.category === 'Masters' && (
                          <>
                            <th className="p-3">Master Type</th>
                            <th className="p-3">Name</th>
                            <th className="p-3">Group / Category</th>
                            <th className="p-3">Code / GSTIN</th>
                            <th className="p-3 text-right">Balance / Price</th>
                          </>
                        )}
                        {parseResult.category === 'BankStatement' && (
                          <>
                            <th className="p-3">Date</th>
                            <th className="p-3">Ref No</th>
                            <th className="p-3">Description</th>
                            <th className="p-3 text-right">Deposit (₹)</th>
                            <th className="p-3 text-right">Withdrawal (₹)</th>
                          </>
                        )}
                        <th className="p-3">Validation Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                      {parseResult.category === 'Transactions' &&
                        parseResult.vouchers
                          .filter((v) => {
                            if (filterMode === 'VALID') return v.isValid;
                            if (filterMode === 'INVALID') return !v.isValid;
                            return true;
                          })
                          .map((v, idx) => (
                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                              <td className="p-3">
                                {v.isValid ? (
                                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded text-[10px] font-bold border border-emerald-500/20">
                                    VALID
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 rounded text-[10px] font-bold border border-rose-500/20">
                                    INVALID
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-bold text-indigo-300">{v.voucher_type}</td>
                              <td className="p-3 font-bold text-white">{v.voucher_no}</td>
                              <td className="p-3 text-slate-300">{v.date}</td>
                              <td className="p-3 text-slate-200">{v.party_name}</td>
                              <td className="p-3 text-right font-bold text-emerald-400">
                                ₹{v.amount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                              </td>
                              <td className="p-3 text-slate-400">{v.payment_mode}</td>
                              <td className="p-3 text-slate-400">
                                {v.isValid ? 'Ready for import' : v.errors.join(', ')}
                              </td>
                            </tr>
                          ))}

                      {parseResult.category === 'Masters' &&
                        parseResult.masters
                          .filter((m) => {
                            if (filterMode === 'VALID') return m.isValid;
                            if (filterMode === 'INVALID') return !m.isValid;
                            return true;
                          })
                          .map((m, idx) => (
                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                              <td className="p-3">
                                {m.isValid ? (
                                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded text-[10px] font-bold border border-emerald-500/20">
                                    VALID
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 rounded text-[10px] font-bold border border-rose-500/20">
                                    INVALID
                                  </span>
                                )}
                              </td>
                              <td className="p-3 font-bold text-indigo-300">{m.type}</td>
                              <td className="p-3 font-bold text-white">{m.name}</td>
                              <td className="p-3 text-slate-300">{m.group || '-'}</td>
                              <td className="p-3 text-slate-400">{m.code || m.gstin || '-'}</td>
                              <td className="p-3 text-right font-bold text-emerald-400">
                                ₹{(m.balance || m.mrp || 0).toLocaleString('en-IN')}
                              </td>
                              <td className="p-3 text-slate-400">
                                {m.isValid ? 'Ready for import' : m.errors.join(', ')}
                              </td>
                            </tr>
                          ))}

                      {parseResult.category === 'BankStatement' &&
                        parseResult.bankTxns
                          .filter((b) => {
                            if (filterMode === 'VALID') return b.isValid;
                            if (filterMode === 'INVALID') return !b.isValid;
                            return true;
                          })
                          .map((b, idx) => (
                            <tr key={idx} className="hover:bg-white/5 transition-colors">
                              <td className="p-3">
                                {b.isValid ? (
                                  <span className="px-2 py-0.5 bg-emerald-500/10 text-emerald-400 rounded text-[10px] font-bold border border-emerald-500/20">
                                    VALID
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 bg-rose-500/10 text-rose-400 rounded text-[10px] font-bold border border-rose-500/20">
                                    INVALID
                                  </span>
                                )}
                              </td>
                              <td className="p-3 text-slate-300">{b.date}</td>
                              <td className="p-3 font-bold text-indigo-300">{b.ref_no}</td>
                              <td className="p-3 text-slate-200">{b.description}</td>
                              <td className="p-3 text-right font-bold text-emerald-400">
                                ₹{b.deposit > 0 ? b.deposit.toLocaleString('en-IN') : '-'}
                              </td>
                              <td className="p-3 text-right font-bold text-rose-400">
                                ₹{b.withdrawal > 0 ? b.withdrawal.toLocaleString('en-IN') : '-'}
                              </td>
                              <td className="p-3 text-slate-400">
                                {b.isValid ? 'Ready for bank feed' : b.errors.join(', ')}
                              </td>
                            </tr>
                          ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function UploadCloud(props: any) {
  return (
    <svg
      {...props}
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" />
      <path d="m16 16-4-4-4 4" />
    </svg>
  );
}
