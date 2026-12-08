#!/usr/bin/env python3
"""Enxame FX: dá a cada projeto uma variação visual única do swarm-fx, sem repetir.

Agentes (papéis inspirados nas personas de libs-referencia/ai-agents):
  Curador     (design-whimsy-injector)        propõe candidatos a partir do nome do projeto
  Crítico     (design-brand-guardian)         descarta o que se parece com variações já usadas
  Inspetor    (testing-reality-checker +      abre cada candidato num navegador de verdade: sem erro de JS,
               testing-accessibility-auditor)  orb desenhando, contraste do texto dentro do mínimo
  Registrador                                 grava registro.json, config.json, preview.png e snippet.html
  Galeria     (design-visual-storyteller)     monta galeria.html com todas as variações

Uso:
  python enxame.py FATIA "Radar de Licitação"   # variação para um projeto (repetir devolve a mesma)
  python enxame.py FATIA --nova                  # troca a variação do projeto por outra inédita
  python enxame.py --lote 12                     # 12 variações de estoque para escolher depois
  python enxame.py --galeria                     # só refaz a galeria
Requer: pip install playwright && python -m playwright install chromium
"""
import argparse
import html
import json
import re
from pathlib import Path

AQUI = Path(__file__).resolve().parent
LIB = AQUI.parent / 'assets' / 'swarm-fx.js'
SAIDA = AQUI / 'variantes'
REG = SAIDA / 'registro.json'

PESO = {'orb': 3, 'palette': 3, 'bg': 1, 'entrada': 1, 'font': .5, 'rad': .5, 'scan': .5}
NUM = {'density': (350, 900), 'speed': (.0008, .0058), 'tilt': (.1, .6)}
DIST_MIN = 4.0  # precisa mudar pelo menos forma ou paleta e mais alguma coisa
CANDIDATOS = 40


def slug(t):
    return re.sub(r'[^a-z0-9]+', '-', t.lower()).strip('-') or 'projeto'


def distancia(a, b):
    d = sum(p for k, p in PESO.items() if a[k] != b[k])
    return d + sum(.5 * abs(a[k] - b[k]) / (hi - lo) for k, (lo, hi) in NUM.items())


def lum(h):
    f = lambda c: c / 12.92 if c <= .03928 else ((c + .055) / 1.055) ** 2.4
    r, g, b = (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))
    return .2126 * f(r) + .7152 * f(g) + .0722 * f(b)


def contraste(a, b):
    x, y = sorted((lum(a), lum(b)), reverse=True)
    return (x + .05) / (y + .05)


class Curador:
    def propor(self, page, projeto, n=CANDIDATOS):
        seeds = [projeto] + [f'{projeto}#{i}' for i in range(1, n)]
        return page.evaluate('s => s.map(x => SwarmFX.variant(x))', seeds)


class Critico:
    def __init__(self, n_pares):
        self.n_pares = n_pares  # combinações forma x paleta possíveis

    def ranquear(self, cands, usados):
        pares = {(u['orb'], u['palette']) for u in usados}
        livres = len(pares) < self.n_pares
        ok = []
        for c in cands:
            if livres and (c['orb'], c['palette']) in pares:
                continue  # enquanto houver par forma+paleta inédito, nunca repete o par
            dmin = min((distancia(c, u) for u in usados), default=99)
            if dmin >= DIST_MIN:
                ok.append(c)
        if ok:
            return ok  # na ordem das seeds: a primeira que passa é a "cara" do projeto
        return sorted(cands, key=lambda c: -min((distancia(c, u) for u in usados), default=99))


class Inspetor:
    def __init__(self, page, paletas):
        self.page, self.paletas, self.erros = page, paletas, []
        page.on('pageerror', lambda e: self.erros.append(str(e)))
        page.on('console', lambda m: m.type == 'error' and self.erros.append(m.text))

    def checar(self, cfg, titulo):
        motivos = []
        p = self.paletas[cfg['palette']]
        if contraste(p['text'], p['bg']) < 4.5:
            motivos.append('contraste do texto < 4.5')
        if contraste(p['dim'], p['bg']) < 3:
            motivos.append('contraste do texto fraco < 3')
        self.erros.clear()
        self.page.evaluate("""([c, t]) => {
            if (window.fx) window.fx.destroy();
            window.fx = SwarmFX.mount(document.getElementById('app'), Object.assign({}, c, { title: t, subtitle: 'PRÉVIA · DADOS DE EXEMPLO' }));
            SwarmFX.demo(window.fx, 500);
        }""", [cfg, titulo])
        self.page.wait_for_timeout(3500)
        # espera um quadro desenhado: um resize do canvas limpa a imagem até o próximo frame
        pintados = self.page.evaluate("""async () => {
            await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
            const c = document.querySelector('.sfx-orb canvas'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
            let n = 0; for (let i = 3; i < d.length; i += 16) if (d[i] > 20) n++; return n;
        }""")
        if pintados < 300:
            motivos.append(f'orb quase vazia ({pintados} px)')
        motivos += [f'erro JS: {e}' for e in self.erros]
        return motivos, self.page.screenshot()


class Registrador:
    def gravar(self, reg, projeto, desc, cfg, png):
        s = slug(projeto)
        pasta = SAIDA / s
        pasta.mkdir(parents=True, exist_ok=True)
        (pasta / 'preview.png').write_bytes(png)
        (pasta / 'config.json').write_text(json.dumps(cfg, ensure_ascii=False, indent=2), encoding='utf-8')
        (pasta / 'snippet.html').write_text(
            '<div id="app"></div>\n<script src="swarm-fx.js"></script>\n<script>\n'
            f'  const fx = SwarmFX.mount(document.getElementById("app"), Object.assign({json.dumps(cfg, ensure_ascii=False)},\n'
            f'    {{ title: {json.dumps(projeto.upper(), ensure_ascii=False)}, subtitle: "AGENTES / 24-7" }}));\n'
            '  // ligue aqui os eventos reais: fx.signal / fx.decide / fx.agent / fx.log\n</script>\n', encoding='utf-8')
        reg[s] = {'projeto': projeto, 'desc': desc, 'config': cfg}
        REG.write_text(json.dumps(reg, ensure_ascii=False, indent=2), encoding='utf-8')
        return pasta


class Galeria:
    def montar(self, reg):
        cards = []
        for s, r in reg.items():
            c = r['config']
            resumo = f"{c['orb']} · {c['palette']} · fundo {c['bg']} · entrada {c['entrada']}"
            cards.append(f"""<figure><img src="{s}/preview.png" alt="Prévia {html.escape(r['projeto'])}" loading="lazy">
<figcaption><b>{html.escape(r['projeto'])}</b><span>{html.escape(resumo)}</span><code>seed: {html.escape(c['seed'])}</code></figcaption></figure>""")
        (SAIDA / 'galeria.html').write_text(f"""<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Galeria swarm-fx</title>
<style>body{{margin:0;padding:20px;background:#05080d;color:#dfe9ef;font:15px/1.5 system-ui,sans-serif}}h1{{font-size:24px}}
main{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:16px}}
figure{{margin:0;background:#0d141c;border:1px solid #223241;border-radius:8px;overflow:hidden}}img{{width:100%;display:block}}
figcaption{{padding:10px 12px;display:grid;gap:2px}}span,code{{color:#8fa6b5;font-size:13px}}</style></head>
<body><h1>Variações em uso ({len(reg)})</h1><main>{''.join(cards)}</main></body></html>""", encoding='utf-8')
        return SAIDA / 'galeria.html'


def carregar():
    return json.loads(REG.read_text(encoding='utf-8')) if REG.exists() else {}


def criar(page, insp, crit, reg, projeto, desc='', nova=False):
    s = slug(projeto)
    if s in reg and not nova:
        print(f'= {projeto}: já tem variação ({reg[s]["config"]["seed"]})')
        return reg[s]['config']
    usados = [r['config'] for k, r in reg.items() if k != s or nova]
    cands = Curador().propor(page, projeto)
    if nova and s in reg:
        cands = [c for c in cands if c['seed'] != reg[s]['config']['seed']]
    for cfg in crit.ranquear(cands, usados)[:8]:
        motivos, png = insp.checar(cfg, projeto.upper()[:28])
        if not motivos:
            Registrador().gravar(reg, projeto, desc, cfg, png)
            print(f'+ {projeto}: {cfg["orb"]} · {cfg["palette"]} · {cfg["bg"]} · {cfg["entrada"]} (seed {cfg["seed"]})')
            return cfg
        print(f'- {cfg["seed"]} reprovado: {"; ".join(motivos)}')
    raise SystemExit(f'Nenhum candidato aprovado para {projeto}')


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('projeto', nargs='?')
    ap.add_argument('desc', nargs='?', default='')
    ap.add_argument('--nova', action='store_true', help='troca a variação do projeto por outra inédita')
    ap.add_argument('--lote', type=int, default=0, help='gera N variações de estoque')
    ap.add_argument('--galeria', action='store_true', help='só refaz a galeria')
    a = ap.parse_args()
    SAIDA.mkdir(parents=True, exist_ok=True)
    reg = carregar()
    if not a.galeria:
        if not a.projeto and not a.lote:
            ap.error('informe um projeto ou --lote N')
        from playwright.sync_api import sync_playwright
        with sync_playwright() as pw:
            nav = pw.chromium.launch()
            page = nav.new_page(viewport={'width': 1280, 'height': 800})
            page.set_content('<!DOCTYPE html><html><body style="margin:0"><div id="app"></div></body></html>')
            page.add_script_tag(path=str(LIB))
            paletas = page.evaluate('SwarmFX.palettes')
            n_pares = page.evaluate('SwarmFX.shapes.length') * len(paletas)
            insp, crit = Inspetor(page, paletas), Critico(n_pares)
            if a.projeto:
                criar(page, insp, crit, reg, a.projeto, a.desc, a.nova)
            base = sum(1 for k in reg if k.startswith('estoque-'))
            for i in range(a.lote):
                criar(page, insp, crit, reg, f'estoque-{base + i + 1:03d}')
            nav.close()
    print('galeria:', Galeria().montar(reg))


if __name__ == '__main__':
    main()
