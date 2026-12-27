import { calculateFinancialData } from '../lib/financialEngine';

export const getFinancialData = () => calculateFinancialData();

export const financialData = {
  get tradingAccount() {
    return calculateFinancialData().tradingAccount;
  },
  get profitAndLoss() {
    return calculateFinancialData().profitAndLoss;
  },
  get balanceSheet() {
    return calculateFinancialData().balanceSheet;
  },
  get trialBalance() {
    return calculateFinancialData().trialBalance;
  }
};
