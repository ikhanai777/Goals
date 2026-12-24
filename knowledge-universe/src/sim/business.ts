export interface Decision { price: number; make: number; ads: number }
export interface Month { m: number; demand: number; sold: number; stock: number; revenue: number; costs: number; profit: number; cash: number; collected: number; lost: number; awareness: number }
export interface Firm { months: Month[]; cash: number; stock: number; awareness: number; owed: number; loyal: number; bankrupt: boolean }
export const FIRM = { unitCost: 14, fixed: 4200, market: 1500, ref: 30, elasticity: 1.8, start: 18000 }
export const newFirm = (): Firm => ({ months: [], cash: FIRM.start, stock: 0, awareness: 0.12, owed: 0, loyal: 0, bankrupt: false })
const SEASON = [0.95, 0.92, 1, 1.02, 1.05, 1, 0.92, 0.9, 1, 1.05, 1.15, 1.3]
/**
 * One month. Demand has constant price elasticity, awareness builds with advertising and fades,
 * some buyers return, and 40% of sales are paid for one month later. Making goods costs cash now.
 */
export function advance(f: Firm, d: Decision): Firm {
  if (f.bankrupt) return f
  const m = f.months.length
  const awareness = Math.min(0.95, f.awareness * 0.88 + 0.3 * (1 - f.awareness) * (1 - Math.exp(-d.ads / 2500)) + 0.012)
  const pull = (d.price / FIRM.ref) ** -FIRM.elasticity
  const demand = Math.round((FIRM.market * awareness * 0.45 + f.loyal * 0.3) * Math.min(4, pull) * SEASON[m % 12])
  const have = f.stock + d.make, sold = Math.min(have, demand), lost = demand - sold
  const revenue = sold * d.price, costs = sold * FIRM.unitCost + FIRM.fixed + d.ads
  const collected = revenue * 0.6 + f.owed, spent = d.make * FIRM.unitCost + FIRM.fixed + d.ads
  const cash = f.cash + collected - spent
  return {
    months: [...f.months, { m: m + 1, demand, sold, lost, stock: have - sold, revenue, costs, profit: revenue - costs, cash, collected, awareness }],
    cash, stock: have - sold, awareness, owed: revenue * 0.4, loyal: Math.max(0, f.loyal * 0.7 + sold * 0.45 - lost * 0.3), bankrupt: cash < 0,
  }
}
/** Price that maximises margin × volume for constant elasticity: cost · e / (e − 1). */
export const bestPrice = () => (FIRM.unitCost * FIRM.elasticity) / (FIRM.elasticity - 1)
