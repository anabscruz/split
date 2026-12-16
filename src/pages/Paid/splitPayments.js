import { CURRENT_USER_ID } from '@/mocks/users'

/** Pesos aleatórios para dividir o restante da conta (entre 0,6 e 1,4 cada). */
export function randomWeights(count) {
  return Array.from({ length: count }, () => 0.6 + Math.random() * 0.8)
}

/**
 * Valores pagos por cada pessoa: você paga a sua parte; as demais dividem o que falta
 * conforme `weights`, em centavos, para a soma fechar exatamente o total da conta.
 * Quem ficaria com R$ 0 não aparece.
 */
export function splitPayments(payments, myTotal, billTotal, weights) {
  const totalCents = Math.round(billTotal * 100)
  const myCents = Math.min(Math.round(myTotal * 100), totalCents)
  const others = payments.filter((payment) => payment.userId !== CURRENT_USER_ID)
  const restCents = totalCents - myCents
  const weightSum = others.reduce((sum, _, index) => sum + weights[index], 0)

  let assigned = 0
  const otherCents = others.map((_, index) => {
    // o último fica com a sobra do arredondamento
    if (index === others.length - 1) return restCents - assigned
    const cents = Math.floor((restCents * weights[index]) / weightSum)
    assigned += cents
    return cents
  })

  const amountOf = (payment) =>
    payment.userId === CURRENT_USER_ID ? myCents : otherCents[others.indexOf(payment)]

  return payments
    .map((payment) => ({ ...payment, amount: amountOf(payment) / 100 }))
    .filter((payment) => payment.amount > 0)
}
