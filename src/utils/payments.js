import { CURRENT_USER_ID } from '@/mocks/users'
import { getBillTotal } from './myBill'

const toCents = (value) => Math.round(value * 100)

/**
 * Quanto cada outra pessoa já tem na conta, em centavos com o serviço: os itens dos
 * quais ela é dona ou que está editando na conferência (bill.othersActivity).
 * Um item com vários donos é dividido igualmente entre eles.
 */
function getOwnedCents(bill) {
  const itemsById = Object.fromEntries(bill.items.map((item) => [item.id, item]))
  const owned = {}
  for (const activity of bill.othersActivity) {
    const ownerIds = activity.ownerIds ?? [activity.editingBy]
    const item = itemsById[activity.itemId]
    const value = item.price * item.quantity * (1 + bill.fees.serviceRate)
    for (const id of ownerIds) {
      owned[id] = (owned[id] ?? 0) + toCents(value / ownerIds.length)
    }
  }
  return owned
}

/**
 * Quem pagou antes de você. Na jornada 2 ("join"), quem enviou a nota (bill.sentBy)
 * já pagou o que é dele; na jornada 1 você é a primeira.
 * @returns {{ userId: string, amount: number }[]}
 */
export function getPaidBefore(bill, journey) {
  if (journey !== 'join' || !bill.sentBy) return []
  const cents = getOwnedCents(bill)[bill.sentBy] ?? 0
  return [{ userId: bill.sentBy, amount: cents / 100 }]
}

/** Fração da conta já paga quando você chega (a linha embaixo do header). */
export function getInitialProgress(bill, journey) {
  const total = getBillTotal(bill)
  const paid = getPaidBefore(bill, journey).reduce((sum, payment) => sum + payment.amount, 0)
  return total > 0 ? paid / total : 0
}

/**
 * Valores pagos por cada pessoa, na ordem em que os pagamentos chegam:
 * quem já tinha pago (jornada 2), você, e depois as demais.
 * - Você paga a sua parte (o que adicionou na conferência, com o serviço).
 * - Cada outra pessoa paga o que já está na conta dela, mais uma parte igual do que
 *   sobrou sem dono (o que nem você nem ninguém adicionou).
 * Tudo em centavos, para a soma fechar exatamente o total da conta. Quem ficaria com
 * R$ 0 não aparece.
 * @param {{ userId: string }[]} payments Quem paga, com forma e cor (mocks/payments.js).
 */
export function splitPayments(payments, myTotal, bill, journey) {
  const totalCents = toCents(getBillTotal(bill))
  const owned = getOwnedCents(bill)
  const paidBefore = getPaidBefore(bill, journey)
  const paidBeforeIds = paidBefore.map((payment) => payment.userId)
  const paidBeforeCents = paidBefore.reduce((sum, payment) => sum + toCents(payment.amount), 0)

  const myCents = Math.min(toCents(myTotal), totalCents - paidBeforeCents)
  const pending = payments.filter(
    (payment) => payment.userId !== CURRENT_USER_ID && !paidBeforeIds.includes(payment.userId),
  )
  const pendingOwned = pending.reduce((sum, payment) => sum + (owned[payment.userId] ?? 0), 0)
  const leftoverCents = Math.max(totalCents - paidBeforeCents - myCents - pendingOwned, 0)

  // a sobra em partes iguais; o último fica com os centavos do arredondamento
  const evenShare = Math.floor(leftoverCents / pending.length)
  const amountCents = Object.fromEntries(
    pending.map((payment, index) => [
      payment.userId,
      (owned[payment.userId] ?? 0) +
        (index === pending.length - 1
          ? leftoverCents - evenShare * (pending.length - 1)
          : evenShare),
    ]),
  )
  amountCents[CURRENT_USER_ID] = myCents
  for (const payment of paidBefore) amountCents[payment.userId] = toCents(payment.amount)

  const byId = Object.fromEntries(payments.map((payment) => [payment.userId, payment]))
  const me = byId[CURRENT_USER_ID]
  return [...paidBeforeIds.map((id) => byId[id]), me, ...pending]
    .filter(Boolean)
    .map((payment) => ({ ...payment, amount: amountCents[payment.userId] / 100 }))
    .filter((payment) => payment.amount > 0)
}
