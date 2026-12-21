import * as THREE from 'three'

export function createPingjiangNav(NAV) {
  const CA = Math.cos(NAV.gridAngle)
  const SA = Math.sin(NAV.gridAngle)
  const SCALE = NAV.scale

  function uvToWorld(u, v) {
    const xm = u * CA - v * SA
    const ym = u * SA + v * CA
    return { x: xm * SCALE, z: -ym * SCALE }
  }

  function worldToUV(x, z) {
    const xm = x / SCALE
    const ym = -z / SCALE
    return {
      u: xm * CA + ym * SA,
      v: -xm * SA + ym * CA
    }
  }

  function cellIndex(iu, iv) {
    if (iu < 0 || iu >= NAV.nu || iv < 0 || iv >= NAV.nv) return -1
    return iv * NAV.nu + iu
  }

  function cellY(iu, iv) {
    const idx = cellIndex(iu, iv)
    return idx < 0 ? -999 : NAV.y[idx]
  }

  function isWalkableCell(iu, iv) {
    return cellY(iu, iv) > -900
  }

  function uvToCellFloat(u, v) {
    return {
      gu: (u - NAV.u0) / NAV.step,
      gv: (v - NAV.v0) / NAV.step
    }
  }

  function cellToUV(iu, iv) {
    return {
      u: NAV.u0 + iu * NAV.step,
      v: NAV.v0 + iv * NAV.step
    }
  }

  function isWalkableUV(u, v) {
    const { gu, gv } = uvToCellFloat(u, v)
    const iu = Math.round(gu)
    const iv = Math.round(gv)
    if (!isWalkableCell(iu, iv)) return false
    const i0 = Math.floor(gu)
    const j0 = Math.floor(gv)
    let ok = 0
    for (let dj = 0; dj <= 1; dj++) {
      for (let di = 0; di <= 1; di++) {
        if (isWalkableCell(i0 + di, j0 + dj)) ok++
      }
    }
    return ok >= 2
  }

  function nearestWalkableCell(u, v, maxRadius = 18) {
    const { gu, gv } = uvToCellFloat(u, v)
    const cU = THREE.MathUtils.clamp(Math.round(gu), 0, NAV.nu - 1)
    const cV = THREE.MathUtils.clamp(Math.round(gv), 0, NAV.nv - 1)
    if (isWalkableCell(cU, cV)) {
      const uv = cellToUV(cU, cV)
      return { iu: cU, iv: cV, u: uv.u, v: uv.v, y: cellY(cU, cV) }
    }
    let best = null
    let bestD2 = Infinity
    for (let r = 1; r <= maxRadius; r++) {
      for (let dv = -r; dv <= r; dv++) {
        for (let du = -r; du <= r; du++) {
          if (Math.abs(du) !== r && Math.abs(dv) !== r) continue
          const iu = cU + du
          const iv = cV + dv
          if (!isWalkableCell(iu, iv)) continue
          const uv = cellToUV(iu, iv)
          const d2 = (uv.u - u) ** 2 + (uv.v - v) ** 2
          if (d2 < bestD2) {
            bestD2 = d2
            best = { iu, iv, u: uv.u, v: uv.v, y: cellY(iu, iv) }
          }
        }
      }
      if (best && r >= 2) break
    }
    return best
  }

  function sampleNavY(u, v) {
    const { gu, gv } = uvToCellFloat(u, v)
    const i0 = Math.floor(gu)
    const j0 = Math.floor(gv)
    const fx = THREE.MathUtils.clamp(gu - i0, 0, 1)
    const fv = THREE.MathUtils.clamp(gv - j0, 0, 1)
    const corners = [
      [i0, j0, (1 - fx) * (1 - fv)],
      [i0 + 1, j0, fx * (1 - fv)],
      [i0, j0 + 1, (1 - fx) * fv],
      [i0 + 1, j0 + 1, fx * fv]
    ]
    let wSum = 0
    let ySum = 0
    for (const [iu, iv, w] of corners) {
      const cy = cellY(iu, iv)
      if (cy > -900) {
        wSum += w
        ySum += cy * w
      }
    }
    if (wSum > 1e-4) return ySum / wSum
    const near = nearestWalkableCell(u, v, 8)
    return near ? near.y : 0.08
  }

  function hasLineOfSightUV(u0, v0, u1, v1) {
    const dist = Math.hypot(u1 - u0, v1 - v0)
    const steps = Math.max(2, Math.ceil(dist / 0.18))
    let prevY = sampleNavY(u0, v0)
    for (let s = 1; s <= steps; s++) {
      const t = s / steps
      const u = u0 + (u1 - u0) * t
      const v = v0 + (v1 - v0) * t
      const { gu, gv } = uvToCellFloat(u, v)
      const iu = Math.round(gu)
      const iv = Math.round(gv)
      if (!isWalkableCell(iu, iv)) return false
      if (!isWalkableCell(Math.floor(gu), Math.floor(gv)) || !isWalkableCell(Math.ceil(gu), Math.ceil(gv))) return false
      const curY = cellY(iu, iv)
      if (Math.abs(curY - prevY) > 0.25) return false
      prevY = curY
    }
    return true
  }

  function findPathUV(uStart, vStart, uGoal, vGoal) {
    const start = nearestWalkableCell(uStart, vStart, 16)
    const goal = nearestWalkableCell(uGoal, vGoal, 16)
    if (!start || !goal) return null
    const N = NAV.nu * NAV.nv
    const sIdx = start.iv * NAV.nu + start.iu
    const gIdx = goal.iv * NAV.nu + goal.iu
    if (sIdx === gIdx) return [{ u: goal.u, v: goal.v }]

    const gScore = new Float32Array(N).fill(1e9)
    const fScore = new Float32Array(N).fill(1e9)
    const parent = new Int32Array(N).fill(-1)
    const closed = new Uint8Array(N)
    const h = (iu, iv) => {
      const dx = Math.abs(iu - goal.iu)
      const dy = Math.abs(iv - goal.iv)
      return (dx + dy) + (Math.SQRT2 - 2) * Math.min(dx, dy)
    }

    gScore[sIdx] = 0
    fScore[sIdx] = h(start.iu, start.iv)
    const open = [sIdx]
    const dirs = [
      [1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1],
      [1, 1, Math.SQRT2], [1, -1, Math.SQRT2], [-1, 1, Math.SQRT2], [-1, -1, Math.SQRT2]
    ]

    let found = false
    while (open.length > 0) {
      let best = 0
      for (let i = 1; i < open.length; i++) {
        if (fScore[open[i]] < fScore[open[best]]) best = i
      }
      const cIdx = open.splice(best, 1)[0]
      if (closed[cIdx]) continue
      if (cIdx === gIdx) { found = true; break }
      closed[cIdx] = 1
      const ciu = cIdx % NAV.nu
      const civ = (cIdx / NAV.nu) | 0
      const cy = NAV.y[cIdx]
      for (const [du, dv, cost] of dirs) {
        const niu = ciu + du
        const niv = civ + dv
        if (!isWalkableCell(niu, niv)) continue
        if (du !== 0 && dv !== 0 && (!isWalkableCell(ciu + du, civ) || !isWalkableCell(ciu, civ + dv))) continue
        const nIdx = niv * NAV.nu + niu
        if (closed[nIdx]) continue
        if (Math.abs(NAV.y[nIdx] - cy) > 0.25) continue
        const ng = gScore[cIdx] + cost
        if (ng < gScore[nIdx]) {
          gScore[nIdx] = ng
          fScore[nIdx] = ng + h(niu, niv)
          parent[nIdx] = cIdx
          open.push(nIdx)
        }
      }
    }
    if (!found) return null
    const rawPts = []
    let p = gIdx
    while (p !== -1 && p !== sIdx) {
      rawPts.push(cellToUV(p % NAV.nu, (p / NAV.nu) | 0))
      p = parent[p]
    }
    rawPts.push({ u: uStart, v: vStart })
    rawPts.reverse()

    const smoothed = []
    let anchor = 0
    while (anchor < rawPts.length - 1) {
      let far = rawPts.length - 1
      while (far > anchor + 1) {
        if (hasLineOfSightUV(rawPts[anchor].u, rawPts[anchor].v, rawPts[far].u, rawPts[far].v)) break
        far--
      }
      smoothed.push(rawPts[far])
      anchor = far
    }
    return smoothed
  }

  return { uvToWorld, worldToUV, isWalkableUV, nearestWalkableCell, sampleNavY, findPathUV }
}
