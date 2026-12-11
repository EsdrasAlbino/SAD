# Leitura e escrita de CSV. Formato de entrada: ver README.
# Aceita "," ou ";" como separador (com ";" aceita vírgula decimal, como no Excel em português).

from __future__ import annotations

import csv
import io

from .promethee import PrometheeError

ROW_ALIASES = {
    "peso": "weight", "pesos": "weight", "weight": "weight", "w": "weight",
    "sentido": "sense", "sense": "sense", "direcao": "sense", "direção": "sense", "objetivo": "sense",
    "funcao": "fn_type", "função": "fn_type", "fn": "fn_type", "tipo": "fn_type", "function": "fn_type",
    "fn_type": "fn_type",
    "q": "q", "p": "p", "s": "s", "sigma": "s",
}
SENSE_ALIASES = {"max": "max", "maior": "max", "maximizar": "max", "beneficio": "max", "benefício": "max",
                 "min": "min", "menor": "min", "minimizar": "min", "custo": "min"}


def _number(raw: str, decimal_comma: bool, where: str) -> float:
    text = raw.strip()
    if decimal_comma:
        text = text.replace(".", "").replace(",", ".") if text.count(",") == 1 else text
    try:
        return float(text)
    except ValueError as exc:
        raise PrometheeError(f"Valor '{raw}' em {where} não é um número.") from exc


def parse_problem_csv(content: bytes | str) -> dict:
    text = content.decode("utf-8-sig") if isinstance(content, bytes) else content
    text = text.strip()
    if not text:
        raise PrometheeError("O arquivo CSV está vazio.")
    first_line = text.splitlines()[0]
    delimiter = max([",", ";", "\t"], key=first_line.count)
    decimal_comma = delimiter != ","
    rows = [r for r in csv.reader(io.StringIO(text), delimiter=delimiter) if any(c.strip() for c in r)]
    if len(rows) < 3:
        raise PrometheeError("O CSV precisa de um cabeçalho e pelo menos 2 alternativas.")

    header = [c.strip() for c in rows[0]]
    criteria_names = header[1:]
    while criteria_names and not criteria_names[-1]:
        criteria_names.pop()
    if not criteria_names or any(not c for c in criteria_names):
        raise PrometheeError("O cabeçalho precisa ter o nome de cada critério a partir da 2ª coluna.")
    k = len(criteria_names)

    params: dict[str, list[str]] = {}
    alternatives: list[str] = []
    matrix: list[list[float]] = []
    for line_no, row in enumerate(rows[1:], start=2):
        label = row[0].strip()
        cells = [c.strip() for c in row[1:k + 1]] + [""] * max(0, k - len(row) + 1)
        key = ROW_ALIASES.get(label.lower())
        if key:
            params[key] = cells
            continue
        if not label:
            raise PrometheeError(f"Linha {line_no}: falta o nome da alternativa na 1ª coluna.")
        if any(c == "" for c in cells):
            raise PrometheeError(f"Linha {line_no} ({label}): há células vazias.")
        alternatives.append(label)
        matrix.append([_number(c, decimal_comma, f"linha {line_no}") for c in cells])

    if len(alternatives) < 2:
        raise PrometheeError("O CSV precisa de pelo menos 2 alternativas.")
    if "fn_type" not in params:
        raise PrometheeError("Falta a linha 'funcao' (1 a 6) com a função de preferência de cada critério.")

    criteria = []
    for j, name in enumerate(criteria_names):
        weight = params.get("weight", [""] * k)[j]
        sense = params.get("sense", [""] * k)[j].lower() or "max"
        if sense not in SENSE_ALIASES:
            raise PrometheeError(f"Critério '{name}': sentido '{sense}' inválido (use max ou min).")
        fn_raw = params["fn_type"][j]
        if not fn_raw:
            raise PrometheeError(f"Critério '{name}': falta a função de preferência.")
        fn_text = fn_raw.upper().replace("TIPO", "").strip()
        roman = {"I": 1, "II": 2, "III": 3, "IV": 4, "V": 5, "VI": 6}
        fn_type = roman.get(fn_text) or int(_number(fn_text, decimal_comma, f"funcao de '{name}'"))
        crit = {
            "name": name,
            "weight": _number(weight, decimal_comma, f"peso de '{name}'") if weight else 1.0,
            "sense": SENSE_ALIASES[sense],
            "fn_type": fn_type,
        }
        for param in ("q", "p", "s"):
            value = params.get(param, [""] * k)[j]
            crit[param] = _number(value, decimal_comma, f"{param} de '{name}'") if value else None
        criteria.append(crit)

    return {"alternatives": alternatives, "criteria": criteria, "matrix": matrix}


def _fmt(value) -> str:
    if value is None:
        return ""
    if isinstance(value, float):
        return f"{value:.6g}"
    return str(value)


def problem_to_csv(problem: dict) -> str:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    crits = problem["criteria"]
    w.writerow(["alternativa"] + [c["name"] for c in crits])
    w.writerow(["peso"] + [_fmt(c.get("weight", 1)) for c in crits])
    w.writerow(["sentido"] + [c.get("sense", "max") for c in crits])
    w.writerow(["funcao"] + [c.get("fn_type", 1) for c in crits])
    for param in ("q", "p", "s"):
        w.writerow([param] + [_fmt(c.get(param)) for c in crits])
    for name, row in zip(problem["alternatives"], problem["matrix"]):
        w.writerow([name] + [_fmt(float(v)) for v in row])
    return buf.getvalue()


def result_to_csv(result: dict) -> str:
    buf = io.StringIO()
    w = csv.writer(buf, lineterminator="\n")
    w.writerow(["posicao", "alternativa", "phi_mais", "phi_menos", "phi"])
    for r in result["ranking"]:
        w.writerow([r["position"], r["alternative"], f"{r['phi_plus']:.6f}",
                    f"{r['phi_minus']:.6f}", f"{r['phi']:.6f}"])
    w.writerow([])
    w.writerow(["pi(a,b)"] + result["alternatives"])
    for name, row in zip(result["alternatives"], result["pi"]):
        w.writerow([name] + [f"{v:.6f}" for v in row])
    w.writerow([])
    w.writerow(["promethee_i", "a", "relacao", "b"])
    for a, b in result["promethee_i"]["outranks"]:
        w.writerow(["", a, "supera", b])
    for a, b in result["promethee_i"]["indifferent"]:
        w.writerow(["", a, "indiferente", b])
    for a, b in result["promethee_i"]["incomparable"]:
        w.writerow(["", a, "incomparavel", b])
    return buf.getvalue()
