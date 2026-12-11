# PROMETHEE I e II

Projeto da disciplina Sistemas de Apoio à Decisão (CIN0192), CIn-UFPE, 2026.2, Prof. Adiel Filho.

Aplicação web para apoiar qualquer escolha entre várias opções: você cadastra as alternativas e os critérios, ajusta os pesos e vê o ranking que os métodos montam. O núcleo é o PROMETHEE I e II, e o resultado também é comparado com TOPSIS e soma ponderada. O sistema replica o exemplo das 6 usinas hidrelétricas do artigo de Brans, Vincke e Mareschal (1986) e inclui o plano GAIA e uma análise de sensibilidade dos pesos.

- Aplicação: https://SEU-PROJETO.vercel.app (preencher depois do deploy)
- API: https://SEU-SERVICO.onrender.com/docs (preencher depois do deploy)
- Artigo base: BRANS, J. P.; VINCKE, Ph.; MARESCHAL, B. How to select and how to rank projects: the PROMETHEE method. *European Journal of Operational Research*, v. 24, n. 2, p. 228-238, 1986. DOI: [10.1016/0377-2217(86)90044-5](https://doi.org/10.1016/0377-2217(86)90044-5)

## Equipe

- Daniel Ramos (preencher@cin.ufpe.br)
- Felipe Leite (preencher@cin.ufpe.br)
- Matheus Henrique (preencher@cin.ufpe.br)
- Matheus Stepple (preencher@cin.ufpe.br)

## Funcionalidades

- Página inicial com a ideia do método em poucos passos e exemplos de várias decisões (atacante, usina, notebook, apartamento)
- Página própria do exemplo do artigo, com a conta passo a passo (um duelo entre duas usinas, os fluxos e a conferência com os valores publicados)
- Tabela editável de alternativas e critérios
- Pesos ajustáveis por controle deslizante, com o sentido de cada critério (maior ou menor é melhor)
- Importação dos dados por CSV
- As 6 funções de preferência do artigo (usual, forma em U, forma em V, nível, V com indiferença e gaussiana), com os parâmetros q, p e s
- PROMETHEE II: ranking completo pelo fluxo líquido
- PROMETHEE I: ranking parcial em forma de grafo, mostrando os pares incomparáveis
- Matriz de preferência π(a, b)
- Plano GAIA (PCA dos fluxos unicritério)
- Análise de sensibilidade: simulação de pesos e intervalos de estabilidade de cada peso
- Comparação com outros métodos: TOPSIS e soma ponderada também fazem o ranking, e cada método "vota" no seu 1º lugar
- Comparação entre os valores publicados e os calculados nos dois exemplos
- Exportação do relatório em PDF e dos resultados em CSV

Exemplos incluídos:

- `usinas_1986`: exemplo das 6 usinas do artigo
- `atacantes`: exemplo que a equipe usou no seminário (escolha de um atacante entre 6 jogadores)
- Notebook e apartamento: exemplos ilustrativos criados pela equipe, só no frontend (`src/lib/presets.ts`)

## Tecnologias

- Backend: Python, FastAPI, NumPy, ReportLab e Matplotlib (gráficos do PDF)
- Frontend: Next.js 15, React, TypeScript e Tailwind CSS
- Testes: pytest
- Deploy: Render (API) e Vercel (frontend)

## Estrutura

```
2026.2/PROMETHEE/
  backend/
    app/
      promethee.py     implementação do método
      gaia.py          plano GAIA
      sensitivity.py   análise de sensibilidade
      comparacao.py    TOPSIS, soma ponderada e votação do 1º lugar
      io_csv.py        leitura e escrita de CSV
      report_pdf.py    relatório em PDF
      schemas.py       modelos da API
      main.py          rotas FastAPI
    data/              exemplos em JSON
    tests/
  frontend/
    src/app/           página principal (cada tela tem um endereço: #inicio, #alternativas, #criterios, #resultado, #artigo)
    src/components/    componentes da interface (Landing, Article, Champion, editores, gráficos)
    src/lib/           chamadas à API, exemplos extras e funções auxiliares
  docs/replicacao.md   comparação com o artigo
  render.yaml          configuração do Render
```

## Método

Para cada par de alternativas (a, b) e cada critério j:

1. Diferença: d = gj(a) - gj(b). Em critérios de minimização o sinal é invertido.
2. Preferência: Pj(a, b) = Fj(d), com F sendo uma das 6 funções de preferência.
3. Índice de preferência agregado: π(a, b) = Σ wj · Pj(a, b), com os pesos normalizados.
4. Fluxos:
   - φ+(a) = 1/(n-1) · Σ π(a, x)
   - φ-(a) = 1/(n-1) · Σ π(x, a)
   - φ(a) = φ+(a) - φ-(a)
5. PROMETHEE II ordena as alternativas por φ.
6. PROMETHEE I considera que a supera b quando φ+(a) ≥ φ+(b) e φ-(a) ≤ φ-(b), com pelo menos uma desigualdade estrita. Quando um fluxo favorece a e o outro favorece b, o par é incomparável.

O GAIA faz uma PCA da matriz de fluxos unicritério φj(a). δ é a porcentagem da variância explicada pelos dois primeiros componentes. A análise de sensibilidade usa o fato de que φ é linear nos pesos. Ao variar o peso de um critério e reescalar os outros proporcionalmente, cada alternativa vira uma reta. O intervalo de estabilidade vai até o primeiro cruzamento de retas.

## Replicação do artigo

Resultado do exemplo das usinas:

| Usina | φ do artigo (soma) | φ calculado (soma) |
|---|---|---|
| A5 | 1,466 | 1,464 |
| A2 | 0,085 | 0,086 |
| A4 | -0,102 | -0,100 |
| A6 | -0,274 | -0,274 |
| A3 | -0,447 | -0,448 |
| A1 | -0,728 | -0,728 |

O ranking (A5, A2, A4, A6, A3, A1), os pares incomparáveis do PROMETHEE I e a matriz π também batem. As diferenças são de arredondamento na terceira casa. Mais detalhes em [docs/replicacao.md](docs/replicacao.md).

## Como rodar localmente

Requisitos: Python 3.11 ou mais novo e Node.js 20 ou mais novo.

Backend:

```bash
cd 2026.2/PROMETHEE/backend
python -m venv .venv
.venv\Scripts\activate        # no Linux/macOS: source .venv/bin/activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

A documentação da API fica em http://localhost:8000/docs.

Para rodar os testes:

```bash
python -m pytest
```

Frontend (em outro terminal):

```bash
cd 2026.2/PROMETHEE/frontend
npm install
cp .env.example .env.local
npm run dev
```

O app abre em http://localhost:3000. O arquivo `.env.local` define `NEXT_PUBLIC_API_URL`, o endereço da API.

## Como usar

1. Na tela inicial, clique em "Começar análise" ou escolha um dos exemplos (atacante, usina, notebook, apartamento).
2. No passo "Alternativas", edite a tabela, adicione opções e critérios, carregue um exemplo ou importe um CSV.
3. No passo "Critérios", ajuste o peso de cada critério e diga se é melhor ter mais ou menos. Em "Ajuste fino" dá para escolher a função de preferência e os parâmetros q, p ou s.
4. No passo "Resultado", aparece a melhor escolha, o pódio e uma tabela com a posição de cada opção em cada método (PROMETHEE II, PROMETHEE I, TOPSIS e soma ponderada), com a contagem de votos. Abaixo ficam o ranking do PROMETHEE II e o grafo do PROMETHEE I. A matriz π, o plano GAIA e a sensibilidade ficam em "Mais detalhes".
5. Baixe o relatório em PDF ou os resultados em CSV pelos botões do resultado.

O link "Exemplo do artigo" abre a replicação do caso das usinas explicada passo a passo.

### Formato do CSV

```csv
alternativa,Gols por jogo,Salário
peso,1,1
sentido,max,min
funcao,3,5
q,,50
p,0.3,300
s,,
A,0.75,380
B,0.55,120
```

A primeira coluna é o rótulo da linha. As linhas `peso`, `sentido`, `funcao`, `q`, `p` e `s` configuram os critérios. As demais linhas são as alternativas.

- `funcao` vai de 1 a 6 (também aceita I a VI).
- Se `peso` não for informado, vale 1.
- Arquivos separados por ponto e vírgula e com vírgula decimal, como os que o Excel em português gera, também funcionam.

## Rotas da API

| Método | Rota | Descrição |
|---|---|---|
| GET | `/health` | status da API |
| GET | `/api/examples` | lista os exemplos |
| GET | `/api/examples/{id}` | dados de um exemplo |
| POST | `/api/solve` | calcula PROMETHEE I e II, GAIA, sensibilidade e a comparação com TOPSIS e soma ponderada |
| POST | `/api/import/csv` | lê um CSV (campo `file`) |
| POST | `/api/export/csv` | resultado em CSV |
| POST | `/api/export/pdf` | relatório em PDF |
| POST | `/api/export/problem-csv` | dados do problema em CSV |

## Deploy

API no Render:

1. New > Blueprint, escolhendo este repositório. O `render.yaml` já tem os comandos.
2. Configurar a variável `CORS_ORIGINS` com o endereço do frontend na Vercel.

No plano gratuito o serviço "dorme" depois de 15 minutos sem uso, então o primeiro acesso pode demorar cerca de 1 minuto.

Frontend na Vercel:

1. Importar o repositório e escolher `2026.2/PROMETHEE/frontend` como Root Directory.
2. Configurar a variável `NEXT_PUBLIC_API_URL` com o endereço da API no Render.

## Referências

- BRANS, J. P.; VINCKE, Ph.; MARESCHAL, B. How to select and how to rank projects: the PROMETHEE method. *European Journal of Operational Research*, v. 24, p. 228-238, 1986.
- BRANS, J. P.; VINCKE, Ph. A preference ranking organisation method. *Management Science*, v. 31, n. 6, p. 647-656, 1985.
- BRANS, J. P.; MARESCHAL, B. PROMETHEE methods. In: FIGUEIRA, J.; GRECO, S.; EHRGOTT, M. (ed.). *Multiple Criteria Decision Analysis: State of the Art Surveys*. Springer, 2005. p. 163-196.
- HWANG, C. L.; YOON, K. *Multiple Attribute Decision Making: Methods and Applications*. Springer, 1981. (TOPSIS)
- BEHZADIAN, M. et al. PROMETHEE: a comprehensive literature review on methodologies and applications. *European Journal of Operational Research*, v. 200, n. 1, p. 198-215, 2010.
