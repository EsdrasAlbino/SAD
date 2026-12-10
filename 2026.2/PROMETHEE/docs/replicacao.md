# Replicação do exemplo de Brans, Vincke e Mareschal (1986)

Artigo: BRANS, J. P.; VINCKE, Ph.; MARESCHAL, B. How to select and how to rank projects: the PROMETHEE method. *European Journal of Operational Research*, v. 24, n. 2, p. 228-238, 1986. DOI: [10.1016/0377-2217(86)90044-5](https://doi.org/10.1016/0377-2217(86)90044-5)

O artigo apresenta um exemplo com 6 usinas hidrelétricas (A1 a A6) avaliadas em 6 critérios. Os dados estão em `backend/data/usinas_1986.json` e a comparação é feita em `backend/tests/test_usinas_1986.py`.

## Dados

| Usina | f1 mão de obra (min) | f2 potência MW (max) | f3 custo de construção (min) | f4 custo de manutenção (min) | f5 vilarejos a evacuar (min) | f6 segurança (max) |
|---|---|---|---|---|---|---|
| A1 | 80 | 90 | 6 | 5,4 | 8 | 5 |
| A2 | 65 | 58 | 2 | 9,7 | 1 | 1 |
| A3 | 83 | 60 | 4 | 7,2 | 4 | 7 |
| A4 | 40 | 80 | 10 | 7,5 | 7 | 10 |
| A5 | 52 | 72 | 6 | 2,0 | 3 | 8 |
| A6 | 94 | 96 | 7 | 3,6 | 5 | 6 |

Todos os critérios têm o mesmo peso.

| Critério | Função de preferência | Parâmetros |
|---|---|---|
| f1 | II (forma em U) | q = 10 |
| f2 | III (forma em V) | p = 30 |
| f3 | V (V com indiferença) | q = 0,5, p = 5 |
| f4 | IV (nível) | q = 1, p = 6 |
| f5 | I (usual) | - |
| f6 | VI (gaussiana) | s = 5 |

## Resultados

No artigo os fluxos aparecem como soma sobre as outras 5 alternativas. No sistema usamos a média (dividindo por n-1), como em Brans e Mareschal (2005). Para comparar, multiplicamos por 5.

| Usina | φ do artigo | φ calculado |
|---|---|---|
| A5 | 1,466 | 1,464 |
| A2 | 0,085 | 0,086 |
| A4 | -0,102 | -0,100 |
| A6 | -0,274 | -0,274 |
| A3 | -0,447 | -0,448 |
| A1 | -0,728 | -0,728 |

- Ranking PROMETHEE II: A5 > A2 > A4 > A6 > A3 > A1 (igual)
- Pares incomparáveis no PROMETHEE I: A1-A2, A2-A3, A2-A4, A2-A6, A3-A4, A3-A6 (igual)
- Matriz π: todas as células batem com diferença máxima de 0,001

As diferenças pequenas nos fluxos vêm do arredondamento da matriz π na terceira casa decimal.

## Fontes dos valores de referência

A tabela de dados e os parâmetros dos critérios aparecem iguais em mais de uma reprodução do exemplo:

- https://github.com/fatihaydost/MCDM-Workbench
- https://github.com/paulagalindo03/Prueba-GIT/blob/main/relacionTD02.R
- https://github.com/qanastek/EasyMCDM

Os valores da matriz π e dos fluxos foram tirados do primeiro link, que reproduz o exemplo do artigo.

Pendente: conferir esses números com o PDF original do artigo (Portal de Periódicos CAPES) e anotar o número das tabelas.

## Exemplo do seminário

O exemplo dos atacantes (`backend/data/atacantes.json`) é o que usamos no seminário. Os testes em `backend/tests/test_atacantes.py` conferem os valores dos slides:

- P = 0,84 no critério salário (A contra B)
- π(A,B) = 0,363 e π(B,A) = 0,390
- ranking C, A, B, E, D, F
- A e B incomparáveis no PROMETHEE I
- δ do GAIA = 92,4%
