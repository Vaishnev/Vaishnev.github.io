/* Three finishing touches: the silver shine on the name, one thread that rides
   the whole page into the contact button, and work cards that open up. */
import { animate } from 'motion'

export function startShine(name: HTMLElement, area: HTMLElement, reduce: boolean) {
  if (reduce) return
  let cur = -30, target = -30, pointer = false, visible = true, t0 = performance.now(), lastV = ''
  area.addEventListener('pointermove', (e) => {
    const r = name.getBoundingClientRect()
    target = ((e.clientX - r.left) / r.width) * 100
    pointer = true
  })
  area.addEventListener('pointerleave', () => { pointer = false; t0 = performance.now() })
  new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(area)
  const tick = (now: number) => {
    if (visible) {
      if (!pointer) {
        // an idle sweep every five seconds
        const k = ((now - t0) % 5200) / 1700
        target = k <= 1 ? -30 + k * 160 : -30
        if (k > 1) cur = -30
      }
      cur += (target - cur) * (pointer ? 0.12 : 0.5)
      const v = `${cur.toFixed(1)}%`
      if (v !== lastV) { lastV = v; name.style.setProperty('--sx', v) }
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

const NS = 'http://www.w3.org/2000/svg'
export function startThread(opts: { reel: HTMLElement; stops: HTMLElement[]; commits: HTMLElement; submit: HTMLElement }) {
  const svg = document.createElementNS(NS, 'svg')
  svg.setAttribute('class', 'thread'); svg.setAttribute('aria-hidden', 'true')
  const mk = (cls: string) => { const p = document.createElementNS(NS, 'path'); p.setAttribute('class', cls); svg.append(p); return p }
  const segs = [0, 1].map(() => ({ dim: mk('t-dim'), glow: mk('t-glow'), lit: mk('t-lit'), len: 0, lut: [] as number[] }))
  const spark = document.createElementNS(NS, 'circle'); spark.setAttribute('r', '5'); spark.setAttribute('class', 't-spark'); svg.append(spark)
  document.body.append(svg)

  const doc = (el: Element) => { const r = el.getBoundingClientRect(); return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height } }
  const S = 64

  const measure = () => {
    svg.style.height = `${document.documentElement.scrollHeight}px`
    svg.setAttribute('viewBox', `0 0 ${document.documentElement.clientWidth} ${document.documentElement.scrollHeight}`)
    const firstDot = opts.commits.querySelector('li')!
    const left = doc(firstDot).x
    const x0 = window.innerWidth > 820 ? Math.max(14, left - 34) : Math.max(6, left - 11)
    const r = doc(opts.reel)
    const pts = [{ x: r.w / 2, y: r.y + r.h - window.innerHeight * 0.1 }]
    opts.stops.forEach((s) => pts.push({ x: x0, y: doc(s).y + 8 }))
    const c = doc(opts.commits)
    pts.push({ x: c.x + 14, y: c.y + firstDot.offsetTop + 15 })
    let d = `M${pts[0].x},${pts[0].y}`
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], m = (b.y - a.y) / 2, sw = i % 2 ? 46 : -30
      d += i === 1
        ? ` C${a.x},${a.y + m} ${b.x},${a.y + m * 0.4} ${b.x},${b.y}`
        : ` C${a.x + sw},${a.y + m} ${b.x - sw},${b.y - m} ${b.x},${b.y}`
    }
    const items = opts.commits.querySelectorAll('li'), lastLi = items[items.length - 1] as HTMLElement
    const lx = c.x + (items.length % 2 ? 14 : 54), ly = c.y + lastLi.offsetTop + 15
    const s = doc(opts.submit)
    const bx = s.x - 14, by = s.y + s.h / 2
    const d2 = `M${lx},${ly} C${lx},${ly + 70} ${x0},${ly + 40} ${x0},${ly + 140} L${x0},${by - 140} C${x0},${by - 20} ${bx - 80},${by} ${bx},${by}`
    ;[d, d2].forEach((path, i) => {
      const g = segs[i]
      ;[g.dim, g.glow, g.lit].forEach((p) => p.setAttribute('d', path))
      g.len = g.lit.getTotalLength()
      g.lit.style.strokeDasharray = g.glow.style.strokeDasharray = `${g.len} ${g.len}`
      g.lut = Array.from({ length: S + 1 }, (_, k) => g.lit.getPointAtLength((g.len * k) / S).y)
    })
    update()
  }

  const update = () => {
    if (svg.style.display === 'none') return
    const head = scrollY + window.innerHeight * 0.62
    let sparkAt: DOMPoint | null = null
    segs.forEach((g) => {
      let k = 0
      while (k < S && g.lut[k + 1] <= head) k++
      let at = (k / S) * g.len
      if (k < S && g.lut[k] < head) at += ((head - g.lut[k]) / (g.lut[k + 1] - g.lut[k] || 1)) * (g.len / S)
      at = Math.max(0, Math.min(g.len, head < g.lut[0] ? 0 : at))
      g.lit.style.strokeDashoffset = g.glow.style.strokeDashoffset = String(g.len - at)
      if (at > 1 && at < g.len - 1) sparkAt = g.lit.getPointAtLength(at)
      if (g === segs[1]) opts.submit.classList.toggle('charged', at >= g.len - 1)
    })
    const sp = sparkAt as DOMPoint | null
    spark.style.opacity = sp ? '1' : '0'
    if (sp) { spark.setAttribute('cx', String(sp.x)); spark.setAttribute('cy', String(sp.y)) }
  }
  return { measure, update }
}

// a work card opens into its case study

export function startCaseStudy(cards: HTMLElement[], hooks: { stop(): void; start(): void }, reduce: boolean) {
  const dlg = document.createElement('dialog')
  dlg.className = 'case'
  dlg.setAttribute('aria-labelledby', 'case-title')
  dlg.setAttribute('data-lenis-prevent', '')
  dlg.innerHTML = `<div class="case-panel"><button class="case-close" type="button" aria-label="Close">esc</button><div class="case-body"></div></div>`
  document.body.append(dlg)
  const panel = dlg.querySelector<HTMLElement>('.case-panel')!
  const body = dlg.querySelector<HTMLElement>('.case-body')!
  let from: HTMLElement | null = null

  const flip = (card: HTMLElement, open: boolean) => {
    panel.style.transform = ''
    const a = card.getBoundingClientRect(), b = panel.getBoundingClientRect()
    const dx = a.left - b.left, dy = a.top - b.top
    const sx = a.width / (b.width || 1), sy = a.height / (b.height || 1)
    const o = { duration: reduce ? 0 : 0.55, ease: [0.16, 1, 0.3, 1] as const }
    return open
      ? animate(panel, { x: [dx, 0], y: [dy, 0], scaleX: [sx, 1], scaleY: [sy, 1], opacity: [0.4, 1] }, o)
      : animate(panel, { x: [0, dx], y: [0, dy], scaleX: [1, sx], scaleY: [1, sy], opacity: [1, 0] }, { ...o, duration: o.duration * 0.8 })
  }

  const open = (card: HTMLElement, i: number) => {
    from = card
    const q = (s: string) => card.querySelector(s)?.outerHTML ?? ''
    const flow = (card.dataset.flow ?? '').split('|').filter(Boolean)
    const more = card.querySelector<HTMLTemplateElement>('template.card-more')?.innerHTML ?? ''
    body.innerHTML = `${q('.card-req')}
      <p class="case-n" aria-hidden="true">${card.querySelector('.card-n')?.textContent ?? ''}</p>
      <h3 id="case-title">${card.querySelector('h3')?.textContent ?? ''}</h3>
      ${q('.card-body')}
      ${flow.length ? `<ol class="flow">${flow.map((f, k) => `<li style="--k:${k}"><span>${f}</span></li>`).join('')}</ol>` : ''}
      <div class="case-more">${more}</div>
      ${q('.stack')}`
    void i
    dlg.showModal(); hooks.stop()
    document.documentElement.classList.add('case-open')
    flip(card, true)
  }
  const close = async () => {
    if (!dlg.open) return
    if (from) await flip(from, false)
    dlg.close()
  }
  dlg.addEventListener('close', () => { hooks.start(); document.documentElement.classList.remove('case-open'); panel.style.transform = ''; panel.style.opacity = ''; from?.focus({ preventScroll: true }) })
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close() })
  dlg.addEventListener('click', (e) => { if (e.target === dlg) close() })
  dlg.querySelector('.case-close')!.addEventListener('click', close)

  cards.forEach((card, i) => {
    card.tabIndex = 0
    card.setAttribute('role', 'button')
    card.setAttribute('aria-haspopup', 'dialog')
    const hint = document.createElement('span'); hint.className = 'card-open'; hint.textContent = 'open ↗'; hint.setAttribute('aria-hidden', 'true')
    card.append(hint)
    card.addEventListener('click', () => open(card, i))
    card.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(card, i) } })
  })
}
