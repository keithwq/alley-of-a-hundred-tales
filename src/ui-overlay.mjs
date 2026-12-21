import { UI_TEXT, getLang, tx } from './i18n.mjs'
import {
  SPACES,
  SWEETS_MENU,
  buildSpatialDrama,
  commitSweetSoupOrder
} from './drama-engine.mjs'
import {
  applyDramaEffects,
  getNeighborDiscount,
  getStreetStandingSummary
} from './world-state.mjs'
import { openPanfriedMinigame } from './minigame-panfried.mjs'
import {
  openFanPaintMinigame,
  openFanInspectModal,
  serializeFanArt,
  deserializeFanArt
} from './minigame-fan.mjs'

export function createOverlayController({
  modalEl,
  getState,
  setState,
  getAlmanac,
  resetNewLife,
  loadFanArt,
  saveFanArt,
  sound,
  onRoomVisual,
  onSpecialAction,
  onModalStateChange
}) {
  let activeCleanup = null
  let isOpen = false

  function close() {
    activeCleanup?.()
    activeCleanup = null
    isOpen = false
    modalEl.classList.remove('dock-bottom', 'dock-story')
    modalEl.innerHTML = ''
    modalEl.hidden = true
    onModalStateChange?.(false)
  }

  function mountHtml(html, { dockBottom = false, dockStory = false, onReady } = {}) {
    activeCleanup?.()
    activeCleanup = null
    isOpen = true
    modalEl.classList.toggle('dock-bottom', dockBottom)
    modalEl.classList.toggle('dock-story', dockStory)
    modalEl.innerHTML = html
    modalEl.hidden = false
    onModalStateChange?.(true)
    onReady?.(modalEl)
  }

  function openDemoLockModal(spaceId) {
    const lang = getLang()
    const sp = SPACES[spaceId]
    if (!sp) return
    sound?.sfxDoor()
    mountHtml(`
      <div class="tssz-dialog demo-lock-card" role="dialog">
        <div class="tssz-dialog-head">
          <div>
            <span class="tssz-speaker">${lang === 'en' ? 'itch.io Browser Demo · Locked Space' : 'itch.io 网页试玩版 · 待解锁秘境'}</span>
            <h3>${tx(sp.name, lang)}</h3>
          </div>
          <button type="button" class="tssz-close" id="dlg-close">×</button>
        </div>
        <div class="tssz-dialog-body">
          <p>${tx(sp.demoTeaser || sp.doorHint, lang)}</p>
          <div class="tssz-tier-box">
            <strong>${lang === 'en' ? '$4.99 Complete Edition Unlocks:' : '$4.99 完整买断版解锁全部内容：'}</strong>
            <ul>
              <li>${lang === 'en' ? 'All 9+ Pingjiang 1:1 interiors, canal boats & midnight back-alley fixers' : '平江路全部 9+ 处细作室内空间、摇橹船水路与红灯笼暗巷夜局'}</li>
              <li>${lang === 'en' ? 'Lease your own canal storefront & carve custom 3D wooden shop plaques' : '盘租临河旺铺定制 3D 木雕店招，纯市井剧情迎送百态顾客'}</li>
              <li>${lang === 'en' ? 'Full Jinji Lake Celadon Art Pavilion & Complete Suzhou Life Almanac' : '东面金鸡湖青白瓷艺术展厅全线与完整《姑苏百态履历图鉴》'}</li>
            </ul>
          </div>
        </div>
        <div class="tssz-dialog-choices">
          <button type="button" class="tssz-choice primary" id="dlg-ok">${lang === 'en' ? 'Continue Exploring Demo' : '继续漫游试玩版'}</button>
        </div>
      </div>
    `, {
      onReady: host => {
        host.querySelector('#dlg-close')?.addEventListener('click', close)
        host.querySelector('#dlg-ok')?.addEventListener('click', close)
      },
      dockStory: true
    })
  }

  function openSweetSoupModal() {
    const lang = getLang()
    const state = getState()
    const discount = getNeighborDiscount(state)
    const cards = SWEETS_MENU.map(item => {
      const price = Math.max(4, item.basePrice - discount)
      const afford = state.cash >= price
      return `
        <button type="button" class="sweets-card" data-sweet="${item.id}" ${afford ? '' : 'disabled'}>
          <div class="sweets-row">
            <strong>${tx(item.name, lang)}</strong>
            <span class="sweets-price">${lang === 'en' ? `¥${price}` : `${price} 文`}</span>
          </div>
          <p>${tx(item.desc, lang)}</p>
          <small>${item.mins} min · ${lang === 'en' ? `Stamina +${item.energy}` : `气力 +${item.energy}`}</small>
        </button>
      `
    }).join('')

    mountHtml(`
      <div class="tssz-dialog" role="dialog">
        <div class="tssz-dialog-head">
          <div>
            <span class="tssz-speaker">${lang === 'en' ? 'Auntie Zhou · Sweet-Soup Counter' : '周阿婆 · 六宫格糖水台'}</span>
            <h3>${tx(SPACES.sweetsoup.name, lang)}</h3>
            ${discount > 0 ? `<small class="tssz-sub">${lang === 'en' ? `Neighbor warmth discount: -¥${discount}` : `街坊熟面孔减免 ${discount} 文`}</small>` : ''}
          </div>
          <button type="button" class="tssz-close" id="dlg-close">×</button>
        </div>
        <div class="tssz-dialog-body">
          <div class="sweets-grid">${cards}</div>
        </div>
        <div class="tssz-dialog-choices">
          <button type="button" class="tssz-choice secondary" id="dlg-cancel">${lang === 'en' ? 'Maybe Later' : '再逛逛'}</button>
        </div>
      </div>
    `, {
      onReady: host => {
        host.querySelector('#dlg-close')?.addEventListener('click', close)
        modalEl.classList.add('dock-story'); host.querySelector('#dlg-cancel')?.addEventListener('click', close)
        host.querySelectorAll('[data-sweet]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.sweet
            const res = commitSweetSoupOrder(getState(), id)
            if (!res.ok) return
            sound?.sfxChoice()
            setState(res.state)
            close()
            onSpecialAction?.('serve_sweet_dish', { itemId: id, item: res.item })
          })
        })
      }
    })
  }

  function launchOptionalPanfriedMinigame() {
    const lang = getLang()
    onRoomVisual?.('panfried_focus')
    mountHtml(`<div class="minigame-host" id="mg-host"></div><div class="mg-skip-bar"><button type="button" id="mg-skip">${lang === 'en' ? 'Skip Minigame · Auto-Finish Golden Batch (+¥28)' : '跳过手操 · 直接出锅结算（+28 文）'}</button></div>`, {
      dockBottom: true,
      onReady: host => {
        const inner = host.querySelector('#mg-host')
        const finishBatch = (tier, cashGain) => {
          sound?.sfxChoice()
          const next = applyDramaEffects(getState(), {
            mins: 50,
            cash: cashGain,
            energy: -14,
            rep: { streetWarmth: 6 },
            completeEvent: 'panfried_shift_minigame',
            chronicle: {
              title: { zh: `灶台掌勺 · ${tier === 'perfect' ? '满堂焦香' : '金黄脆底'}`, en: `Skillet Batch · ${tier === 'perfect' ? 'Perfect Crust' : 'Golden Buns'}` },
              text: { zh: `亲手盯完一锅苏式生煎，芝麻葱花香气飘出半条街，入账 ${cashGain} 文。`, en: `Turned out a crackling pan of Suzhou buns, earning ¥${cashGain}.` }
            }
          })
          setState(next)
          onRoomVisual?.('panfried_reset')
          close()
        }
        const game = openPanfriedMinigame(inner, {
          onVisual: v => onRoomVisual?.('panfried_skillet', v),
          onCancel: () => {
            onRoomVisual?.('panfried_reset')
            close()
          },
          onComplete: ({ tier }) => {
            const pay = tier === 'perfect' ? 36 : tier === 'great' ? 30 : 24
            finishBatch(tier, pay)
          }
        })
        activeCleanup = () => game?.close?.()
        host.querySelector('#mg-skip')?.addEventListener('click', () => finishBatch('great', 28))
      }
    })
  }

  function launchOptionalFanMinigame() {
    const lang = getLang()
    mountHtml(`<div class="minigame-host" id="mg-fan-host"></div><div class="mg-skip-bar"><button type="button" id="mg-fan-skip">${lang === 'en' ? 'Skip Painting · Co-Sign Bridge-Mist Fan (+¥36)' : '跳过手操绘扇 · 直接合制落架（+36 文）'}</button></div>`, {
      onReady: host => {
        const inner = host.querySelector('#mg-fan-host')
        const settleFan = (cashGain, canvas = null, artData = null) => {
          if (artData) saveFanArt?.(serializeFanArt(artData))
          sound?.sfxChoice()
          const next = applyDramaEffects(getState(), {
            mins: 45,
            cash: cashGain,
            energy: -10,
            fanDisplayed: true,
            rep: { craftGrace: 12, streetWarmth: 4 },
            completeEvent: 'fan_crafted_minigame',
            chronicle: {
              title: { zh: '苏扇落印 · 陈列东侧紫檀木座', en: 'Painted Folding Fan Placed on 3D Stand' },
              text: { zh: '新绘苏扇已稳稳立在清风扇庄的 3D 木雕展座上。', en: 'Your finished Suzhou folding fan now gleams on the 3D display stand.' }
            }
          })
          setState(next)
          onRoomVisual?.('fan_canvas', canvas)
          close()
        }
        const paint = openFanPaintMinigame(inner, {
          practice: false,
          onCancel: close,
          onComplete: ({ tier, artData, canvas }) => {
            const pay = tier === 'perfect' ? 46 : tier === 'great' ? 38 : 30
            settleFan(pay, canvas, artData)
          }
        })
        activeCleanup = () => paint?.close?.()
        host.querySelector('#mg-fan-skip')?.addEventListener('click', () => settleFan(36, null, null))
      }
    })
  }

  function openFanInspect() {
    const art = deserializeFanArt(loadFanArt?.())
    mountHtml(`<div id="fan-inspect-host"></div>`, {
      onReady: host => {
        const modal = openFanInspectModal(host.querySelector('#fan-inspect-host'), {
          artData: art,
          onClose: close
        })
        activeCleanup = () => modal?.close?.()
      }
    })
  }

  function openSpatialDrama(spaceId, hotspotId) {
    if (spaceId === 'sweetsoup' && hotspotId === 'order') {
      openSweetSoupModal()
      return
    }
    const state = getState()
    const tree = buildSpatialDrama(spaceId, hotspotId, state)
    if (!tree) return

    function renderNode(nodeId) {
      const lang = getLang()
      const curState = getState()
      const freshTree = buildSpatialDrama(spaceId, hotspotId, curState) || tree
      const node = freshTree.nodes[nodeId] || tree.nodes[nodeId]
      if (!node) {
        close()
        return
      }
      const pHtml = (node.paragraphs || []).map(p => `<p>${tx(p, lang)}</p>`).join('')
      const fmtLbl = raw => {
        const m = /^([^（(]+)[（(]([^）)]+)[）)]$/.exec(raw.trim())
        return m ? `<span class="choice-text"><b>${m[1].trim()}</b><small>${m[2].trim()}</small></span>` : `<span class="choice-text"><b>${raw}</b></span>`
      }
      const nChoices = (node.choices || []).length
      const cHtml = (node.choices || []).map((c, idx) => `
        <button type="button" class="tssz-choice ${c.secondary ? 'secondary' : 'primary'}" data-cidx="${idx}" data-cid="${c.id || ''}" ${c.disabled ? 'disabled' : ''}>
          ${idx < 9 ? `<span class="choice-key">${idx + 1}</span>` : ''}${fmtLbl(tx(c.label, lang))}
        </button>
      `).join('')

      mountHtml(`
        <div class="tssz-dialog" role="dialog">
          <div class="tssz-dialog-head compact">
            <div class="tssz-title-inline">
              <span class="tssz-speaker">${tx(node.speaker, lang)}</span>
              <h3>${tx(node.title, lang).replace(/^[^·]+·\s*/, '')}</h3>
            </div>
            <button type="button" class="tssz-close" id="dlg-close">×</button>
          </div>
          <div class="tssz-dialog-body">${pHtml}</div>
          <div class="tssz-dialog-choices ${nChoices >= 2 ? 'grid-2' : ''}">${cHtml}</div>
        </div>
      `, {
        dockStory: true,
        onReady: host => {
          host.querySelector('#dlg-close')?.addEventListener('click', close)
          const onKey = ev => { const m = /^(?:Digit|Numpad)([1-9])$/.exec(ev.code); if (!m) return; const b = host.querySelector(`[data-cidx="${Number(m[1]) - 1}"]`); if (b && !b.disabled) { ev.preventDefault(); b.click() } }
          window.addEventListener('keydown', onKey); activeCleanup = () => window.removeEventListener('keydown', onKey)
          host.querySelectorAll('[data-cidx]').forEach(btn => {
            btn.addEventListener('click', () => {
              const choice = node.choices[Number(btn.dataset.cidx)]
              if (!choice || choice.disabled) return
              sound?.sfxChoice()
              if (choice.effects) {
                if (choice.effects.startDilemma) sound?.sfxPhoneRing()
                const next = applyDramaEffects(getState(), choice.effects)
                setState(next)
              }
              if (choice.specialAction === 'open_panfried_minigame') { launchOptionalPanfriedMinigame(); return }
              if (choice.specialAction === 'open_fan_minigame') { launchOptionalFanMinigame(); return }
              if (choice.specialAction === 'auto_display_story_fan') { onRoomVisual?.('fan_story_default'); close(); return }
              if (choice.specialAction === 'inspect_fan_art') { openFanInspect(); return }
              if (choice.specialAction === 'open_almanac') { openAlmanacModal(); return }
              if (choice.specialAction === 'ferry_to_north') { close(); onSpecialAction?.('ferry_to_north'); return }
              if (choice.next) { renderNode(choice.next); return }
              close()
            })
          })
        }
      })
    }

    renderNode(tree.startNodeId)
  }

  function openAlmanacModal() {
    const lang = getLang()
    const state = getState()
    const almanac = getAlmanac()
    const originInfo = UI_TEXT.origins[state.origin] || UI_TEXT.origins.wanderer

    const idCards = Object.entries(UI_TEXT.identities).map(([id, meta]) => {
      const active = state.identityTags.includes(id)
      const ever = almanac.unlockedIdentities.includes(id) || active
      return `
        <div class="alm-badge ${active ? 'active' : ever ? 'ever' : 'locked'}">
          <strong>${ever ? tx(meta.title, lang) : (lang === 'en' ? 'Unexplored Path' : '待踩出的活法')}</strong>
          <small>${ever ? tx(meta.desc, lang) : (lang === 'en' ? 'Step through different doors at different hours.' : '在不同时辰走进不同门户自然触发。')}</small>
        </div>
      `
    }).join('')

    const logs = [...state.chronicle].reverse().slice(0, 12).map(item => `
      <div class="alm-log-item">
        <div class="alm-log-meta">${tx(UI_TEXT.dayFmt, lang)(item.day)} ${item.timeText} · ${tx(UI_TEXT.periods[item.period], lang)}</div>
        <strong>${tx(item.title, lang)}</strong>
        <p>${tx(item.text, lang)}</p>
      </div>
    `).join('')

    mountHtml(`
      <div class="tssz-dialog almanac-dialog" role="dialog">
        <div class="tssz-dialog-head">
          <div>
            <span class="tssz-speaker">${tx(originInfo.name, lang)} · ${getStreetStandingSummary(state, lang)}</span>
            <h3>${lang === 'en' ? 'Alley of a Hundred Tales · Life Almanac' : '水巷百事 · 百态履历与市井长卷'}</h3>
            <small class="tssz-sub">${lang === 'en' ? `Visited ${almanac.visitedSpaces.length} spaces · No ending countdown` : `已踏足 ${almanac.visitedSpaces.length} 处空间 · 无剧终倒计时`}</small>
          </div>
          <button type="button" class="tssz-close" id="dlg-close">×</button>
        </div>
        <div class="tssz-dialog-body">
          <h4 class="alm-sec">${lang === 'en' ? 'Identities Earned Across Runs' : '已活出的姑苏百态身份'}</h4>
          <div class="alm-grid">${idCards}</div>
          <h4 class="alm-sec">${lang === 'en' ? 'Recent Suzhou Chronicle' : '近日市井经历'}</h4>
          <div class="alm-logs">${logs}</div>
        </div>
        <div class="tssz-dialog-choices">
          <button type="button" class="tssz-choice secondary" id="alm-reset">${lang === 'en' ? 'Start a Fresh Arrival (Keep Almanac)' : '换一种活法重头逛起（保留图鉴）'}</button>
          <button type="button" class="tssz-choice primary" id="alm-close">${lang === 'en' ? 'Back to Suzhou' : '回到街巷'}</button>
        </div>
      </div>
    `, {
      onReady: host => {
        host.querySelector('#dlg-close')?.addEventListener('click', close)
        host.querySelector('#alm-close')?.addEventListener('click', close)
        host.querySelector('#alm-reset')?.addEventListener('click', () => {
          resetNewLife?.()
          close()
        })
      }
    })
  }

  return { isOpen: () => isOpen, close, openDemoLockModal, openSpatialDrama, openAlmanacModal }
}
