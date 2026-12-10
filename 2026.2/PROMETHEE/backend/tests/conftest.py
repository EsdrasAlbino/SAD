import json
from pathlib import Path

import pytest

from app.promethee import Criterion, solve

DATA = Path(__file__).resolve().parent.parent / "data"


def load(name: str) -> dict:
    return json.loads((DATA / f"{name}.json").read_text(encoding="utf-8"))


def run(example: dict):
    return solve(example["alternatives"], [Criterion(**c) for c in example["criteria"]], example["matrix"])


@pytest.fixture
def atacantes():
    return load("atacantes")
