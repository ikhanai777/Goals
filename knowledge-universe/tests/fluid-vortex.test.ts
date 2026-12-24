import { Flow } from '@/sim/lbm'

describe('fluid', () => {
  it('sheds vortices only at higher Reynolds number', () => {
    const swing = (nu: number) => { const f = new Flow(120, 48, 0.1, nu, 'cylinder', 10); let lo = 9, hi = -9; for (let i = 0; i < 5000; i++) { f.step(); if (i > 3500) { lo = Math.min(lo, f.lift); hi = Math.max(hi, f.lift) } } expect(f.broken).toBe(false); return hi - lo }
    expect(swing(0.05)).toBeLessThan(0.02); expect(swing(0.007)).toBeGreaterThan(0.1)
  }, 60000)
})
