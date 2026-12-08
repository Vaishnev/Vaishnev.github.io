/* The roller-coaster rails: a track the work cards ride over, and a snaking
   line that runs through each commit as you scroll. */

const NS = 'http://www.w3.org/2000/svg'
const el = <K extends keyof SVGElementTagNameMap>(tag: K, attrs: Record<string, string> = {}) => {
  const n = document.createElementNS(NS, tag)
  for (const k in attrs) n.setAttribute(k, attrs[k])
  return n
}

// work
export function startReelRail(ride: HTMLElement, track: HTMLElement) {
  const cards = [...track.querySelectorAll<HTMLElement>('.card')]
  const svg = el('svg', { class: 'rail', 'aria-hidden': 'true' })
  const defs = el('defs')
  defs.innerHTML = `
    <linearGradient id="rail-energy" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="100" y2="0">
      <stop offset="0" stop-color="#a855f7" stop-opacity="0"/>
      <stop offset="0.5" stop-color="#c084fc" stop-opacity="1"/>
      <stop offset="1" stop-color="#a855f7" stop-opacity="0"/>
    </linearGradient>
    <filter id="rail-glow" x="-10%" y="-200%" width="120%" height="500%"><feGaussianBlur stdDeviation="5"/></filter>`
  svg.append(defs)
  const ties = el('path', { class: 'rail-ties' })
  const glow = el('path', { class: 'rail-glow', filter: 'url(#rail-glow)' })
  const steel = el('path', { class: 'rail-steel' })
  const steel2 = el('path', { class: 'rail-steel rail-steel-2' })
  const energy = el('path', { class: 'rail-energy' })
  const pulses = el('path', { class: 'rail-pulse' })
  const wheels = el('g', { class: 'rail-wheels' })
  svg.append(glow, ties, steel, steel2, energy, pulses, wheels)
  const wheelDots = cards.flatMap(() => [el('circle', { r: '4' }), el('circle', { r: '4' })])
  wheels.append(...wheelDots)
  ride.append(svg)
  const grad = defs.querySelector('linearGradient')!

  let W = 0, base = 0, H = 0, sigma = 0
  let geo: { left: number; w: number }[] = []
  const lift = (x: number) => H * Math.exp(-(((x - W / 2) / sigma) ** 2))
  const slope = (x: number) => (lift(x + 1) - lift(x - 1)) / 2

  const measure = () => {
    W = ride.clientWidth
    H = Math.min(90, window.innerHeight * (W < 820 ? 0.06 : 0.09))
    sigma = W * (W < 820 ? 0.5 : 0.3)
    base = track.offsetTop + track.offsetHeight + 14
    geo = cards.map((c) => ({ left: c.offsetLeft, w: c.offsetWidth }))
    svg.setAttribute('viewBox', `0 0 ${W} ${ride.clientHeight}`)
    grad.setAttribute('x1', String(W * 0.15)); grad.setAttribute('x2', String(W * 0.85))
    let d = ''
    for (let x = -20; x <= W + 20; x += 10) d += `${d ? 'L' : 'M'}${x},${(base - lift(x)).toFixed(1)}`
    let d2 = ''
    for (let x = -20; x <= W + 20; x += 10) d2 += `${d2 ? 'L' : 'M'}${x},${(base + 9 - lift(x)).toFixed(1)}`
    let dt = ''
    for (let x = -20; x <= W + 20; x += 10) dt += `${dt ? 'L' : 'M'}${x},${(base + 4.5 - lift(x)).toFixed(1)}`
    steel.setAttribute('d', d); energy.setAttribute('d', d); glow.setAttribute('d', d); pulses.setAttribute('d', d)
    steel2.setAttribute('d', d2); ties.setAttribute('d', dt)
  }

  const update = (offset: number) => {
    ties.style.strokeDashoffset = String(offset)
    pulses.style.strokeDashoffset = String(offset * 1.6)
    cards.forEach((c, i) => {
      const { left, w } = geo[i] ?? { left: c.offsetLeft, w: c.offsetWidth }
      const cx = left + w / 2 - offset
      const ty = lift(cx)
      const ang = Math.atan(-slope(cx)) * 180 / Math.PI * 0.5
      const near = Math.exp(-(((cx - W / 2) / (W * 0.35)) ** 2))
      c.style.translate = `0 ${(-ty).toFixed(1)}px`
      c.style.rotate = `${ang.toFixed(2)}deg`
      c.style.opacity = (0.45 + 0.55 * near).toFixed(3)
      c.classList.toggle('riding', near > 0.85)
      for (let k = 0; k < 2; k++) {
        const wx = cx + (k ? 1 : -1) * w * 0.3
        const dot = wheelDots[i * 2 + k]
        dot.setAttribute('cx', wx.toFixed(1)); dot.setAttribute('cy', (base - lift(wx)).toFixed(1))
      }
    })
  }

  const clear = () => cards.forEach((c) => { c.style.translate = ''; c.style.rotate = ''; c.style.opacity = ''; c.classList.remove('riding') })
  return { measure, update, clear }
}

// career
export function startCommitRail(list: HTMLElement, reduce: boolean) {
  const items = [...list.querySelectorAll<HTMLElement>('li')]
  const svg = el('svg', { class: 'c-rail', 'aria-hidden': 'true' })
  const dim = el('path', { class: 'c-dim' })
  const glow = el('path', { class: 'c-glow' })
  const lit = el('path', { class: 'c-lit' })
  const spark = el('circle', { class: 'c-spark', r: '6' })
  const branchG = el('g', { class: 'c-branches' })
  svg.append(dim, glow, branchG, lit, spark)
  list.prepend(svg)
  type Branch = { path: SVGPathElement; dot: SVGCircleElement; i: number; len: number }
  let branches: Branch[] = []
  list.classList.add('railed')

  let len = 0
  let marks: number[] = []
  const pts: { x: number; y: number }[] = []

  const measure = () => {
    pts.length = 0
    items.forEach((li, i) => {
      const x = i % 2 ? 54 : 14
      li.style.setProperty('--dot-x', `${x - 8}px`)
      pts.push({ x, y: li.offsetTop + 15 })
    })
    const last = items[items.length - 1]
    const h = last.offsetTop + last.offsetHeight
    svg.setAttribute('viewBox', `0 0 70 ${h}`)
    svg.style.height = `${h}px`
    let d = `M${pts[0].x},${pts[0].y}`
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], m = (b.y - a.y) / 2
      d += ` C${a.x},${a.y + m} ${b.x},${b.y - m} ${b.x},${b.y}`
    }
    ;[dim, glow, lit].forEach((p) => p.setAttribute('d', d))
    len = lit.getTotalLength()
    lit.style.strokeDasharray = glow.style.strokeDasharray = `${len} ${len}`
    // where along the line each commit sits
    marks = pts.map((p) => {
      let lo = 0, hi = len
      for (let k = 0; k < 24; k++) { const mid = (lo + hi) / 2; if (lit.getPointAtLength(mid).y < p.y) lo = mid; else hi = mid }
      return lo
    })
    branchG.replaceChildren(); branches = []
    items.forEach((li, i) => {
      if (i === 0 || !/^(Certified|Client work|Role|Award)$/.test(li.querySelector('p b')?.textContent ?? '')) return
      const a = pts[i - 1], b = pts[i], m = (b.y - a.y)
      const dx = a.x < 34 ? 46 : -46
      const path = el('path', { class: 'c-branch', d: `M${a.x},${a.y + 6} C${a.x + dx},${a.y + m * 0.25} ${b.x + dx},${b.y - m * 0.45} ${b.x},${b.y}` })
      const dot = el('circle', { class: 'c-bdot', r: '3.5' })
      branchG.append(path, dot)
      const bl = path.getTotalLength()
      path.style.strokeDasharray = `${bl} ${bl}`; path.style.strokeDashoffset = String(bl)
      const mid = path.getPointAtLength(bl * 0.5)
      dot.setAttribute('cx', String(mid.x)); dot.setAttribute('cy', String(mid.y))
      branches.push({ path, dot, i, len: bl })
    })
  }

  const update = (p: number) => {
    const at = reduce ? len : Math.max(0, Math.min(1, p)) * len
    lit.style.strokeDashoffset = glow.style.strokeDashoffset = String(len - at)
    const pt = lit.getPointAtLength(at)
    spark.setAttribute('cx', String(pt.x)); spark.setAttribute('cy', String(pt.y))
    spark.style.opacity = at > 1 && at < len - 1 ? '1' : '0'
    branches.forEach((br) => {
      const from = marks[br.i - 1], to = marks[br.i]
      const f = Math.max(0, Math.min(1, (at - from) / Math.max(1, to - from)))
      br.path.style.strokeDashoffset = String(br.len * (1 - f))
      br.dot.style.opacity = f > 0.5 ? '1' : '0'
    })
    let cur = -1
    items.forEach((li, i) => { const on = at >= marks[i] - 2; li.classList.toggle('passed', on); if (on) cur = i })
    items.forEach((li, i) => li.classList.toggle('current', i === cur))
  }
  return { measure, update }
}
