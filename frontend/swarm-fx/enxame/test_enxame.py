"""Testes da lógica do Crítico (sem navegador): python -m pytest test_enxame.py  ou  python test_enxame.py"""
from enxame import Critico, contraste, distancia, DIST_MIN

BASE = {'seed': 'a', 'orb': 'esfera', 'palette': 'neon', 'bg': 'grade', 'entrada': 'slide', 'font': 'mono',
        'rad': 6, 'scan': True, 'density': 600, 'speed': .003, 'tilt': .3}


def v(**k):
    return dict(BASE, **k)


def test_distancia():
    assert distancia(BASE, BASE) == 0
    assert distancia(BASE, v(orb='teia', palette='ouro')) >= DIST_MIN


def test_critico_nao_repete_par_forma_paleta():
    usados = [BASE]
    cands = [v(seed='mesmo-par', bg='hex', entrada='glitch', font='sans', rad=0, scan=False), v(seed='inedito', orb='anel', palette='gelo')]
    assert Critico(56).ranquear(cands, usados)[0]['seed'] == 'inedito'


def test_critico_primeiro_projeto_fica_com_a_primeira_seed():
    cands = [v(seed='x'), v(seed='y', orb='cubo')]
    assert Critico(56).ranquear(cands, [])[0]['seed'] == 'x'


def test_contraste():
    assert round(contraste('#ffffff', '#000000')) == 21


if __name__ == '__main__':
    for n, f in list(globals().items()):
        if n.startswith('test_'):
            f()
    print('ok')
