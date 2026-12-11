# API do PROMETHEE

from __future__ import annotations

import json
import os
from pathlib import Path

from fastapi import FastAPI, File, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response

from .comparacao import compare
from .gaia import gaia
from .io_csv import parse_problem_csv, problem_to_csv, result_to_csv
from .promethee import FUNCTION_NAMES, REQUIRED_PARAMS, PrometheeError, solve
from .report_pdf import build_pdf
from .schemas import Example, Problem
from .sensitivity import stability

DATA_DIR = Path(__file__).resolve().parent.parent / "data"
MAX_CSV_BYTES = 1_000_000

app = FastAPI(
    title="PROMETHEE API",
    description="PROMETHEE I e II, mapa GAIA e estabilidade dos pesos (SAD · CIn-UFPE).",
    version="1.0.0",
)

origins = [o.strip() for o in os.getenv("CORS_ORIGINS", "http://localhost:3000").split(",") if o.strip()]
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=os.getenv("CORS_ORIGIN_REGEX") or None,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
    expose_headers=["Content-Disposition"],
)


@app.exception_handler(PrometheeError)
async def promethee_error_handler(_, exc: PrometheeError):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


def _load_examples() -> dict[str, dict]:
    examples = {}
    for path in sorted(DATA_DIR.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        examples[data["id"]] = data
    return examples


EXAMPLES = _load_examples()


def run(problem: Problem) -> dict:
    criteria = [c.to_core() for c in problem.criteria]
    result = solve(problem.alternatives, criteria, problem.matrix)
    out = result.to_dict()
    out["gaia"] = gaia(result.unicriterion, result.weights)
    out["stability"] = stability(result.alternatives, result.criteria, result.unicriterion,
                                 result.weights, result.ranking)
    out["comparison"] = compare(result, criteria, problem.matrix)
    return out


@app.get("/health")
def health():
    return {"status": "ok"}


@app.get("/api/functions")
def functions():
    return [{"fn_type": k, "name": v, "params": list(REQUIRED_PARAMS[k])} for k, v in FUNCTION_NAMES.items()]


@app.get("/api/examples")
def list_examples():
    return [{"id": e["id"], "title": e["title"], "source": e["source"]} for e in EXAMPLES.values()]


@app.get("/api/examples/{example_id}", response_model=Example)
def get_example(example_id: str):
    if example_id not in EXAMPLES:
        raise HTTPException(404, "Exemplo não encontrado.")
    return EXAMPLES[example_id]


@app.post("/api/solve")
def solve_endpoint(problem: Problem):
    return run(problem)


@app.post("/api/import/csv")
async def import_csv(file: UploadFile = File(...)):
    content = await file.read(MAX_CSV_BYTES + 1)
    if len(content) > MAX_CSV_BYTES:
        raise HTTPException(413, "Arquivo muito grande (máximo 1 MB).")
    try:
        parsed = parse_problem_csv(content)
    except UnicodeDecodeError:
        raise HTTPException(422, "O arquivo precisa estar em UTF-8.")
    problem = Problem(title=Path(file.filename or "problema").stem, **parsed)
    run(problem)  # para já acusar erro de parâmetro na importação
    return problem.model_dump()


def _download(content: bytes, filename: str, media_type: str) -> Response:
    return Response(content, media_type=media_type,
                    headers={"Content-Disposition": f'attachment; filename="{filename}"'})


@app.post("/api/export/problem-csv")
def export_problem_csv(problem: Problem):
    return _download(problem_to_csv(problem.model_dump()).encode("utf-8"), "problema_promethee.csv",
                     "text/csv; charset=utf-8")


@app.post("/api/export/csv")
def export_result_csv(problem: Problem):
    return _download(result_to_csv(run(problem)).encode("utf-8"), "resultado_promethee.csv",
                     "text/csv; charset=utf-8")


@app.post("/api/export/pdf")
def export_pdf(problem: Problem):
    result = run(problem)
    pdf = build_pdf(problem.model_dump(), result, result["gaia"], result["stability"])
    return _download(pdf, "relatorio_promethee.pdf", "application/pdf")
