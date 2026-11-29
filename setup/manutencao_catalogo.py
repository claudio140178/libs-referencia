"""Manutenção automática do catálogo libs-referencia.

Roda toda semana pelo GitHub Actions (.github/workflows/manutencao-catalogo.yml):
- repositório APAGADO (404)           -> remove a linha do catálogo sozinho
- repositório RENOMEADO/TRANSFERIDO    -> atualiza o link sozinho
- repositório ARQUIVADO ou sem commit
  há mais de MESES_PARADO meses        -> lista no relatório (issue) para decidir se apaga
Pastas ai-agents/agency-* (cópias de agentes) ficam de fora.
"""
import datetime as dt
import json
import os
import re
import sys
import urllib.error
import urllib.request
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
MESES_PARADO = int(os.environ.get("MESES_PARADO", "18"))
LINK = re.compile(r"https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?(?=[)\s/#?]|$)")
IGNORAR = ("ai-agents/agency-agents-completo", "ai-agents/agency-selecao", ".github")


def arquivos():
    for p in sorted(RAIZ.rglob("*")):
        rel = p.relative_to(RAIZ).as_posix()
        if p.is_file() and p.suffix in (".md", ".ps1", ".txt") and not rel.startswith(IGNORAR) and "/.git/" not in f"/{rel}":
            yield p


def repos_no_catalogo():
    achados = {}
    for p in arquivos():
        for m in LINK.finditer(p.read_text(encoding="utf-8-sig", errors="surrogateescape")):
            dono, nome = m.group(1), m.group(2).rstrip(".")
            if dono.lower() in ("orgs", "settings", "features", "topics", "sponsors", "user-attachments"):
                continue
            achados.setdefault(f"{dono}/{nome}", set()).add(p)
    return achados


def consultar(repo, token):
    req = urllib.request.Request(f"https://api.github.com/repos/{repo}", headers={
        "Accept": "application/vnd.github+json", "User-Agent": "libs-referencia-manutencao",
        **({"Authorization": f"Bearer {token}"} if token else {})})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return 200, json.load(r)
    except urllib.error.HTTPError as e:
        return e.code, None


def remover_linhas(repo, paths):
    alvo = re.compile(rf"github\.com/{re.escape(repo)}(?:\.git)?(?=[)\s/#?\"]|$)", re.I)
    for p in paths:
        txt = p.read_text(encoding="utf-8-sig", errors="surrogateescape")
        linhas = txt.split("\n")
        # só apaga linhas de lista que citam o repo; em scripts (.ps1) apaga a entrada "dono/nome"
        if p.suffix == ".ps1":
            novo = re.sub(rf'"{re.escape(repo)}",?\s*', "", txt, flags=re.I)
        else:
            novo = "\n".join(l for l in linhas if not (l.lstrip().startswith("- ") and alvo.search(l)))
            novo = re.sub(r"\n{3,}", "\n\n", novo)
        if novo != txt:
            p.write_text(novo, encoding="utf-8-sig" if p.suffix == ".ps1" else "utf-8", errors="surrogateescape")


def trocar_link(antigo, novo, paths):
    for p in paths:
        txt = p.read_text(encoding="utf-8-sig", errors="surrogateescape")
        t2 = re.sub(rf"github\.com/{re.escape(antigo)}(?=[)\s/#?.\"]|$)", f"github.com/{novo}", txt, flags=re.I)
        t2 = t2.replace(f'"{antigo}"', f'"{novo}"')
        if t2 != txt:
            p.write_text(t2, encoding="utf-8-sig" if p.suffix == ".ps1" else "utf-8", errors="surrogateescape")


def main(consulta=consultar):
    token = os.environ.get("GITHUB_TOKEN", "")
    hoje = dt.datetime.now(dt.timezone.utc)
    limite = hoje - dt.timedelta(days=30 * MESES_PARADO)
    removidos, renomeados, revisar, erros = [], [], [], []
    extras = [p for p in (RAIZ / "clone-all.ps1",) if p.exists()]  # lista "dono/nome" sem URL
    for repo, paths in sorted(repos_no_catalogo().items()):
        paths = set(paths) | set(extras)
        cod, dados = consulta(repo, token)
        if cod == 404:
            remover_linhas(repo, paths); removidos.append(repo); continue
        if cod != 200 or not dados:
            erros.append(f"{repo} (HTTP {cod})"); continue
        nome_atual = dados.get("full_name", repo)
        if nome_atual.lower() != repo.lower():
            trocar_link(repo, nome_atual, paths); renomeados.append(f"{repo} -> {nome_atual}")
        ultimo = dt.datetime.fromisoformat(dados["pushed_at"].replace("Z", "+00:00"))
        motivos = []
        if dados.get("archived"):
            motivos.append("arquivado")
        if ultimo < limite:
            motivos.append(f"sem atualização desde {ultimo:%m/%Y}")
        if motivos:
            revisar.append(f"- [ ] [{nome_atual}](https://github.com/{nome_atual}): {', '.join(motivos)}")

    rel = [f"# Manutenção do catálogo ({hoje:%d/%m/%Y})", ""]
    rel += ["## Removidos automaticamente (repositório apagado)"] + ([f"- {r}" for r in removidos] or ["- nenhum"]) + [""]
    rel += ["## Links atualizados (renomeado/transferido)"] + ([f"- {r}" for r in renomeados] or ["- nenhum"]) + [""]
    rel += [f"## Para decidir: apagar ou manter (arquivado ou parado há mais de {MESES_PARADO} meses)"] + (revisar or ["- nenhum"]) + [""]
    if erros:
        rel += ["## Não consegui checar"] + [f"- {e}" for e in erros] + [""]
    rel += ["Para apagar: peça ao Claude \"apague do libs-referencia os itens marcados na issue de manutenção\"."]
    Path(os.environ.get("RELATORIO", RAIZ / "relatorio-manutencao.md")).write_text("\n".join(rel), encoding="utf-8")
    print("\n".join(rel))
    return 0


if __name__ == "__main__":
    sys.exit(main())
