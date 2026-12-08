---
name: swarm-fx
description: Painel HUD animado (estilo "OmniQuant") para enxames de agentes — orb de partículas ou teia tecida por aranhas, agentes pulsando, pilha de decisões, sparklines e log. Use ao criar ou deixar animado o painel/dashboard de qualquer enxame de agentes do Cláudio.
---

# Swarm FX — painel animado de enxame de agentes

Biblioteca JS sem dependências (`assets/swarm-fx.js`) que monta um painel neon futurista com:

- **A Orb** — duas variações, escolhidas com `orb`:
  - `'esfera'` (padrão): esfera 3D de partículas girando.
  - `'teia'`: teia de aranha com uma aranha neon por agente (na cor do agente). Os raios já vêm prontos e as aranhas andam pelos fios tecendo a espiral. Quando um agente passa para `work`, a aranha dele lança um fio de seda até a aranha do próximo agente (handoff) e corre mais rápido. Fios se rompem de vez em quando e são refeitos. Sinais caem na teia como gotas douradas.
  - `'ferrofluido'`: gosma preta brilhante com espinhos que pulsam e tentáculos que se esticam para agarrar cada sinal que chega. Efeito original, sem personagem.
  - `'chamas'`: fogueira de partículas com brasas subindo e fumaça; cada sinal que chega aviva o fogo naquele ponto. Combina com a paleta `brasa`; em `gelo` vira fogo frio.
- Em qualquer variação, cada sinal entra pela esquerda com um rastro e "acende" a orb; cada decisão sai pela direita (verde = BUY, rosa = SKIP, dourado = BLOCK).
- **Agentes** — cartões com ícone que pulsam e mostram uma barra varrendo quando estão trabalhando (`work`) e tremem em vermelho quando dão alerta (`alert`).
- **Pilha de decisões** — linhas que entram deslizando, com flash e barra de score animada.
- **Observáveis** — sparklines neon que atualizam ao vivo.
- **Contador** com contagem animada, KPIs, relógio, scanlines, grid e título piscando.
- Responsivo (empilha no celular) e respeita `prefers-reduced-motion`.

## Variações (para não repetir visual entre projetos)

Cada projeto deve ter a sua própria cara. Existem 9 formas de orb (`esfera`, `galaxia`, `anel`, `helice`, `funil`, `cubo`, `teia`, `ferrofluido`, `chamas`), 9 paletas (`neon`, `matrix`, `sangue`, `ouro`, `gelo`, `synthwave`, `toxico`, `brasa`, `hospital`), 5 fundos (`grade`, `pontos`, `hex`, `estrelas`, `nada`), 4 entradas das decisões (`slide`, `fade`, `zoom`, `glitch`), 4 fontes, cantos, scanlines, densidade, velocidade e inclinação. São dezenas de milhares de combinações.

- `SwarmFX.variant('NomeDoProjeto')` gera uma variação **determinística**: a mesma seed devolve sempre o mesmo visual (enquanto o catálogo não mudar; quando entrar forma ou paleta nova, vale o `config.json` salvo pelo enxame). Use assim: `SwarmFX.mount(el, Object.assign(SwarmFX.variant('FATIA'), { title: 'FATIA', ... }))`.
- Cores dos agentes: use nomes da paleta (`'cyan'`, `'gold'`, `'pink'`, `'green'`, `'violet'`, `'text'`) para que acompanhem a variação. Hex fixo também funciona.

### Enxame anti-repetição (`enxame/enxame.py`)

**Ao começar o painel de um projeto, rode o enxame em vez de escolher a variação na mão.** Ele mantém `enxame/variantes/registro.json` com tudo o que já foi usado.

```bash
pip install playwright && python -m playwright install chromium
python enxame/enxame.py FATIA "Radar de Licitação"   # cria (ou devolve) a variação do projeto
python enxame/enxame.py FATIA --nova                  # troca por outra inédita
python enxame/enxame.py --lote 12                     # estoque de variações para escolher
python enxame/enxame.py --galeria                     # refaz a galeria
python enxame/test_enxame.py                          # testes da lógica
```

Agentes: **Curador** (propõe 40 candidatos a partir do nome) → **Crítico** (enquanto houver par forma+paleta inédito, nunca repete o par; exige distância mínima das variações já usadas) → **Inspetor** (abre no Chromium: sem erro de JS, orb desenhando, contraste do texto ≥ 4.5 e do texto fraco ≥ 3) → **Registrador** (`variantes/<projeto>/config.json`, `preview.png`, `snippet.html`) → **Galeria** (`variantes/galeria.html`). Os papéis seguem as personas design-whimsy-injector, design-brand-guardian, testing-reality-checker, testing-accessibility-auditor e design-visual-storyteller do libs-referencia.

Copie o `config.json` gerado para o projeto e passe para `SwarmFX.mount`. Guarde o `registro.json` num lugar fixo (por exemplo, versionado no libs-referencia) para o enxame enxergar todos os projetos.

## Como usar num projeto

1. Copie `assets/swarm-fx.js` para o projeto (ex.: `site/swarm-fx.js` ou `public/`).
2. Monte o painel:

```html
<div id="app"></div>
<script src="swarm-fx.js"></script>
<script>
  const fx = SwarmFX.mount(document.getElementById('app'), {
    orb: 'teia', // ou 'esfera'
    title: 'FATIA', subtitle: 'RADAR DE LICITAÇÃO', status: 'ATIVO / 24-7',
    counterLabel: 'licitações lidas',
    agents: [ // id, nome, ícone (1 caractere), cor
      { id: 'coletor', name: 'COLETOR', icon: '◉', color: '#22e4ff' },
      { id: 'validador', name: 'VALIDADOR', icon: '⚖', color: '#9b7bff' },
      { id: 'auditor', name: 'AUDITOR', icon: '⬢', color: '#ff5f5f' }
    ],
    observables: ['Licitações/h', 'Valor médio', 'Órgãos novos'],
    kpis: [['env', 'Enviados', '0'], ['ok', 'Aprovados', '0'], ['tx', 'Taxa', '—']]
  });
</script>
```

3. Mande os eventos reais do enxame para o painel:

| Chamada | Efeito |
|---|---|
| `fx.signal(nomeOuIndice, valor)` | atualiza a sparkline e solta uma partícula na orb |
| `fx.decide({action:'BUY'\|'SKIP'\|'BLOCK', label, note, score})` | nova linha na pilha e partícula saindo da orb (score de 0 a 1) |
| `fx.agent(id, 'work'\|'idle'\|'alert', valor?)` | estado e valor do cartão do agente |
| `fx.count(n)` | contador grande com contagem animada |
| `fx.kpi(chave, texto)` | atualiza um KPI |
| `fx.log(texto)` | linha nova em "Últimas ações" |
| `fx.orb.inflow(cor?)` / `fx.orb.outflow(cor?, y)` | só partículas (cor no formato `'rgba(r,g,b,A)'`) |
| `fx.orb.link(indiceAgente)` | na teia: fio de seda manual da aranha desse agente até a próxima |
| `fx.destroy()` | desmonta o painel |
| `SwarmFX.demo(fx)` | dados falsos para ver funcionando |

## Ligando nos dados reais (padrões)

- **JSON estático** (GitHub Actions gera `site/estado.json`): faça `fetch` a cada 30 s e reproduza os eventos novos, espaçados com `setTimeout` (~300 ms), para a orb continuar viva.
- **Supabase nexushive (realtime)**: `supabase.channel('enxame').on('postgres_changes', {event:'INSERT', schema:'public', table:'eventos'}, ({new:e}) => fx[e.tipo]?.(...e.args)).subscribe()`.
- **LangGraph**: em cada nó, grave um evento `{tipo:'agent', args:['judge','work',score]}` e, ao terminar, `{tipo:'decide', args:[{...}]}`.
- **React/Next**: `useEffect(() => { const fx = SwarmFX.mount(ref.current, cfg); return () => fx.destroy(); }, [])`.

## Regras

- O painel mostra **dados reais**. Use `SwarmFX.demo` só para demonstração e escreva "dados de exemplo" no subtitle quando usar.
- Todo texto passa por escape. Não injete HTML nos labels.
- Para mudar as cores, sobrescreva as variáveis CSS em `.sfx` (`--cyan`, `--gold`, `--pink`, `--green`, `--violet`, `--bg`).
- Para gravar um vídeo de divulgação (TikTok), abra o demo em 1080×1920 e grave a tela, ou use o HyperFrames/Higgsfield. Mostre o painel real, não uma promessa de lucro.
- A teia mostra até 8 aranhas (os 8 primeiros agentes); defina `orbTitle` para trocar o título da orb.
- Exemplo completo em `assets/demo.html`: seletor de forma, campo de projeto/seed e botão SORTEAR.
- Não embuta personagens, GIFs ou trechos de filmes de terceiros (Marvel etc.) no painel: crie efeitos originais.
