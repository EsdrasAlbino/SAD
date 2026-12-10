import pytest

from app.io_csv import parse_problem_csv, problem_to_csv
from app.promethee import PrometheeError


def test_ida_e_volta(atacantes):
    parsed = parse_problem_csv(problem_to_csv(atacantes))
    assert parsed["alternatives"] == atacantes["alternatives"]
    assert parsed["matrix"] == atacantes["matrix"]
    for got, exp in zip(parsed["criteria"], atacantes["criteria"]):
        assert got["name"] == exp["name"]
        assert got["fn_type"] == exp["fn_type"]
        assert got["sense"] == exp["sense"]
        for k in ("q", "p", "s"):
            assert got[k] == exp.get(k)


def test_excel_portugues_ponto_e_virgula_e_virgula_decimal():
    text = ("alternativa;Gols;Salário\n"
            "peso;2;1\nsentido;maior;custo\nfuncao;III;V\nq;;50\np;0,3;300\n"
            "A;0,75;380\nB;0,55;1120\n")
    p = parse_problem_csv(text.encode("utf-8-sig"))
    assert p["matrix"] == [[0.75, 380], [0.55, 1120]]
    assert p["criteria"][0]["fn_type"] == 3 and p["criteria"][0]["p"] == 0.3
    assert p["criteria"][1]["sense"] == "min" and p["criteria"][1]["q"] == 50
    assert p["criteria"][0]["weight"] == 2


@pytest.mark.parametrize("text", [
    "",
    "alternativa,x\nfuncao,1\nA,1\n",                    # só uma alternativa
    "alternativa,x\nA,1\nB,2\n",                         # sem linha funcao
    "alternativa,x\nfuncao,1\nA,1\nB,abc\n",             # número inválido
    "alternativa,x,y\nfuncao,1,1\nA,1\nB,2,3\n",         # célula vazia
    "alternativa,x\nfuncao,1\nsentido,talvez\nA,1\nB,2\n",
])
def test_csv_mal_formado(text):
    with pytest.raises(PrometheeError):
        parse_problem_csv(text)
