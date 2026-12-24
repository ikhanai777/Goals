/** Hodgkin–Huxley membrane model (squid giant axon, 6.3 °C), integrated with forward Euler. */
export function hodgkinHuxley(I: number, sodium = 1, ms = 80, dt = 0.02) {
  let V = -65, m = 0.053, h = 0.596, n = 0.318, spikes = 0, up = false, peak = -65
  const trace: [number, number][] = []
  const x = (a: number, e: number) => (Math.abs(a) < 1e-6 ? e : a / (1 - Math.exp(-a / e)))
  for (let i = 0; i * dt <= ms; i++) {
    const t = i * dt, drive = t > 5 ? I : 0
    const am = 0.1 * x(V + 40, 10), bm = 4 * Math.exp(-(V + 65) / 18)
    const ah = 0.07 * Math.exp(-(V + 65) / 20), bh = 1 / (1 + Math.exp(-(V + 35) / 10))
    const an = 0.01 * x(V + 55, 10), bn = 0.125 * Math.exp(-(V + 65) / 80)
    const ion = 120 * sodium * m ** 3 * h * (V - 50) + 36 * n ** 4 * (V + 77) + 0.3 * (V + 54.387)
    V += dt * (drive - ion); m += dt * (am * (1 - m) - bm * m); h += dt * (ah * (1 - h) - bh * h); n += dt * (an * (1 - n) - bn * n)
    if (V > 0 && !up) { spikes++; up = true } else if (V < -30) up = false
    peak = Math.max(peak, V)
    if (i % 20 === 0) trace.push([t, V])
  }
  return { spikes, peak, trace }
}
