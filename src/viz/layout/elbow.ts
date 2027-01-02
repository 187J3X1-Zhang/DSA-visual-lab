// The trunk is shared by all siblings. Keep the same path commands during a rotation.
export function elbow(x: number, y: number, u: number, v: number, offset = 0, radius = 8) {
  const branch = y + (v - y) * 0.49 + offset
  const r = Math.min(radius, Math.abs(u - x) * 0.6, Math.abs(v - branch) * 0.5)
  return (
    'M' +
    x +
    ' ' +
    y +
    ' V' +
    branch +
    ' H' +
    (u - Math.sign(u - x) * r) +
    ' Q' +
    u +
    ' ' +
    branch +
    ' ' +
    u +
    ' ' +
    (branch + Math.sign(v - branch) * r) +
    ' V' +
    v
  )
}
