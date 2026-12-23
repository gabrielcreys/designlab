/**
 * design-lab · voice glow
 * Brilho arco-íris na base de um campo "Ouvindo…" que sobe com a voz (efeito "Voice" do vídeo, 18–21 s).
 * Receita (c) de pesquisa/B-github.md, a partir do voice-glow do Libraries.dev (MIT):
 *  - nível = RMS × 5; três bandas 80–300 / 300–2000 / 2000–6000 Hz;
 *  - portão 0.015, saturação (1 − e^(−3t)) / (1 − e^(−3)), ataque 325 ms, soltura 860 ms;
 *  - parado, "respira" em 0.18 num ciclo de 5,2 s.
 * Libraries.dev: © 2026 Jakub Antalik, licença MIT. Texto da licença: CREDITOS.md.
 * O JS só escreve variáveis CSS (--lvl, --b1, --b2, --b3); a pintura é CSS (gradientes borrados).
 *
 *   import { voiceGlow } from '../lib/voice.js';
 *   const v = voiceGlow(host);
 *   v.simulate();         // envelope sintético de uma frase (sem microfone)
 *   await v.listen();     // microfone (pede permissão no clique)
 *   v.stop(); v.destroy();
 */
import { prefersReducedMotion, frameLoop } from './motion.js';

const sat = t => (1 - Math.exp(-3 * t)) / (1 - Math.exp(-3));

export function voiceGlow(host) {
  let lvl = 0, b = [0, 0, 0], src = null, raf = null, simT0 = 0, mode = 'idle';
  let audio = null;   // { ctx, an, stream, buf, freq }

  const follow = (cur, next, dt) => {
    const tau = next > cur ? 0.325 : 0.86;
    return cur + (next - cur) * (1 - Math.exp(-dt / tau));
  };
  function read(now) {
    if (mode === 'sim') {
      // "Oi, quero um filme de vinte segundos…": sílabas a ~4,5 Hz com pausas
      const t = (now - simT0) / 1000;
      if (t > 4.2) { mode = 'idle'; return [0, 0, 0, 0]; }
      const env = Math.max(0, Math.sin(t * Math.PI * 4.5)) * (0.55 + 0.45 * Math.sin(t * 1.7)) * (t % 1.6 < 1.25 ? 1 : 0.1);
      return [env, env * (0.8 + 0.2 * Math.sin(t * 9)), env * 0.9, env * (0.5 + 0.5 * Math.sin(t * 13))];
    }
    if (mode === 'mic' && audio) {
      const { an, buf, freq, ctx } = audio;
      an.getFloatTimeDomainData(buf);
      let s = 0; for (const v of buf) s += v * v;
      const rms = Math.sqrt(s / buf.length) * 5;
      an.getByteFrequencyData(freq);
      const hz = ctx.sampleRate / 2 / freq.length;
      const band = (a, z) => { let sum = 0, c = 0; for (let i = Math.floor(a / hz); i < Math.min(freq.length, z / hz); i++) { sum += freq[i]; c++; } return c ? (sum / c / 255) * 1.7 : 0; };
      const gate = rms < 0.015 ? 0 : rms;
      return [gate, band(80, 300), band(300, 2000), band(2000, 6000)];
    }
    return [0, 0, 0, 0];
  }
  const loop = frameLoop((dt, now) => {
    const [l, x, y, z] = read(now);
    lvl = follow(lvl, sat(Math.min(1, l)), dt);
    b = b.map((v, i) => follow(v, Math.min(1, [x, y, z][i]), dt));
    host.style.setProperty('--lvl', lvl.toFixed(3));
    host.style.setProperty('--b1', b[0].toFixed(3));
    host.style.setProperty('--b2', b[1].toFixed(3));
    host.style.setProperty('--b3', b[2].toFixed(3));
    if (mode === 'idle' && lvl < 0.002) { loop.stop(); host.dataset.voice = 'idle'; }
  }, { fps: 60 });

  host.classList.add('voice');
  host.dataset.voice = 'idle';

  return {
    simulate() {
      mode = 'sim'; simT0 = performance.now(); host.dataset.voice = 'on';
      if (prefersReducedMotion()) host.dataset.voice = 'calm';
      loop.start();
    },
    async listen() {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('sem microfone');
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const ctx = new AudioContext();
      const an = ctx.createAnalyser(); an.fftSize = 1024; an.smoothingTimeConstant = 0.5;
      ctx.createMediaStreamSource(stream).connect(an);   // nada vai para os alto-falantes
      audio = { ctx, an, stream, buf: new Float32Array(an.fftSize), freq: new Uint8Array(an.frequencyBinCount) };
      mode = 'mic'; host.dataset.voice = prefersReducedMotion() ? 'calm' : 'on';
      loop.start();
    },
    stop() {
      mode = 'idle';
      if (audio) { audio.stream.getTracks().forEach(t => t.stop()); audio.ctx.close(); audio = null; }
    },
    get listening() { return mode === 'mic'; },
    destroy() { this.stop(); loop.stop(); },
  };
}
