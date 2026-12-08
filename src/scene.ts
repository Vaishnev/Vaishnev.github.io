import * as THREE from 'three'
import { makeGalaxy } from './galaxy'


const noise = /* glsl */ `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0);const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy));vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz);vec3 l=1.0-g;vec3 i1=min(g.xyz,l.zxy);vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx;vec3 x2=x0-i2+C.yyy;vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857;vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);vec4 x_=floor(j*ns.z);vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy;vec4 y=y_*ns.x+ns.yyyy;vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy);vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0;vec4 s1=floor(b1)*2.0+1.0;vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy;vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x);vec3 p1=vec3(a0.zw,h.y);vec3 p2=vec3(a1.xy,h.z);vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x;p1*=norm.y;p2*=norm.z;p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0);m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`

const vertex = /* glsl */ `
uniform float uTime, uIntro, uMix, uPixel, uSize, uSpin;
uniform vec3 uMouse, uFromAt, uToAt;
uniform float uFromTilt, uToTilt;
attribute vec3 aText;
attribute vec4 aFrom;
attribute vec4 aTo;
attribute vec4 aRand;
attribute vec3 aCol;
varying float vGlow;
varying float vMint;
varying float vPhoto;
varying vec3 vCol;
${noise}
vec3 rotY(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(c*p.x+s*p.z, p.y, -s*p.x+c*p.z); }
vec3 rotX(vec3 p, float a){ float c=cos(a), s=sin(a); return vec3(p.x, c*p.y-s*p.z, s*p.y+c*p.z); }
vec3 live(vec4 s, vec3 at, float tilt, out float n){
  vec3 p = s.xyz;
  n = snoise(normalize(p + 0.001) * 1.5 + vec3(0.0, uTime * 0.18, 0.0));
  if (s.w > 2.5) {
    float ph = aRand.x * 6.2831;
    p += vec3(sin(uTime * 0.6 + ph), cos(uTime * 0.5 + ph * 1.3), sin(uTime * 0.4 + ph * 0.7)) * 0.018;
    p = rotY(p, sin(uTime * 0.35) * 0.12 + clamp(uMouse.x, -3.0, 3.0) * 0.06);
    return p + at;
  }
  if (s.w > 0.5 && s.w < 1.5) p *= 1.0 + n * 0.18;
  if (s.w > 1.5) { p.y = mod(p.y + 4.0 + uTime * (0.35 + aRand.w * 0.55), 8.0) - 4.0; p.x += sin(p.y * 1.1 + uTime) * 0.18; }
  if (s.w < 1.5) p = rotY(p, uTime * uSpin);
  p = rotX(p, tilt);
  return p + at;
}
void main(){
  float n1, n2;
  vec3 a = live(aFrom, uFromAt, uFromTilt, n1);
  vec3 b = live(aTo, uToAt, uToTilt, n2);
  float k = smoothstep(0.0, 1.0, clamp(uMix * 1.25 - aRand.w * 0.25, 0.0, 1.0));
  vec3 shape = mix(a, b, k);
  vec3 scatter = aRand.xyz * vec3(14.0, 9.0, 10.0);
  vec3 intro = mix(scatter, aText, smoothstep(0.0, 0.45, uIntro));
  float gather = smoothstep(0.5, 1.0, uIntro);
  vec3 p = mix(intro, shape, gather);

  vec2 d = p.xy - uMouse.xy;
  float r = length(d);
  p.xy += (d / max(r, 0.001)) * 0.5 * exp(-r * r * 2.0);

  vPhoto = mix(step(2.5, aFrom.w), step(2.5, aTo.w), k) * gather;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = uSize * mix(0.5 + aRand.w * 0.9, 0.7, vPhoto) * uPixel / max(-mv.z, 0.1);
  vGlow = clamp(mix(n1, n2, k) * 0.5 + 0.5, 0.0, 1.0) * 0.7 + aRand.w * 0.3;
  vMint = smoothstep(-0.5, 2.5, p.y + p.x * 0.4);
  vCol = aCol;
}`

const fragment = /* glsl */ `
uniform float uDim;
varying float vGlow;
varying float vMint;
varying float vPhoto;
varying vec3 vCol;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  float a = mix(smoothstep(0.5, 0.0, length(c)), smoothstep(0.5, 0.3, length(c)), vPhoto);
  vec3 violet = vec3(0.62, 0.30, 1.0);
  vec3 mint = vec3(0.78, 0.82, 0.95);
  vec3 col = mix(violet, mint, vMint * 0.65);
  col = mix(col, vec3(1.0), vGlow * 0.55);
  vec3 photo = min(mix(vCol * 1.5, violet, 0.05) + vec3(0.02, 0.015, 0.05), vec3(1.0));
  col = mix(col, photo, vPhoto);
  gl_FragColor = vec4(col, a * uDim * mix(1.0, 0.7, vPhoto));
}`

const rnd = (a = 1) => (Math.random() * 2 - 1) * a
const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

function textPoints(word: string, N: number, width: number) {
  const c = document.createElement('canvas'), W = 1400, H = 300
  c.width = W; c.height = H
  const g = c.getContext('2d')!
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = '600 250px "Inter Tight", system-ui, sans-serif'
  g.fillText(word, W / 2, H / 2 + 10)
  const d = g.getImageData(0, 0, W, H).data
  const pts: number[] = []
  for (let y = 0; y < H; y += 3) for (let x = 0; x < W; x += 3) if (d[(y * W + x) * 4 + 3] > 128) pts.push(x, y)
  const out = new Float32Array(N * 3), s = width / W
  for (let i = 0; i < N; i++) {
    const k = Math.floor(Math.random() * (pts.length / 2)) * 2
    out.set([(pts[k] - W / 2) * s + rnd(0.01), -(pts[k + 1] - H / 2) * s + 0.9, rnd(0.12)], i * 3)
  }
  return out
}

type Shape = { pts: Float32Array; at: [number, number, number]; atNarrow: [number, number, number]; tilt: number; spin: number }

function shapes(N: number): Shape[] {
  const orb = new Float32Array(N * 4), galaxy = new Float32Array(N * 4), brain = new Float32Array(N * 4)
  const stream = new Float32Array(N * 4), branches = new Float32Array(N * 4), point = new Float32Array(N * 4)
  const commitsMain = [-2.6, -1.6, -0.6, 0.4, 1.4, 2.4], commitsSide = [-0.9, 0.0, 0.9]
  const golden = Math.PI * (3 - Math.sqrt(5))
  for (let i = 0; i < N; i++) {
    const oy = 1 - (i / (N - 1)) * 2, orr = Math.sqrt(1 - oy * oy), ot = golden * i
    orb.set([Math.cos(ot) * orr * 2.1, oy * 2.1, Math.sin(ot) * orr * 2.1, 1], i * 4)
    const arm = i % 3, rr = Math.pow(Math.random(), 0.6) * 4.6
    const ang = arm * (Math.PI * 2 / 3) + rr * 1.25 + gauss() * 0.22 / (0.4 + rr * 0.3)
    galaxy.set([Math.cos(ang) * rr, gauss() * 0.12 * (1.4 - rr / 4.6), Math.sin(ang) * rr, 0], i * 4)

    const side = i % 2 ? 1 : -1
    const u = Math.random() * Math.PI * 2, v = Math.acos(rnd(1))
    const fold = 1 + 0.08 * Math.sin(u * 7) * Math.sin(v * 9)
    const bx = Math.sin(v) * Math.cos(u) * 1.05 * fold, by = Math.cos(v) * 1.25 * fold, bz = Math.sin(v) * Math.sin(u) * 1.55 * fold
    brain.set([side * (Math.abs(bx) + 0.12), by * 0.9 + 0.1, bz, 1], i * 4)

    const sr = Math.pow(Math.random(), 1.8) * 0.55, sa = Math.random() * Math.PI * 2
    stream.set([Math.cos(sa) * sr, rnd(4), Math.sin(sa) * sr, 2], i * 4)

    const pick = Math.random()
    let px: number, py: number
    if (pick < 0.42) { px = 0; py = rnd(3) }
    else if (pick < 0.72) { py = -1.6 + Math.random() * 3.2; px = 1.1 * Math.sin(((py + 1.6) / 3.2) * Math.PI) }
    else if (pick < 0.88) { const c = commitsMain[i % commitsMain.length]; const a = Math.random() * 6.28, r2 = Math.sqrt(Math.random()) * 0.14; px = Math.cos(a) * r2; py = c + Math.sin(a) * r2 }
    else { const c = commitsSide[i % commitsSide.length]; const a = Math.random() * 6.28, r2 = Math.sqrt(Math.random()) * 0.14; px = 1.1 * Math.sin(((c + 1.6) / 3.2) * Math.PI) + Math.cos(a) * r2; py = c + Math.sin(a) * r2 }
    branches.set([px + gauss() * 0.02, py + gauss() * 0.02, gauss() * 0.06, 0], i * 4)

    const pr = Math.pow(Math.random(), 3) * 1.6
    const pu = Math.random() * Math.PI * 2, pv = Math.acos(rnd(1))
    point.set([Math.sin(pv) * Math.cos(pu) * pr, Math.cos(pv) * pr, Math.sin(pv) * Math.sin(pu) * pr, 1], i * 4)
  }
  return [
    { pts: orb, at: [0, 1.4, -2.5], atNarrow: [0, 1.8, -2.5], tilt: 0, spin: 0.12 },
    { pts: galaxy, at: [0, -0.4, -1], atNarrow: [0, -0.2, -1], tilt: 1.05, spin: 0.05 },
    { pts: brain, at: [2.6, 0, 0], atNarrow: [0, 1.2, -1], tilt: 0.2, spin: 0.16 },
    { pts: stream, at: [2.9, -0.3, 0], atNarrow: [1.6, 0, -2], tilt: 0, spin: 0 },
    { pts: branches, at: [2.6, -0.2, 0], atNarrow: [1.4, 0.3, -2], tilt: 0, spin: 0 },
    { pts: point, at: [2.4, 0, 0], atNarrow: [0, 1.3, -1], tilt: 0, spin: 0.3 },
  ]
}

export type Scene = { setChapter(c: number): void; setDim(v: number): void; setGalaxy(v: number): void; skipIntro(): void; introDone: Promise<void> }

export function startScene(canvas: HTMLCanvasElement, reduce: boolean): Scene | null {
  let renderer: THREE.WebGLRenderer
  try { renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' }) } catch { return null }
  const dpr = 0.75
  renderer.setPixelRatio(dpr)
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(50, 1, 0.05, 100)
  camera.position.set(0, 0, 7)

  const narrow = () => window.innerWidth < 900
  const N = window.innerWidth < 760 ? 5000 : 10000
  const list = shapes(N)
  const aRand = new Float32Array(N * 4)
  for (let i = 0; i < N; i++) aRand.set([rnd(), rnd(), rnd(), Math.random()], i * 4)

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  geo.setAttribute('aText', new THREE.BufferAttribute(textPoints('VAISHNEV', N, window.innerWidth < 760 ? 5 : 8.4), 3))
  const fromAttr = new THREE.BufferAttribute(new Float32Array(list[0].pts), 4)
  const toAttr = new THREE.BufferAttribute(new Float32Array(list[0].pts), 4)
  geo.setAttribute('aFrom', fromAttr)
  geo.setAttribute('aTo', toAttr)
  geo.setAttribute('aRand', new THREE.BufferAttribute(aRand, 4))
  geo.setAttribute('aCol', new THREE.BufferAttribute(new Float32Array(N * 3), 3))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50)

  const u = {
    uTime: { value: 0 }, uIntro: { value: 1 }, uMix: { value: 0 }, uSpin: { value: 0 },
    uPixel: { value: dpr }, uSize: { value: window.innerWidth < 760 ? 10 : 13 }, uDim: { value: 1 },
    uMouse: { value: new THREE.Vector3(99, 99, 0) },
    uFromAt: { value: new THREE.Vector3() }, uToAt: { value: new THREE.Vector3() }, uFromTilt: { value: 0 }, uToTilt: { value: 0 },
  }
  const mat = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const chapterPoints = new THREE.Points(geo, mat)
  scene.add(chapterPoints)
  const galaxy = makeGalaxy(narrow(), dpr)
  scene.add(galaxy.points)

  let pair = [-1, -1]
  const setPair = (a: number, b: number) => {
    if (pair[0] === a && pair[1] === b) return
    pair = [a, b]
    ;(fromAttr.array as Float32Array).set(list[a].pts); fromAttr.needsUpdate = true
    ;(toAttr.array as Float32Array).set(list[b].pts); toAttr.needsUpdate = true
    const n = narrow()
    u.uFromAt.value.set(...(n ? list[a].atNarrow : list[a].at)); u.uToAt.value.set(...(n ? list[b].atNarrow : list[b].at))
    u.uFromTilt.value = list[a].tilt; u.uToTilt.value = list[b].tilt
  }
  setPair(0, 0)

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.position.z = w / h < 0.8 ? 10 : 7
    camera.updateProjectionMatrix()
    const p = pair; pair = [-1, -1]; setPair(p[0], p[1])
    galaxy?.place(narrow())
  }
  resize()
  window.addEventListener('resize', resize)

  const mouseTarget = new THREE.Vector3(99, 99, 0)
  window.addEventListener('pointermove', (e) => {
    const half = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.position.z
    mouseTarget.set(((e.clientX / window.innerWidth) * 2 - 1) * half * camera.aspect, (-(e.clientY / window.innerHeight) * 2 + 1) * half, 0)
  })

  let introStart = performance.now(), introFinished = true
  let resolveIntro!: () => void
  const introDone = new Promise<void>((r) => { resolveIntro = r })
  resolveIntro()
  const skipIntro = () => { if (!introFinished) introStart = performance.now() - 10000 }

  let chapter = 0, dim = 1, shown = 0
  const clock = new THREE.Clock()
  const tick = () => {
    const dt = Math.min(clock.getDelta(), 0.05)
    u.uTime.value += reduce ? 0 : dt
    if (!introFinished) {
      u.uIntro.value = Math.min(1, (performance.now() - introStart) / 4600)
      if (u.uIntro.value >= 1) { introFinished = true; resolveIntro() }
    }
    shown += (chapter - shown) * (reduce ? 1 : 0.06)
    const a = Math.max(0, Math.min(list.length - 1, Math.floor(shown)))
    const b = Math.min(list.length - 1, a + 1)
    setPair(a, b)
    u.uMix.value = shown - a
    u.uSpin.value = list[a].spin + (list[b].spin - list[a].spin) * u.uMix.value
    u.uDim.value += (dim - u.uDim.value) * 0.06
    u.uMouse.value.lerp(mouseTarget, 0.08)
    galaxy.tick(dt, reduce)
    chapterPoints.visible = u.uDim.value > 0.01
    if (!document.hidden) renderer.render(scene, camera)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)

  return { setChapter: (c) => { chapter = c }, setDim: (v) => { dim = v }, setGalaxy: (v) => galaxy.setDim(v), skipIntro, introDone }
}
