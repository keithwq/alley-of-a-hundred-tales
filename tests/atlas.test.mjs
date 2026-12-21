import assert from 'node:assert/strict'
import test from 'node:test'

globalThis.LANDMARK_SHOTS ??= {
  shop: 'shop.jpg',
  garden: 'garden.jpg',
  studio: 'studio.jpg',
  wall: 'wall.jpg',
  gate: 'gate.jpg'
}

const { menu, mapLabels } = await import('../src/atlas.mjs')

function makeEl(tag) {
  return {
    tagName: tag.toUpperCase(),
    className: '',
    dataset: {},
    style: {},
    attrs: {},
    children: [],
    textContent: '',
    hidden: false,
    setAttribute(k, v) { this.attrs[k] = String(v) },
    append(...nodes) { this.children.push(...nodes) },
    getBoundingClientRect() {
      return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }
    }
  }
}

test('menu renders studio landmark with 平江路 primary title and 积庆桥 subtitle', () => {
  const sites = {
    home: { name: '老街坊' },
    shop: { name: '观前街' },
    garden: { name: '园林' },
    studio: { name: '平江路' },
    wall: { name: '相门' },
    gate: { name: '东方之门' }
  }
  const html = menu(sites, 'home', 'birth')
  assert.match(
    html,
    /data-target="studio"[\s\S]*?<span>平江路<small>积庆桥<\/small><\/span>/,
    '一键导航中 studio 卡片主标题应显示为「平江路」，副标题为「积庆桥」'
  )
})

test('mapLabels labels studio landmark pin on overview map as 平江路', () => {
  const prevDoc = globalThis.document
  const created = []
  const youEl = makeEl('div')
  const layer = {
    children: [],
    append(...nodes) { this.children.push(...nodes) },
    querySelector(sel) { return sel === '#you' ? youEl : null }
  }
  globalThis.document = {
    createElement(tag) {
      const el = makeEl(tag)
      created.push(el)
      return el
    }
  }
  try {
    mapLabels(layer, () => {})
    const studioBtn = created.find(el => el.dataset?.landmark === 'studio')
    assert.ok(studioBtn, '必须创建 data-landmark="studio" 地标按钮')
    const span = studioBtn.children.find(ch => ch.tagName === 'SPAN')
    assert.equal(span?.textContent, '平江路', '全景地图地标胶囊应显示「平江路」')
    assert.match(
      studioBtn.attrs['aria-label'] || '',
      /平江路/,
      '无障碍标签应包含「平江路」'
    )
  } finally {
    globalThis.document = prevDoc
  }
})
