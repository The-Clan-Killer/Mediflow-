import { 
  mockInventoryItems, 
  mockInventoryBatches, 
  mockSales, 
  mockCustomers, 
  mockSuppliers,
  mockPurchases,
  mockAccounts,
  mockDoctors,
  mockPrescriptions,
  mockReferrals
} from '../data/mockData';
import { HSN_MASTER_DATA } from '../data/hsnMaster';

export const getCompanyPrefix = () => {
  const currentCompany = localStorage.getItem('CURRENT_COMPANY_ID');
  return currentCompany ? `${currentCompany}_` : '';
};

export const KEYS = {
  get ITEMS() { return `${getCompanyPrefix()}mediflow_inventory_items`; },
  get BATCHES() { return `${getCompanyPrefix()}mediflow_inventory_batches`; },
  get CUSTOMERS() { return `${getCompanyPrefix()}mediflow_customers`; },
  get SUPPLIERS() { return `${getCompanyPrefix()}mediflow_suppliers`; },
  get SALES() { return `${getCompanyPrefix()}mediflow_sales_bills`; },
  get PURCHASES() { return `${getCompanyPrefix()}mediflow_supplier_invoices`; },
  get ACCOUNTS() { return `${getCompanyPrefix()}mediflow_accounts`; },
  get COMPANY_INFO() { return `${getCompanyPrefix()}COMPANY_INFO`; },
  get QUOTATIONS() { return `${getCompanyPrefix()}mediflow_quotations`; },
  get CHALLANS() { return `${getCompanyPrefix()}mediflow_delivery_challans`; },
  get RETURNS() { return `${getCompanyPrefix()}mediflow_sales_returns`; },
  get CREDIT_NOTES() { return `${getCompanyPrefix()}mediflow_credit_notes`; },
  get PURCHASE_ORDERS() { return `${getCompanyPrefix()}mediflow_purchase_orders`; },
  get GRNS() { return `${getCompanyPrefix()}mediflow_grns`; },
  get PURCHASE_RETURNS() { return `${getCompanyPrefix()}mediflow_purchase_returns`; },
  get DEBIT_NOTES() { return `${getCompanyPrefix()}mediflow_debit_notes`; },
  get TRANSACTIONS() { return `${getCompanyPrefix()}mediflow_transactions`; },
  get USER_PROFILE() { return `${getCompanyPrefix()}mediflow_user_profile`; },
  get HSN_MASTER() { return `${getCompanyPrefix()}mediflow_hsn_master`; },
  get BANK_STATEMENTS() { return `${getCompanyPrefix()}mediflow_bank_statements`; },
  get RECON_HISTORY() { return `${getCompanyPrefix()}mediflow_recon_history`; },
  get IMPORTED_LOGS() { return `${getCompanyPrefix()}mediflow_imported_logs`; },
  get SEC17_5_SETTINGS() { return `${getCompanyPrefix()}mediflow_sec17_5_settings`; },
  get DOCTORS() { return `${getCompanyPrefix()}mediflow_doctors`; },
  get PRESCRIPTIONS() { return `${getCompanyPrefix()}mediflow_prescriptions`; },
  get REFERRALS() { return `${getCompanyPrefix()}mediflow_referrals`; },
  get AUDIT_LOGS() { return `${getCompanyPrefix()}mediflow_audit_logs`; },
  get STOCK_MOVEMENTS() { return `${getCompanyPrefix()}mediflow_stock_movements`; },
  get SCHEDULE_H1_REGISTER() { return `${getCompanyPrefix()}mediflow_schedule_h1_register`; },
  get IDEMPOTENCY_KEYS() { return `${getCompanyPrefix()}mediflow_idempotency_keys`; },
  get E_INVOICE_RECORDS() { return `${getCompanyPrefix()}mediflow_e_invoice_records`; },
  get WORKSPACE_MODE() { return 'MEDIFLOW_WORKSPACE_MODE'; }
};

export const isCurrentCompanyDemo = () => {
  const currentCompanyId = localStorage.getItem('CURRENT_COMPANY_ID');
  if (!currentCompanyId) return false;
  if (currentCompanyId === 'COMP-DEMO123') return true;
  
  try {
    const companies = JSON.parse(localStorage.getItem('COMPANIES') || '[]');
    const current = companies.find((c: any) => c.id === currentCompanyId);
    return !!(current && current.isDemo);
  } catch (e) {
    return false;
  }
};

const initStore = (key: string, mockData: any) => {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(mockData));
    return mockData;
  }
  try {
    return JSON.parse(data);
  } catch(e) {
    return mockData;
  }
};

export const initSystemData = () => {
  const isDemo = isCurrentCompanyDemo();

  if (isDemo) {
    initStore(KEYS.ITEMS, mockInventoryItems);
    initStore(KEYS.BATCHES, mockInventoryBatches);
    initStore(KEYS.SALES, mockSales);
    initStore(KEYS.CUSTOMERS, mockCustomers);
    initStore(KEYS.SUPPLIERS, mockSuppliers);
    initStore(KEYS.PURCHASES, mockPurchases);
    initStore(KEYS.ACCOUNTS, mockAccounts);
    initStore(KEYS.TRANSACTIONS, []);
    initStore(KEYS.HSN_MASTER, HSN_MASTER_DATA);
    initStore(KEYS.DOCTORS, mockDoctors);
    initStore(KEYS.PRESCRIPTIONS, mockPrescriptions);
    initStore(KEYS.REFERRALS, mockReferrals);
  } else {
    // Brand new custom company has clean databases!
    initStore(KEYS.ITEMS, []);
    initStore(KEYS.BATCHES, []);
    initStore(KEYS.SALES, []);
    initStore(KEYS.CUSTOMERS, []);
    initStore(KEYS.SUPPLIERS, []);
    initStore(KEYS.PURCHASES, []);
    initStore(KEYS.TRANSACTIONS, []);
    initStore(KEYS.HSN_MASTER, HSN_MASTER_DATA);
    initStore(KEYS.DOCTORS, []);
    initStore(KEYS.PRESCRIPTIONS, []);
    initStore(KEYS.REFERRALS, []);

    // Seed default cash ledger account ONLY for new companies
    const cleanAccounts = [
      { ledger: 'Cash Account', group: 'Cash-in-hand', balance: 0, type: 'Dr' }
    ];
    initStore(KEYS.ACCOUNTS, cleanAccounts);
  }

  initStore(KEYS.QUOTATIONS, []);
  initStore(KEYS.CHALLANS, []);
  initStore(KEYS.RETURNS, []);
  initStore(KEYS.CREDIT_NOTES, []);
  initStore(KEYS.PURCHASE_ORDERS, []);
  initStore(KEYS.GRNS, []);
  initStore(KEYS.PURCHASE_RETURNS, []);
  initStore(KEYS.DEBIT_NOTES, []);
  initStore(KEYS.AUDIT_LOGS, []);
  initStore(KEYS.STOCK_MOVEMENTS, []);
  initStore(KEYS.SCHEDULE_H1_REGISTER, []);
  initStore(KEYS.IDEMPOTENCY_KEYS, []);
  initStore(KEYS.E_INVOICE_RECORDS, []);
};

export const getStoreData = (key: string) => {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : [];
};

export const updateStoreData = (key: string, data: any) => {
  localStorage.setItem(key, JSON.stringify(data));
};

export const exportBackup = () => {

  const backup: Record<string, any> = {};
  for (const key of Object.values(KEYS)) {
    backup[key] = getStoreData(key);
  }
  
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `mediflow_backup_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

import { parseXmlData, commitImportData } from './xmlEngine';

export interface RestoredCompanySummary {
  companyId: string;
  companyName: string;
  recordCount: number;
  itemsCount: number;
  salesCount: number;
  accountsCount: number;
}

export const importBackup = (jsonData: string) => {
  const parsed = JSON.parse(jsonData);
  for (const key of Object.keys(parsed)) {
    if (Object.values(KEYS).includes(key)) {
      updateStoreData(key, parsed[key]);
    }
  }
};

export const importCompanyBackup = (fileContent: string, customName?: string): RestoredCompanySummary => {
  let companyName = customName || 'Restored Company';
  const companyId = 'COMP-' + Math.floor(100000 + Math.random() * 900000);

  if (fileContent.trim().startsWith('<') || fileContent.trim().startsWith('<?xml')) {
    // Parse XML format
    const xmlRes = parseXmlData(fileContent);

    if (xmlRes.companyName) {
      companyName = xmlRes.companyName;
    }
    if (customName && customName.trim()) {
      companyName = customName.trim();
    }

    const prevCompany = localStorage.getItem('CURRENT_COMPANY_ID');
    localStorage.setItem('CURRENT_COMPANY_ID', companyId);

    const newCompany = {
      id: companyId,
      companyName: companyName,
      financialYear: xmlRes.financialYear || '2025-26',
      gstin: xmlRes.gstin || '',
      state: 'Maharashtra',
      country: 'India',
      createdAt: new Date().toISOString()
    };

    const existingCompanies = getStoreData('COMPANIES') || [];
    localStorage.setItem('COMPANIES', JSON.stringify([...existingCompanies, newCompany]));

    initSystemData();
    commitImportData(xmlRes);

    if (prevCompany) {
      localStorage.setItem('CURRENT_COMPANY_ID', prevCompany);
    } else {
      localStorage.removeItem('CURRENT_COMPANY_ID');
    }

    const itemsCount = xmlRes.masters.filter((m: any) => m.type === 'Item').length + 
                       xmlRes.vouchers.reduce((acc, v) => acc + (v.line_items?.length || 0), 0);
    const salesCount = xmlRes.vouchers.filter((v: any) => v.voucher_type === 'Sales').length;
    const accountsCount = xmlRes.masters.filter((m: any) => m.type === 'Ledger').length + 
                          xmlRes.masters.filter((m: any) => m.type === 'Customer' || m.type === 'Supplier').length;

    return {
      companyId,
      companyName,
      recordCount: xmlRes.totalRecords,
      itemsCount,
      salesCount,
      accountsCount
    };
  } else {
    // Parse JSON format
    const parsed = JSON.parse(fileContent);

    let extractedName = '';
    for (const k of Object.keys(parsed)) {
      if (k.includes('COMPANY_INFO') && parsed[k]?.companyName) {
        extractedName = parsed[k].companyName;
        break;
      }
    }
    if (extractedName) companyName = extractedName;
    if (customName && customName.trim()) companyName = customName.trim();

    const newCompany = {
      id: companyId,
      companyName: companyName,
      financialYear: '2026-27',
      state: 'Maharashtra',
      country: 'India',
      createdAt: new Date().toISOString()
    };

    const existingCompanies = getStoreData('COMPANIES') || [];
    localStorage.setItem('COMPANIES', JSON.stringify([...existingCompanies, newCompany]));

    let itemsCount = 0;
    let salesCount = 0;
    let accountsCount = 0;
    let totalKeys = 0;

    for (const key of Object.keys(parsed)) {
      if (key === 'COMPANIES' || key === 'CURRENT_COMPANY_ID') continue;

      let baseKey = key;
      if (key.includes('_mediflow_')) {
        baseKey = 'mediflow_' + key.split('_mediflow_')[1];
      } else if (key.includes('_COMPANY_INFO')) {
        baseKey = 'COMPANY_INFO';
      }

      const storeKey = `${companyId}_${baseKey}`;
      const data = parsed[key];
      localStorage.setItem(storeKey, JSON.stringify(data));
      totalKeys++;

      if (baseKey.includes('inventory_items') && Array.isArray(data)) itemsCount = data.length;
      if (baseKey.includes('sales_bills') && Array.isArray(data)) salesCount = data.length;
      if (baseKey.includes('accounts') && Array.isArray(data)) accountsCount = data.length;
    }

    return {
      companyId,
      companyName,
      recordCount: totalKeys,
      itemsCount,
      salesCount,
      accountsCount
    };
  }
};

export const deleteCompany = (companyId: string) => {
  const companies = getStoreData('COMPANIES') || [];
  const updated = companies.filter((c: any) => c.id !== companyId);
  updateStoreData('COMPANIES', updated);

  const currentCompanyId = localStorage.getItem('CURRENT_COMPANY_ID');
  if (currentCompanyId === companyId) {
    localStorage.removeItem('CURRENT_COMPANY_ID');
  }

  const prefix = `${companyId}_`;
  const keysToRemove: string[] = [];
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && key.startsWith(prefix)) {
      keysToRemove.push(key);
    }
  }
  keysToRemove.forEach(k => localStorage.removeItem(k));
};

export const getActiveDate = (): string => {
  const stored = localStorage.getItem('ACTIVE_DATE');
  if (stored) return stored;
  const today = new Date();
  const d = today.getDate();
  const m = today.getMonth() + 1;
  const y = today.getFullYear();
  return `${d}-${m}-${y}`;
};

export const getActivePeriod = (): { financialYear: string; fromDate: string; toDate: string; displayFrom?: string; displayTo?: string } => {
  const stored = localStorage.getItem('ACTIVE_PERIOD');
  if (stored) {
    try {
      return JSON.parse(stored);
    } catch (e) {
      // ignore
    }
  }
  const currCompanyId = localStorage.getItem('CURRENT_COMPANY_ID');
  const companies = getStoreData('COMPANIES') || [];
  const comp = companies.find((c: any) => c.id === currCompanyId);
  const fy = comp?.financialYear || '2026-27';
  if (fy === '2025-26') {
    return { financialYear: '2025-26', fromDate: '2025-04-01', toDate: '2026-03-31', displayFrom: '1-4-2025', displayTo: '31-3-2026' };
  }
  return { financialYear: '2026-27', fromDate: '2026-04-01', toDate: '2027-03-31', displayFrom: '1-4-2026', displayTo: '31-3-2027' };
};

