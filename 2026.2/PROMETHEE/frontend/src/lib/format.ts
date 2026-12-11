// formata número no padrão brasileiro (vírgula decimal)
export function br(value: number, digits = 3, signed = false): string {
  const text = Math.abs(value).toLocaleString("pt-BR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
  if (value < 0 && Number(text.replace(",", ".")) !== 0) return `-${text}`;
  return signed ? `+${text}` : text;
}

export function pct(value: number, digits = 1): string {
  return `${br(value * 100, digits)}%`;
}
