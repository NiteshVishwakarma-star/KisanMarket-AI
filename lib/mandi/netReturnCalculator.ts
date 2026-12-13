export interface NetReturnInput {
  quantityQuintals: number;
  expectedPricePerQuintal: number;
  transportCost: number;
  loadingCost: number;
  commissionMode: 'fixed' | 'percent';
  commissionValue: number;
  otherExpenses: number;
}

export interface NetReturnBreakdown {
  expectedSellingRevenue: number;
  transportCost: number;
  loadingCost: number;
  commissionAmount: number;
  otherExpenses: number;
  totalExpenses: number;
  netReturn: number;
  effectivePricePerQuintal: number;
  expenseSharePercent: number;
  isProfitable: boolean;
}

function clampNonNegative(n: number): number {
  if (!Number.isFinite(n) || n < 0) return 0;
  return n;
}

/**
 * Computes estimated net farmer return:
 * Net Return = Expected Selling Revenue - Transport Cost - Loading Cost - Commission - Other Expenses
 */
export function calculateNetMandiReturn(input: NetReturnInput): NetReturnBreakdown {
  const quantity = clampNonNegative(input.quantityQuintals);
  const pricePerQuintal = clampNonNegative(input.expectedPricePerQuintal);
  const transportCost = clampNonNegative(input.transportCost);
  const loadingCost = clampNonNegative(input.loadingCost);
  const commissionValue = clampNonNegative(input.commissionValue);
  const otherExpenses = clampNonNegative(input.otherExpenses);

  const expectedSellingRevenue = Math.round(quantity * pricePerQuintal * 100) / 100;
  const commissionAmount =
    input.commissionMode === 'percent'
      ? Math.round(expectedSellingRevenue * (Math.min(commissionValue, 100) / 100) * 100) / 100
      : Math.round(commissionValue * 100) / 100;

  const totalExpenses =
    Math.round((transportCost + loadingCost + commissionAmount + otherExpenses) * 100) / 100;

  const netReturn = Math.round((expectedSellingRevenue - totalExpenses) * 100) / 100;
  const effectivePricePerQuintal =
    quantity > 0 ? Math.round((netReturn / quantity) * 100) / 100 : 0;
  const expenseSharePercent =
    expectedSellingRevenue > 0
      ? Math.round((totalExpenses / expectedSellingRevenue) * 1000) / 10
      : 0;

  return {
    expectedSellingRevenue,
    transportCost,
    loadingCost,
    commissionAmount,
    otherExpenses,
    totalExpenses,
    netReturn,
    effectivePricePerQuintal,
    expenseSharePercent,
    isProfitable: netReturn > 0,
  };
}
