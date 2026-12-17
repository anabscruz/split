const currency = new Intl.NumberFormat('pt-BR', {
  style: 'currency',
  currency: 'BRL',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})

/**
 * Formata um número como Real, sempre com os dois dígitos dos centavos
 * ("R$ 40,00", "R$ 22,60"): em valores de dinheiro, o formato não muda.
 */
export function formatCurrency(value) {
  return currency.format(Math.round(value * 100) / 100)
}

/** Preço de um item: "Cortesia" quando o restaurante não cobrou. */
export function formatItemPrice(item, value = item.price) {
  return item.courtesy ? 'Cortesia' : formatCurrency(value)
}
