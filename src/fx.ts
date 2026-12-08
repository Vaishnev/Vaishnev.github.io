/* Movement that makes the page feel physical: 3D tilt with a light glare,
   headings that decode like a terminal, depth in the hero, and the four
   CR-Mentor agents orbiting their core. Every piece works on touch screens too. */
import { inView } from 'motion'

// shared
type Tilt = { x: number; y: number }
const device: Tilt = { x: 0, y: 0 }
let deviceLive = false
export function listenDevice() {
  const DOE = (window as unknown as { DeviceOrientationEvent?: { requestPermission?: unknown } }).DeviceOrientationEvent
  if (!DOE || typeof DOE.requestPermission === 'function') return // iOS asks the user first; we don't nag
  let base: { b: number; g: number } | null = null
  window.addEventListener('deviceorientation', (e) => {
    if (e.beta == null || e.gamma == null) return
    if (!base) base = { b: e.beta, g: e.gamma }
    device.x = Math.max(-1, Math.min(1, (e.gamma - base.g) / 20))
    device.y = Math.max(-1, Math.min(1, (e.beta - base.b) / 20))
    deviceLive = true
    document.documentElement.style.setProperty('--dev-rx', `${(-device.y * 5).toFixed(2)}deg`)
    document.documentElement.style.setProperty('--dev-ry', `${(device.x * 5).toFixed(2)}deg`)
    document.documentElement.style.setProperty('--dev-gx', `${(50 + device.x * 40).toFixed(1)}%`)
    document.documentElement.style.setProperty('--dev-gy', `${(30 + device.y * 40).toFixed(1)}%`)
    document.documentElement.classList.add('dev-tilt')
  }, { passive: true })
}

// 3D tilt with a soft light glare
export function startTilt(els: HTMLElement[], reduce: boolean, max = 7) {
  if (reduce) return
  els.forEach((el) => {
    el.classList.add('tilt')
    const glare = document.createElement('span')
    glare.className = 'glare'; glare.setAttribute('aria-hidden', 'true')
    el.append(glare)
    let pressed = false
    const move = (e: PointerEvent) => {
      if (e.pointerType === 'touch' && !pressed) return
      const r = el.getBoundingClientRect()
      const px = Math.max(0, Math.min(1, (e.clientX - r.left) / r.width))
      const py = Math.max(0, Math.min(1, (e.clientY - r.top) / r.height))
      el.style.setProperty('--rx', `${((0.5 - py) * max * 2).toFixed(2)}deg`)
      el.style.setProperty('--ry', `${((px - 0.5) * max * 2).toFixed(2)}deg`)
      el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`)
      el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`)
      el.classList.add('tilting')
    }
    const rest = () => {
      pressed = false
      el.classList.remove('tilting')
      el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg')
    }
    el.addEventListener('pointerdown', (e) => { pressed = true; move(e) })
    el.addEventListener('pointermove', move)
    el.addEventListener('pointerleave', rest)
    el.addEventListener('pointerup', (e) => { if (e.pointerType === 'touch') rest() })
    el.addEventListener('pointercancel', rest)
  })
}

const GLYPHS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789<>/{}[]#$%&*+=_'
export function startDecode(els: HTMLElement[], reduce: boolean) {
  if (reduce) return
  els.forEach((el) => {
    if ([...el.childNodes].some((n) => n.nodeType === 1 && (n as Element).tagName !== 'BR')) return
    const nodes = [...el.childNodes].filter((n) => n.nodeType === 3) as Text[]
    const original = nodes.map((n) => n.data)
    if (!el.getAttribute('aria-label')) el.setAttribute('aria-label', original.join(' ').replace(/\s+/g, ' ').trim())
    const run = () => {
      const t0 = performance.now(), dur = 750
      const total = original.reduce((a, s) => a + s.length, 0)
      const frame = (now: number) => {
        const p = Math.min(1, (now - t0) / dur)
        let seen = 0
        nodes.forEach((n, k) => {
          const s = original[k]
          let out = ''
          for (let i = 0; i < s.length; i++, seen++) {
            const ch = s[i]
            const at = (seen / total) * 0.75
            out += ch === ' ' || p >= at + 0.25 ? ch : GLYPHS[(Math.random() * GLYPHS.length) | 0]
          }
          n.data = out
        })
        if (p < 1) requestAnimationFrame(frame)
        else nodes.forEach((n, k) => { n.data = original[k] })
      }
      requestAnimationFrame(frame)
    }
    inView(el, () => { run() }, { amount: 0.6 })
  })
}

// hero depth
export function startDepth(stage: HTMLElement, name: HTMLElement, me: HTMLElement, reduce: boolean) {
  if (reduce) return
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 }
  let visible = true, lastKey = ''
  stage.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return
    target.x = e.clientX / window.innerWidth * 2 - 1
    target.y = e.clientY / window.innerHeight * 2 - 1
  })
  stage.addEventListener('pointerleave', () => { target.x = 0; target.y = 0 })
  new IntersectionObserver(([en]) => { visible = en.isIntersecting }).observe(stage)
  const tick = () => {
    if (visible) {
      const tx = deviceLive ? device.x : target.x, ty = deviceLive ? device.y : target.y
      cur.x += (tx - cur.x) * 0.06; cur.y += (ty - cur.y) * 0.06
      const key = `${cur.x.toFixed(3)},${cur.y.toFixed(3)}`
      if (key !== lastKey) {
        lastKey = key
        me.style.setProperty('--dx', `${(cur.x * 16).toFixed(1)}px`)
        me.style.setProperty('--dy', `${(cur.y * 8).toFixed(1)}px`)
        name.style.setProperty('--dx', `${(-cur.x * 26).toFixed(1)}px`)
        name.style.setProperty('--dy', `${(-cur.y * 6).toFixed(1)}px`)
      }
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

// CR-Mentor
export function startOrbit(root: HTMLElement, reduce: boolean) {
  const agents = [...root.querySelectorAll<HTMLButtonElement>('.agent')]
  const desc = root.querySelector<HTMLElement>('.orbit-desc')!
  let active = 3, hold = 0, angle = -Math.PI / 2, last = performance.now(), visible = true
  const select = (i: number, byUser: boolean) => {
    active = i
    agents.forEach((a, k) => a.setAttribute('aria-pressed', String(k === i)))
    desc.textContent = agents[i].dataset.desc ?? ''
    if (byUser) hold = performance.now() + 6000
  }
  agents.forEach((a, i) => {
    a.addEventListener('click', () => select(i, true))
    a.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') select(i, true) })
    a.addEventListener('focus', () => select(i, true))
  })
  select(active, false)
  new IntersectionObserver(([en]) => { visible = en.isIntersecting }).observe(root)
  let cycle = performance.now()
  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    if (visible) {
      const paused = now < hold
      if (!reduce && !paused) angle += dt * 0.35
      if (!paused && now - cycle > 3200) { cycle = now; select((active + 1) % agents.length, false) }
      const w = root.clientWidth, h = root.clientHeight
      const cx = w / 2, cy = h * 0.46, rx = Math.min(w * 0.42, 260), ry = Math.min(h * 0.3, 56)
      agents.forEach((a, i) => {
        const t = angle + (i * Math.PI) / 2
        const depth = (Math.sin(t) + 1) / 2
        const x = cx + Math.cos(t) * rx, y = cy + Math.sin(t) * ry
        const lift = i === active ? 1.12 : 1
        a.style.transform = `translate(-50%, -50%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${((0.74 + depth * 0.32) * lift).toFixed(3)})`
        a.style.zIndex = String(depth > 0.5 ? 3 : 1)
        a.style.opacity = (i === active ? 1 : 0.45 + depth * 0.5).toFixed(2)
      })
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

