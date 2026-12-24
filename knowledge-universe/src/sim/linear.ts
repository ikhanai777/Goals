/** Solve A·x = b by Gaussian elimination with partial pivoting. Returns null when the system is singular. */
export function solve(A: number[][], b: number[], tol = 1e-9): number[] | null {
  const n = b.length, M = A.map((r, i) => [...r, b[i]]), scale = Math.max(1e-300, ...A.flat().map(Math.abs))
  for (let c = 0; c < n; c++) {
    let p = c
    for (let r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r
    if (Math.abs(M[p][c]) < tol * scale) return null
    ;[M[c], M[p]] = [M[p], M[c]]
    for (let r = c + 1; r < n; r++) { const f = M[r][c] / M[c][c]; if (f) for (let k = c; k <= n; k++) M[r][k] -= f * M[c][k] }
  }
  const x = Array(n).fill(0)
  for (let r = n - 1; r >= 0; r--) { let s = M[r][n]; for (let k = r + 1; k < n; k++) s -= M[r][k] * x[k]; x[r] = s / M[r][r] }
  return x
}
