const whole = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  maximumFractionDigits: 0,
})
const withCents = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formata um número como Real: sem centavos quando o valor é inteiro ("R$ 40")
 * e com os dois dígitos quando não é ("R$ 22,60").
 */
export function formatCurrency(value) {
  const rounded = Math.round(value * 100) / 100
  return Number.isInteger(rounded) ? whole.format(rounded) : withCents.format(rounded)
}
