import type { Problem } from "./types";

// exemplos extras feitos pelo grupo (dados ilustrativos), para mostrar que o método serve para qualquer escolha
export const PRESETS: { id: string; label: string; problem: Problem }[] = [
  {
    id: "notebook",
    label: "Notebook",
    problem: {
      title: "Qual notebook comprar?",
      alternatives: ["Aurora 14", "Vento 15", "Pixel Pro", "Basic 15", "Studio 16"],
      criteria: [
        { name: "Preço (R$)", weight: 3, sense: "min", fn_type: 3, p: 1500 },
        { name: "Memória RAM (GB)", weight: 2, sense: "max", fn_type: 1 },
        { name: "Bateria (horas)", weight: 2, sense: "max", fn_type: 3, p: 4 },
        { name: "Peso (kg)", weight: 1, sense: "min", fn_type: 3, p: 0.8 },
        { name: "Nota da tela (0 a 10)", weight: 2, sense: "max", fn_type: 3, p: 3 },
      ],
      matrix: [
        [4200, 16, 10, 1.3, 8],
        [3100, 8, 6, 1.8, 6],
        [6800, 32, 12, 1.4, 9.5],
        [2400, 8, 5, 2.1, 5],
        [5500, 16, 8, 2.3, 9],
      ],
    },
  },
  {
    id: "apartamento",
    label: "Apartamento",
    problem: {
      title: "Onde alugar um apartamento?",
      alternatives: ["Várzea", "Casa Forte", "Graças", "Boa Viagem", "Madalena"],
      criteria: [
        { name: "Aluguel (R$)", weight: 3, sense: "min", fn_type: 3, p: 800 },
        { name: "Distância da UFPE (km)", weight: 3, sense: "min", fn_type: 3, p: 8 },
        { name: "Área (m²)", weight: 1, sense: "max", fn_type: 3, p: 30 },
        { name: "Segurança (0 a 10)", weight: 2, sense: "max", fn_type: 3, p: 3 },
        { name: "Vagas de garagem", weight: 1, sense: "max", fn_type: 1 },
      ],
      matrix: [
        [1200, 1.5, 45, 5, 0],
        [2300, 7, 70, 8, 1],
        [2600, 9, 65, 7, 1],
        [3200, 14, 80, 7, 2],
        [1900, 5, 55, 6, 1],
      ],
    },
  },
];
