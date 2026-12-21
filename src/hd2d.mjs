import * as T from 'three'

export const SPRITE_NAMES = [
  'hero_18',
  'hero_18_stepA',
  'hero_18_stepB',
  'boatman',
  'shopkeeper',
  'hanfu_girl',
  'tea_tourist',
  'suzhou_uncle'
]

export const WALK_SEQ = [0, 1, 0, 2]

export function wrapPi(a) {
  let x = a
  while (x > Math.PI) x -= Math.PI * 2
  while (x < -Math.PI) x += Math.PI * 2
  return x
}

// 5 视角 [0°, 45°, 90°, 135°, 180°] 切面 + 左右对称镜像，组合成 8 向 HD-2D 朝向。
export function spriteSlice(facingYaw, camYawRad) {
  const rel = wrapPi(camYawRad - facingYaw)
  const absDeg = Math.abs(rel) * 180 / Math.PI
  let col = 0
  if (absDeg < 22.5) col = 0
  else if (absDeg < 67.5) col = 1
  else if (absDeg < 112.5) col = 2
  else if (absDeg < 157.5) col = 3
  else col = 4
  const mirror = col > 0 && col < 4 && rel > 0
  const repeatX = mirror ? -0.2 : 0.2
  const offsetX = mirror ? (col + 1) * 0.2 : col * 0.2
  return { col, mirror, repeatX, offsetX }
}

// 按累计步行距离确定性映射 [0, 1, 0, 2] 四帧步态，静止回 0 帧。
export function walkFrame(distance, walking, halfStep = 0.32) {
  if (!walking) return 0
  const idx = Math.floor(Math.max(0, distance || 0) / halfStep) % WALK_SEQ.length
  return WALK_SEQ[idx]
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = reject
    img.src = src
  })
}

export async function loadSpriteImages(dataUrls) {
  const entries = await Promise.all(
    Object.entries(dataUrls).map(async ([name, url]) => [name, await loadImage(url)])
  )
  return Object.fromEntries(entries)
}

export function makeSpriteTexture(img) {
  const tex = new T.Texture(img)
  tex.colorSpace = T.SRGBColorSpace
  tex.wrapS = T.ClampToEdgeWrapping
  tex.wrapT = T.ClampToEdgeWrapping
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.magFilter = T.LinearFilter
  tex.generateMipmaps = true
  tex.repeat.set(0.2, 1)
  tex.offset.set(0, 0)
  tex.needsUpdate = true
  return tex
}

export function createTextureBank(images) {
  const bank = {}
  for (const [name, img] of Object.entries(images)) {
    bank[name] = makeSpriteTexture(img)
  }
  return bank
}

export function makeShadowTexture() {
  const c = document.createElement('canvas')
  c.width = 64
  c.height = 64
  const ctx = c.getContext('2d')
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30)
  grad.addColorStop(0, 'rgba(28, 22, 18, 0.42)')
  grad.addColorStop(0.55, 'rgba(28, 22, 18, 0.20)')
  grad.addColorStop(1, 'rgba(28, 22, 18, 0.0)')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  const tex = new T.CanvasTexture(c)
  tex.colorSpace = T.SRGBColorSpace
  return tex
}

export class HD2DClayActor {
  constructor({
    id,
    kind,
    frameTexs,
    height = 1.08,
    facingYaw = 0,
    shadowTex = null,
    bobPhase = 0,
    silhouetteColor = null,
    castShadow = true,
    maxTilt = 0.24
  }) {
    this.id = id
    this.kind = kind
    this.facingYaw = facingYaw
    this.height = height
    this.width = this.height * (256 / 320)
    this.bobPhase = bobPhase
    this.animFrame = 0
    this.maxTilt = maxTilt
    this._repX = 0.2
    this._offX = 0

    // 每个角色独立持有 repeat/offset，同时共享底层已解码 Image
    this.frameTexs = frameTexs.map(baseTex => {
      const t = baseTex.clone()
      t.needsUpdate = true
      return t
    })

    this.group = new T.Group()
    this.group.name = id || kind || 'hd2d_actor'

    const geom = new T.PlaneGeometry(this.width, this.height)
    // 精灵图集脚底统一对齐 FOOT_Y = 312/320（底部留白 8px），平移使脚底精确落在局部 y = 0
    geom.translate(0, this.height * (0.5 - 8 / 320), 0)

    this.mat = new T.MeshBasicMaterial({
      map: this.frameTexs[0],
      transparent: true,
      alphaTest: 0.38,
      side: T.DoubleSide
    })
    this.depthMat = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking,
      map: this.frameTexs[0],
      alphaTest: 0.42,
      side: T.DoubleSide
    })

    this.mesh = new T.Mesh(geom, this.mat)
    this.mesh.castShadow = castShadow
    this.mesh.customDepthMaterial = this.depthMat
    this.mesh.renderOrder = 2
    this.group.add(this.mesh)

    // 被建筑遮挡时的琥珀剪影：共享同帧纹理与 UV 切面，着色器仅采 Alpha 保持纯色 #ffc44f
    this.silhouette = null
    this.silMat = null
    if (silhouetteColor !== null) {
      this.silMat = new T.MeshBasicMaterial({
        color: silhouetteColor,
        map: this.frameTexs[0],
        alphaTest: 0.38,
        depthFunc: T.GreaterDepth,
        depthWrite: false,
        side: T.DoubleSide,
        toneMapped: false
      })
      this.silMat.customProgramCacheKey = () => 'hd2d-alpha-silhouette'
      this.silMat.onBeforeCompile = shader => {
        shader.fragmentShader = shader.fragmentShader.replace(
          '#include <map_fragment>',
          `#ifdef USE_MAP
            vec4 sampledDiffuseColor = texture2D( map, vMapUv );
            diffuseColor.a *= sampledDiffuseColor.a;
          #endif`
        )
      }
      this.silhouette = new T.Mesh(geom, this.silMat)
      this.silhouette.castShadow = false
      this.silhouette.receiveShadow = false
      this.silhouette.renderOrder = 1
      this.group.add(this.silhouette)
    }

    this.shadowDisc = null
    if (shadowTex) {
      const discGeom = new T.CircleGeometry(this.width * 0.28, 20)
      discGeom.rotateX(-Math.PI * 0.5)
      const discMat = new T.MeshBasicMaterial({
        map: shadowTex,
        transparent: true,
        depthWrite: false
      })
      this.shadowDisc = new T.Mesh(discGeom, discMat)
      this.shadowDisc.position.y = 0.012
      this.group.add(this.shadowDisc)
    }
  }

  setAnimFrame(idx) {
    const safeIdx = idx >= 0 && idx < this.frameTexs.length ? idx : 0
    if (this.animFrame === safeIdx) return
    this.animFrame = safeIdx
    const t = this.frameTexs[safeIdx]
    if (t.repeat.x !== this._repX || t.offset.x !== this._offX) {
      t.repeat.set(this._repX, 1)
      t.offset.set(this._offX, 0)
    }
    this.mat.map = t
    this.depthMat.map = t
    if (this.silMat) this.silMat.map = t
  }

  setSilhouetteVisible(visible) {
    if (this.silhouette) this.silhouette.visible = !!visible
  }

  updateView(camYawRad, camElevRad = 0.48) {
    const { repeatX, offsetX } = spriteSlice(this.facingYaw, camYawRad)
    this._repX = repeatX
    this._offX = offsetX
    const activeTex = this.frameTexs[this.animFrame]
    if (activeTex.repeat.x !== repeatX || activeTex.offset.x !== offsetX) {
      activeTex.repeat.set(repeatX, 1)
      activeTex.offset.set(offsetX, 0)
    }
    const tilt = -Math.min(this.maxTilt, Math.max(0.0, camElevRad - 0.18) * 0.35)
    this.mesh.rotation.order = 'YXZ'
    this.mesh.rotation.y = camYawRad
    this.mesh.rotation.x = tilt
    if (this.silhouette) {
      this.silhouette.rotation.order = 'YXZ'
      this.silhouette.rotation.y = camYawRad
      this.silhouette.rotation.x = tilt
    }
  }
}
