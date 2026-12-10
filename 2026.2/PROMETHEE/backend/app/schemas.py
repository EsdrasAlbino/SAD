from __future__ import annotations

from typing import Literal, Optional

from pydantic import BaseModel, Field

from .promethee import Criterion


class CriterionIn(BaseModel):
    name: str = Field(..., min_length=1, max_length=80)
    weight: float = Field(1.0, ge=0)
    sense: Literal["max", "min"] = "max"
    fn_type: int = Field(1, ge=1, le=6, description="Função de preferência de 1 a 6")
    q: Optional[float] = Field(None, ge=0, description="Limiar de indiferença")
    p: Optional[float] = Field(None, ge=0, description="Limiar de preferência")
    s: Optional[float] = Field(None, ge=0, description="Parâmetro da gaussiana")

    def to_core(self) -> Criterion:
        return Criterion(**self.model_dump())


class Problem(BaseModel):
    title: Optional[str] = None
    alternatives: list[str] = Field(..., min_length=2, max_length=200)
    criteria: list[CriterionIn] = Field(..., min_length=1, max_length=50)
    matrix: list[list[float]]


class Example(Problem):
    id: str
    source: str
    published: Optional[dict] = None
