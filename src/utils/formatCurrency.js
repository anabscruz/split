const formatter = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
})

/** Formata um número como Real, sem centavos quando o valor é inteiro (ex.: "R$ 40"). */
export function formatCurrency(value) {
  return formatter.format(value)
}
