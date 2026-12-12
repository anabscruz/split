import { getMyShare } from './splitPrice'

/** Itens da sua conta, cada um com a sua parte do valor. */
export function getMyItems(items, selectedIds, sharesByItem) {
  return items
    .filter((item) => selectedIds.has(item.id))
    .map((item) => {
      const sharedWith = sharesByItem[item.id] ?? []
      return { ...item, sharedWith, myShare: getMyShare(item.price, sharedWith.length) }
    })
}

export function sumShares(myItems) {
  return myItems.reduce((sum, item) => sum + item.myShare, 0)
}

/**
 * Sua parte completa: consumo + taxas. O couvert entra desde o início;
 * a taxa de serviço cresce junto com cada item adicionado.
 */
export function getMyTotals(fees, myItems) {
  const consumption = sumShares(myItems)
  const feeLines = [
    { id: 'couvert', label: 'Couvert artístico', value: fees.coverCharge },
    {
      id: 'service',
      label: `Taxa de serviço (${Math.round(fees.serviceRate * 100)}%)`,
      value: consumption * fees.serviceRate,
    },
  ]
  const feesTotal = feeLines.reduce((sum, fee) => sum + fee.value, 0)
  return { consumption, feeLines, feesTotal, total: consumption + feesTotal }
}
