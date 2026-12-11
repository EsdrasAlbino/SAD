export type Sense = "max" | "min";

export interface Criterion {
  name: string;
  weight: number;
  sense: Sense;
  fn_type: number;
  q?: number | null;
  p?: number | null;
  s?: number | null;
}

export interface Problem {
  title?: string | null;
  alternatives: string[];
  criteria: Criterion[];
  matrix: number[][];
}

export interface Published {
  reference: string;
  phi_plus?: Record<string, number>;
  phi_minus?: Record<string, number>;
  phi?: Record<string, number>;
  ranking_ii?: string[];
  incomparable_i?: string[][];
  gaia_delta?: number;
  pi?: (number | null)[][];
  phi_sum?: Record<string, number>;
  note?: string;
}

export interface Example extends Problem {
  id: string;
  source: string;
  published?: Published | null;
}

export interface ExampleSummary {
  id: string;
  title: string;
  source: string;
}

export interface RankingRow {
  position: number;
  index: number;
  alternative: string;
  phi_plus: number;
  phi_minus: number;
  phi: number;
}

export interface Stability {
  criterion: string;
  weight: number;
  full_ranking: [number, number];
  first_place: [number, number];
  // phi de cada alternativa com o peso em 0 e em 1
  lines: Record<string, [number, number]>;
}

export interface Result {
  alternatives: string[];
  criteria: string[];
  weights: number[];
  pi: number[][];
  preference_by_criterion: number[][][];
  phi_plus: number[];
  phi_minus: number[];
  phi: number[];
  unicriterion_flows: number[][];
  ranking: RankingRow[];
  promethee_i: {
    relations: string[][];
    outranks: string[][];
    indifferent: string[][];
    incomparable: string[][];
  };
  gaia: {
    alternatives: number[][];
    criteria: number[][];
    decision_axis: number[];
    delta: number;
    explained_variance: number[];
  };
  stability: Stability[];
  comparison: Comparison;
}

export interface MethodResult {
  id: string;
  name: string;
  description: string;
  scores: Record<string, number> | null;
  ranking: string[];
  top: string[];
}

export interface Comparison {
  methods: MethodResult[];
  votes: Record<string, number>;
  champion: string;
  unanimous: boolean;
}

// estado do formulário (strings para aceitar vírgula e campo vazio)

export interface CriterionDraft {
  name: string;
  weight: string;
  sense: Sense;
  fn_type: number;
  q: string;
  p: string;
  s: string;
}

export interface Draft {
  title: string;
  alternatives: string[];
  criteria: CriterionDraft[];
  matrix: string[][];
}
