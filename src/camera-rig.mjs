import * as THREE from 'three'

const wrapPi = a => {
  let r = (a + Math.PI) % (Math.PI * 2)
  if (r < 0) r += Math.PI * 2
  return r - Math.PI
}

export function createCameraRig(camera) {
  const rc = new THREE.Raycaster()
  const dir = new THREE.Vector3()
  const revDir = new THREE.Vector3()
  const origin = new THREE.Vector3()
  const desired = new THREE.Vector3()
  let renderDist = 4.25

  function resolveSafeDist(target, yaw, elev, wantDist, occluders) {
    if (!occluders || occluders.length === 0) return wantDist
    let minAllowed = wantDist
    const minY = target.y - 0.10
    for (const dyaw of [0, -0.12, 0.12]) {
      const y = yaw + dyaw
      const cd = Math.cos(elev) * wantDist
      desired.set(target.x + Math.sin(y) * cd, target.y + Math.sin(elev) * wantDist, target.z + Math.cos(y) * cd)
      origin.set(target.x, target.y + 0.06, target.z)
      dir.copy(desired).sub(origin)
      const L = dir.length()
      if (L < 0.25) continue
      dir.divideScalar(L)

      rc.set(origin, dir)
      rc.near = 0.18
      rc.far = L + 0.24
      for (const h of rc.intersectObjects(occluders, true)) {
        if (h.point.y < minY || h.object?.userData?.noOcclude) continue
        minAllowed = Math.min(minAllowed, Math.max(0.68, h.distance - 0.26))
        break
      }

      revDir.copy(dir).negate()
      rc.set(desired, revDir)
      rc.near = 0.02
      rc.far = Math.max(0.05, L - 0.22)
      for (const h of rc.intersectObjects(occluders, true)) {
        if (h.point.y < minY || h.object?.userData?.noOcclude) continue
        const fromOrigin = L - h.distance
        if (fromOrigin > 0.22) minAllowed = Math.min(minAllowed, Math.max(0.68, fromOrigin - 0.26))
      }
    }
    return minAllowed
  }

  function apply(target, yaw, elev, wantDist, dt, occluders, instant = false) {
    const safe = resolveSafeDist(target, yaw, elev, wantDist, occluders)
    if (instant) renderDist = safe
    else {
      const rate = safe < renderDist ? 26 : 6.8
      renderDist += (safe - renderDist) * (1 - Math.exp(-Math.max(0.001, dt) * rate))
    }
    const cd = Math.cos(elev) * renderDist
    camera.position.set(
      target.x + Math.sin(yaw) * cd,
      target.y + Math.sin(elev) * renderDist,
      target.z + Math.cos(yaw) * cd
    )
    camera.lookAt(target)
    camera.updateMatrixWorld()
    return { renderDist, safe, occluded: safe < wantDist - 0.12 }
  }

  return { apply, resolveSafeDist, wrapPi }
}
