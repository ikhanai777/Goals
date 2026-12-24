export type Layout = 'pair' | 'idler' | 'compound'
export const EFF = 0.98 // per mesh, typical of good spur gears
/** Speeds in rpm (sign = direction) and torque of the output shaft. In a compound train gears 2 and 3 share a shaft. */
export function gearTrain(layout: Layout, t: number[], rpm: number, torque: number) {
  const meshes = layout === 'pair' ? 1 : 2
  const speeds = layout === 'pair' ? [rpm, (-rpm * t[0]) / t[1]]
    : layout === 'idler' ? [rpm, (-rpm * t[0]) / t[1], (rpm * t[0]) / t[2]]
      : [rpm, (-rpm * t[0]) / t[1], (-rpm * t[0]) / t[1], (((rpm * t[0]) / t[1]) * t[2]) / t[3]]
  const out = speeds[speeds.length - 1], ratio = Math.abs(rpm / out), eff = EFF ** meshes
  return { speeds, out, ratio, torque: torque * ratio * eff, same: Math.sign(out) === Math.sign(rpm), power: (torque * rpm * 2 * Math.PI) / 60, powerOut: (torque * rpm * 2 * Math.PI * eff) / 60, eff }
}
