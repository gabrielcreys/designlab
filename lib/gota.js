/**
 * design-lab · gota
 * Uma gota de matéria em WebGL2: vidro, mercúrio, bolha de sabão ou laca, com passagem contínua entre elas.
 * O vidro refrata a página DE VERDADE: o texto do DOM é pintado numa textura na mesma posição, e o raio que
 * atravessa a gota lê essa textura. Não depende do Chromium (não usa backdrop-filter nem filtro SVG).
 *
 * Por que é barato:
 *  - a forma são até 7 esferas fundidas (soma exponencial). A normal sai da mesma conta: sem amostras extras;
 *  - pixels fora da silhueta só medem distâncias (sem exponenciais), e o scissor nem visita o que está longe;
 *  - quem chama pode baixar `scale` quando o quadro atrasa (ver pages/inicio.js).
 *
 *   const g = gota(canvas);            // null se não houver WebGL2 com aceleração
 *   g.resize(largura, altura, escala);
 *   g.page('hero', canvas2dComOTexto); // branco sobre preto; vira máscara de tinta
 *   g.render({ balls, k, mat, a, b, wipe, ... });
 */
export const MAX_BALLS = 7;

const VERT = `#version 300 es
void main(){ vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2); gl_Position = vec4(p * 2. - 1., 0., 1.); }`;

const FRAG = `#version 300 es
precision highp float;
#define N ${MAX_BALLS}
uniform vec2 uRes;            // px CSS
uniform float uPx;            // px do buffer por px CSS
uniform vec3 uBall[N];        // x, y, raio (px CSS, y para baixo)
uniform float uK;             // quanto as esferas se fundem
uniform float uR;             // raio de referência
uniform float uLift;          // distância da gota até a página
uniform float uTime;
uniform vec4 uMat;            // vidro, mercúrio, bolha, laca (soma 1)
uniform vec3 uBgA, uFgA, uBgB, uFgB;
uniform vec3 uInk;            // cor da laca (linear); o padrão é preto
uniform vec3 uWipe;           // x, y, raio do círculo que revela a página B
uniform vec4 uTap;            // x, y, idade (s), força
uniform float uWobble;
uniform float uShadow;
uniform sampler2D uPageA, uPageB;
out vec4 outColor;

const float FLAT = .62;        // gota sobre papel é achatada: menos luz presa na borda, mais página visível
const vec3 VIEW = vec3(0., 0., -1.);
vec3 lin(vec3 c){ return pow(c, vec3(2.2)); }
vec3 srgb(vec3 c){ return pow(clamp(c, 0., 1.), vec3(1. / 2.2)); }

// distância (w) e gradiente (xyz) da forma, na mesma conta
vec4 field(vec3 p){
  p.z /= FLAT;
  float d[N]; float m = 1e5;
  for (int i = 0; i < N; i++){ d[i] = uBall[i].z > .5 ? length(p - vec3(uBall[i].xy, 0.)) - uBall[i].z : 1e5; m = min(m, d[i]); }
  float s = 0.; vec3 g = vec3(0.);
  for (int i = 0; i < N; i++){
    float w = exp(-min((d[i] - m) / uK, 60.));
    s += w; g += w * (p - vec3(uBall[i].xy, 0.)) / max(d[i] + uBall[i].z, .001);
  }
  float f = m - uK * log(s); g /= s;
  // respiração da superfície: três ondas largas
  vec3 q = p / uR; float A = uWobble * uR;
  vec3 k1 = vec3(2.1, 1.3, 1.7), k2 = vec3(-1.6, 2.4, 1.1), k3 = vec3(3.1, -1.9, 2.2);
  float a1 = dot(q, k1) + uTime * .9, a2 = dot(q, k2) - uTime * .7, a3 = dot(q, k3) + uTime * 1.3;
  f += A * (sin(a1) + sin(a2) * .8 + sin(a3) * .4);
  g += uWobble * (k1 * cos(a1) + k2 * cos(a2) * .8 + k3 * cos(a3) * .4);
  // toque: anel que corre pela superfície e morre
  if (uTap.w > .001){
    vec2 v = p.xy - uTap.xy; float l = length(v) + .001, w = 9. / uR;
    float e = uTap.w * exp(-uTap.z * 3.2) * exp(-l / uR * .9) * smoothstep(0., .08, uTap.z), ph = l * w - uTap.z * 15.;
    f += e * uR * .035 * sin(ph); g.xy += v / l * e * .32 * cos(ph);
  }
  g.z /= FLAT;
  return vec4(g, f);
}

vec2 LIGHT;                   // deslocamento da sombra na página
// distância até a esfera mais próxima, no plano do papel: barata, e basta para saber quem está longe
float nearest(vec2 q, out float d[N]){
  float m = 1e5;
  for (int i = 0; i < N; i++){ d[i] = uBall[i].z > .5 ? length(q - uBall[i].xy) - uBall[i].z : 1e5; m = min(m, d[i]); }
  return m;
}
// a sombra é larga e macia: dispensa as ondas da superfície e o gradiente. Longe dela, nem soma as esferas
float shade(vec2 q){
  float d[N], soft = uR * .55, m = nearest(q - LIGHT, d);
  if (m > soft + uK * 1.95) return 0.;            // 1.95 ≈ ln(7): o máximo que a fusão aproxima
  float s = 0.; for (int i = 0; i < N; i++) s += exp(-min((d[i] - m) / uK, 60.));
  return smoothstep(soft, -soft, m - uK * log(s));
}

vec3 page(vec2 q, float lod){
  vec2 uv = q / uRes;
  if (uWipe.z < .5) return lin(mix(uBgA, uFgA, textureLod(uPageA, uv, lod).r));   // sem passagem em curso: uma página só
  float inB = smoothstep(.75, -.75, length(q - uWipe.xy) - uWipe.z);
  vec3 a = mix(uBgA, uFgA, textureLod(uPageA, uv, lod).r);
  vec3 b = mix(uBgB, uFgB, textureLod(uPageB, uv, lod).r);
  return lin(mix(a, b, inB));
}
vec3 paper(vec2 q){ return lin(mix(uBgA, uBgB, smoothstep(.75, -.75, length(q - uWipe.xy) - uWipe.z))); }

// estúdio: difusor grande no alto à esquerda, tira de luz à direita, chão escuro. O papel tinge a sala.
float quad(vec3 d, vec3 l, vec2 size, float soft){
  float c = dot(d, l); if (c < .02) return 0.;
  vec3 r = normalize(cross(vec3(0., 1., 0.), l)), u = cross(l, r);
  vec2 q = abs(vec2(dot(d, r), dot(d, u)) / c) - size;
  return smoothstep(soft, -soft, max(q.x, q.y));
}
vec3 room(vec3 d, vec3 tint){
  d.y = -d.y;
  float lum = dot(tint, vec3(.3, .59, .11));
  vec3 sky = mix(tint, vec3(1.), .12 + .4 * lum) * .72, floorC = tint * .10 + .004;
  vec3 c = mix(floorC, sky, smoothstep(-.28, .72, d.y));
  c = mix(c, floorC * .6, smoothstep(.16, .0, abs(d.y + .12)) * .8);
  c += vec3(1., .985, .96) * 2.3 * quad(d, normalize(vec3(-.62, .62, .55)), vec2(.62, .34), .05);
  c += vec3(.88, .94, 1.) * 1.25 * quad(d, normalize(vec3(.95, .12, .34)), vec2(.13, .95), .06);
  c += vec3(1., .9, .82) * .35 * quad(d, normalize(vec3(.1, -.9, .3)), vec2(1.1, .16), .12);
  return c;
}


// Gota apoiada no papel: o raio entra pela cúpula, entorta e sai pela base plana direto na página.
// É por isso que a página aparece inteira até a borda (numa bola solta, a borda prende a luz e vira um anel opaco).
vec3 glassMat(vec3 p, vec3 n, vec3 tint){
  float cs = clamp(n.z, 0., 1.), F = .035 + .965 * pow(1. - cs, 5.);
  vec3 T = refract(VIEW, n, 1. / 1.46);
  float fall = p.z + max(uLift - uR, uR * .12);
  vec2 off = T.xy / max(-T.z, .2) * fall, h = p.xy + off;
  vec3 sum = vec3(0.), ws = vec3(0.);
  float jit = fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(.0671, .00584))));
  for (int i = 0; i < 8; i++){
    float a = (float(i) + jit) / 8. - .5;
    vec3 w = max(vec3(1. - abs(a + .36) * 2.9, 1. - abs(a) * 2.9, 1. - abs(a - .36) * 2.9), 0.);
    sum += page(h + off * a * .17, 0.) * w; ws += w;
  }
  vec3 c = sum / ws;
  float edge = 1. - cs;
  c *= mix(vec3(1.), vec3(.62, .74, .78), pow(edge, 2.2) * .85);              // o vidro é mais grosso no caminho da borda
  vec3 back = room(reflect(VIEW, normalize(vec3(-n.xy * .85, n.z))), tint);    // luz que bate no fundo e volta invertida
  c += max(back - .75, 0.) * .10 * smoothstep(.1, .7, edge);
  c += tint * .30 * smoothstep(.45, .95, dot(normalize(n.xy + 1e-4), normalize(vec2(.5, .8))) * edge * 1.5);  // luz concentrada do lado oposto ao da janela
  return c * (1. - F) + room(reflect(VIEW, n), tint) * (F + .02) + pow(max(dot(n, normalize(vec3(-.55, -.62, .62))), 0.), 320.) * 1.2;
}

vec3 metalMat(vec3 p, vec3 n, vec3 tint){
  vec3 r = reflect(VIEW, n), t2 = mix(tint, vec3(.7, .72, .76), .55), c = room(r, t2);
  // segunda janela e uma viga escura: metal sem contraste parece plástico
  c = mix(c, vec3(.012), quad(vec3(r.x, r.y, r.z), normalize(vec3(-.15, -.35, .9)), vec2(1.6, .07), .05) * .85);
  c += vec3(.9, .95, 1.) * .9 * quad(vec3(r.x, -r.y, r.z), normalize(vec3(.35, .8, .25)), vec2(.5, .10), .06);
  if (r.z < 0.){                                    // a borda do metal enxerga a própria página
    vec2 h = p.xy + r.xy * (p.z + uR * .16) / max(-r.z, .12);
    float far = length(h - p.xy) / uR;                // longe = letra muito encolhida: lê a máscara já reduzida (sem serrilhado)
    vec3 pg = page(h, clamp(2. + far * 3.5, 0., 7.)) * (1. - .45 * shade(h)) * mix(.42, .95, smoothstep(0., -.9, r.z));
    c = mix(c, pg, smoothstep(.02, -.22, r.z));
  }
  return c * vec3(.94, .95, .97);
}

vec3 filmMat(vec3 p, vec3 n, vec3 tint){
  float cs = clamp(n.z, 0., 1.), F = .05 + .95 * pow(1. - cs, 3.2);
  vec2 q = p.xy / uR;
  float sw = sin(q.x * 3. + sin(q.y * 4. + uTime * .5) * 1.4 + uTime * .3) * .5 + sin(q.y * 6. - q.x * 2. + sin(q.x * 5. - uTime * .4)) * .25;
  float thick = 320. + 210. * (q.y - (uBall[0].y / uR)) + 120. * sw;        // mais grossa embaixo, como sabão de verdade
  float path = 2. * 1.33 * max(thick, 40.) * sqrt(1. - (1. - cs * cs) / 1.77);
  vec3 irid = .5 - .5 * cos(6.2832 * path / vec3(640., 535., 450.));
  irid = pow(irid, vec3(1.35));
  vec3 back = room(reflect(VIEW, vec3(-n.xy, n.z)), tint);          // o fundo da bolha devolve a janela invertida
  vec3 refl = room(reflect(VIEW, n), tint) + back * .45;
  vec3 through = page(p.xy + n.xy * uR * .035 * pow(1. - cs, 2.), 0.);
  return through * (1. - F * .75) + irid * (refl * (.16 + F * .9) + .045 + F * .42);
}

vec3 inkMat(vec3 p, vec3 n, vec3 tint){
  float F = .045 + .955 * pow(1. - clamp(n.z, 0., 1.), 5.);
  vec3 e = room(reflect(VIEW, n), tint);
  float lit = mix(1., .32 + .8 * max(dot(n, normalize(vec3(-.4, -.6, .7))), 0.), step(.05, uInk.r));
  return uInk * lit + e * (F * .9 + .008) + max(e - .95, 0.) * .32;
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, uRes.y * uPx - gl_FragCoord.y) / uPx;
  LIGHT = vec2(.16, .29) * uLift;
  float near[N], reach = uK * 1.95 + uR * (uWobble * 2.2 + .035) + 2. / uPx;
  float flatD = nearest(p, near) > reach ? 1e5 : field(vec3(p, 0.)).w;   // fora do alcance da gota: só a sombra
  float cover = smoothstep(.8 / uPx, -.8 / uPx, flatD);

  // sombra e luz concentrada na página (rgb com alfa zero soma luz: alfa pré-multiplicado)
  float sh = cover < 1. && uShadow > .001 ? shade(p) * uShadow : 0.;
  float focus = uMat.x * pow(sh, 4.) * .16;
  vec3 tint = paper(uBall[0].xy);
  vec4 ground = vec4(srgb(tint) * focus, sh * mix(.34, .16, uMat.x + uMat.z * .8));
  if (cover <= 0.){ outColor = ground; return; }

  float z = 0.; for (int i = 0; i < N; i++) z = max(z, uBall[i].z);
  z = (z + uK * 2.) * FLAT; vec4 f;
  for (int i = 0; i < 16; i++){ f = field(vec3(p, z)); if (abs(f.w) < .15) break; z -= clamp(f.w / max(f.z, .35), -uR * .3, uR * .6); }
  z = max(z, 0.);
  vec3 P = vec3(p, z), n = field(P).xyz; n.z = max(n.z, .0); n = normalize(n + vec3(0., 0., 1e-4));

  vec3 c = vec3(0.);
  if (uMat.x > .004) c += uMat.x * glassMat(P, n, tint);
  if (uMat.y > .004) c += uMat.y * metalMat(P, n, tint);
  if (uMat.z > .004) c += uMat.z * filmMat(P, n, tint);
  if (uMat.w > .004) c += uMat.w * inkMat(P, n, tint);
  outColor = mix(ground, vec4(srgb(c), 1.), cover);
}`;

const UNIFORMS = ['uRes', 'uPx', 'uBall', 'uK', 'uR', 'uLift', 'uTime', 'uMat', 'uInk', 'uBgA', 'uFgA', 'uBgB', 'uFgB', 'uWipe', 'uTap', 'uWobble', 'uShadow', 'uPageA', 'uPageB'];

export function gota(canvas) {
  const gl = canvas.getContext('webgl2', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false,
    powerPreference: 'high-performance', failIfMajorPerformanceCaveat: true });
  if (!gl) return null;

  let prog, fs, par, u, vao, blank, dead = false; const pages = new Map();
  const make = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  function init() {
  prog = gl.createProgram();
  const vs = make(gl.VERTEX_SHADER, VERT); fs = make(gl.FRAGMENT_SHADER, FRAG);
  gl.attachShader(prog, vs); gl.attachShader(prog, fs); gl.linkProgram(prog);
  // compila em paralelo quando o navegador deixa: `ready()` diz quando dá para desenhar sem travar a tela
  par = gl.getExtension('KHR_parallel_shader_compile');
  u = null; pages.clear();
  vao = gl.createVertexArray(); blank = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, blank);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, 1, 1, 0, gl.RED, gl.UNSIGNED_BYTE, new Uint8Array([0]));
  }
  init();
  // o iPhone descarta o contexto quando a pessoa troca de aplicativo: refaz tudo e avisa quem desenha
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); u = null; });
  canvas.addEventListener('webglcontextrestored', () => { init(); canvas.dispatchEvent(new Event('gota:voltou')); });

  function ready() {
    if (dead || gl.isContextLost()) return false;
    if (u) return true;
    if (par && !gl.getProgramParameter(prog, par.COMPLETION_STATUS_KHR)) return false;
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      dead = true; console.error('gota:', gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(prog)); return false;
    }
    u = Object.fromEntries(UNIFORMS.map(n => [n, gl.getUniformLocation(prog, n)]));
    gl.useProgram(prog); gl.uniform1i(u.uPageA, 0); gl.uniform1i(u.uPageB, 1);
    return true;
  }

  let W = 1, H = 1, scale = 1;
  return {
    ready,
    get failed() { return dead; },
    resize(w, h, s) {
      W = w; H = h; scale = s;
      canvas.width = Math.max(1, Math.round(w * s)); canvas.height = Math.max(1, Math.round(h * s));
    },
    /** Máscara de tinta de uma página (canvas 2D, branco sobre preto). */
    page(id, source) {
      const t = pages.get(id) ?? gl.createTexture(); pages.set(id, t);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, source);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    },
    /** Apaga a máscara de uma página que saiu de cena. */
    drop(id) { const t = pages.get(id); if (t) { gl.deleteTexture(t); pages.delete(id); } },
    clear() { gl.disable(gl.SCISSOR_TEST); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT); },
    render(s) {
      if (!ready()) return false;
      this.clear();
      // só a caixa em volta da gota e da sombra
      let x0 = 1e5, y0 = 1e5, x1 = -1e5, y1 = -1e5;
      for (let i = 0; i < MAX_BALLS; i++) {
        const x = s.balls[i * 3], y = s.balls[i * 3 + 1], r = s.balls[i * 3 + 2];
        if (r <= 0.5) continue;
        const m = r + s.k * 2 + s.R * 0.12 + 2, sh = s.shadow > 0 ? s.R * 1.15 : 0;
        x0 = Math.min(x0, x - m); y0 = Math.min(y0, y - m); x1 = Math.max(x1, x + m + sh); y1 = Math.max(y1, y + m + sh);
      }
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W, x1); y1 = Math.min(H, y1);
      if (x1 <= x0 || y1 <= y0) return true;
      gl.enable(gl.SCISSOR_TEST);
      gl.scissor(Math.floor(x0 * scale), Math.floor((H - y1) * scale), Math.ceil((x1 - x0) * scale), Math.ceil((y1 - y0) * scale));
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(prog); gl.bindVertexArray(vao); gl.disable(gl.BLEND);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, pages.get(s.a.id) ?? blank);
      gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, pages.get(s.b.id) ?? blank);
      gl.uniform2f(u.uRes, W, H); gl.uniform1f(u.uPx, scale);
      gl.uniform3fv(u.uBall, s.balls);
      gl.uniform1f(u.uK, Math.max(s.k, 0.5)); gl.uniform1f(u.uR, Math.max(s.R, 1)); gl.uniform1f(u.uLift, s.lift);
      gl.uniform1f(u.uTime, s.time); gl.uniform4fv(u.uMat, s.mat); gl.uniform3fv(u.uInk, s.ink ?? [.004, .004, .006]);
      gl.uniform3fv(u.uBgA, s.a.bg); gl.uniform3fv(u.uFgA, s.a.fg); gl.uniform3fv(u.uBgB, s.b.bg); gl.uniform3fv(u.uFgB, s.b.fg);
      gl.uniform3fv(u.uWipe, s.wipe); gl.uniform4fv(u.uTap, s.tap);
      gl.uniform1f(u.uWobble, s.wobble); gl.uniform1f(u.uShadow, s.shadow);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return true;
    },
    destroy() { dead = true; gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}

/**
 * Pinta os textos marcados de um bloco numa máscara, palavra por palavra, na posição exata do DOM.
 * `origin` é o retângulo que corresponde ao canto da textura.
 */
export function inkMask(elements, origin, w, h, scale, bg = '#000', fg = '#fff') {
  const c = document.createElement('canvas');
  c.width = Math.round(w * scale); c.height = Math.round(h * scale);
  const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.scale(scale, scale); x.fillStyle = fg; x.textBaseline = 'alphabetic';
  const range = document.createRange(), spaced = 'letterSpacing' in x;
  for (const el of elements) {
    const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
    for (let node; (node = walker.nextNode());) {
      const st = getComputedStyle(node.parentElement);
      x.font = `${st.fontStyle} ${st.fontWeight} ${st.fontSize} ${st.fontFamily}`;
      if (spaced) x.letterSpacing = st.letterSpacing === 'normal' ? '0px' : st.letterSpacing;
      const asc = x.measureText('x').fontBoundingBoxAscent;
      for (const m of node.data.matchAll(spaced ? /\S+/g : /\S/g)) {   // sem letterSpacing no canvas: letra por letra
        range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
        const r = range.getBoundingClientRect();
        if (r.width) x.fillText(m[0], r.left - origin.left, r.top - origin.top + asc);
      }
    }
  }
  return c;
}
