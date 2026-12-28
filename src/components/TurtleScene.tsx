'use client'

import { useEffect, useRef } from 'react'

/**
 * The turtle from the SCC logo swimming in 3D, in plain WebGL, with the Southern Cross glowing on
 * its shell. On the home page it swims over rings of dots; on other pages, in the banner painting.
 * The artwork is cut from the logo (public/hero/turtle.webp) and is only bent in 3D, never redrawn.
 *
 * Coordinates: 1 unit = 1000 px of the artwork, centred on the shell, +y towards the head.
 */

/** Where the turtle sits in a banner painting, in the painting's pixels, and its clockwise turn in degrees. */
export type Swim = { x: number; y: number; size: number; turn: number }
const PAINTING = { w: 1300, h: 640 }

const TURTLE = { w: 0.85, h: 1.1, cx: 0.418, cy: 0.59 }

// The five stars of the Southern Cross on the shell: x, y, size.
const STARS = [
  [-0.005, 0.19, 1],
  [-0.151, 0.063, 1],
  [0.142, 0.064, 1],
  [-0.075, 0.022, 0.55],
  [-0.006, -0.18, 1.2],
]

const COMMON = `
precision highp float;
uniform float uT; uniform vec2 uAspect; uniform vec2 uCentre; uniform float uScale;
uniform vec3 uRot; uniform float uPx;
vec3 rot(vec3 p){
  float c=cos(uRot.z),s=sin(uRot.z); p=vec3(c*p.x-s*p.y,s*p.x+c*p.y,p.z);
  c=cos(uRot.y);s=sin(uRot.y); p=vec3(c*p.x+s*p.z,p.y,-s*p.x+c*p.z);
  c=cos(uRot.x);s=sin(uRot.x); return vec3(p.x,c*p.y-s*p.z,s*p.y+c*p.z);
}
vec4 project(vec3 p){
  float d=2.6-p.z;
  vec2 q=p.xy*uScale*2.6/max(d,.05);
  return vec4((q*uAspect+uCentre*max(d,0.)/max(d,.05))*d, (d*1.02-.2), d);
}
vec3 swim(vec2 q, float side){
  float ax=abs(q.x), t=uT*1.5;
  float shell=1.-(q.x*q.x)/.085-(q.y*q.y)/.105;
  float h=.15*sqrt(max(shell,0.));
  float head=smoothstep(.27,.36,q.y);
  h=max(h,head*.075*sqrt(max(1.-q.x*q.x/.0075,0.)));
  h=max(h,.012);
  vec3 p=vec3(q,h*mix(-.45,1.,side));
  float front=smoothstep(.2,.4,ax)*smoothstep(-.3,.0,q.y);
  float beat=sin(t-ax*5.);
  p.z+=front*(beat*.24+.03);
  p.y+=front*cos(t)*.05;
  p.x-=sign(q.x)*front*abs(beat)*.03;
  float back=smoothstep(.22,.5,-q.y)*smoothstep(.03,.16,ax);
  p.z+=back*sin(t*.5+sign(q.x)*1.2-ax*3.)*.09;
  p.x+=back*sin(t*.5)*.015;
  p.x+=head*(q.y-.27)*sin(uT*.45)*.16;
  p.z+=head*(q.y-.27)*(.16+sin(t+.8)*.08);
  p.z+=sin(t+1.6)*.015;
  return p;
}`

const MESH_V = `${COMMON}
attribute vec2 aP; uniform float uSide; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){
  vec3 p=swim(aP,uSide), a=swim(aP+vec2(.008,0.),uSide), b=swim(aP+vec2(0.,.008),uSide);
  vec3 n=normalize(cross(a-p,b-p)); if(uSide<.5) n=-n;
  vN=rot(n); vP=rot(p);
  vUv=vec2((aP.x+${TURTLE.cx})/${TURTLE.w}, (${TURTLE.cy}-aP.y)/${TURTLE.h.toFixed(1)});
  gl_Position=project(vP);
}`

const MESH_F = `
precision highp float;
uniform sampler2D uTex; uniform float uSide; varying vec2 vUv; varying vec3 vN; varying vec3 vP;
void main(){
  vec4 c=texture2D(uTex,vUv); if(c.a<.4) discard;
  vec3 n=normalize(vN);
  float key=max(dot(n,normalize(vec3(-.35,.75,.65))),0.);
  float rim=pow(1.-max(n.z,0.),2.5);
  float ink=smoothstep(.25,.6,max(c.r,c.g));
  vec3 body=mix(c.rgb*vec3(1.2,1.12,1.02),c.rgb,ink);
  vec3 col=body*(.45+.78*key)+vec3(.2,.75,.66)*rim*.38;
  col+=vec3(.52,.95,.8)*pow(max(dot(reflect(-normalize(vec3(-.35,.75,.65)),n),vec3(0.,0.,1.)),0.),22.)*.22;
  col=mix(c.rgb*.4,col,uSide);
  gl_FragColor=vec4(col*c.a,c.a);
}`

const STAR_V = `${COMMON}
attribute vec3 aS; varying float vA;
void main(){
  vec3 p=swim(aS.xy,1.); p.z+=.012; p=rot(p);
  gl_Position=project(p);
  vA=.55+.45*sin(uT*1.3+aS.x*30.+aS.y*17.);
  gl_PointSize=uPx*uScale*.17*aS.z*(.85+.15*vA);
}`

const STAR_F = `
precision mediump float; varying float vA;
void main(){
  vec2 q=gl_PointCoord*2.-1.; float r=length(q);
  float g=exp(-r*r*5.)*.4+exp(-abs(q.x*q.y)*90.)*pow(max(1.-r,0.),2.)*.55;
  gl_FragColor=vec4(vec3(.62,1.,.84)*g*vA,0.);
}`

// Rings of dots under the turtle, rippling outwards like water.
const DOT_V = `${COMMON}
attribute vec4 aD; varying vec4 vC;
void main(){
  float r=aD.x, a=aD.y+uT*.012*(mod(aD.z,2.)<1.?1.:-1.);
  float wave=sin(r*7.-uT*1.1)*.05/(.6+r*.35)+sin(cos(a)*r*1.3+uT*.4)*.05;
  vec3 p=rot(vec3(cos(a)*r,sin(a)*r,-.5+wave));
  gl_Position=project(p);
  float d=2.6-p.z;
  gl_PointSize=clamp(uPx*uScale*.0155*aD.w*2.6/max(d,.2),uPx,4.*uPx);
  vec3 mint=vec3(.52,.91,.74), aqua=vec3(.23,.85,.72), ochre=vec3(.89,.49,.21), sand=vec3(.9,.72,.45);
  float k=mod(aD.z,9.);
  vec3 c=k<1.?ochre:k<2.?sand:k<4.?mint:k<5.?ochre:aqua;
  float crest=.5+.5*sin(r*7.-uT*1.1);
  float al=(.3+.6*crest)*smoothstep(.25,.75,r)*(1.-smoothstep(1.4,4.6,r));
  if(d<.5) al=0.;
  vC=vec4(c,al);
}`

const DOT_F = `
precision mediump float; varying vec4 vC;
void main(){
  float r=length(gl_PointCoord*2.-1.);
  float a=(1.-smoothstep(.72,1.,r))*vC.a; gl_FragColor=vec4(vC.rgb*a,a);
}`

function build(gl: WebGLRenderingContext, v: string, f: string) {
  const p = gl.createProgram()!
  for (const [type, src] of [
    [gl.VERTEX_SHADER, v],
    [gl.FRAGMENT_SHADER, f],
  ] as const) {
    const s = gl.createShader(type)!
    gl.shaderSource(s, src)
    gl.compileShader(s)
    gl.attachShader(p, s)
  }
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('The 3D scene could not start')
  const cache: Record<string, WebGLUniformLocation | null> = {}
  return { p, u: (n: string) => (n in cache ? cache[n] : (cache[n] = gl.getUniformLocation(p, n))) }
}

/** The scene for the home page or, with `swim`, for the banner painting that `canvas` lies over. */
function start(canvas: HTMLCanvasElement, swim?: Swim) {
  const gl = canvas.getContext('webgl', { alpha: true, antialias: true, powerPreference: 'low-power' })
  if (!gl) return
  const mesh = build(gl, MESH_V, MESH_F)
  const star = build(gl, STAR_V, STAR_F)
  const dots = build(gl, DOT_V, DOT_F)

  const buffer = (target: number, data: Float32Array | Uint16Array) => {
    const b = gl.createBuffer()
    gl.bindBuffer(target, b)
    gl.bufferData(target, data, gl.STATIC_DRAW)
    return b
  }

  // Turtle surface
  const NX = 84, NY = 108
  const verts: number[] = [], index: number[] = []
  for (let j = 0; j <= NY; j++)
    for (let i = 0; i <= NX; i++) {
      verts.push((i / NX) * TURTLE.w - TURTLE.cx, TURTLE.cy - (j / NY) * TURTLE.h)
      if (i < NX && j < NY) {
        const a = j * (NX + 1) + i, b = a + NX + 1
        index.push(a, b, a + 1, a + 1, b, b + 1)
      }
    }
  const meshBuf = buffer(gl.ARRAY_BUFFER, new Float32Array(verts))
  const indexBuf = buffer(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(index))
  const starBuf = buffer(gl.ARRAY_BUFFER, new Float32Array(STARS.flat()))

  // Rings: radius, angle, ring number, dot size
  const ring: number[] = []
  for (let k = 0; k < 46; k++) {
    const r = 0.3 + k * 0.092
    const big = k % 9 === 0 || k % 9 === 4
    const n = Math.round((r * Math.PI * 2) / (big ? 0.075 : 0.05))
    for (let i = 0; i < n; i++) ring.push(r, (i / n) * Math.PI * 2, k, big ? 1.75 : 1)
  }
  const ringBuf = buffer(gl.ARRAY_BUFFER, new Float32Array(ring))

  let ready = false
  const tex = gl.createTexture()
  const img = new Image()
  img.onload = () => {
    if (gl.isContextLost()) return
    gl.bindTexture(gl.TEXTURE_2D, tex)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, img)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
    ready = true
    canvas.classList.add('is-ready')
    if (still) draw(STILL)
  }
  img.src = '/hero/turtle.webp'

  const STILL = 2600
  let cropX = 1, cropY = 0.6
  let W = 1, H = 1, tx = 0, ty = 0, px = 0, py = 0
  let still = true, raf = 0, visible = true, last = STILL

  function draw(ms: number) {
    last = ms
    if (!gl || !ready) return
    const t = ms / 1000
    px += (tx - px) * 0.04
    py += (ty - py) * 0.04
    const wide = W > 900
    // Size of one artwork unit on screen, and where the turtle sits
    let unit = wide ? Math.min(W * 0.46, 660) : Math.min(W * 0.86, 430)
    let x = wide ? 0.755 : 0.5
    let y = wide ? Math.min(370 / H, 0.5) : (unit * 0.62) / H + 60 / H
    let rx = -0.62 + Math.sin(t * 0.5) * 0.05 + py * 0.16
    let ry = Math.sin(t * 0.37) * 0.1 + px * 0.28
    let rz = 0.42 + Math.sin(t * 0.23) * 0.08 - px * 0.22
    if (swim) {
      // The painting covers the banner (object-fit), so follow its scale and crop
      const s = Math.max(W / PAINTING.w, H / PAINTING.h)
      const turn = (-swim.turn * Math.PI) / 180
      const c = Math.cos(turn), n = Math.sin(turn)
      const drift = Math.sin(t * 0.6) * 0.025
      const [mx, my] = [0.007, 0.04 - drift]
      unit = (swim.size / TURTLE.h) * s
      x = ((W - PAINTING.w * s) * cropX + swim.x * s - (c * mx - n * my) * unit) / W
      y = ((H - PAINTING.h * s) * cropY + swim.y * s + (n * mx + c * my) * unit) / H
      rx = -0.3 + Math.sin(t * 0.5) * 0.12 + py * 0.16
      ry = Math.sin(t * 0.37) * 0.22 + px * 0.24
      rz = turn + Math.sin(t * 0.31) * 0.06
    }
    gl.viewport(0, 0, canvas.width, canvas.height)
    gl.clearColor(0, 0, 0, 0)
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
    gl.enable(gl.BLEND)

    const use = (o: ReturnType<typeof build>, rx: number, ry: number, rz: number) => {
      gl.useProgram(o.p)
      gl.uniform1f(o.u('uT'), t)
      gl.uniform2f(o.u('uAspect'), 2 / W, 2 / H)
      gl.uniform2f(o.u('uCentre'), x * 2 - 1, 1 - y * 2)
      gl.uniform1f(o.u('uScale'), unit)
      gl.uniform1f(o.u('uPx'), canvas.width / W)
      gl.uniform3f(o.u('uRot'), rx, ry, rz)
    }
    const attr = (o: ReturnType<typeof build>, name: string, buf: WebGLBuffer | null, size: number) => {
      const l = gl.getAttribLocation(o.p, name)
      gl.bindBuffer(gl.ARRAY_BUFFER, buf)
      gl.enableVertexAttribArray(l)
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, 0, 0)
    }

    gl.disable(gl.DEPTH_TEST)
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA)
    if (!swim) {
      use(dots, -1.02 + py * 0.05, px * 0.05, 0)
      attr(dots, 'aD', ringBuf, 4)
      gl.drawArrays(gl.POINTS, 0, ring.length / 4)
    }
    gl.enable(gl.DEPTH_TEST)
    use(mesh, rx, ry, rz)
    attr(mesh, 'aP', meshBuf, 2)
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuf)
    gl.bindTexture(gl.TEXTURE_2D, tex)
    for (const side of [0, 1]) {
      gl.uniform1f(mesh.u('uSide'), side)
      gl.drawElements(gl.TRIANGLES, index.length, gl.UNSIGNED_SHORT, 0)
    }
    gl.disable(gl.DEPTH_TEST)
    use(star, rx, ry, rz)
    attr(star, 'aS', starBuf, 3)
    gl.drawArrays(gl.POINTS, 0, STARS.length)
  }

  const resize = () => {
    W = canvas.clientWidth || 1
    H = canvas.clientHeight || 1
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    canvas.width = Math.round(W * dpr)
    canvas.height = Math.round(H * dpr)
    if (swim) [cropX, cropY] = getComputedStyle(canvas).objectPosition.split(' ').map((v) => parseFloat(v) / 100)
    draw(last)
  }
  const ro = new ResizeObserver(resize)
  ro.observe(canvas)

  const calm = window.matchMedia('(prefers-reduced-motion: reduce)')
  const loop = (ms: number) => {
    draw(ms)
    raf = requestAnimationFrame(loop)
  }
  const run = () => {
    cancelAnimationFrame(raf)
    still = calm.matches
    if (still) draw(STILL)
    else if (visible) raf = requestAnimationFrame(loop)
  }
  const io = new IntersectionObserver((e) => {
    visible = e[e.length - 1].isIntersecting
    run()
  })
  io.observe(canvas)
  calm.addEventListener('change', run)
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    tx = (e.clientX / window.innerWidth - 0.5) * 2
    ty = (e.clientY / window.innerHeight - 0.5) * 2
  }
  window.addEventListener('pointermove', move, { passive: true })

  return () => {
    img.onload = null
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    calm.removeEventListener('change', run)
    window.removeEventListener('pointermove', move)
    for (const b of [meshBuf, indexBuf, starBuf, ringBuf]) gl.deleteBuffer(b)
    for (const o of [mesh, star, dots]) gl.deleteProgram(o.p)
    gl.deleteTexture(tex)
    // Browsers keep only a few 3D canvases, so give this one back once its page is gone
    setTimeout(() => !canvas.isConnected && gl.getExtension('WEBGL_lose_context')?.loseContext())
  }
}

function TurtleCanvas({ swim }: { swim?: Swim }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (!ref.current) return
    try {
      return start(ref.current, swim)
    } catch {
      // No WebGL: the navy background, or the painted turtle, still works.
    }
  }, [swim])
  return <canvas ref={ref} />
}

export function Hero3DScene() {
  return (
    <div className="hero-canvas" aria-hidden="true">
      <TurtleCanvas />
    </div>
  )
}

/** A banner painting with the turtle swimming in it. The painted turtle shows until the 3D one is ready, or instead of it. */
export function BannerScene({ painting, swim }: { painting: string; swim: Swim }) {
  return (
    <div className="banner-art" aria-hidden="true">
      <img src={`/art/${painting}.svg`} alt="" />
      <TurtleCanvas key={painting} swim={swim} />
      <img src={`/art/${painting}-turtle.svg`} alt="" />
    </div>
  )
}
