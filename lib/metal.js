/**
 * design-lab · liquid metal
 * Anel de metal líquido em volta de um botão/ícone (WebGL 1, shader próprio).
 * Ideia do cromado: a superfície "reflete" um céu claro e um horizonte escuro; ondulamos
 * as coordenadas com ruído no tempo, e o cursor amassa a superfície perto dele.
 *
 *   import { metal } from '../lib/metal.js';
 *   const m = metal(hostEl, { tone: 'chrome' | 'gold' | 'spectral', ring: 6 });
 *   m.destroy();
 *
 * Arquitetura (aprendida no metal-fx do Libraries.dev — ver pesquisa/B-github.md §8.2):
 *  - UM contexto WebGL para todas as instâncias, num canvas fora do DOM, compilado uma vez.
 *  - Cada instância é um canvas 2D que copia o quadro compartilhado (drawImage).
 *  - Laço único a 30 fps (metal é suave; telas de 240 Hz não precisam de 240 quadros).
 *  - Sair da tela só PAUSA a instância (mantém o último quadro). Nada é criado nem destruído
 *    ao rolar — era isso que gerava a long task de ~98 ms (auditoria C#13).
 *  - Movimento reduzido: 1 quadro estático. Sem WebGL: .metal--static (CSS).
 */
import { prefersReducedMotion, frameLoop } from './motion.js';

const VERT = `attribute vec2 p; varying vec2 uv; void main(){ uv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;
const FRAG = `
precision highp float;
varying vec2 uv;
uniform vec2 uRes;      // px
uniform float uTime;
uniform vec2 uMouse;    // px, relativo ao canvas
uniform float uPress;   // 0..1
uniform float uRadius;  // raio dos cantos (px)
uniform float uRing;    // espessura do anel (px)
uniform int uTone;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p){
  vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y);
}
float sdRound(vec2 p, vec2 b, float r){ vec2 q = abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }

vec3 env(float v){
  // "céu" claro em cima, faixa escura no horizonte, chão médio: o que faz parecer cromo
  vec3 sky = vec3(0.97), hor = vec3(0.10, 0.11, 0.13), ground = vec3(0.55, 0.57, 0.6);
  vec3 c = mix(ground, hor, smoothstep(0.30, 0.46, v));
  c = mix(c, sky, smoothstep(0.50, 0.70, v));
  c += 0.35 * smoothstep(0.86, 0.98, v);   // reflexo especular
  return c;
}

void main(){
  vec2 px = uv * uRes;
  vec2 c = px - uRes*0.5;
  float d = sdRound(c, uRes*0.5, uRadius);
  float inner = sdRound(c, uRes*0.5 - uRing, max(uRadius-uRing, 0.));
  float alpha = smoothstep(0.5, -0.5, d) * smoothstep(-0.5, 0.5, inner);   // só o anel
  if (alpha <= 0.) { gl_FragColor = vec4(0.); return; }

  // normal aproximada do "tubo" do anel: dá volume à faixa
  float across = clamp((-d) / uRing, 0., 1.);
  float bulge = sin(across * 3.14159);
  vec2 q = c / max(uRes.y, 1.) * 2.2;
  float t = uTime * 0.35;
  // amassado do cursor
  vec2 m = (uMouse - uRes*0.5) / max(uRes.y,1.) * 2.2;
  float dent = exp(-dot(q-m, q-m) * 2.) * (0.45 + 0.75*uPress);
  vec2 w = q + vec2(noise(q*1.7 + t), noise(q*1.7 - t + 4.)) * 0.55 + (q-m) * dent * 0.8;
  float v = 0.5 + 0.5 * sin(w.y * 3.2 + noise(w*2.3 + t*1.3) * 2.6 + bulge * 1.6 - t*2.);
  vec3 col = env(v);
  if (uTone == 1) col *= vec3(1.0, 0.82, 0.52);                         // ouro
  if (uTone == 2) {                                                     // espectral: leve dispersão
    float vr = 0.5 + 0.5 * sin(w.y*3.2 + noise(w*2.3+t*1.3)*2.6 + bulge*1.6 - t*2. + 0.25);
    float vb = 0.5 + 0.5 * sin(w.y*3.2 + noise(w*2.3+t*1.3)*2.6 + bulge*1.6 - t*2. - 0.25);
    col = vec3(env(vr).r, col.g, env(vb).b);
  }
  col *= 0.75 + 0.35 * bulge;
  gl_FragColor = vec4(col * alpha, alpha);
}`;


const TONES = { chrome: 0, gold: 1, spectral: 2 };

// ---------- contexto compartilhado ----------
let shared = null;           // { gl, canvas, u, W, H } | false (sem WebGL)
const instances = new Set();
let io = null;

function getShared() {
  if (shared !== null) return shared;
  const canvas = document.createElement('canvas');
  const gl = canvas.getContext('webgl', { premultipliedAlpha: true, antialias: false, alpha: true, depth: false, stencil: false, preserveDrawingBuffer: true });
  if (!gl) return (shared = false);
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  const prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) return (shared = false);
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const loc = gl.getAttribLocation(prog, 'p');
  gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  const U = n => gl.getUniformLocation(prog, n);
  const u = { res: U('uRes'), time: U('uTime'), mouse: U('uMouse'), press: U('uPress'), radius: U('uRadius'), ring: U('uRing'), tone: U('uTone') };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); loop.stop(); for (const i of instances) i.host.classList.add('metal--static'); });
  return (shared = { gl, canvas, u, W: 0, H: 0 });
}

const t0 = performance.now();
function render(inst, now) {
  const { gl, canvas, u } = shared;
  const w = inst.pw, h = inst.ph;
  if (!w || !h) return;
  // o canvas compartilhado só cresce; cada instância usa um pedaço (viewport) dele
  if (w > shared.W || h > shared.H) { shared.W = canvas.width = Math.max(w, shared.W); shared.H = canvas.height = Math.max(h, shared.H); }
  inst.press += (inst.pressTarget - inst.press) * 0.3;
  gl.viewport(0, 0, w, h);
  gl.uniform2f(u.res, w, h);
  gl.uniform1f(u.time, (now - t0) / 1000);
  gl.uniform2f(u.mouse, inst.mouse[0] * inst.dpr, (inst.h - inst.mouse[1]) * inst.dpr);
  gl.uniform1f(u.press, inst.press);
  gl.uniform1f(u.radius, (inst.radius ?? Math.min(inst.w, inst.h) / 2) * inst.dpr);
  gl.uniform1f(u.ring, inst.ring * inst.dpr);
  gl.uniform1i(u.tone, TONES[inst.tone] ?? 0);
  gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  // a origem do GL é embaixo à esquerda: o pedaço útil está no fim do canvas
  inst.ctx.clearRect(0, 0, w, h);
  inst.ctx.drawImage(canvas, 0, shared.H - h, w, h, 0, 0, w, h);
}

const loop = frameLoop((dt, now) => {
  let any = false;
  for (const i of instances) if (i.visible) { render(i, now); any = true; }
  if (!any) loop.stop();
}, { fps: 30 });

const wake = () => { if (!prefersReducedMotion() && !document.hidden && [...instances].some(i => i.visible)) loop.start(); };
document.addEventListener('visibilitychange', () => (document.hidden ? loop.stop() : wake()));

function observer() {
  if (io) return io;
  // histerese de 200 px: entra um pouco antes, sai um pouco depois (nada de liga/desliga na borda)
  io = new IntersectionObserver(es => {
    for (const e of es) { const i = e.target.__metal; if (i) i.visible = e.isIntersecting; }
    wake();
  }, { rootMargin: '200px' });
  return io;
}

export function metal(host, { tone = 'chrome', ring = 6, radius } = {}) {
  if (!getShared()) { host.classList.add('metal--static'); return { set() {}, destroy() { host.classList.remove('metal--static'); } }; }
  const canvas = document.createElement('canvas');
  canvas.className = 'metal-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  host.classList.add('metal-host');
  host.prepend(canvas);
  const inst = { host, ctx: canvas.getContext('2d'), tone, ring, radius, w: 0, h: 0, pw: 0, ph: 0, dpr: 1,
    mouse: [-999, -999], press: 0, pressTarget: 0, visible: false };
  host.__metal = inst;

  const size = () => {
    const r = host.getBoundingClientRect();
    inst.dpr = Math.min(2, devicePixelRatio || 1);
    inst.w = r.width; inst.h = r.height;
    inst.pw = canvas.width = Math.round(r.width * inst.dpr);
    inst.ph = canvas.height = Math.round(r.height * inst.dpr);
    render(inst, performance.now());
  };
  const onMove = e => { const r = host.getBoundingClientRect(), z = r.width / inst.w || 1; inst.mouse = [(e.clientX - r.left) / z, (e.clientY - r.top) / z]; };
  const onLeave = () => { inst.mouse = [-999, -999]; inst.pressTarget = 0; };
  const onDown = () => (inst.pressTarget = 1);
  const onUp = () => (inst.pressTarget = 0);
  host.addEventListener('pointermove', onMove);
  host.addEventListener('pointerleave', onLeave);
  host.addEventListener('pointerdown', onDown);
  host.addEventListener('pointerup', onUp);
  const ro = new ResizeObserver(size); ro.observe(host);
  instances.add(inst);
  observer().observe(host);
  size();

  return {
    set(o) { Object.assign(inst, o); render(inst, performance.now()); },
    destroy() {
      instances.delete(inst); io.unobserve(host); ro.disconnect(); delete host.__metal;
      host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave);
      host.removeEventListener('pointerdown', onDown); host.removeEventListener('pointerup', onUp);
      canvas.remove(); host.classList.remove('metal-host');
    },
  };
}
