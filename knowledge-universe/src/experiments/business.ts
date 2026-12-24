import type { Experiment } from '@/types'

const bass = (p: number, q: number, T: number) => (1 - Math.exp(-(p + q) * T)) / (1 + (q / p) * Math.exp(-(p + q) * T))
export const business: Experiment[] = [
  {
    id: 'products', title: 'Launch and spread', brief: 'Balance self-starters and word of mouth, then choose a moment to look.',
    params: [
      { key: 'p', label: 'Innovators each month', min: 0.2, max: 5, step: 0.1, def: 1, unit: '%' }, { key: 'q', label: 'Word-of-mouth strength', min: 0, max: 80, step: 1, def: 35, unit: '%' },
      { key: 't', label: 'Months since launch', min: 0, max: 36, step: 1, def: 10 },
    ],
    out: [{ key: 'F', label: 'Share of market adopted', unit: '%', digits: 1 }, { key: 'peak', label: 'Month of peak sales', digits: 1 }, { key: 'rate', label: 'Adopting this month', unit: '%', digits: 1 }],
    model: ({ p, q, t }) => { const P = p / 100, Q = q / 100, F = bass(P, Q, t); return { F: 100 * F, peak: Q > P ? Math.log(Q / P) / (P + Q) : 0, rate: 100 * (P + Q * F) * (1 - F) } },
    plot: { kind: 'sweep', x: 't', y: ['F'], yLabel: 'Share of market adopted (%)' }, equation: 'rate = (p + qF)(1 − F)',
    mission: { text: 'Reach 80% adoption by month 12 with no more than 1% innovators a month.', test: (o, p) => o.F >= 80 && p.t <= 12 && p.p <= 1 },
    insight: 'Doubling word of mouth does far more than doubling early adopters. Recommendation multiplies itself.',
    assumes: 'Bass diffusion: fixed market, one purchase each, everyone equally connected.',
  },
  {
    id: 'supply-demand', title: 'Move the market', brief: 'Shift the curves or add a tax, and watch the crossing point.',
    params: [
      { key: 'D', label: 'Demand strength', min: 60, max: 160, step: 1, def: 100 }, { key: 'S', label: 'Production cost level', min: 0, max: 60, step: 1, def: 20 },
      { key: 'e', label: 'Buyers’ price sensitivity', min: 0.2, max: 4, step: 0.1, def: 1 }, { key: 'tax', label: 'Tax per unit', min: 0, max: 40, step: 1, def: 0, unit: '$' },
    ],
    out: [{ key: 'pb', label: 'Price buyers pay', unit: '$', digits: 1 }, { key: 'ps', label: 'Price sellers keep', unit: '$', digits: 1 }, { key: 'q', label: 'Quantity traded', digits: 1 }, { key: 'share', label: 'Buyers’ share of tax', unit: '%', digits: 0 }],
    model: ({ D, S, e, tax }) => { const pb = Math.max(0, (D + S + tax) / (1 + e)), q = Math.max(0, D - e * pb); return { pb, ps: Math.max(0, q + S), q, share: 100 / (1 + e) } },
    plot: { kind: 'series', xLabel: 'Quantity', yLabel: 'Price ($)', series: ({ D, S, e, tax }) => [{ name: 'Demand', points: [[0, D / e], [Math.min(D, 140), Math.max(0, (D - Math.min(D, 140)) / e)]] }, { name: tax ? 'Supply with tax' : 'Supply', points: [[0, S + tax], [140, 140 + S + tax]] }] },
    equation: 'D − e·P_buyer = P_seller − S,  P_buyer = P_seller + tax',
    mission: { text: 'Introduce a tax of at least $20 of which buyers bear 75% or more.', test: (o, p) => p.tax >= 20 && o.share >= 75 },
    insight: 'Who hands the tax to the government is irrelevant. Whoever is least able to walk away pays most of it.',
    assumes: 'Straight-line curves and many small buyers and sellers.',
  },
  {
    id: 'customers', title: 'The leaky bucket', brief: 'Balance spending on new customers against keeping the ones you have.',
    params: [
      { key: 'g', label: 'New customers a month', min: 10, max: 500, step: 10, def: 100 }, { key: 'c', label: 'Monthly churn', min: 1, max: 30, step: 0.5, def: 8, unit: '%' },
      { key: 'm', label: 'Monthly margin per customer', min: 2, max: 100, step: 1, def: 20, unit: '$' }, { key: 'cac', label: 'Cost to win a customer', min: 5, max: 500, step: 5, def: 120, unit: '$' },
    ],
    out: [{ key: 'ltv', label: 'Lifetime value', unit: '$', digits: 0 }, { key: 'ratio', label: 'Lifetime value ÷ cost to win', digits: 2 }, { key: 'base', label: 'Customers in the long run', digits: 0 }, { key: 'pay', label: 'Payback time', unit: 'months', digits: 1 }],
    model: ({ g, c, m, cac }) => ({ ltv: m / (c / 100), ratio: m / (c / 100) / cac, base: g / (c / 100), pay: cac / m }),
    plot: { kind: 'sweep', x: 'c', y: ['ltv'], yLabel: 'Lifetime value ($)' }, equation: 'lifetime value = margin / churn',
    mission: { text: 'Reach 2,000 long-run customers while winning no more than 60 a month.', test: (o, p) => o.base >= 2000 && p.g <= 60 },
    insight: 'The curve is steepest at low churn. Going from 4% to 3% is worth much more than going from 20% to 19%.',
    assumes: 'Constant churn and margin, no discounting.',
  },
  {
    id: 'marketing', title: 'Find the last good dollar', brief: 'Raise spending until the next dollar stops paying.',
    params: [
      { key: 'x', label: 'Monthly spend', min: 0, max: 50, step: 0.5, def: 8, unit: '$k' }, { key: 'S', label: 'Most margin the market can give', min: 20, max: 200, step: 5, def: 80, unit: '$k' },
      { key: 'h', label: 'Spend that reaches half of it', min: 2, max: 40, step: 1, def: 15, unit: '$k' },
    ],
    out: [{ key: 'm', label: 'Margin from marketing', unit: '$k', digits: 1 }, { key: 'net', label: 'Net gain', unit: '$k', digits: 1 }, { key: 'marg', label: 'Return on the next dollar', unit: '$', digits: 2 }, { key: 'avg', label: 'Average return', unit: '×', digits: 2 }],
    model: ({ x, S, h }) => { const m = (S * x) / (x + h); return { m, net: m - x, marg: (S * h) / (x + h) ** 2, avg: x ? m / x : S / h } },
    plot: { kind: 'sweep', x: 'x', y: ['net'], yLabel: 'Net gain ($k)' }, equation: 'margin = S·x/(x + h);  best where slope = 1',
    mission: { text: 'Find the spend where the next dollar brings back between $0.97 and $1.03.', test: o => o.marg >= 0.97 && o.marg <= 1.03 },
    insight: 'At the optimum the average return is still well above 1. Averages tempt you to overspend.',
    assumes: 'A saturating response curve with no delay between spending and sales.',
  },
  {
    id: 'revenue-costs', title: 'Break even', brief: 'Set price and costs for a food stall.',
    params: [
      { key: 'P', label: 'Price', min: 2, max: 30, step: 0.5, def: 8, unit: '$' }, { key: 'V', label: 'Variable cost per unit', min: 0.5, max: 20, step: 0.5, def: 3, unit: '$' },
      { key: 'F', label: 'Fixed cost per day', min: 0, max: 2000, step: 50, def: 300, unit: '$' }, { key: 'n', label: 'Units sold per day', min: 0, max: 400, step: 5, def: 80 },
    ],
    out: [{ key: 'be', label: 'Break-even units', digits: 0 }, { key: 'profit', label: 'Profit', unit: '$', digits: 0 }, { key: 'lev', label: 'Profit change if sales rise 10%', unit: '%', digits: 0 }],
    model: ({ P, V, F, n }) => { const m = P - V, pr = m * n - F; return { be: m > 0 ? F / m : Infinity, profit: pr, lev: pr !== 0 ? (10 * m * n) / Math.abs(pr) : NaN, rev: P * n, cost: F + V * n } },
    plot: { kind: 'series', xLabel: 'Units sold per day', yLabel: '$ per day', series: ({ P, V, F }) => [{ name: 'Revenue', points: [[0, 0], [400, 400 * P]] }, { name: 'Total cost', points: [[0, F], [400, F + 400 * V]] }] },
    equation: 'break-even = fixed cost / (price − variable cost)',
    mission: { text: 'Build a business with at least $1,000 fixed cost a day that breaks even at 100 units or fewer.', test: (o, p) => p.F >= 1000 && o.be <= 100 },
    insight: 'Just above break-even, a 10% rise in sales can double profit, and a 10% fall can erase it.',
    assumes: 'One product, constant price and unit cost.',
  },
  {
    id: 'pricing', title: 'Find the best price', brief: 'Move the price of a product that sells 1,000 a month at $20.',
    params: [
      { key: 'P', label: 'Price', min: 5, max: 60, step: 0.5, def: 20, unit: '$' }, { key: 'e', label: 'Price sensitivity (elasticity)', min: 1.2, max: 5, step: 0.1, def: 2.5 },
      { key: 'c', label: 'Unit cost', min: 1, max: 20, step: 0.5, def: 8, unit: '$' },
    ],
    out: [{ key: 'q', label: 'Units sold', digits: 0 }, { key: 'rev', label: 'Revenue', unit: '$', digits: 0 }, { key: 'pi', label: 'Profit', unit: '$', digits: 0 }, { key: 'best', label: 'Theoretical best price', unit: '$', digits: 2 }],
    model: ({ P, e, c }) => { const q = 1000 * (P / 20) ** -e; return { q, rev: P * q, cost: c * q, pi: (P - c) * q, best: (c * e) / (e - 1) } },
    plot: { kind: 'sweep', x: 'P', y: ['pi'], yLabel: 'Monthly profit ($)' }, equation: 'q = 1000·(P/20)^(−e);  P* = c·e/(e − 1)',
    mission: { text: 'For a product costing $14 or more, set a price within $0.50 of the best one.', test: (o, p) => p.c >= 14 && Math.abs(p.P - o.best) <= 0.5 },
    insight: 'When demand is elastic, cutting price always raises revenue, right down to prices where you lose money on every sale.',
    assumes: 'Constant elasticity, and no reaction from rivals.',
  },
  {
    id: 'strategy', title: 'Price against a rival', brief: 'Set both prices. Each firm’s sales depend on the gap.',
    params: [
      { key: 'p1', label: 'Your price', min: 10, max: 60, step: 0.5, def: 30, unit: '$' }, { key: 'p2', label: 'Rival’s price', min: 10, max: 60, step: 0.5, def: 30, unit: '$' },
      { key: 'd', label: 'How alike the products are', min: 0, max: 0.9, step: 0.05, def: 0.5 },
    ],
    out: [{ key: 'a', label: 'Your profit', unit: '$', digits: 0 }, { key: 'b', label: 'Rival’s profit', unit: '$', digits: 0 }, { key: 'br', label: 'Your best reply to this rival price', unit: '$', digits: 1 }, { key: 'eq', label: 'Price where neither wants to move', unit: '$', digits: 1 }],
    model: ({ p1, p2, d }) => {
      // Demand from a standard linear differentiated duopoly with intercept 60 and unit cost 10.
      const k = 1 / (1 - d * d), q = (x: number, y: number) => Math.max(0, k * (60 * (1 - d) - x + d * y))
      return { a: (p1 - 10) * q(p1, p2), b: (p2 - 10) * q(p2, p1), br: (60 * (1 - d) + 10 + d * p2) / 2, eq: (60 * (1 - d) + 10) / (2 - d) }
    },
    plot: { kind: 'sweep', x: 'p1', y: ['a'], yLabel: 'Your profit ($)' }, equation: 'best reply = (60(1−d) + 10 + d·P_rival) / 2',
    mission: { text: 'With products at least 0.6 alike, find the stable point: both prices within $0.50 of the price where neither wants to move.', test: (o, p) => p.d >= 0.6 && Math.abs(p.p1 - o.eq) <= 0.5 && Math.abs(p.p2 - o.eq) <= 0.5 },
    insight: 'Both firms would earn more by pricing higher together, yet each gains by undercutting. The stable point is not the best point.',
    assumes: 'Two equal firms with $10 unit cost choosing price once, both fully informed.',
  },
  {
    id: 'negotiation', title: 'Where will the deal land?', brief: 'Set each side’s walk-away point and relative power.',
    params: [
      { key: 's', label: 'Seller’s lowest price', min: 100, max: 900, step: 10, def: 400, unit: '$' }, { key: 'b', label: 'Buyer’s highest price', min: 100, max: 1000, step: 10, def: 700, unit: '$' },
      { key: 'w', label: 'Seller’s bargaining power', min: 0, max: 100, step: 5, def: 50, unit: '%' },
    ],
    out: [{ key: 'z', label: 'Zone of agreement', unit: '$', digits: 0 }, { key: 'deal', label: 'Predicted price', unit: '$', digits: 0 }, { key: 'sg', label: 'Seller gains', unit: '$', digits: 0 }, { key: 'bg', label: 'Buyer gains', unit: '$', digits: 0 }],
    model: ({ s, b, w }) => { const z = b - s; return z < 0 ? { z, deal: NaN, sg: 0, bg: 0 } : { z, deal: s + (w / 100) * z, sg: (w / 100) * z, bg: (1 - w / 100) * z } },
    plot: { kind: 'sweep', x: 's', y: ['deal'], yLabel: 'Predicted price ($)' }, equation: 'price = seller’s limit + power × zone',
    mission: { text: 'You are the seller with only 30% power. Get at least $600 from a buyer whose limit is $700, by improving your alternative.', test: (o, p) => p.w <= 30 && p.b <= 700 && o.deal >= 600 },
    insight: 'A better alternative can beat a stronger personality. Prepare your walk-away before you practise your lines.',
    assumes: 'Nash bargaining over one price, with both limits known.',
  },
  {
    id: 'leadership', title: 'Grow an organisation', brief: 'Add people and choose how many each manager leads.',
    params: [{ key: 'n', label: 'People', min: 3, max: 1000, step: 1, def: 60 }, { key: 's', label: 'Span of control', min: 2, max: 15, step: 1, def: 6 }],
    out: [{ key: 'links', label: 'Possible pairings', digits: 0 }, { key: 'layers', label: 'Management layers', digits: 0 }, { key: 'mgr', label: 'Managers', digits: 0 }, { key: 'time', label: 'One-to-one time per person (10 h budget)', unit: 'min/week', digits: 0 }],
    model: ({ n, s }) => { let lv = 0, m = 0, k = n; while (k > 1) { k = Math.ceil(k / s); m += k; lv++ } return { links: (n * (n - 1)) / 2, layers: lv, mgr: m, time: 600 / s } },
    plot: { kind: 'sweep', x: 'n', y: ['links'], yLabel: 'Possible pairings' }, equation: 'pairings = n(n − 1)/2,  layers ≈ log(n)/log(span)',
    mission: { text: 'Organise at least 500 people in 3 layers or fewer while giving each person at least 60 minutes a week.', test: (o, p) => p.n >= 500 && o.layers <= 3 && o.time >= 60 },
    insight: 'Structure turns explosive growth in conversations into slow growth in layers. The price is distance from the people at the front.',
    assumes: 'A tidy hierarchy with equal spans. Real organisations also talk sideways.',
  },
  {
    id: 'operations', title: 'Run the counter', brief: 'Set how fast customers arrive and how fast you serve.',
    params: [{ key: 'lam', label: 'Arrivals per hour', min: 1, max: 39, step: 1, def: 16 }, { key: 'mu', label: 'Can serve per hour', min: 5, max: 40, step: 1, def: 20 }],
    out: [{ key: 'u', label: 'Utilisation', unit: '%', digits: 0 }, { key: 'W', label: 'Average time in system', unit: 'min', digits: 1 }, { key: 'N', label: 'Average number in system', digits: 1 }],
    model: ({ lam, mu }) => lam >= mu ? { u: (100 * lam) / mu, W: Infinity, N: Infinity } : { u: (100 * lam) / mu, W: 60 / (mu - lam), N: lam / (mu - lam) },
    plot: { kind: 'sweep', x: 'lam', y: ['W'], yLabel: 'Average time in system (min)' }, equation: 'W = 1/(μ − λ),  L = λW',
    mission: { text: 'Serve at least 20 customers an hour with an average time of 6 minutes or less, while staying at least 65% busy.', test: (o, p) => p.lam >= 20 && o.W <= 6 && o.u >= 65 },
    insight: 'The last few percent of “efficiency” are paid for by everyone who waits.',
    assumes: 'M/M/1 queue: random arrivals and service, one server, long-run averages.',
  },
]
