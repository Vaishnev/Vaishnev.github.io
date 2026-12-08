import { animate, inView, scroll, stagger } from 'motion'
import Lenis from 'lenis'
import '@fontsource/inter-tight/latin-600'
import '@fontsource/inter/latin-400'
import '@fontsource/inter/latin-600'
import '@fontsource/jetbrains-mono/latin-400'
import '@fontsource/caveat/latin-500'
import { startScene } from './scene'
import { startSketch } from './reveal'
import { startReelRail, startCommitRail } from './rails'
import { startShine, startThread, startCaseStudy } from './extras'
import { listenDevice, startTilt, startDecode, startDepth, startOrbit } from './fx'

const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
document.documentElement.classList.add('js')

const FORM_KEY = 'f28655ab-9543-4638-a95d-6c537491119b'

// smooth scroll
let lenis: Lenis | null = null
if (!reduce) {
  lenis = new Lenis({ lerp: 0.15 })
  const raf = (t: number) => { lenis!.raf(t); requestAnimationFrame(raf) }
  requestAnimationFrame(raf)
}

// particle scene
const hero = document.querySelector<HTMLElement>('.hero')!
requestAnimationFrame(() => document.body.classList.add('ready'))

document.fonts.load('600 100px "Inter Tight"').catch(() => {}).finally(() => {
  const scene = startScene(document.querySelector<HTMLCanvasElement>('.scene')!, reduce)
  if (!scene) return
  const chapters = [...document.querySelectorAll<HTMLElement>('[data-chapter]')]
  const centre = (el: HTMLElement) => { const r = el.getBoundingClientRect(); return r.top + window.scrollY + Math.min(r.height, window.innerHeight * 1.6) / 2 }
  let cs = chapters.map(centre)
  const remeasureChapters = () => { cs = chapters.map(centre) }
  new ResizeObserver(remeasureChapters).observe(document.body)
  window.addEventListener('load', remeasureChapters)
  const update = () => {
    const y = window.scrollY + window.innerHeight / 2
    let c = 0
    if (y >= cs[cs.length - 1]) c = cs.length - 1
    else for (let i = 0; i < cs.length - 1; i++) if (y >= cs[i] && y < cs[i + 1]) {
      const f = (y - cs[i]) / (cs[i + 1] - cs[i])
      c = i + Math.min(1, Math.max(0, (f - 0.2) / 0.6))
    }
    scene.setChapter(Math.max(1, Math.min(2, c)))
    scene.setDim(c < 0.55 ? 0 : c < 2.6 ? 0.75 : 0)
    scene.setGalaxy(c < 0.25 ? 1 : c < 0.55 ? 0.7 : c < 2.6 ? 0.55 : 0.8)
  }
  window.addEventListener('scroll', update, { passive: true })
  window.addEventListener('resize', update)
  update()
})
const heroName = document.querySelector<HTMLElement>('.hero-name')!
const heroMe = document.querySelector<HTMLElement>('.me')!
if (!reduce) scroll((p: number) => {
  const k = window.innerWidth > 960 ? 1 : 0
  heroName.style.setProperty('--py', `${p * 140 * k}px`)
  heroMe.style.setProperty('--py', `${p * 60 * k}px`)
}, { target: hero, offset: ['start start', 'end start'] })

// hero portrait
startSketch(document.querySelector<HTMLElement>('.me')!, document.querySelector<HTMLElement>('.hero-stage')!, reduce)

// work
const reel = document.querySelector<HTMLElement>('.reel')!
const track = reel.querySelector<HTMLElement>('.reel-track')!
const rail = startReelRail(reel.querySelector<HTMLElement>('.reel-ride')!, track)
let reelP = 0
const reelTravel = () => {
  const cards = track.querySelectorAll<HTMLElement>('.card'), last = cards[cards.length - 1]
  const pad = parseFloat(getComputedStyle(track).paddingRight) || 0
  return Math.max(0, last.offsetLeft + last.offsetWidth + pad - window.innerWidth)
}
let travel = 0, target = 0, current = 0, rafId = 0
const apply = (offset: number) => {
  track.style.transform = `translate3d(${(-offset).toFixed(2)}px, 0, 0)`
  rail.update(offset)
}
const glide = () => {
  current += (target - current) * 0.2
  if (Math.abs(target - current) < 0.3) current = target
  apply(current)
  rafId = current === target ? 0 : requestAnimationFrame(glide)
}
const rideReel = () => {
  if (reel.classList.contains('static-reel')) return
  target = reelP * travel
  if (!rafId) rafId = requestAnimationFrame(glide)
}
const coarse = window.matchMedia('(pointer: coarse)').matches
const snaps: HTMLElement[] = []
const placeSnaps = () => {
  snaps.forEach((s) => s.remove()); snaps.length = 0
  if (!coarse || reduce || travel <= 0) return
  const cards = [...track.querySelectorAll<HTMLElement>('.card')]
  const firstCentre = cards[0].offsetLeft + cards[0].offsetWidth / 2
  const run = reel.offsetHeight - window.innerHeight
  cards.forEach((c) => {
    const p = Math.min(1, Math.max(0, (c.offsetLeft + c.offsetWidth / 2 - firstCentre) / travel))
    const s = document.createElement('div')
    s.className = 'reel-snap'; s.setAttribute('aria-hidden', 'true')
    s.style.top = `${(p * run).toFixed(0)}px`
    reel.append(s); snaps.push(s)
  })
}
let lastW = 0
const pinReel = () => {
  const pin = !reduce
  reel.classList.toggle('static-reel', !pin)
  if (!pin) { reel.style.height = ''; track.style.transform = ''; rail.clear(); return }
  travel = reelTravel()
  reel.style.height = `${Math.round(document.documentElement.clientHeight + travel * 0.75)}px`
  rail.measure()
  placeSnaps()
  target = current = reelP * travel; apply(current)
}
pinReel(); lastW = window.innerWidth
window.addEventListener('resize', () => {
  if (coarse && window.innerWidth === lastW) return
  lastW = window.innerWidth
  pinReel()
})
document.fonts?.ready.then(pinReel)
scroll((p: number) => { reelP = p; rideReel() }, { target: reel, offset: ['start start', 'end end'] })

// career
const commitList = document.querySelector<HTMLElement>('.commits')!
const cRail = startCommitRail(commitList, reduce)
let commitP = 0
const railCommits = () => { cRail.measure(); cRail.update(commitP) }
railCommits()
window.addEventListener('resize', railCommits)
document.fonts?.ready.then(railCommits)
const shotSets = [...document.querySelectorAll<HTMLElement>('.c-set')]
const showShots = () => {
  const reached = [...commitList.querySelectorAll<HTMLElement>('li[data-shots].passed')].pop()?.dataset.shots
  shotSets.forEach((set) => set.classList.toggle('on', set.dataset.set === reached))
}
scroll((p: number) => { commitP = p; cRail.update(p); showShots() }, { target: commitList, offset: ['start 72%', 'end 55%'] })
showShots()

// hackathon photos
const photos = document.querySelector<HTMLElement>('.hack-photos')
const box = document.createElement('dialog')
box.className = 'lightbox'
box.setAttribute('data-lenis-prevent', '')
box.innerHTML = '<img alt="">'
document.body.append(box)
const big = box.querySelector('img')!
const openFull = (src: string, alt: string) => { big.src = src; big.alt = alt; box.showModal() }
if (photos) {
  if (reduce) photos.classList.add('fanned', 'settled')
  else inView(photos, () => {
    photos.classList.add('fanned')
    window.setTimeout(() => photos.classList.add('settled'), 1500)
  }, { amount: 0.35 })
  photos.querySelectorAll<HTMLElement>('.polaroid').forEach((p) => {
    const flip = () => { const on = !p.classList.contains('flipped'); p.classList.toggle('flipped', on); p.setAttribute('aria-pressed', String(on)) }
    p.addEventListener('click', (e) => { if (!(e.target as HTMLElement).closest('.open-full')) flip() })
    p.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !(e.target as HTMLElement).closest('.open-full')) { e.preventDefault(); flip() } })
  })
}
document.querySelectorAll<HTMLButtonElement>('[data-full]').forEach((p) => p.addEventListener('click', (e) => {
  e.stopPropagation()
  openFull(p.dataset.full!, p.dataset.alt ?? p.querySelector('img')?.alt ?? '')
}))
box.addEventListener('click', () => box.close())

// in-page links
{
  const docTop = (el: Element) => el.getBoundingClientRect().top + window.scrollY
  const targetFor = (id: string) => {
    const sec = document.getElementById(id)
    if (!sec || id === 'top') return 0
    if (sec.classList.contains('reel')) return docTop(sec)
    const navEl = document.querySelector('.nav')
    const under = (navEl ? navEl.getBoundingClientRect().bottom : 72) + 16
    const kids = [...sec.children].filter((k) => (k as HTMLElement).offsetHeight > 0)
    const rects = (kids.length ? kids : [sec]).map((k) => k.getBoundingClientRect())
    const top = Math.min(...rects.map((r) => r.top)) + window.scrollY
    const h = Math.max(...rects.map((r) => r.bottom)) + window.scrollY - top
    const room = window.innerHeight - under
    const y = h < room ? top - under - (room - h) / 2 : top - under
    return Math.max(0, Math.min(y, document.documentElement.scrollHeight - window.innerHeight))
  }
  document.querySelectorAll<HTMLAnchorElement>('a[href^="#"]:not(.skip)').forEach((a) => a.addEventListener('click', (e) => {
    const id = a.getAttribute('href')!.slice(1)
    if (!id || !document.getElementById(id)) return
    e.preventDefault()
    const y = targetFor(id)
    if (lenis) lenis.scrollTo(y, { duration: 1.3, easing: (t: number) => 1 - Math.pow(1 - t, 4) })
    else window.scrollTo({ top: y, behavior: reduce ? 'auto' : 'smooth' })
    history.replaceState(null, '', `#${id}`)
  }))
}

// nav
{
  const links = [...document.querySelectorAll<HTMLAnchorElement>('.nav-links a[data-sections]')]
  const map = links.flatMap((a) => a.dataset.sections!.split(' ').map((id) => ({ a, el: document.getElementById(id) })).filter((x) => x.el))
  let pending = false, current: HTMLAnchorElement | null = null
  const check = () => {
    pending = false
    const line = window.innerHeight * 0.4
    const hit = map.find(({ el }) => { const r = el!.getBoundingClientRect(); return r.top <= line && r.bottom > line })
    const next = hit?.a ?? null
    if (next === current) return
    current = next
    links.forEach((a) => { a.classList.toggle('on', a === next); if (a === next) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current') })
  }
  window.addEventListener('scroll', () => { if (!pending) { pending = true; requestAnimationFrame(check) } }, { passive: true })
  check()
}

// contact
document.querySelectorAll<HTMLButtonElement>('.copy').forEach((b) => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy!) } catch { const r = document.createRange(); r.selectNodeContents(b.previousElementSibling!); getSelection()?.removeAllRanges(); getSelection()?.addRange(r); document.execCommand('copy') }
  b.textContent = 'Copied ✓'; b.classList.add('done')
  window.setTimeout(() => { b.textContent = 'Copy'; b.classList.remove('done') }, 1800)
}))

// phone menu
const nav = document.querySelector<HTMLElement>('.nav')!
const navToggle = nav.querySelector<HTMLButtonElement>('.nav-toggle')!
const setMenu = (open: boolean) => { nav.classList.toggle('open', open); navToggle.setAttribute('aria-expanded', String(open)); navToggle.textContent = open ? 'Close' : 'Menu' }
navToggle.addEventListener('click', () => setMenu(!nav.classList.contains('open')))
nav.querySelectorAll('.nav-links a').forEach((a) => a.addEventListener('click', () => setMenu(false)))
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setMenu(false) })
document.addEventListener('click', (e) => { if (!nav.contains(e.target as Node)) setMenu(false) })

// movement
listenDevice()
startTilt([...document.querySelectorAll<HTMLElement>('.reel .card, .polaroid, .about .console, .cert')], reduce)
startDecode([...document.querySelectorAll<HTMLElement>('.section-title')], reduce)
startDepth(document.querySelector<HTMLElement>('.hero-stage')!, heroName, heroMe, reduce)
const orbit = document.querySelector<HTMLElement>('.orbit')
if (orbit) startOrbit(orbit, reduce)

// certificate
const cert = document.querySelector<HTMLElement>('.cert')
if (cert && !reduce) scroll((p: number) => {
  const e = 1 - Math.pow(1 - p, 3)
  cert.style.setProperty('--unfold', `${(58 * (1 - e)).toFixed(2)}deg`)
}, { target: cert, offset: ['start end', 'center 62%'] })

// in their words
document.querySelectorAll<HTMLElement>('.rv-row').forEach((row) => {
  row.addEventListener('pointerdown', (e) => { if (e.pointerType !== 'mouse') row.classList.add('held') })
  const release = () => row.classList.remove('held')
  row.addEventListener('pointerup', release); row.addEventListener('pointercancel', release); row.addEventListener('pointerleave', release)
})

// finishing touches
startShine(document.querySelector<HTMLElement>('.hero-name')!, document.querySelector<HTMLElement>('.hero-stage')!, reduce)
startCaseStudy([...track.querySelectorAll<HTMLElement>('.card')], { stop: () => lenis?.stop(), start: () => lenis?.start() }, reduce)
const thread = startThread({
  reel,
  stops: ['#projects .section-title', '#recognition .section-title', '#reviews .section-title', '#career .section-title'].map((s) => document.querySelector<HTMLElement>(s)!).filter(Boolean),
  commits: commitList,
  submit: document.querySelector<HTMLElement>('.form .btn')!,
})
let threadQueued = 0
const remeasure = () => { cancelAnimationFrame(threadQueued); threadQueued = requestAnimationFrame(() => thread.measure()) }
remeasure()
document.fonts?.ready.then(remeasure)
window.addEventListener('load', remeasure)
new ResizeObserver(remeasure).observe(document.body)
scroll(() => thread.update())

// console
const endpoints: Record<string, unknown> = {
  me: { name: 'Vaishnev AP', role: 'Software Development Engineer I', company: 'RootQuotient Technologies', based: 'Chennai, India', experience: '2 years, 8 client projects', industries: ['Legal-tech', 'Fintech', 'Crypto', 'Energy', 'Manufacturing', 'Beauty & wellness'], focus: ['Backend', 'Full-stack', 'Data', 'AI features'] },
  stack: { backend: ['Node.js', 'NestJS', 'Ruby on Rails', 'Express'], frontend: ['React', 'TypeScript', 'Next.js'], data: ['PostgreSQL', 'Snowflake', 'Redis', 'MongoDB'], cloud: ['AWS', 'Docker', 'GitLab CI'], ai: ['Snowflake Cortex', 'RAG', 'pgvector', 'MCP'] },
}
const out = document.querySelector<HTMLElement>('.about .console-out')!
const tabs = document.querySelectorAll<HTMLButtonElement>('.console-tabs button')
const views = document.querySelectorAll<HTMLButtonElement>('.console-view button')
const footNote = document.querySelector<HTMLElement>('.console .foot-note')!
let view: 'simple' | 'json' = 'simple'
let ep = 'me'
const LABELS: Record<string, string> = { company: 'Company', based: 'Location', experience: 'Experience', industries: 'Industries', focus: 'Focus', backend: 'Backend', frontend: 'Frontend', data: 'Data', cloud: 'Cloud & DevOps', ai: 'AI' }
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
let streamId = 0
function stream(text: string) {
  const id = ++streamId
  out.classList.remove('simple')
  if (reduce) { out.innerHTML = `<pre>${esc(text)}</pre>`; return }
  let i = 0
  const caret = '<span class="caret" aria-hidden="true"></span>'
  const tick = () => {
    if (id !== streamId) return
    i = Math.min(text.length, i + 3 + Math.floor(Math.random() * 4))
    out.innerHTML = `<pre>${esc(text.slice(0, i))}${i < text.length ? caret : ''}</pre>`
    if (i < text.length) setTimeout(tick, 16)
  }
  tick()
}
function simple(data: Record<string, unknown>) {
  ++streamId
  out.classList.add('simple')
  const head = data.name
    ? `<div class="sv-head"><span class="sv-avatar" aria-hidden="true">VA</span><div><p class="sv-name">${esc(String(data.name))}</p><p class="sv-role">${esc(String(data.role))}</p></div></div>`
    : ''
  const rows = Object.entries(data).filter(([k]) => k !== 'name' && k !== 'role')
  out.innerHTML = `${head}<dl>${rows.map(([k, v], i) =>
    `<div style="--i:${i}"><dt>${LABELS[k] ?? k}</dt><dd>${Array.isArray(v)
      ? `<ul class="chips">${v.map((x) => `<li>${esc(String(x))}</li>`).join('')}</ul>`
      : esc(String(v))}</dd></div>`).join('')}</dl>`
}
const render = () => {
  const data = endpoints[ep] as Record<string, unknown>
  tabs.forEach((t) => { t.textContent = view === 'json' ? t.dataset.json! : t.dataset.simple! })
  views.forEach((v) => v.setAttribute('aria-pressed', String(v.dataset.view === view)))
  footNote.textContent = view === 'json' ? 'application/json' : 'Developer? Switch to JSON.'
  if (view === 'json') stream(JSON.stringify(data, null, 2)); else simple(data)
}
tabs.forEach((tab, idx) => {
  tab.addEventListener('click', () => {
    tabs.forEach((t) => t.setAttribute('aria-selected', String(t === tab)))
    ep = tab.dataset.ep!; render()
  })
  tab.addEventListener('keydown', (e) => {
    const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0
    if (!step) return
    const next = tabs[(idx + step + tabs.length) % tabs.length]
    next.focus(); next.click()
  })
})
views.forEach((v) => v.addEventListener('click', () => { view = v.dataset.view as 'simple' | 'json'; render() }))
render()

// about
const about = document.querySelector<HTMLElement>('.about-text')!
if (!reduce) {
  const words = about.textContent!.trim().split(/\s+/)
  about.setAttribute('aria-label', about.textContent!.trim())
  about.innerHTML = words.map((w) => `<span class="w" aria-hidden="true">${w}</span>`).join(' ')
  const spans = about.querySelectorAll<HTMLElement>('.w')
  scroll((p: number) => {
    const lit = p * spans.length * 1.15
    spans.forEach((s, i) => { s.style.opacity = String(i < lit ? 1 : 0.22) })
  }, { target: about, offset: ['start 85%', 'end 45%'] })
}

// process
const steps = document.querySelectorAll<HTMLElement>('.steps li')
steps.forEach((li) => {
  inView(li, () => { steps.forEach((s) => s.classList.toggle('on', s === li)) }, { margin: '-45% 0px -45% 0px' })
})
steps[0]?.classList.add('on')

// scroll reveal
const revealables = document.querySelectorAll<HTMLElement>('.feature .section-title, .process .section-title, .career .section-title, .contact .section-title, .recognition .section-title, .recog .paper, .commits li')
revealables.forEach((el) => el.classList.add('reveal'))
inView(revealables, (el) => { el.classList.add('in') }, { margin: '0px 0px -10% 0px' })

// footer name
const name = document.querySelector<HTMLElement>('.foot-name')!
const apPart = name.querySelector('.ap')?.textContent ?? ''
const mainPart = name.textContent!.slice(0, name.textContent!.length - apPart.length)
name.innerHTML = [...mainPart].map((c) => `<span class="ch">${c}</span>`).join('') + [...apPart].map((c) => `<span class="ch ap">${c}</span>`).join('')
const chars = [...name.querySelectorAll<HTMLElement>('.ch')]
if (!reduce) {
  inView(name, () => {
    animate(chars, { y: ['60%', '0%'], opacity: [0, 1] }, { duration: 0.8, delay: stagger(0.05), ease: [0.16, 1, 0.3, 1] })
  })
}
const fillName = (p: number) => {
  const t = reduce ? chars.length : p * (chars.length + 1.5)
  chars.forEach((c, i) => {
    const f = Math.max(0, Math.min(1, t - i * 0.85))
    c.style.setProperty('--f', f.toFixed(3))
    c.classList.toggle('full', f >= 1)
  })
}
scroll(fillName, { target: name, offset: ['start end', 'end end'] })
fillName(0)

// contact
const form = document.querySelector<HTMLFormElement>('.form')!
const bodyOut = document.querySelector<HTMLElement>('#body-out')!
const status = document.querySelector<HTMLElement>('.form-status')!
const read = () => ({
  name: (form.elements.namedItem('name') as HTMLInputElement).value,
  email: (form.elements.namedItem('email') as HTMLInputElement).value,
  message: (form.elements.namedItem('message') as HTMLTextAreaElement).value,
})
form.addEventListener('input', () => { bodyOut.textContent = JSON.stringify(read(), null, 2) })
const consoleBox = document.querySelector<HTMLElement>('.console.body')!
const consoleHead = consoleBox.querySelector<HTMLElement>('.console-head')!
const esc2 = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')
async function sendFx() {
  if (reduce) return
  const r = bodyOut.getBoundingClientRect()
  const packet = document.createElement('div')
  packet.className = 'packet'
  packet.style.left = `${r.left + r.width / 2}px`; packet.style.top = `${r.top + r.height / 2}px`
  document.body.append(packet)
  await animate(bodyOut, { scaleY: [1, 0.05], opacity: [1, 0] }, { duration: 0.35, ease: [0.7, 0, 0.84, 0] }).finished
  await animate(packet, { scale: [0, 1.4, 1], opacity: [0, 1, 1] }, { duration: 0.3 }).finished
  await animate(packet, { y: [0, -(r.top + r.height / 2 + 80)], x: [0, 60], scale: [1, 0.6], opacity: [1, 0.2] }, { duration: 0.75, ease: [0.5, 0, 0.75, 0] }).finished
  packet.remove()
}
function reply(code: string, text: string, ok = true) {
  consoleBox.classList.toggle('replied', ok)
  consoleHead.textContent = `HTTP/1.1 ${code}`
  bodyOut.innerHTML = `<span class="reply-code">${code}</span>\n{\n  "message": "${esc2(text)}"\n}`
  if (!reduce) animate(bodyOut, { scaleY: [0.05, 1], opacity: [0, 1] }, { duration: 0.45, ease: [0.16, 1, 0.3, 1] })
  else { bodyOut.style.opacity = '1'; bodyOut.style.transform = '' }
}
form.addEventListener('submit', async (e) => {
  e.preventDefault()
  const data = read()
  const first = data.name.trim().split(/\s+/)[0] || 'there'
  status.classList.remove('err')
  const btn = form.querySelector<HTMLButtonElement>('button')!
  btn.disabled = true
  if (!FORM_KEY) {
    await sendFx()
    reply('202 Accepted', `Thanks, ${first}! Your email app has the message ready. Hit send there.`)
    const subject = encodeURIComponent(`Hello from ${data.name}`)
    const body = encodeURIComponent(`${data.message}\n\n${data.name}, ${data.email}`)
    window.location.href = `mailto:vaishnevprabu@gmail.com?subject=${subject}&body=${body}`
    status.textContent = ''
    btn.disabled = false
    return
  }
  status.textContent = 'Sending…'
  try {
    const [res] = await Promise.all([
      fetch('https://api.web3forms.com/submit', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({
          access_key: FORM_KEY,
          subject: `Portfolio: message from ${data.name}`,
          from_name: 'vaishnev.github.io',
          name: data.name, email: data.email, message: data.message,
          botcheck: (form.elements.namedItem('botcheck') as HTMLInputElement | null)?.checked ?? false,
        }),
      }),
      sendFx(),
    ])
    const out = await res.json().catch(() => ({}))
    if (!res.ok || !out.success) throw new Error(String(res.status))
    reply('201 Created', `Thanks, ${first}! I'll reply within a day.`)
    status.textContent = ''
    form.reset()
  } catch {
    reply('503 Unavailable', 'That did not send. Email me at vaishnevprabu@gmail.com instead.', false)
    status.classList.add('err')
    status.textContent = 'That did not send. Email me at vaishnevprabu@gmail.com instead.'
  } finally { btn.disabled = false }
})
form.addEventListener('focusin', () => {
  if (consoleHead.textContent?.startsWith('HTTP')) { consoleHead.textContent = 'POST /contact'; consoleBox.classList.remove('replied'); bodyOut.textContent = JSON.stringify(read(), null, 2) }
})
