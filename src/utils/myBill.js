import { getMyShare } from './splitPrice'

/**
 * Itens da sua conta, cada um com a sua parte do valor.
 * `myQuantity`: unidades que você consumiu; `amount`: valor dessas unidades;
 * `myShare`: quanto você paga delas, se divide com outras pessoas.
 */
export function getMyItems(items, selectedIds, sharesByItem, quantitiesByItem = {}) {
  return items
    .filter((item) => selectedIds.has(item.id))
    .map((item) => {
      const sharedWith = sharesByItem[item.id] ?? []
      const myQuantity = quantitiesByItem[item.id] ?? 1
      const amount = item.price * myQuantity
      return {
        ...item,
        sharedWith,
        myQuantity,
        amount,
        myShare: getMyShare(amount, sharedWith.length),
      }
    })
}

/** Valor total da nota: todos os itens + taxa de serviço (sem couvert, que é por pessoa). */
export function getBillTotal(bill) {
  const consumption = bill.items.reduce((sum, item) => sum + item.price * item.quantity, 0)
  return consumption * (1 + bill.fees.serviceRate)
}

export function sumShares(myItems) {
  return myItems.reduce((sum, item) => sum + item.myShare, 0)
}

/**
 * Sua parte completa: consumo + taxas. O couvert (se houver) entra desde o início;
 * a taxa de serviço cresce junto com cada item adicionado.
 */
export function getMyTotals(fees, myItems) {
  const consumption = sumShares(myItems)
  const feeLines = [
    fees.coverCharge > 0 && { id: 'couvert', label: 'Couvert artístico', value: fees.coverCharge },
    {
      id: 'service',
      label: `Taxa de serviço (${Math.round(fees.serviceRate * 100)}%)`,
      value: consumption * fees.serviceRate,
    },
  ].filter(Boolean)
  const feesTotal = feeLines.reduce((sum, fee) => sum + fee.value, 0)
  return { consumption, feeLines, feesTotal, total: consumption + feesTotal }
}
