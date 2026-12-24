import { Flow } from '@/sim/lbm'

describe('fluid', () => {
  it('stays stable and slows behind the body', () => {
    const f = new Flow(120, 48, 0.09, 0.03, 'cylinder', 10); for (let i = 0; i < 1500; i++) f.step()
    expect(f.broken).toBe(false); expect(f.at(37, 23.5)[0]).toBeLessThan(0.05); expect(f.at(10, 23.5)[0]).toBeGreaterThan(0.05); expect(f.drag).toBeGreaterThan(1); expect(f.drag).toBeLessThan(5)
  })
  it('gives a streamlined body less drag than a plate', () => {
    const cd = (s: 'streamlined' | 'plate') => { const f = new Flow(120, 48, 0.1, 0.012, s, 10); for (let i = 0; i < 3000; i++) f.step(); return f.drag }
    expect(cd('streamlined')).toBeLessThan(cd('plate') * 0.9)
  }, 60000)
})
