/* swarm-fx.js — painel HUD animado para enxames de agentes. Sem dependências.
   Uso: const fx = SwarmFX.mount(document.getElementById('app'), {title:'MEU ENXAME'});
        fx.signal('Curve inflow', 12.3); fx.decide({action:'BUY', label:'$ABC', note:'score alto', score:.82});
        fx.agent('judge', 'work', '35'); fx.log('Juiz aprovou $ABC'); fx.count(1325); fx.kpi('tp', '25%');
   Demo com dados falsos: SwarmFX.demo(fx). */
(function (g) {
  'use strict';
  const CSS = `
.sfx{--bg:#03070d;--panel:rgba(7,18,30,.78);--line:#123c4c;--cyan:#22e4ff;--gold:#ffc24a;--pink:#ff3d9a;--green:#3dffa8;--violet:#9b7bff;--text:#c4ecf7;--dim:#5f8c9b;
 font:12px/1.4 var(--font,ui-monospace,SFMono-Regular,Menlo,Consolas,monospace);color:var(--text);background:radial-gradient(ellipse at 50% 38%,color-mix(in srgb,var(--cyan) 12%,var(--bg)) 0%,var(--bg) 68%);
 display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2.3fr) minmax(0,1.15fr);grid-template-areas:"head head head" "kpi orb stack" "agents agents log" "foot foot foot";
 grid-template-rows:auto minmax(0,1fr) auto auto;gap:10px;padding:12px;min-height:100vh;box-sizing:border-box;position:relative;overflow:hidden}
.sfx *{box-sizing:border-box;min-width:0}
.sfx::before{content:"";position:absolute;inset:0;pointer-events:none;z-index:5;background:repeating-linear-gradient(0deg,transparent 0 2px,color-mix(in srgb,var(--cyan) 5%,transparent) 2px 3px);animation:sfx-scan 8s linear infinite}
.sfx::after{content:"";position:absolute;inset:0;pointer-events:none;background:linear-gradient(color-mix(in srgb,var(--cyan) 7%,transparent) 1px,transparent 1px) 0 0/40px 40px,linear-gradient(90deg,color-mix(in srgb,var(--cyan) 7%,transparent) 1px,transparent 1px) 0 0/40px 40px;mask:radial-gradient(ellipse at center,#000 30%,transparent 75%)}
.sfx section,.sfx header,.sfx footer{background:var(--panel);border:1px solid var(--line);border-radius:var(--rad,6px);padding:10px;position:relative;z-index:1;box-shadow:inset 0 0 24px color-mix(in srgb,var(--cyan) 6%,transparent)}
.sfx section::before{content:"";position:absolute;top:-1px;left:-1px;width:14px;height:14px;border-top:2px solid var(--cyan);border-left:2px solid var(--cyan);border-radius:6px 0 0 0}
.sfx h2{margin:0 0 8px;font-size:10px;letter-spacing:.12em;color:var(--cyan);font-weight:600}
.sfx h2::before{content:"◆ "}
.sfx-head{grid-area:head;display:flex;justify-content:space-between;align-items:center;gap:12px;border-left:3px solid var(--cyan)!important}
.sfx-head h1{margin:0;font-size:clamp(18px,3vw,28px);letter-spacing:.06em;color:color-mix(in srgb,var(--text) 45%,#fff);text-shadow:0 0 12px color-mix(in srgb,var(--cyan) 70%,transparent);animation:sfx-flick 6s infinite}
.sfx-head p{margin:2px 0 0;color:var(--dim);letter-spacing:.14em;font-size:10px}
.sfx-status{text-align:right;font-size:10px;color:var(--dim);letter-spacing:.1em}
.sfx-status b{color:var(--cyan);font-size:13px}
.sfx-dot{display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--green);box-shadow:0 0 10px var(--green);margin-right:6px;animation:sfx-blink 1.2s infinite}
.sfx-kpi{grid-area:kpi;display:flex;flex-direction:column;gap:8px}
.sfx-count{font-size:clamp(34px,5vw,48px);font-weight:700;line-height:1;background:linear-gradient(90deg,var(--pink),var(--violet),var(--cyan));-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 10px rgba(155,123,255,.5))}
.sfx-kgrid{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:6px}
.sfx-k{border:1px solid var(--line);border-radius:4px;padding:5px}
.sfx-k small{display:block;color:var(--dim);font-size:9px}
.sfx-k b{font-size:14px;color:#fff}
.sfx-obs{display:flex;flex-direction:column;gap:6px;margin-top:4px}
.sfx-o{border-left:2px solid var(--pink);padding-left:6px}
.sfx-o div{display:flex;justify-content:space-between;font-size:10px}
.sfx-o span{color:var(--dim)}
.sfx-o canvas{display:block;width:100%;height:24px}
.sfx-orb{grid-area:orb;min-height:440px;padding:0!important;overflow:hidden}
.sfx-orb canvas{position:absolute;inset:0;width:100%;height:100%}
.sfx-orb h2{position:absolute;top:10px;left:12px;z-index:2}
.sfx-orb-foot{position:absolute;bottom:8px;left:12px;right:12px;display:flex;justify-content:space-between;color:var(--dim);font-size:9px;letter-spacing:.1em;z-index:2}
.sfx-stack{grid-area:stack;display:flex;flex-direction:column;overflow:hidden;max-height:520px}
.sfx-rows{display:flex;flex-direction:column;gap:4px;overflow:hidden}
.sfx-row{display:grid;grid-template-columns:auto minmax(0,1fr) auto;gap:6px;align-items:center;padding:5px 6px;border:1px solid var(--line);border-radius:calc(var(--rad,6px)/2);background:rgba(255,255,255,.02);animation:sfx-in .5s ease-out,sfx-flash 1.2s ease-out}
.sfx-row .t{font-size:9px;padding:1px 5px;border-radius:2px;font-weight:700;color:#03070d}
.sfx-row .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sfx-row .n small{display:block;color:var(--dim);font-size:9px}
.sfx-row .s{font-size:11px;color:#fff}
.sfx-row i{grid-column:1/-1;height:2px;background:rgba(255,255,255,.07);display:block}
.sfx-row i::after{content:"";display:block;height:100%;width:var(--w);background:var(--c);box-shadow:0 0 6px var(--c);transition:width 1s}
.sfx-row.buy{--c:var(--green);border-color:color-mix(in srgb,var(--green) 50%,transparent)}.sfx-row.buy .t{background:var(--green)}
.sfx-row.skip{--c:var(--pink)}.sfx-row.skip .t{background:var(--pink)}
.sfx-row.block{--c:var(--gold)}.sfx-row.block .t{background:var(--gold)}
.sfx-agents{grid-area:agents}
.sfx-agrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:8px}
.sfx-a{--c:var(--cyan);border:1px solid var(--line);border-radius:4px;padding:8px 6px;text-align:center;transition:border-color .3s}
.sfx-a .ic{width:42px;height:42px;margin:0 auto 6px;display:grid;place-items:center;font-size:20px;border:1px solid var(--c);color:var(--c);border-radius:4px;background:color-mix(in srgb,var(--c) 12%,transparent)}
.sfx-a b{display:block;font-size:10px;letter-spacing:.1em}
.sfx-a span{color:var(--c);font-size:12px}
.sfx-a em{display:block;height:2px;margin-top:6px;background:rgba(255,255,255,.07);overflow:hidden;font-style:normal}
.sfx-a.work{border-color:var(--c);animation:sfx-pulse 1.1s ease-in-out infinite}
.sfx-a.work em::after{content:"";display:block;width:40%;height:100%;background:var(--c);animation:sfx-sweep .9s linear infinite}
.sfx-a.alert{--c:var(--pink);border-color:var(--pink);animation:sfx-shake .4s 2}
.sfx-log{grid-area:log;overflow:hidden}
.sfx-lines div{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:var(--dim);animation:sfx-type .6s steps(24)}
.sfx-lines div:first-child{color:var(--text)}
.sfx-lines time{color:var(--cyan);margin-right:6px}
.sfx-foot{grid-area:foot;display:flex;justify-content:space-between;color:var(--dim);font-size:10px;letter-spacing:.12em;padding:6px 10px!important}
.sfx-foot b{color:var(--cyan);font-weight:400}
/* variações: fundo, scanlines, entrada das decisões */
.sfx.noscan::before{display:none}
.sfx.bg-nada::after{display:none}
.sfx.bg-pontos::after{background:radial-gradient(color-mix(in srgb,var(--cyan) 22%,transparent) 1px,transparent 1.6px) 0 0/22px 22px}
.sfx.bg-hex::after{background:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='56' height='97'%3E%3Cpath d='M28 0L56 16v33L28 65 0 49V16zM28 65v32' fill='none' stroke='white' stroke-opacity='.08'/%3E%3C/svg%3E") 0 0/56px 97px}
.sfx.bg-estrelas::after{background:radial-gradient(1px 1px at 12% 22%,#fff9,transparent),radial-gradient(1px 1px at 67% 71%,#fff7,transparent),radial-gradient(1.5px 1.5px at 41% 48%,#fffa,transparent),radial-gradient(1px 1px at 86% 14%,#fff6,transparent),radial-gradient(1px 1px at 30% 88%,#fff5,transparent) 0 0/190px 190px;mask:none}
.sfx.in-fade .sfx-row{animation-name:sfx-fade,sfx-flash}
.sfx.in-zoom .sfx-row{animation-name:sfx-zoom,sfx-flash}
.sfx.in-glitch .sfx-row{animation-name:sfx-glitch,sfx-flash}
@keyframes sfx-fade{from{opacity:0;transform:translateY(-14px)}}
@keyframes sfx-zoom{from{opacity:0;transform:scale(.8)}}
@keyframes sfx-glitch{0%{opacity:0;clip-path:inset(0 0 100% 0);transform:skewX(20deg)}30%{opacity:1;clip-path:inset(40% 0 30% 0);transform:skewX(-10deg) translateX(6px)}60%{clip-path:inset(10% 0 55% 0);transform:translateX(-4px)}100%{clip-path:inset(0);transform:none}}
@keyframes sfx-scan{to{background-position:0 300px}}
@keyframes sfx-blink{50%{opacity:.3}}
@keyframes sfx-flick{0%,92%,100%{opacity:1}93%{opacity:.4}95%{opacity:1}96%{opacity:.6}}
@keyframes sfx-in{from{opacity:0;transform:translateX(40px)}}
@keyframes sfx-flash{from{background:color-mix(in srgb,var(--c) 30%,transparent)}}
@keyframes sfx-pulse{50%{box-shadow:0 0 18px color-mix(in srgb,var(--c) 60%,transparent),inset 0 0 12px color-mix(in srgb,var(--c) 25%,transparent)}}
@keyframes sfx-sweep{from{transform:translateX(-100%)}to{transform:translateX(250%)}}
@keyframes sfx-shake{25%{transform:translateX(-3px)}75%{transform:translateX(3px)}}
@keyframes sfx-type{from{max-width:0}to{max-width:100%}}
@media (max-width:860px){.sfx{grid-template-columns:minmax(0,1fr);grid-template-areas:"head" "orb" "kpi" "stack" "agents" "log" "foot"}.sfx-orb{min-height:340px}.sfx-stack{max-height:360px}}
@media (prefers-reduced-motion:reduce){.sfx *,.sfx::before{animation:none!important;transition:none!important}}`;

  const AGENTS = [
    // color: nome de cor da paleta (cyan, gold, pink, green, violet, text) ou um hex fixo
    { id: 'scout', name: 'SCOUT', icon: '◉', color: 'cyan' },
    { id: 'map', name: 'CARTÓGRAFO', icon: '◈', color: 'text' },
    { id: 'judge', name: 'JUIZ', icon: '⚖', color: 'violet' },
    { id: 'quant', name: 'QUANT', icon: 'Σ', color: 'gold' },
    { id: 'guard', name: 'GUARDA', icon: '⬢', color: 'pink' },
    { id: 'exec', name: 'EXECUTOR', icon: '⚡', color: 'green' }
  ];
  const OBS = ['Taxa de entrada', 'Fluxo da curva', 'Fluxo seguido', 'Risco do criador', 'Graduação', 'Fase do mercado'];
  const PALETTES = {
    neon: { bg: '#03070d', panel: 'rgba(7,18,30,.78)', line: '#123c4c', cyan: '#22e4ff', gold: '#ffc24a', pink: '#ff3d9a', green: '#3dffa8', violet: '#9b7bff', text: '#c4ecf7', dim: '#5f8c9b' },
    matrix: { bg: '#020803', panel: 'rgba(4,20,8,.8)', line: '#0f3d1a', cyan: '#39ff6a', gold: '#c8ff3d', pink: '#ff4f6d', green: '#00ff9c', violet: '#7dffb2', text: '#c9f7d2', dim: '#5f9a6b' },
    sangue: { bg: '#0a0204', panel: 'rgba(28,6,10,.8)', line: '#4a1420', cyan: '#ff3b4e', gold: '#ffb03b', pink: '#ff6fa8', green: '#7dff9a', violet: '#ff7b5c', text: '#ffd9dc', dim: '#a8686f' },
    ouro: { bg: '#090703', panel: 'rgba(26,20,8,.8)', line: '#4a3a14', cyan: '#ffd36b', gold: '#ffb020', pink: '#ff7a59', green: '#9dff7a', violet: '#e8c48a', text: '#fbedd0', dim: '#a8956a' },
    gelo: { bg: '#04080d', panel: 'rgba(10,20,32,.78)', line: '#1f3a52', cyan: '#9be8ff', gold: '#e9f6ff', pink: '#8aa8ff', green: '#7affe1', violet: '#c3b5ff', text: '#e2f3ff', dim: '#7590a8' },
    synthwave: { bg: '#0b0314', panel: 'rgba(28,8,40,.8)', line: '#4b1d63', cyan: '#00f0ff', gold: '#ffb347', pink: '#ff2bd6', green: '#5dff9e', violet: '#b26bff', text: '#f3dcff', dim: '#a07fb5' },
    toxico: { bg: '#060a02', panel: 'rgba(16,24,6,.8)', line: '#34480f', cyan: '#b6ff00', gold: '#ffe600', pink: '#ff5ee6', green: '#3dff6e', violet: '#d1ff8a', text: '#eaffc8', dim: '#8aa660' },
    brasa: { bg: '#0a0503', panel: 'rgba(24,10,6,.82)', line: '#4a2212', cyan: '#ff8a3d', gold: '#ffb020', pink: '#ff3b1f', green: '#ffd36b', violet: '#ff6a4d', text: '#ffe6d6', dim: '#a87a66' },
    hospital: { bg: '#05101a', panel: 'rgba(10,26,40,.8)', line: '#1d4058', cyan: '#4fd1c5', gold: '#f6c177', pink: '#f087a8', green: '#6ee7a8', violet: '#9fb7ff', text: '#e3f1f8', dim: '#7f9cae' }
  };
  const FONTS = { mono: 'ui-monospace,SFMono-Regular,Menlo,Consolas,monospace', courier: "'Courier New',Courier,monospace", lucida: "'Lucida Console',Monaco,monospace", sans: "system-ui,-apple-system,'Segoe UI',Roboto,sans-serif" };
  const SHAPES = ['esfera', 'galaxia', 'anel', 'helice', 'funil', 'cubo', 'teia', 'ferrofluido', 'chamas'];
  const BGS = ['grade', 'pontos', 'hex', 'estrelas', 'nada'];
  const ENTRADAS = ['slide', 'fade', 'zoom', 'glitch'];
  /* Nuvens de pontos 3D: (i, N, rnd) -> [x, y, z] dentro de ~[-1,1]. */
  const GEN = {
    esfera: (i, N) => { const y = 1 - 2 * (i + .5) / N, q = Math.sqrt(1 - y * y), t = i * 2.399963; return [Math.cos(t) * q, y, Math.sin(t) * q]; },
    galaxia: (i, N, r) => { const t = r() ** .8, a = t * 7 + (i % 3) * 2.094 + (r() - .5) * .5 / (t + .3); return [Math.cos(a) * t * 1.15, (r() - .5) * .12 * (1.2 - t), Math.sin(a) * t * 1.15]; },
    anel: (i, N, r) => { const u = r() * 6.283, v = r() * 6.283, c = .78 + .24 * Math.cos(v); return [c * Math.cos(u), .24 * Math.sin(v), c * Math.sin(u)]; },
    helice: (i, N, r) => { const y = r() * 2 - 1, a = y * 7 + (i % 2) * Math.PI, k = i % 5 ? 1 : r() * 2 - 1; return [Math.cos(a) * .45 * k, y, Math.sin(a) * .45 * k]; },
    funil: (i, N, r) => { const y = r() * 2 - 1, q = .12 + .9 * ((y + 1) / 2) ** 2, a = r() * 6.283; return [Math.cos(a) * q, -y, Math.sin(a) * q]; },
    cubo: (i, N, r) => { const e = [r() * 2 - 1, r() < .5 ? -1 : 1, r() < .5 ? -1 : 1], k = i % 3; return [e[k] * .72, e[(k + 1) % 3] * .72, e[(k + 2) % 3] * .72]; }
  };
  /* PRNG determinístico a partir de texto: a mesma seed gera sempre a mesma variação. */
  function rng(seed) {
    let h = 1779033703 ^ seed.length;
    for (const ch of seed) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = Math.imul(h ^ h >>> 16, 2246822507); h = Math.imul(h ^ h >>> 13, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
  }
  function variant(seed) {
    const r = rng(String(seed)), pick = a => a[r() * a.length | 0];
    return { seed: String(seed), orb: pick(SHAPES), palette: pick(Object.keys(PALETTES)), bg: pick(BGS), entrada: pick(ENTRADAS), font: pick(Object.keys(FONTS)),
      rad: pick([0, 3, 6, 12]), scan: r() < .6, density: Math.round(350 + r() * 550), speed: +(.0008 + r() * .005).toFixed(4), tilt: +(.1 + r() * .5).toFixed(2) };
  }
  const rgb = h => { h = h.trim().replace('#', ''); return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16) || 0).join(','); };
  const REDUCE = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const bz = (a, b, c, d, t) => { const u = 1 - t; return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d; };

  /* Corpo "nuvem": pontos 3D girando (esfera, galáxia, anel, hélice, funil, cubo). */
  function Cloud(ctx, shape, o, pal) {
    const N = REDUCE ? Math.min(260, o.density) : o.density, pts = [], gen = GEN[shape] || GEN.esfera, ct = Math.cos(o.tilt), st = Math.sin(o.tilt);
    let rot = 0;
    for (let i = 0; i < N; i++) { const [x, y, z] = gen(i, N, Math.random); pts.push({ x, y, z, h: 0 }); }
    function proj(p, G) {
      const c = Math.cos(rot), s = Math.sin(rot), x = p.x * c - p.z * s, z = p.x * s + p.z * c;
      const y = p.y * ct - z * st, z2 = p.y * st + z * ct, k = 2.6 / (2.6 + z2);
      return { x: G.cx + x * G.R * k, y: G.cy + y * G.R * k, z: z2, k };
    }
    return {
      n: N,
      target: (i, G) => proj(pts[i], G),
      hit(i) { for (let k = -3; k <= 3; k++) { const p = pts[(i + k * 13 + N * 7) % N]; p.h = Math.max(p.h, 1 - Math.abs(k) * .25); } },
      draw(G) {
        const halo = ctx.createRadialGradient(G.cx, G.cy, 0, G.cx, G.cy, G.R * 1.5);
        halo.addColorStop(0, `rgba(${pal.gold},.28)`); halo.addColorStop(.5, `rgba(${pal.cyan},.05)`); halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo; ctx.fillRect(G.cx - G.R * 2, G.cy - G.R * 2, G.R * 4, G.R * 4);
        rot += REDUCE ? 0 : o.speed;
        for (const p of pts) {
          const q = proj(p, G), a = .28 + .7 * (1 - (q.z + 1) / 2), sz = (1.2 + p.h * 2.6) * q.k;
          p.h *= .95;
          ctx.fillStyle = p.h > .05 ? `rgba(${pal.gold},${Math.min(1, a + p.h).toFixed(2)})` : `rgba(${pal.text},${a.toFixed(2)})`;
          ctx.fillRect(q.x - sz / 2, q.y - sz / 2, sz, sz);
        }
      }
    };
  }

  /* Aranha neon desenhada no canvas, olhando para +x; ph anima as patas. */
  function drawSpider(ctx, x, y, ang, c, ph, sc) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(sc, sc);
    ctx.globalCompositeOperation = 'source-over';
    ctx.strokeStyle = c; ctx.fillStyle = c; ctx.lineWidth = 1.1; ctx.lineCap = 'round'; ctx.shadowColor = c; ctx.shadowBlur = 8;
    for (const side of [-1, 1]) for (let i = 0; i < 4; i++) {
      const a = side * (.22 + i * .23 + Math.sin(ph + i * 1.7 + (side > 0 ? Math.PI : 0)) * .07) * Math.PI;
      const kx = Math.cos(a) * 6, ky = Math.sin(a) * 6 - 2.5, b = a + side * .5;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(kx, ky); ctx.lineTo(kx + Math.cos(b) * 6, ky + Math.sin(b) * 6 + 3); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(-6, 0, 5.5, 4.2, 0, 0, 6.283); ctx.fill();
    ctx.beginPath(); ctx.arc(1.5, 0, 2.8, 0, 6.283); ctx.fill();
    ctx.shadowBlur = 0; ctx.fillStyle = '#03070d';
    ctx.beginPath(); ctx.ellipse(-6.5, 0, 1.6, 2.4, 0, 0, 6.283); ctx.fill();
    ctx.restore();
  }

  /* Corpo "ferrofluido": gosma preta brilhante com espinhos pulsando e tentáculos que agarram os sinais. */
  function Ferro(ctx, pal) {
    const T_N = 9, S_N = 26, tent = [], spikes = [];
    for (let i = 0; i < T_N; i++) tent.push({ a: i / T_N * 6.283 + Math.random() * .4, ext: 0, tip: { x: 0, y: 0 }, ph: Math.random() * 9 });
    for (let j = 0; j < S_N; j++) spikes.push({ a: j / S_N * 6.283, h: 0, ph: Math.random() * 9 });
    const wrap = d => Math.atan2(Math.sin(d), Math.cos(d));
    function radius(th, G, T) {
      let r = G.R * .5 * (1 + .06 * Math.sin(3 * th + T * 1.1) + .04 * Math.sin(5 * th - T * 1.7));
      for (const sp of spikes) { const d = wrap(th - sp.a), hgt = .25 + .25 * Math.sin(T * 2 + sp.ph) + sp.h; r += G.R * .2 * hgt * Math.exp(-d * d / .004); }
      return r;
    }
    return {
      n: T_N,
      target: i => tent[i % T_N].tip,
      hit(i) {
        const t = tent[i % T_N]; t.ext = 1;
        for (const sp of spikes) if (Math.abs(wrap(sp.a - t.a)) < .5) sp.h = Math.min(1.2, sp.h + .6);
      },
      draw(G, T) {
        const halo = ctx.createRadialGradient(G.cx, G.cy, G.R * .3, G.cx, G.cy, G.R * 1.6);
        halo.addColorStop(0, `rgba(${pal.cyan},.22)`); halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo; ctx.fillRect(G.cx - G.R * 2, G.cy - G.R * 2, G.R * 4, G.R * 4);
        ctx.globalCompositeOperation = 'source-over';
        // tentáculos: curvas afinando, desenhadas antes do corpo
        for (const t of tent) {
          if (!REDUCE) t.ext *= .97;
          const L = G.R * (.85 + .3 * Math.sin(T * 1.3 + t.ph) + t.ext * .75), a = t.a + Math.sin(T * .6 + t.ph) * .25;
          const bx = G.cx + Math.cos(a) * G.R * .45, by = G.cy + Math.sin(a) * G.R * .45;
          const tx = G.cx + Math.cos(a) * L, ty = G.cy + Math.sin(a) * L;
          const w = Math.sin(T * 2.2 + t.ph) * G.R * .25, nx = -Math.sin(a), ny = Math.cos(a);
          const c1x = bx + (tx - bx) * .35 + nx * w, c1y = by + (ty - by) * .35 + ny * w, c2x = bx + (tx - bx) * .7 - nx * w, c2y = by + (ty - by) * .7 - ny * w;
          t.tip = { x: tx, y: ty };
          ctx.lineCap = 'round';
          // 2 passadas (contorno inteiro, depois o preto) para o tentáculo sair liso, sem gomos
          for (const [extra, cor] of [[2, `rgba(${pal.cyan},${(.35 + t.ext * .5).toFixed(2)})`], [0, '#020306']]) {
            ctx.strokeStyle = cor;
            let px = bx, py = by;
            for (let k = 1; k <= 14; k++) {
              const u = k / 14, x = bz(bx, c1x, c2x, tx, u), y = bz(by, c1y, c2y, ty, u);
              ctx.lineWidth = Math.max(.8, G.R * .11 * (1 - u) ** 1.3) + extra;
              ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
              px = x; py = y;
            }
          }
        }
        // corpo com espinhos
        ctx.beginPath();
        for (let k = 0; k <= 180; k++) { const th = k / 180 * 6.283, r = radius(th, G, T); k ? ctx.lineTo(G.cx + Math.cos(th) * r, G.cy + Math.sin(th) * r) : ctx.moveTo(G.cx + Math.cos(th) * r, G.cy + Math.sin(th) * r); }
        ctx.closePath();
        const body = ctx.createRadialGradient(G.cx - G.R * .15, G.cy - G.R * .2, G.R * .05, G.cx, G.cy, G.R * .8);
        body.addColorStop(0, '#1b2430'); body.addColorStop(.45, '#05070b'); body.addColorStop(1, '#000');
        ctx.fillStyle = body; ctx.fill();
        ctx.lineWidth = 1.5; ctx.strokeStyle = `rgba(${pal.cyan},.65)`; ctx.shadowColor = `rgb(${pal.cyan})`; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
        // brilho especular que escorre
        const hx = G.cx - G.R * (.18 + .04 * Math.sin(T * .9)), hy = G.cy - G.R * (.22 + .03 * Math.cos(T * .7));
        const spec = ctx.createRadialGradient(hx, hy, 0, hx, hy, G.R * .22);
        spec.addColorStop(0, 'rgba(255,255,255,.55)'); spec.addColorStop(.4, `rgba(${pal.cyan},.18)`); spec.addColorStop(1, 'transparent');
        ctx.fillStyle = spec; ctx.beginPath(); ctx.ellipse(hx, hy, G.R * .22, G.R * .12, -.5, 0, 6.283); ctx.fill();
        for (const sp of spikes) if (!REDUCE) sp.h *= .96;
        ctx.globalCompositeOperation = 'lighter';
      }
    };
  }

  /* Corpo "chamas": fogueira de partículas (sprites), brasas e fumaça; cada sinal que chega aviva o fogo naquele ponto. */
  function Fire(ctx, pal) {
    const sprite = c => {
      const cv = document.createElement('canvas'); cv.width = cv.height = 64;
      const x = cv.getContext('2d'), gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, `rgba(${c},1)`); gr.addColorStop(.4, `rgba(${c},.45)`); gr.addColorStop(1, `rgba(${c},0)`);
      x.fillStyle = gr; x.fillRect(0, 0, 64, 64); return cv;
    };
    const SP = [sprite('255,248,230'), sprite(pal.gold), sprite(pal.pink), sprite('60,58,66')];
    const parts = [], SLOTS = 24, MAX = REDUCE ? 160 : 560, pend = [];
    const base = (k, G) => { const a = (k + .5) / SLOTS * 2 - 1; return { x: G.cx + a * G.R * .75, y: G.cy + G.R * .55 - (1 - a * a) * G.R * .08 }; };
    function spawn(G, x, y, big) {
      if (parts.length >= MAX) return;
      const c = 1 - Math.min(1, Math.abs(x - G.cx) / (G.R * .8));
      parts.push({ x, y, vx: (Math.random() - .5) * .6, vy: -(1.1 + Math.random() * 1.5 + c * 2.4) * (big ? 1.4 : 1), life: 0, sp: .011 + Math.random() * .012,
        s: G.R * (.06 + Math.random() * .07 + c * .05) * (big ? 1.3 : 1), ph: Math.random() * 9, ember: Math.random() < .08 });
    }
    return {
      n: SLOTS,
      target: (i, G) => base(i % SLOTS, G),
      hit(i) { pend.push(i % SLOTS); },
      draw(G, T) {
        const sc = G.R / 150, by = G.cy + G.R * .55;
        const bed = ctx.createRadialGradient(G.cx, by, 0, G.cx, by, G.R);
        bed.addColorStop(0, `rgba(${pal.gold},.5)`); bed.addColorStop(.45, `rgba(${pal.pink},.16)`); bed.addColorStop(1, 'transparent');
        ctx.fillStyle = bed; ctx.fillRect(G.cx - G.R * 1.3, by - G.R, G.R * 2.6, G.R * 2);
        if (!REDUCE) for (let k = 0; k < 5; k++) spawn(G, G.cx + (Math.random() + Math.random() + Math.random() - 1.5) / 1.5 * G.R * .72, by + (Math.random() - .5) * G.R * .06);
        while (pend.length) { const b = base(pend.pop(), G); for (let k = 0; k < 16; k++) spawn(G, b.x + (Math.random() - .5) * G.R * .12, b.y, true); }
        for (let i = parts.length - 1; i >= 0; i--) {
          const p = parts[i];
          p.life += p.ember ? p.sp * .6 : p.sp;
          if (p.life >= 1) { parts.splice(i, 1); continue; }
          p.x += (p.vx + Math.sin(T * 3 + p.ph + p.life * 6) * .7) * sc; p.y += p.vy * sc * (1 + p.life * (p.ember ? 2 : .6)); p.vx *= .99;
          if (p.ember) {
            ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = (1 - p.life) * (.6 + .4 * Math.sin(T * 30 + p.ph));
            ctx.fillStyle = `rgb(${pal.gold})`; ctx.fillRect(p.x - 1, p.y - 1, 2.2, 2.2); continue;
          }
          const k = p.life < .1 ? 0 : p.life < .45 ? 1 : p.life < .75 ? 2 : 3, sz = p.s * (k === 3 ? 1 + p.life : 1 - p.life * .5);
          ctx.globalCompositeOperation = k === 3 ? 'source-over' : 'lighter';
          ctx.globalAlpha = k === 3 ? (1 - p.life) * .45 : (1 - p.life) * (k ? .5 : .35);
          ctx.drawImage(SP[k], p.x - sz, p.y - sz, sz * 2, sz * 2);
        }
        ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'lighter';
      }
    };
  }

  /* Corpo "teia": uma aranha por agente anda pelos fios e tece; handoff = fio de seda entre aranhas. */
  function Web(ctx, agents, pal) {
    const S = 14, RN = 8, TAU = 6.2832, nodes = [{ a: 0, r: 0, h: 0 }], segs = [], adj = [[]], links = [];
    const id = (k, s) => 1 + k * S + ((s % S) + S) % S;
    for (let k = 0; k < RN; k++) for (let s = 0; s < S; s++) { nodes.push({ a: s / S * TAU + (Math.random() - .5) * .12, r: (k + 1) / RN * (1 + (Math.random() - .5) * .08), h: 0 }); adj.push([]); }
    const join = (a, b, w = 0) => { adj[a].push(segs.length); adj[b].push(segs.length); segs.push({ a, b, w, from: a, fade: 1, br: 0 }); };
    // raios já prontos; as aranhas tecem a espiral
    for (let s = 0; s < S; s++) { join(0, id(0, s), 1); for (let k = 0; k < RN; k++) { if (k < RN - 1) join(id(k, s), id(k + 1, s), 1); join(id(k, s), id(k, s + 1)); } }
    const pos = (n, G, T) => { const p = nodes[n], a = p.a + Math.sin(T * .7 + p.r * 3) * .015 * p.r, R = G.R * 1.4; return { x: G.cx + Math.cos(a) * p.r * R, y: G.cy + Math.sin(a) * p.r * R * .9 }; };
    const spiders = agents.slice(0, 8).map((a, i) => ({ c: pal[a.color] ? `rgb(${pal[a.color]})` : a.color || `rgb(${pal.cyan})`, at: id(RN - 1, i * 2 + 1), seg: -1, t: 0, busy: 0, x: 0, y: 0, ang: 0, ph: i * 2 }));
    function choose(sp) {
      const opts = adj[sp.at], open = opts.filter(i => segs[i].w < 1), pick = open.length && Math.random() < .85 ? open : opts;
      sp.seg = pick[Math.random() * pick.length | 0];
      const s = segs[sp.seg]; sp.dst = s.a === sp.at ? s.b : s.a; sp.t = 0;
      if (s.w < 1) { s.from = sp.at; s.w = 0; s.br = 0; s.fade = 1; }
    }
    return {
      n: nodes.length,
      target: (i, G, T) => pos(i, G, T),
      hit(i) { nodes[i].h = 1; },
      link(i) { if (!spiders.length) return; const k = i % spiders.length; links.push({ i: k, j: (k + 1) % spiders.length, life: 1 }); spiders[k].busy = 3; },
      draw(G, T) {
        const halo = ctx.createRadialGradient(G.cx, G.cy, 0, G.cx, G.cy, G.R * 1.6);
        halo.addColorStop(0, `rgba(${pal.cyan},.16)`); halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo; ctx.fillRect(G.cx - G.R * 2, G.cy - G.R * 2, G.R * 4, G.R * 4);
        ctx.lineWidth = .8;
        for (const s of segs) {
          if (s.w <= 0) continue;
          const A = pos(s.from, G, T), B = pos(s.from === s.a ? s.b : s.a, G, T);
          ctx.strokeStyle = `rgba(${pal.text},${(.32 * s.fade).toFixed(3)})`;
          ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * s.w, A.y + (B.y - A.y) * s.w); ctx.stroke();
          if (s.br) { s.fade -= .02; if (s.fade <= 0) { s.w = 0; s.fade = 1; s.br = 0; } }
        }
        if (!REDUCE && Math.random() < .015) { const s = segs[Math.random() * segs.length | 0]; if (s.w >= 1) s.br = 1; }
        nodes.forEach((p, n) => {
          if (p.h < .03) return;
          const q = pos(n, G, T); ctx.fillStyle = `rgba(${pal.gold},${p.h.toFixed(2)})`;
          ctx.beginPath(); ctx.arc(q.x, q.y, 1.2 + p.h * 3, 0, 6.283); ctx.fill(); p.h *= .96;
        });
        for (let i = links.length - 1; i >= 0; i--) {
          const l = links[i], a = spiders[l.i], b = spiders[l.j], mx = (a.x + b.x) / 2 + (G.cx - (a.x + b.x) / 2) * .5, my = (a.y + b.y) / 2 + (G.cy - (a.y + b.y) / 2) * .5;
          ctx.strokeStyle = a.c; ctx.globalAlpha = l.life * .8; ctx.lineWidth = 1.2;
          ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mx, my, b.x, b.y); ctx.stroke();
          const t = 1 - l.life, u = 1 - t; ctx.globalAlpha = 1; ctx.fillStyle = '#fff';
          ctx.fillRect(u * u * a.x + 2 * u * t * mx + t * t * b.x - 2, u * u * a.y + 2 * u * t * my + t * t * b.y - 2, 4, 4);
          l.life -= .012; if (l.life <= 0) links.splice(i, 1);
        }
        ctx.globalAlpha = 1;
        const sc = Math.max(.7, Math.min(1.3, G.R / 120));
        for (const sp of spiders) {
          if (sp.seg < 0) choose(sp);
          const s = segs[sp.seg], A = pos(sp.at, G, T), B = pos(sp.dst, G, T);
          if (!REDUCE) sp.t = Math.min(1, sp.t + .02 * (sp.busy ? 2.2 : 1));
          if (s.from === sp.at && s.w < 1) {
            s.w = Math.max(s.w, sp.t);
            ctx.strokeStyle = sp.c; ctx.lineWidth = 1.3; ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(A.x + (B.x - A.x) * sp.t, A.y + (B.y - A.y) * sp.t); ctx.stroke();
          }
          sp.x = A.x + (B.x - A.x) * sp.t; sp.y = A.y + (B.y - A.y) * sp.t; sp.ang = Math.atan2(B.y - A.y, B.x - A.x);
          drawSpider(ctx, sp.x, sp.y, sp.ang, sp.c, T * 14 + sp.ph, sc);
          ctx.globalCompositeOperation = 'lighter';
          if (sp.t >= 1) { sp.at = sp.dst; sp.seg = -1; if (sp.busy) sp.busy--; }
        }
      }
    };
  }

  /* A "orb": corpo (esfera ou teia); sinais entram pela esquerda, decisões saem pela direita. */
  function Orb(cv, o) {
    const cs = getComputedStyle(cv), pal = {}, ctx = cv.getContext('2d'), flows = [];
    for (const k of ['cyan', 'gold', 'pink', 'green', 'violet', 'text']) pal[k] = rgb(cs.getPropertyValue('--' + k) || '#ffffff');
    const body = o.orb === 'teia' ? Web(ctx, o.agents, pal) : o.orb === 'ferrofluido' ? Ferro(ctx, pal) : o.orb === 'chamas' ? Fire(ctx, pal) : Cloud(ctx, o.orb, o, pal);
    const col = k => `rgba(${pal[k] || pal.gold},A)`;
    let W = 0, H = 0, T = 0, alive = true;
    const fit = () => {
      const d = Math.min(g.devicePixelRatio || 1, 2);
      W = cv.clientWidth; H = cv.clientHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    };
    const ro = new ResizeObserver(fit); ro.observe(cv); fit();
    function frame() {
      if (!alive) return;
      const G = { cx: W * .5, cy: H * .52, R: Math.min(W, H) * .3 };
      T += 1 / 60;
      ctx.globalCompositeOperation = 'source-over'; ctx.clearRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';
      body.draw(G, T);
      ctx.globalCompositeOperation = 'lighter';
      for (let i = flows.length - 1; i >= 0; i--) {
        const f = flows[i]; f.t = Math.min(1, f.t + f.sp);
        let x, y;
        if (f.in) {
          const e = body.target(f.ti, G, T);
          x = bz(-10, W * .2, G.cx - G.R * 1.4, e.x, f.t); y = bz(f.y0 * H, f.y0 * H, G.cy + f.bend * G.R, e.y, f.t);
        } else {
          x = bz(G.cx, G.cx + G.R * 1.5, W * .85, W + 10, f.t); y = bz(G.cy, G.cy + f.bend * G.R, f.y0 * H, f.y0 * H, f.t);
        }
        f.tr.push(x, y); if (f.tr.length > 28) f.tr.splice(0, 2);
        ctx.lineWidth = 1.3;
        for (let j = 2; j < f.tr.length; j += 2) {
          ctx.strokeStyle = f.c.replace('A', (j / f.tr.length * .9).toFixed(2));
          ctx.beginPath(); ctx.moveTo(f.tr[j - 2], f.tr[j - 1]); ctx.lineTo(f.tr[j], f.tr[j + 1]); ctx.stroke();
        }
        ctx.fillStyle = f.c.replace('A', '1'); ctx.fillRect(x - 1.5, y - 1.5, 3, 3);
        if (f.t >= 1) { if (f.in) body.hit(f.ti); flows.splice(i, 1); }
      }
      requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
    const add = (o) => { if (flows.length < 160) flows.push(Object.assign({ t: 0, tr: [], bend: Math.random() - .5 }, o)); };
    return {
      inflow(color = col('gold')) { add({ in: 1, y0: .08 + Math.random() * .84, ti: Math.random() * body.n | 0, sp: .006 + Math.random() * .008, c: color }); },
      outflow(color = col('green'), y0 = .15) { add({ in: 0, y0, sp: .01 + Math.random() * .006, c: color }); },
      col,
      link(i) { if (body.link) body.link(i); },
      destroy() { alive = false; ro.disconnect(); }
    };
  }

  function spark(cv, data, color) {
    const d = Math.min(g.devicePixelRatio || 1, 2), w = cv.clientWidth, h = cv.clientHeight, c = cv.getContext('2d');
    if (!w) return;
    cv.width = w * d; cv.height = h * d; c.setTransform(d, 0, 0, d, 0, 0);
    const mn = Math.min(...data), mx = Math.max(...data), r = mx - mn || 1;
    c.strokeStyle = color; c.lineWidth = 1.4; c.shadowColor = color; c.shadowBlur = 6; c.beginPath();
    data.forEach((v, i) => { const x = i / (data.length - 1) * w, y = h - 2 - (v - mn) / r * (h - 4); i ? c.lineTo(x, y) : c.moveTo(x, y); });
    c.stroke();
  }

  function tween(el, to, ms = 900) {
    const from = +el.dataset.v || 0, t0 = performance.now(); el.dataset.v = to;
    if (REDUCE) { el.textContent = to.toLocaleString('pt-BR'); return; }
    const step = t => { const k = Math.min(1, (t - t0) / ms), e = 1 - (1 - k) ** 3; el.textContent = Math.round(from + (to - from) * e).toLocaleString('pt-BR'); if (k < 1) requestAnimationFrame(step); };
    requestAnimationFrame(step);
  }

  function mount(root, cfg = {}) {
    cfg = Object.assign({ density: 700, speed: .0028, tilt: .35, rad: 6, title: 'OMNI SWARM', subtitle: 'REDE AUTÔNOMA DE AGENTES', status: 'SISTEMA ATIVO / 24-7', counterLabel: 'sinais processados',
      orb: 'esfera', agents: AGENTS, observables: OBS, kpis: [['tp', 'Alvo', '25%'], ['sl', 'Stop', '50%'], ['hit', 'Acerto', '—']], maxRows: 12, maxLog: 7 }, cfg);
    if (!document.getElementById('sfx-css')) { const s = document.createElement('style'); s.id = 'sfx-css'; s.textContent = CSS; document.head.appendChild(s); }
    const prev = { cls: root.className, css: root.style.cssText };
    const pal = typeof cfg.palette === 'object' ? cfg.palette : PALETTES[cfg.palette];
    if (pal) for (const [k, v] of Object.entries(pal)) root.style.setProperty('--' + k, v);
    root.style.setProperty('--font', FONTS[cfg.font] || cfg.font || FONTS.mono);
    root.style.setProperty('--rad', (+cfg.rad || 0) + 'px');
    root.classList.add('sfx', 'bg-' + (cfg.bg || 'grade'), 'in-' + (cfg.entrada || 'slide'));
    if (cfg.scan === false) root.classList.add('noscan');
    root.innerHTML = `
<header class="sfx-head"><div><h1>${esc(cfg.title)}</h1><p>${esc(cfg.subtitle)}</p></div>
 <div class="sfx-status"><span class="sfx-dot"></span>${esc(cfg.status)}<br><b class="sfx-clock">--:--:--</b></div></header>
<section class="sfx-kpi"><h2>NÚCLEO</h2><div class="sfx-count">0</div><small style="color:var(--dim)">${esc(cfg.counterLabel)}</small>
 <div class="sfx-kgrid">${cfg.kpis.map(([k, l, v]) => `<div class="sfx-k" data-k="${esc(k)}"><small>${esc(l)}</small><b>${esc(v)}</b></div>`).join('')}</div>
 <h2 style="margin-top:6px">OBSERVÁVEIS</h2><div class="sfx-obs">${cfg.observables.map((o, i) => `<div class="sfx-o" data-i="${i}"><div><span>${esc(o)}</span><b>—</b></div><canvas></canvas></div>`).join('')}</div></section>
<section class="sfx-orb"><h2>${esc(cfg.orbTitle || (cfg.orb === 'teia' ? 'A TEIA · AGENTES TECENDO LIGAÇÕES' : 'A ORB · SINAIS → ESTADOS → DECISÃO'))}</h2><canvas></canvas>
 <div class="sfx-orb-foot"><span>▸ OBSERVAÇÕES ENTRAM</span><span>DECISÕES SAEM ▸</span></div></section>
<section class="sfx-stack"><h2>PILHA DE DECISÕES</h2><div class="sfx-rows"></div></section>
<section class="sfx-agents"><h2>AGENTES</h2><div class="sfx-agrid">${cfg.agents.map(a => `<div class="sfx-a" data-id="${esc(a.id)}" style="--c:${esc(PALETTES.neon[a.color] ? `var(--${a.color})` : a.color || 'var(--cyan)')}"><div class="ic">${esc(a.icon)}</div><b>${esc(a.name)}</b><span>—</span><em></em></div>`).join('')}</div></section>
<section class="sfx-log"><h2>ÚLTIMAS AÇÕES</h2><div class="sfx-lines"></div></section>
<footer class="sfx-foot"><span>${esc(cfg.title)} / ${esc(cfg.subtitle)}</span><b>${esc(cfg.status)}</b></footer>`;
    const $ = s => root.querySelector(s);
    const orb = Orb($('.sfx-orb canvas'), cfg);
    const series = cfg.observables.map(() => { let v = 50; return Array.from({ length: 40 }, () => (v += Math.random() * 10 - 5)); });
    const clock = setInterval(() => { $('.sfx-clock').textContent = new Date().toLocaleTimeString('pt-BR'); }, 1000);
    const agentEl = id => root.querySelector(`.sfx-a[data-id="${g.CSS.escape(id)}"]`);
    const api = {
      orb,
      count(n) { tween($('.sfx-count'), n); },
      kpi(k, v) { const e = root.querySelector(`.sfx-k[data-k="${g.CSS.escape(k)}"] b`); if (e) e.textContent = v; },
      signal(name, value, color = orb.col('gold')) {
        let i = typeof name === 'number' ? name : cfg.observables.indexOf(name);
        if (i < 0) return;
        const row = root.querySelector(`.sfx-o[data-i="${i}"]`), s = series[i];
        s.push(+value); s.shift(); row.querySelector('b').textContent = value;
        spark(row.querySelector('canvas'), s, getComputedStyle(root).getPropertyValue('--pink').trim() || '#ff3d9a');
        orb.inflow(color);
      },
      decide({ action = 'SKIP', label = '', note = '', score = 0 }) {
        const a = String(action).toLowerCase(), box = $('.sfx-rows'), r = document.createElement('div');
        r.className = 'sfx-row ' + (['buy', 'skip', 'block'].includes(a) ? a : 'skip');
        r.innerHTML = `<span class="t">${esc(action)}</span><span class="n">${esc(label)}<small>${esc(note)}</small></span><span class="s">${(+score).toFixed(2)}</span><i style="--w:0%"></i>`;
        box.prepend(r); requestAnimationFrame(() => r.querySelector('i').style.setProperty('--w', Math.round(score * 100) + '%'));
        while (box.children.length > cfg.maxRows) box.lastChild.remove();
        orb.outflow(orb.col(a === 'buy' ? 'green' : a === 'block' ? 'gold' : 'pink'), .12 + Math.random() * .2);
      },
      agent(id, state = 'idle', value) {
        const e = agentEl(id); if (!e) return;
        if (state === 'work' && !e.classList.contains('work')) orb.link(cfg.agents.findIndex(a => a.id === id));
        e.classList.remove('work', 'alert'); if (state !== 'idle') e.classList.add(state);
        if (value !== undefined) e.querySelector('span').textContent = value;
      },
      log(text) {
        const box = $('.sfx-lines'), d = document.createElement('div');
        d.innerHTML = `<time>${new Date().toLocaleTimeString('pt-BR')}</time>${esc(text)}`;
        box.prepend(d); while (box.children.length > cfg.maxLog) box.lastChild.remove();
      },
      destroy() { orb.destroy(); clearInterval(clock); clearInterval(api._demo); root.innerHTML = ''; root.className = prev.cls; root.style.cssText = prev.css; }
    };
    return api;
  }

  /* Dados falsos para ver o painel vivo. Troque pelos eventos reais do seu enxame. */
  function demo(fx, ms = 900) {
    const syms = ['$SNAMAX', '$DOGLORD', '$MEDUSA', '$YOLPUP', '$MOGJET', '$STONDOG', '$SHUNTAO', '$SLURPU', '$FLUPUP', '$MONEIT'];
    const notes = ['curva 21%', 'carteira nova', 'bundle 4%', 'criador limpo', 'liquidez ok', 'volume falso'];
    const pipe = ['scout', 'map', 'judge', 'quant', 'guard', 'exec'];
    let n = 1200, step = 0, hit = 0, total = 0;
    const tick = () => {
      for (let i = 0; i < 6; i++) fx.signal(i, (Math.random() * 100).toFixed(1));
      for (let i = 0; i < 4; i++) fx.orb.inflow(fx.orb.col(Math.random() < .3 ? 'cyan' : 'gold'));
      n += 3 + (Math.random() * 9 | 0); fx.count(n);
      const cur = pipe[step % pipe.length];
      const vals = [n % 97, (n - 70).toLocaleString('pt-BR'), 30 + n % 12, 90 + n % 9, (60 + n % 30) + '%', (1 + n % 5 / 10).toFixed(1) + '%'];
      pipe.forEach((id, i) => fx.agent(id, id === cur ? 'work' : 'idle', vals[i]));
      if (cur === 'guard' && Math.random() < .3) { fx.agent('guard', 'alert'); fx.log('GUARDA bloqueou: padrão de wash trading'); }
      if (cur === 'exec' || Math.random() < .35) {
        const sc = Math.random(), act = sc > .72 ? 'BUY' : sc < .12 ? 'BLOCK' : 'SKIP', sym = syms[Math.random() * syms.length | 0];
        fx.decide({ action: act, label: sym, note: notes[Math.random() * notes.length | 0], score: sc });
        total++; if (act === 'BUY') hit++; fx.kpi('hit', Math.round(hit / total * 100) + '%');
        fx.log(`${act} ${sym} · score ${sc.toFixed(2)}`);
      }
      step++;
    };
    for (let i = 0; i < 6; i++) { const sc = Math.random(); fx.decide({ action: sc > .7 ? 'BUY' : 'SKIP', label: syms[i], note: notes[i % notes.length], score: sc }); }
    tick(); fx._demo = setInterval(tick, ms); return fx._demo;
  }

  g.SwarmFX = { mount, demo, variant, palettes: PALETTES, fonts: FONTS, shapes: SHAPES, bgs: BGS, entradas: ENTRADAS };
})(window);
