/** Two-body orbit in astronomical units, years and solar masses, where G·M☉ = 4π². */
export const GM = 4 * Math.PI ** 2
export interface Orbit { bound: boolean; crash: boolean; e: number; a: number; period: number; near: number; far: number; vCirc: number; speed: number }
export const AU_YR = 4.7406 // km/s per AU/yr

/** Orbital elements from starting distance and sideways speed given as a multiple of circular speed. */
export function orbit(mass: number, r: number, k: number, starRadius = 0.03): Orbit {
  const mu = GM * mass, vc = Math.sqrt(mu / r), v = vc * k, E = (v * v) / 2 - mu / r, h = r * v
  const e = Math.sqrt(Math.max(0, 1 + (2 * E * h * h) / (mu * mu))), a = -mu / (2 * E), bound = E < -1e-9
  const near = (h * h) / mu / (1 + e)
  return { bound, crash: near < starRadius, e, a: bound ? a : Infinity, period: bound ? Math.sqrt(a ** 3 / mass) : Infinity, near, far: bound ? a * (1 + e) : Infinity, vCirc: vc * AU_YR, speed: v * AU_YR }
}
export interface Body { x: number; y: number; vx: number; vy: number }
export const launch = (mass: number, r: number, k: number): Body => ({ x: r, y: 0, vx: 0, vy: Math.sqrt((GM * mass) / r) * k })
/** One velocity-Verlet step, which conserves energy well over many orbits. */
export function stepBody(b: Body, mass: number, dt: number) {
  const acc = (x: number, y: number) => { const d = Math.hypot(x, y), f = (-GM * mass) / (d * d * d); return [f * x, f * y] }
  const [ax, ay] = acc(b.x, b.y)
  b.x += b.vx * dt + (ax * dt * dt) / 2; b.y += b.vy * dt + (ay * dt * dt) / 2
  const [bx, by] = acc(b.x, b.y)
  b.vx += ((ax + bx) * dt) / 2; b.vy += ((ay + by) * dt) / 2
}
export const energy = (b: Body, mass: number) => (b.vx ** 2 + b.vy ** 2) / 2 - (GM * mass) / Math.hypot(b.x, b.y)
export const PLACES = [{ n: 'Moon', g: 1.62 }, { n: 'Mars', g: 3.72 }, { n: 'Earth', g: 9.81 }, { n: 'Jupiter (cloud tops)', g: 24.8 }]
export const fallTime = (h: number, g: number) => Math.sqrt((2 * h) / g)
