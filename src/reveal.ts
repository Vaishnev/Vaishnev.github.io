
const FRAMES = ['./sketch-0.webp', './sketch-1.webp', './sketch-2.webp']
const REST = 0.14

const load = (src: string) => new Promise<HTMLImageElement>((res, rej) => {
  const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src
})

export function startSketch(box: HTMLElement, _area: HTMLElement, reduce: boolean) {
  const photo = box.querySelector<HTMLImageElement>('.me-img')!
  const canvas = box.querySelector<HTMLCanvasElement>('.me-sketch')!
  const g = canvas.getContext('2d')!
  const grow = document.createElement('canvas'), gg = grow.getContext('2d')!
  let W = 0, H = 0, dpr = 1, frames: HTMLImageElement[] = []
  let start = 0, visible = true

  // the deploy handle
  const bar = document.createElement('div')
  bar.className = 'deploy'
  bar.tabIndex = 0
  bar.setAttribute('role', 'slider')
  bar.setAttribute('aria-label', 'Drag to reveal the colour photo')
  bar.setAttribute('aria-valuemin', '0'); bar.setAttribute('aria-valuemax', '100')
  bar.innerHTML = '<span class="deploy-grip" aria-hidden="true"><svg viewBox="0 0 24 24" width="18" height="18"><path d="M9 6 3 12l6 6M15 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span class="deploy-label" aria-hidden="true">drag to deploy</span>'
  box.append(bar)
  const label = bar.querySelector<HTMLElement>('.deploy-label')!

  const s = { pos: REST, target: REST, dragging: false, touched: false, last: REST }

  const NW = 64, NH = 70
  grow.width = NW; grow.height = NH
  const noise = new Float32Array(NW * NH)
  for (let i = 0; i < noise.length; i++) noise[i] = Math.random()
  for (let pass = 0; pass < 3; pass++) for (let y = 1; y < NH - 1; y++) for (let x = 1; x < NW - 1; x++) {
    const k = y * NW + x
    noise[k] = (noise[k] * 2 + noise[k - 1] + noise[k + 1] + noise[k - NW] + noise[k + NW]) / 6
  }
  const growData = gg.createImageData(NW, NH)

  const size = () => {
    const r = box.getBoundingClientRect()
    dpr = Math.min(window.devicePixelRatio || 1, 2)
    W = Math.round(r.width * dpr); H = Math.round(r.height * dpr)
    canvas.width = W; canvas.height = H
  }

  const setLabel = () => {
    const pct = Math.round(Math.max(0, Math.min(1, (s.pos - REST) / (0.97 - REST))) * 100)
    bar.setAttribute('aria-valuenow', String(pct))
    let text = 'drag to deploy'
    if (pct >= 100) text = 'Deployed ✓'
    else if (pct > 2) text = s.pos < s.last - 0.0005 ? `rolling back… ${pct}%` : `deploying… ${pct}%`
    if (label.textContent !== text) label.textContent = text
    bar.classList.toggle('done', pct >= 100)
    bar.classList.toggle('idle', pct <= 2)
    bar.classList.toggle('right', s.pos > 0.7)
  }

  let lastKey = ''
  const draw = (now: number) => {
    const fi = Math.floor(now / 220) % frames.length
    const growing = !reduce && now - start < 2000
    const key = `${fi}|${s.pos.toFixed(4)}|${W}x${H}`
    if (!growing && key === lastKey) return
    lastKey = key
    const f = frames[fi]
    g.globalCompositeOperation = 'source-over'
    g.clearRect(0, 0, W, H)
    g.drawImage(f, 0, 0, W, H)
    const t = reduce ? 1 : Math.min(1, (now - start) / 2000)
    if (t < 1) {
      for (let i = 0; i < noise.length; i++) growData.data[i * 4 + 3] = Math.max(0, Math.min(1, (t * 1.35 - noise[i]) * 7)) * 255
      gg.putImageData(growData, 0, 0)
      g.globalCompositeOperation = 'destination-in'
      g.drawImage(grow, 0, 0, W, H)
      g.globalCompositeOperation = 'source-over'
    }
    // left of the line: the real photo
    const x = s.pos * W
    if (x > 1) {
      g.save()
      g.beginPath(); g.rect(0, 0, x, H); g.clip()
      g.clearRect(0, 0, x, H)
      g.drawImage(photo, 0, 0, W, H)
      g.restore()
    }
  }

  const auto = (now: number) => {
    const t = (now - start - 2300) / 1000
    if (t < 0 || t > 3.6) return
    const k = t < 1.5 ? t / 1.5 : t < 2.1 ? 1 : 1 - (t - 2.1) / 1.5
    const e = k * k * (3 - 2 * k)
    s.target = REST + (0.97 - REST) * e
  }

  const loop = (now: number) => {
    if (visible && frames.length) {
      if (!s.touched && !reduce) auto(now)
      s.last = s.pos
      s.pos += (s.target - s.pos) * (s.dragging || reduce ? 0.5 : 0.14)
      bar.style.left = `${(s.pos * 100).toFixed(3)}%`
      setLabel()
      draw(now)
    }
    requestAnimationFrame(loop)
  }

  const at = (clientX: number) => {
    const r = box.getBoundingClientRect()
    return Math.max(REST, Math.min(1, (clientX - r.left) / r.width))
  }
  const begin = (e: PointerEvent) => {
    s.touched = true; s.dragging = true
    box.closest('.hero-stage')?.classList.add('inspected')
    bar.setPointerCapture(e.pointerId)
    s.target = at(e.clientX)
  }
  bar.addEventListener('pointerdown', begin)
  bar.addEventListener('pointermove', (e) => { if (s.dragging) s.target = at(e.clientX) })
  const end = () => {
    if (!s.dragging) return
    s.dragging = false
    if (s.target > 0.9) s.target = 1
  }
  bar.addEventListener('pointerup', end)
  bar.addEventListener('pointercancel', end)
  canvas.addEventListener('click', (e) => { s.touched = true; s.target = at(e.clientX); box.closest('.hero-stage')?.classList.add('inspected') })
  bar.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 0.05 : e.key === 'ArrowLeft' ? -0.05 : 0
    if (e.key === 'End') s.target = 1
    else if (e.key === 'Home') s.target = REST
    else if (!step) return
    else s.target = Math.max(REST, Math.min(1, s.target + step))
    s.touched = true; e.preventDefault()
  })

  new IntersectionObserver(([e]) => { visible = e.isIntersecting }).observe(box)

  Promise.all([photo.decode().catch(() => {}), ...FRAMES.map(load)]).then(([, ...imgs]) => {
    frames = imgs as HTMLImageElement[]
    size()
    window.addEventListener('resize', size)
    start = performance.now()
    canvas.classList.add('on')
    requestAnimationFrame(loop)
  }).catch(() => { bar.remove() /* the plain photo stays if the sketch can't load */ })
}
