/**
 * Two-dimensional lattice Boltzmann flow (D2Q9, two-relaxation-time collision, Λ = 1/12,
 * with a small Smagorinsky subgrid viscosity and an absorbing zone before the outflow, both for stability).
 * Left edge: fixed inflow. Right edge: outflow. Top and bottom: free stream. Obstacle: bounce-back.
 */
export type Shape = 'cylinder' | 'square' | 'streamlined' | 'plate'
const CX = [0, 1, 0, -1, 0, 1, -1, -1, 1], CY = [0, 0, 1, 0, -1, 1, 1, -1, -1], OPP = [0, 3, 4, 1, 2, 7, 8, 5, 6]
const W = [4 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 9, 1 / 36, 1 / 36, 1 / 36, 1 / 36]
export function inside(shape: Shape, x: number, y: number, d: number) {
  const r = d / 2
  if (shape === 'cylinder') return x * x + y * y <= r * r
  if (shape === 'square') return Math.abs(x) <= r && Math.abs(y) <= r
  if (shape === 'plate') return Math.abs(x) <= 1 && Math.abs(y) <= r
  // Teardrop: round nose, long tapering tail
  if (x <= 0) return x * x + y * y <= r * r
  const L = d * 2.1
  return x < L && Math.abs(y) <= r * (1 - x / L) * (1 + 0.55 * (x / L))
}
export class Flow {
  readonly n: number
  f: Float32Array; g: Float32Array; rho: Float32Array; ux: Float32Array; uy: Float32Array; solid: Uint8Array
  drag = 0; lift = 0; steps = 0; broken = false
  w: number; h: number; u0: number; nu: number; shape: Shape; d: number
  constructor(w: number, h: number, u0: number, nu: number, shape: Shape = 'cylinder', d = 10) {
    this.w = w; this.h = h; this.u0 = u0; this.nu = nu; this.shape = shape; this.d = d
    const n = (this.n = w * h)
    this.f = new Float32Array(n * 9); this.g = new Float32Array(n * 9)
    this.rho = new Float32Array(n).fill(1); this.ux = new Float32Array(n); this.uy = new Float32Array(n); this.solid = new Uint8Array(n)
    this.setShape(shape, d); this.reset()
  }
  get re() { return (this.u0 * this.d) / this.nu }
  setShape(shape: Shape, d: number) {
    this.shape = shape; this.d = d
    const cx = Math.round(this.w * 0.24), cy = (this.h - 1) / 2
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) this.solid[y * this.w + x] = +inside(shape, x - cx, y - cy, d)
  }
  reset() {
    this.steps = 0; this.broken = false; this.drag = this.lift = 0
    for (let i = 0; i < this.n; i++) {
      // A slight cross-flow lets vortex shedding start without waiting for rounding noise.
      const x = i % this.w, vy = this.u0 * 0.06 * Math.sin((x / this.w) * Math.PI * 2)
      this.eq(this.f, i, 1, this.solid[i] ? 0 : this.u0, this.solid[i] ? 0 : vy); this.ux[i] = this.solid[i] ? 0 : this.u0; this.uy[i] = 0
    }
  }
  private eq(t: Float32Array, i: number, r: number, u: number, v: number) {
    const q = 1.5 * (u * u + v * v)
    for (let k = 0; k < 9; k++) { const c = 3 * (CX[k] * u + CY[k] * v); t[i * 9 + k] = W[k] * r * (1 + c + 0.5 * c * c - q) }
  }
  step() {
    const { w, h, f, g, solid } = this, L = 1 / 12, e = new Float64Array(9)
    for (let i = 0; i < this.n; i++) {
      if (solid[i]) continue
      const near = Math.max(0, (i % w - w * 0.85) / (w * 0.15)), t0 = 3 * (this.nu + 0.1 * near * near) + 0.5
      const b = i * 9; let r = 0, u = 0, v = 0
      for (let k = 0; k < 9; k++) { const p = f[b + k]; r += p; u += CX[k] * p; v += CY[k] * p }
      u /= r; v /= r; this.rho[i] = r; this.ux[i] = u; this.uy[i] = v
      const q = 1.5 * (u * u + v * v)
      for (let k = 0; k < 9; k++) { const c = 3 * (CX[k] * u + CY[k] * v); e[k] = W[k] * r * (1 + c + 0.5 * c * c - q) }
      let xx = 0, yy = 0, xy = 0
      for (let k = 1; k < 9; k++) { const z = f[b + k] - e[k]; xx += CX[k] * CX[k] * z; yy += CY[k] * CY[k] * z; xy += CX[k] * CY[k] * z }
      const tp = 0.5 * (t0 + Math.sqrt(t0 * t0 + (LES * Math.sqrt(xx * xx + yy * yy + 2 * xy * xy)) / r)), op = 1 / tp, om = 1 / (L / (tp - 0.5) + 0.5)
      f[b] -= op * (f[b] - e[0])
      for (const k of PAIRS) {
        const o = OPP[k], a = f[b + k], c = f[b + o], s = op * ((a + c) / 2 - (e[k] + e[o]) / 2), m = om * ((a - c) / 2 - (e[k] - e[o]) / 2)
        f[b + k] = a - s - m; f[b + o] = c - s + m
      }
    }
    let fx = 0, fy = 0
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (solid[i]) continue
      for (let k = 0; k < 9; k++) {
        const sx = x - CX[k], sy = y - CY[k]
        if (sx < 0 || sx >= w || sy < 0 || sy >= h) { g[i * 9 + k] = f[i * 9 + k]; continue }
        const j = sy * w + sx
        if (solid[j]) { const p = f[i * 9 + OPP[k]]; g[i * 9 + k] = p; fx += 2 * p * CX[OPP[k]]; fy += 2 * p * CY[OPP[k]] }
        else g[i * 9 + k] = f[j * 9 + k]
      }
    }
    for (let y = 0; y < h; y++) { this.eq(g, y * w, 1, this.u0, 0); for (let k = 0; k < 9; k++) g[(y * w + w - 1) * 9 + k] = g[(y * w + w - 2) * 9 + k] }
    for (let x = 0; x < w; x++) { this.eq(g, x, 1, this.u0, 0); this.eq(g, (h - 1) * w + x, 1, this.u0, 0) }
    this.f = g; this.g = f
    const q = 0.5 * this.u0 * this.u0 * this.d
    this.drag += (fx / q - this.drag) * 0.02; this.lift += (fy / q - this.lift) * 0.1
    if (++this.steps % 50 === 0 && !Number.isFinite(this.ux[w * (h >> 1) + (w >> 1)])) this.broken = true
  }
  /** Velocity at a fractional position, by bilinear interpolation. */
  at(x: number, y: number): [number, number] {
    const a = Math.min(this.w - 2, Math.max(0, Math.floor(x))), b = Math.min(this.h - 2, Math.max(0, Math.floor(y))), p = Math.min(1, Math.max(0, x - a)), q = Math.min(1, Math.max(0, y - b)), i = b * this.w + a
    const m = (F: Float32Array) => (F[i] * (1 - p) + F[i + 1] * p) * (1 - q) + (F[i + this.w] * (1 - p) + F[i + this.w + 1] * p) * q
    return [m(this.ux), m(this.uy)]
  }
}
const LES = 18 * Math.SQRT2 * 0.13 ** 2
const PAIRS = [1, 2, 5, 6]
/** Everyday flows by Reynolds number, for orientation. */
export const REGIMES: [number, string][] = [[0, 'Creeping flow, like a ball bearing sinking in honey'], [5, 'Steady flow with small attached swirls, like a thin wire in a light breeze'], [47, 'Vortices are shed in turn, like wind behind a thin twig'], [300, 'Beyond what this simulation resolves reliably']]
export const regime = (re: number) => REGIMES.filter(r => re >= r[0]).at(-1)![1]
