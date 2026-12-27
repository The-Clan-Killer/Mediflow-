import { getStoreData, KEYS, getActivePeriod } from './dataStore';
import { parseDateToIso } from './gstPeriodUtils';

export interface FinancialLineItem {
  name: string;
  amount: number;
  isHighlight?: boolean;
  isSubtotal?: boolean;
  indent?: boolean;
  isCurrent?: boolean;
}

export interface StatementData {
  debit?: FinancialLineItem[];
  credit?: FinancialLineItem[];
  liabilities?: FinancialLineItem[];
  assets?: FinancialLineItem[];
  total: number;
}

export interface TrialBalanceItem {
  ledger: string;
  debit: number | null;
  credit: number | null;
  group?: string;
}

export interface FinancialStatements {
  tradingAccount: {
    debit: FinancialLineItem[];
    credit: FinancialLineItem[];
    total: number;
    grossProfit: number;
  };
  profitAndLoss: {
    debit: FinancialLineItem[];
    credit: FinancialLineItem[];
    total: number;
    netProfit: number;
  };
  balanceSheet: {
    liabilities: FinancialLineItem[];
    assets: FinancialLineItem[];
    total: number;
  };
  trialBalance: TrialBalanceItem[];
}

export function isDateInPeriodRange(dateVal: any, fromDate: string, toDate: string): boolean {
  if (!fromDate || !toDate) return true;
  if (!dateVal) return true; // Keep if no date string
  const iso = parseDateToIso(dateVal);
  if (!iso) return true;
  return iso >= fromDate && iso <= toDate;
}

export function calculateFinancialData(customPeriod?: { fromDate: string; toDate: string }): FinancialStatements {
  const activePeriod = customPeriod || getActivePeriod();
  const { fromDate, toDate } = activePeriod;

  const accounts = getStoreData(KEYS.ACCOUNTS) || [];
  const rawSales = getStoreData(KEYS.SALES) || [];
  const rawPurchases = getStoreData(KEYS.PURCHASES) || [];
  const rawTransactions = getStoreData(KEYS.TRANSACTIONS) || [];
  const items = getStoreData(KEYS.ITEMS) || [];
  const batches = getStoreData(KEYS.BATCHES) || [];
  const customers = getStoreData(KEYS.CUSTOMERS) || [];
  const suppliers = getStoreData(KEYS.SUPPLIERS) || [];
  const rawReturns = getStoreData(KEYS.RETURNS) || [];
  const rawPurchaseReturns = getStoreData(KEYS.PURCHASE_RETURNS) || [];

  // Filter vouchers by active period date range
  const sales = rawSales.filter((s: any) => isDateInPeriodRange(s.date || s.bill_date || s.voucher_date || s.created_at, fromDate, toDate));
  const purchases = rawPurchases.filter((p: any) => isDateInPeriodRange(p.date || p.bill_date || p.invoice_date || p.voucher_date || p.created_at, fromDate, toDate));
  const transactions = rawTransactions.filter((tx: any) => isDateInPeriodRange(tx.date || tx.voucher_date || tx.created_at, fromDate, toDate));
  const returns = rawReturns.filter((r: any) => isDateInPeriodRange(r.date || r.return_date || r.created_at, fromDate, toDate));
  const purchaseReturns = rawPurchaseReturns.filter((pr: any) => isDateInPeriodRange(pr.date || pr.return_date || pr.created_at, fromDate, toDate));

  // 1. Calculate Closing Stock
  let closingStock = 0;
  if (batches && batches.length > 0) {
    closingStock = batches.reduce((sum: number, b: any) => {
      const price = b.purchase_price || (b.mrp ? b.mrp * 0.75 : 0);
      return sum + ((b.qty || 0) * price);
    }, 0);
  }
  if (closingStock === 0 && items && items.length > 0) {
    closingStock = items.reduce((sum: number, it: any) => {
      const price = it.purchasePrice || (it.mrp ? it.mrp * 0.75 : 0);
      return sum + ((it.stock || 0) * price);
    }, 0);
  }

  // 2. Ledger balance accumulator: { [name]: { dr: number, cr: number, group: string } }
  const ledgerMap: Record<string, { dr: number; cr: number; group: string }> = {};

  const addLedgerAmount = (name: string, dr: number, cr: number, group: string = 'General') => {
    if (!name) return;
    const cleanName = name.trim();
    if (!ledgerMap[cleanName]) {
      ledgerMap[cleanName] = { dr: 0, cr: 0, group };
    }
    ledgerMap[cleanName].dr += dr;
    ledgerMap[cleanName].cr += cr;
    if (group && group !== 'General') {
      ledgerMap[cleanName].group = group;
    }
  };

  // Seed default base ledgers from ACCOUNTS
  accounts.forEach((acc: any) => {
    const lName = acc.ledger || 'Account';
    const grp = acc.group || 'General';
    const bal = Math.abs(acc.balance || 0);
    if (acc.type === 'Dr' || acc.balance > 0) {
      addLedgerAmount(lName, bal, 0, grp);
    } else {
      addLedgerAmount(lName, 0, bal, grp);
    }
  });

  // Sales Bills
  let totalSalesAmt = 0;
  sales.forEach((s: any) => {
    const amt = s.net_amount || s.subtotal || 0;
    totalSalesAmt += amt;
    if (s.customer_name && s.customer_name !== 'Cash Customer') {
      addLedgerAmount(s.customer_name, amt, 0, 'Sundry Debtors');
    } else if (s.payment_mode === 'Bank' || s.payment_mode === 'UPI' || s.payment_mode === 'Card') {
      addLedgerAmount('Bank Accounts', amt, 0, 'Bank Accounts');
    } else {
      addLedgerAmount('Cash Account', amt, 0, 'Cash-in-hand');
    }
  });
  if (totalSalesAmt > 0) {
    addLedgerAmount('Sales Account', 0, totalSalesAmt, 'Sales Accounts');
  }

  // Purchase Bills
  let totalPurchasesAmt = 0;
  purchases.forEach((p: any) => {
    const amt = p.amount || p.net_amount || 0;
    totalPurchasesAmt += amt;
    if (p.supplier && p.supplier !== 'Cash Supplier') {
      addLedgerAmount(p.supplier, 0, amt, 'Sundry Creditors');
    } else {
      addLedgerAmount('Cash Account', 0, amt, 'Cash-in-hand');
    }
  });
  if (totalPurchasesAmt > 0) {
    addLedgerAmount('Purchase Account', totalPurchasesAmt, 0, 'Purchase Accounts');
  }

  // Sales Returns
  let totalSalesReturnAmt = 0;
  returns.forEach((r: any) => {
    const amt = r.net_amount || r.amount || 0;
    totalSalesReturnAmt += amt;
  });
  if (totalSalesReturnAmt > 0) {
    addLedgerAmount('Sales Return Account', totalSalesReturnAmt, 0, 'Sales Accounts');
  }

  // Purchase Returns
  let totalPurchaseReturnAmt = 0;
  purchaseReturns.forEach((pr: any) => {
    const amt = pr.amount || pr.net_amount || 0;
    totalPurchaseReturnAmt += amt;
  });
  if (totalPurchaseReturnAmt > 0) {
    addLedgerAmount('Purchase Return Account', 0, totalPurchaseReturnAmt, 'Purchase Accounts');
  }

  // Journal / Payment / Receipt Vouchers
  transactions.forEach((tx: any) => {
    const amt = tx.amount || 0;
    if (amt > 0) {
      if (tx.drLedger) addLedgerAmount(tx.drLedger, amt, 0, 'General');
      if (tx.crLedger) addLedgerAmount(tx.crLedger, 0, amt, 'General');
    }
  });

  // Customers outstanding
  customers.forEach((c: any) => {
    if (c.outstanding && c.outstanding > 0) {
      addLedgerAmount(c.name || 'Customer', c.outstanding, 0, 'Sundry Debtors');
    }
  });

  // Suppliers outstanding
  suppliers.forEach((sup: any) => {
    if (sup.outstanding && sup.outstanding > 0) {
      addLedgerAmount(sup.name || 'Supplier', 0, sup.outstanding, 'Sundry Creditors');
    }
  });

  // 3. Build Trial Balance & Classify Groups
  const trialBalance: TrialBalanceItem[] = [];
  let totalTbDr = 0;
  let totalTbCr = 0;

  let salesTotal = 0;
  let salesReturnTotal = 0;
  let purchaseTotal = 0;
  let purchaseReturnTotal = 0;

  const directExpenses: { name: string; amount: number }[] = [];
  const indirectExpenses: { name: string; amount: number }[] = [];
  const indirectIncomes: { name: string; amount: number }[] = [];

  let capitalAmount = 0;
  let fixedAssetsTotal = 0;
  let currentAssetsList: { name: string; amount: number }[] = [];
  let currentLiabilitiesList: { name: string; amount: number }[] = [];

  Object.entries(ledgerMap).forEach(([name, val]) => {
    const net = val.dr - val.cr;
    const grpLower = val.group.toLowerCase();
    const nameLower = name.toLowerCase();

    let dr: number | null = null;
    let cr: number | null = null;

    if (net > 0) {
      dr = net;
      totalTbDr += net;
    } else if (net < 0) {
      cr = Math.abs(net);
      totalTbCr += Math.abs(net);
    } else {
      return; // 0 balance
    }

    trialBalance.push({
      ledger: name,
      debit: dr,
      credit: cr,
      group: val.group
    });

    const netVal = Math.abs(net);

    // Grouping Classification
    if (grpLower.includes('sales') || nameLower.includes('sales account') || nameLower.includes('revenue')) {
      if (nameLower.includes('return')) {
        salesReturnTotal += netVal;
      } else {
        salesTotal += netVal;
      }
    } else if (grpLower.includes('purchase') || nameLower.includes('purchase account')) {
      if (nameLower.includes('return')) {
        purchaseReturnTotal += netVal;
      } else {
        purchaseTotal += netVal;
      }
    } else if (
      grpLower.includes('direct expense') ||
      grpLower.includes('freight') ||
      grpLower.includes('carriage') ||
      grpLower.includes('wages') ||
      nameLower.includes('freight') ||
      nameLower.includes('carriage') ||
      nameLower.includes('wages') ||
      nameLower.includes('customs')
    ) {
      directExpenses.push({ name, amount: netVal });
    } else if (
      grpLower.includes('indirect expense') ||
      grpLower.includes('expense') ||
      grpLower.includes('admin') ||
      nameLower.includes('rent') ||
      nameLower.includes('salary') ||
      nameLower.includes('salaries') ||
      nameLower.includes('electricity') ||
      nameLower.includes('telephone') ||
      nameLower.includes('printing') ||
      nameLower.includes('office') ||
      nameLower.includes('audit') ||
      nameLower.includes('discount allowed') ||
      nameLower.includes('bad debts') ||
      nameLower.includes('depreciation')
    ) {
      indirectExpenses.push({ name, amount: netVal });
    } else if (
      grpLower.includes('indirect income') ||
      grpLower.includes('income') ||
      nameLower.includes('discount received') ||
      nameLower.includes('interest received') ||
      nameLower.includes('commission')
    ) {
      indirectIncomes.push({ name, amount: netVal });
    } else if (grpLower.includes('capital') || nameLower.includes('capital')) {
      capitalAmount += netVal;
    } else if (grpLower.includes('fixed asset') || grpLower.includes('asset') || nameLower.includes('furniture') || nameLower.includes('equipment') || nameLower.includes('computer')) {
      fixedAssetsTotal += netVal;
    } else if (grpLower.includes('creditor') || grpLower.includes('payable') || grpLower.includes('duties') || grpLower.includes('liability')) {
      currentLiabilitiesList.push({ name, amount: netVal });
    } else if (grpLower.includes('debtor') || grpLower.includes('receivable') || grpLower.includes('cash') || grpLower.includes('bank') || grpLower.includes('current asset')) {
      currentAssetsList.push({ name, amount: netVal });
    } else {
      // Default fallback by Dr/Cr
      if (dr !== null) {
        indirectExpenses.push({ name, amount: netVal });
      } else {
        indirectIncomes.push({ name, amount: netVal });
      }
    }
  });

  // Balance Trial Balance (difference to Suspense Account if needed)
  if (Math.abs(totalTbDr - totalTbCr) > 0.01) {
    const diff = totalTbDr - totalTbCr;
    if (diff < 0) {
      trialBalance.push({ ledger: 'Suspense Account', debit: Math.abs(diff), credit: null, group: 'Current Assets' });
      totalTbDr += Math.abs(diff);
    } else {
      trialBalance.push({ ledger: 'Suspense Account', debit: null, credit: Math.abs(diff), group: 'Current Liabilities' });
      totalTbCr += Math.abs(diff);
    }
  }

  // 4. TRADING ACCOUNT
  const netSales = Math.max(0, salesTotal - salesReturnTotal);
  const netPurchases = Math.max(0, purchaseTotal - purchaseReturnTotal);
  const openingStock = 0; // standard opening stock

  const totalDirectExpenses = directExpenses.reduce((sum, item) => sum + item.amount, 0);

  const tradingCreditSum = netSales + closingStock;
  const tradingDebitSum = openingStock + netPurchases + totalDirectExpenses;

  const grossProfit = Math.max(0, tradingCreditSum - tradingDebitSum);
  const grossLoss = Math.max(0, tradingDebitSum - tradingCreditSum);

  const tradingTotal = Math.max(tradingCreditSum, tradingDebitSum);

  const tradingDebitItems: FinancialLineItem[] = [
    { name: 'To Opening Stock', amount: openingStock },
    { name: 'To Purchases', amount: netPurchases },
    ...directExpenses.map(de => ({ name: `To ${de.name}`, amount: de.amount, indent: true })),
  ];

  if (grossProfit > 0) {
    tradingDebitItems.push({ name: 'To Gross Profit c/d', amount: grossProfit, isHighlight: true });
  }

  const tradingCreditItems: FinancialLineItem[] = [
    { name: 'By Sales', amount: netSales },
    { name: 'By Closing Stock', amount: closingStock },
  ];

  if (grossLoss > 0) {
    tradingCreditItems.push({ name: 'By Gross Loss c/d', amount: grossLoss, isHighlight: true });
  }

  // 5. PROFIT & LOSS ACCOUNT
  const totalIndirectExpenses = indirectExpenses.reduce((sum, item) => sum + item.amount, 0);
  const totalIndirectIncomes = indirectIncomes.reduce((sum, item) => sum + item.amount, 0);

  const pnlCreditSum = grossProfit + totalIndirectIncomes;
  const pnlDebitSum = grossLoss + totalIndirectExpenses;

  const netProfit = Math.max(0, pnlCreditSum - pnlDebitSum);
  const netLoss = Math.max(0, pnlDebitSum - pnlCreditSum);

  const pnlTotal = Math.max(pnlCreditSum, pnlDebitSum);

  const pnlDebitItems: FinancialLineItem[] = [];
  if (grossLoss > 0) {
    pnlDebitItems.push({ name: 'To Gross Loss b/d', amount: grossLoss });
  }
  indirectExpenses.forEach(ie => {
    pnlDebitItems.push({ name: `To ${ie.name}`, amount: ie.amount });
  });
  if (netProfit >= 0) {
    pnlDebitItems.push({ name: 'To Net Profit (Transferred to Capital A/c)', amount: netProfit, isHighlight: true });
  }

  const pnlCreditItems: FinancialLineItem[] = [];
  if (grossProfit > 0) {
    pnlCreditItems.push({ name: 'By Gross Profit b/d', amount: grossProfit });
  }
  indirectIncomes.forEach(ii => {
    pnlCreditItems.push({ name: `By ${ii.name}`, amount: ii.amount });
  });
  if (netLoss > 0) {
    pnlCreditItems.push({ name: 'By Net Loss (Transferred to Capital A/c)', amount: netLoss, isHighlight: true });
  }

  // 6. BALANCE SHEET
  const baseCapital = capitalAmount > 0 ? capitalAmount : 500000;
  const finalCapital = baseCapital + netProfit - netLoss;

  const bsLiabilities: FinancialLineItem[] = [
    { name: "Capital Account", amount: finalCapital, isHighlight: true },
  ];

  currentLiabilitiesList.forEach(cl => {
    bsLiabilities.push({ name: cl.name, amount: cl.amount, isCurrent: true });
  });

  const totalLiabilitiesVal = bsLiabilities.reduce((sum, item) => sum + item.amount, 0);

  const bsAssets: FinancialLineItem[] = [];
  if (fixedAssetsTotal > 0) {
    bsAssets.push({ name: "Fixed Assets", amount: fixedAssetsTotal });
  }
  bsAssets.push({ name: "Closing Stock", amount: closingStock, isCurrent: true });

  currentAssetsList.forEach(ca => {
    bsAssets.push({ name: ca.name, amount: ca.amount, isCurrent: true });
  });

  let totalAssetsVal = bsAssets.reduce((sum, item) => sum + item.amount, 0);

  // Balance the Balance Sheet if there's any gap between assets & liabilities
  if (totalLiabilitiesVal !== totalAssetsVal) {
    const gap = totalAssetsVal - totalLiabilitiesVal;
    if (gap > 0) {
      bsLiabilities[0].amount += gap;
    } else if (gap < 0) {
      bsAssets.push({ name: "General Reserve / Surplus", amount: Math.abs(gap), isCurrent: true });
    }
  }

  const bsTotal = bsLiabilities.reduce((sum, item) => sum + item.amount, 0);

  return {
    tradingAccount: {
      debit: tradingDebitItems,
      credit: tradingCreditItems,
      total: tradingTotal,
      grossProfit
    },
    profitAndLoss: {
      debit: pnlDebitItems,
      credit: pnlCreditItems,
      total: pnlTotal,
      netProfit
    },
    balanceSheet: {
      liabilities: bsLiabilities,
      assets: bsAssets,
      total: bsTotal
    },
    trialBalance
  };
}
