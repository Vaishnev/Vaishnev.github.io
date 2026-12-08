import * as THREE from 'three'


const vertex = /* glsl */ `
attribute vec4 aG;
attribute vec3 aR;
uniform float uTime, uRot, uPixel, uStretch, uBaseTilt, uRoll;
uniform vec2 uTilt;
uniform vec3 uAt;
varying vec3 vCol;
varying float vA;
mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}
mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}
void main(){
  vec3 p = aG.xyz;
  float star = step(1.5, aG.w);
  if (star < 0.5) p = rz(uRoll + uTilt.x) * rx(uBaseTilt + uTilt.y) * ry(uRot) * p + uAt;
  else p = ry(uRot * 0.12) * rx(uTilt.y * 0.4) * p;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float tw = 0.6 + 0.4 * sin(uTime * (0.8 + aR.x * 2.2) + aR.x * 40.0);
  float size = star > 0.5 ? aR.y * 2.4 : aR.y * 46.0 / max(-mv.z, 0.1) * (aG.w < 0.5 ? 1.2 : 1.0);
  gl_PointSize = size * uPixel;
  vec3 core = vec3(1.0, 0.93, 1.0), arm = vec3(0.64, 0.32, 1.0), edge = vec3(0.76, 0.8, 0.96);
  vCol = star > 0.5 ? mix(edge, vec3(1.0), aR.z) : (aG.w < 0.5 ? mix(core, arm, aR.z * 0.5) : mix(arm, edge, aR.z));
  vA = (star > 0.5 ? 0.6 : (aG.w < 0.5 ? 0.42 : 1.0)) * tw;
}`

const fragment = /* glsl */ `
uniform float uDim, uStretch;
varying vec3 vCol;
varying float vA;
void main(){
  vec2 c = gl_PointCoord - 0.5;
  c.x *= 1.0 + uStretch;
  float d = length(c);
  float a = pow(smoothstep(0.5, 0.0, d), 1.6);
  gl_FragColor = vec4(vCol, a * vA * uDim);
}`

const gauss = () => { let u = 0, v = 0; while (!u) u = Math.random(); while (!v) v = Math.random(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v) }

export function makeGalaxy(narrow: boolean, dpr: number) {
  const N = narrow ? 5000 : 11000, S = narrow ? 700 : 1400
  const g = new Float32Array((N + S) * 4), r = new Float32Array((N + S) * 3)
  for (let i = 0; i < N; i++) {
    if (i < N * 0.16) {
      // the bright core
      const rad = Math.abs(gauss()) * 0.7
      const t = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1)
      g.set([Math.sin(ph) * Math.cos(t) * rad, Math.cos(ph) * rad * 0.45, Math.sin(ph) * Math.sin(t) * rad, 0], i * 4)
      r.set([Math.random(), 0.7 + Math.random() * 0.9, rad / 1.2], i * 3)
    } else {
      // two spiral arms
      const arm = i % 2, rr = 0.6 + Math.pow(Math.random(), 0.55) * 8.6
      const ang = arm * Math.PI + rr * 0.62 + gauss() * 0.32 / (0.35 + rr * 0.12)
      const spread = gauss() * 0.22 * (1.2 - rr / 10)
      g.set([Math.cos(ang) * rr + spread, gauss() * 0.16 * (1.3 - rr / 10), Math.sin(ang) * rr + spread, 1], i * 4)
      r.set([Math.random(), 0.45 + Math.random() * 1.1, Math.min(1, rr / 8)], i * 3)
    }
  }
  for (let i = N; i < N + S; i++) {
    const t = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1), rad = 22 + Math.random() * 18
    g.set([Math.sin(ph) * Math.cos(t) * rad, Math.cos(ph) * rad, Math.sin(ph) * Math.sin(t) * rad - 10, 2], i * 4)
    r.set([Math.random(), 0.6 + Math.random() * 1.2, Math.random()], i * 3)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + S) * 3), 3))
  geo.setAttribute('aG', new THREE.BufferAttribute(g, 4))
  geo.setAttribute('aR', new THREE.BufferAttribute(r, 3))
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100)
  const u = {
    uTime: { value: 0 }, uRot: { value: 0 }, uPixel: { value: dpr }, uStretch: { value: 0 }, uDim: { value: 0 },
    uBaseTilt: { value: 1.12 }, uRoll: { value: -0.38 }, uTilt: { value: new THREE.Vector2() },
    uAt: { value: new THREE.Vector3() },
  }
  const mat = new THREE.ShaderMaterial({ vertexShader: vertex, fragmentShader: fragment, uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  const points = new THREE.Points(geo, mat)
  points.renderOrder = -1

  let vel = 0, lastY = window.scrollY, lastT = performance.now(), dim = 0.8
  window.addEventListener('scroll', () => {
    const now = performance.now(), dt = Math.max(8, now - lastT)
    vel = vel * 0.6 + ((window.scrollY - lastY) / dt) * 1000 * 0.4
    lastY = window.scrollY; lastT = now
  }, { passive: true })
  const tilt = new THREE.Vector2(), tiltTarget = new THREE.Vector2()
  window.addEventListener('pointermove', (e) => tiltTarget.set((e.clientX / window.innerWidth - 0.5) * 0.12, (e.clientY / window.innerHeight - 0.5) * 0.1))

  const place = (n: boolean) => u.uAt.value.set(n ? 0.4 : 3.6, n ? -0.4 : 0.3, n ? -7 : -6.5)
  place(narrow)

  return {
    points,
    place,
    setDim: (v: number) => { dim = v },
    tick: (dt: number, reduce: boolean) => {
      if (performance.now() - lastT > 120) vel *= 0.85
      const speed = Math.min(Math.abs(vel), 6000)
      u.uTime.value += reduce ? 0 : dt
      u.uRot.value += reduce ? 0 : dt * (0.035 + speed * 0.00012)
      u.uStretch.value += ((reduce ? 0 : Math.min(0.8, Math.max(0, speed - 900) / 2200)) - u.uStretch.value) * 0.12
      tilt.lerp(tiltTarget, 0.04); u.uTilt.value.copy(tilt)
      u.uDim.value += (dim - u.uDim.value) * 0.04
    },
  }
}
