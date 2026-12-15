import { use, useCallback } from 'react'
import { SplitSelectionContext } from './splitSelectionContext'

function seedFrom(bill) {
  return {
    selectedIds: new Set(bill.initialSelection.map((entry) => entry.itemId)),
    // { [itemId]: [personId, ...] }, na ordem em que foram adicionadas
    sharesByItem: Object.fromEntries(
      bill.initialSelection.map((entry) => [entry.itemId, entry.sharedWith ?? []]),
    ),
    // { [itemId]: unidades que você consumiu } (sem entrada = 1)
    quantitiesByItem: Object.fromEntries(
      bill.initialSelection.map((entry) => [entry.itemId, entry.quantity ?? 1]),
    ),
  }
}

/** Seleção da conta `bill` (pode ser null enquanto carrega) e as ações para mudá-la. */
export default function useSplitSelection(bill) {
  const context = use(SplitSelectionContext)
  if (!context) throw new Error('useSplitSelection precisa estar dentro de SplitSelectionProvider')
  const { selection, setSelection } = context

  const update = useCallback(
    (change) => setSelection((prev) => change(prev ?? seedFrom(bill))),
    [bill, setSelection],
  )

  const toggleItem = useCallback(
    (itemId) =>
      update((prev) => {
        const selectedIds = new Set(prev.selectedIds)
        if (selectedIds.has(itemId)) selectedIds.delete(itemId)
        else selectedIds.add(itemId)
        return { ...prev, selectedIds }
      }),
    [update],
  )

  const toggleSharePerson = useCallback(
    (itemId, personId) =>
      update((prev) => {
        const current = prev.sharesByItem[itemId] ?? []
        const next = current.includes(personId)
          ? current.filter((id) => id !== personId)
          : [...current, personId]
        return { ...prev, sharesByItem: { ...prev.sharesByItem, [itemId]: next } }
      }),
    [update],
  )

  // define de uma vez com quem o item é dividido (ex.: [] para não dividir)
  const setItemShares = useCallback(
    (itemId, personIds) =>
      update((prev) => ({ ...prev, sharesByItem: { ...prev.sharesByItem, [itemId]: personIds } })),
    [update],
  )

  const setItemQuantity = useCallback(
    (itemId, quantity) =>
      update((prev) => ({
        ...prev,
        quantitiesByItem: { ...prev.quantitiesByItem, [itemId]: quantity },
      })),
    [update],
  )

  const current = selection ?? (bill ? seedFrom(bill) : null)
  return {
    selectedIds: current?.selectedIds ?? new Set(),
    sharesByItem: current?.sharesByItem ?? {},
    quantitiesByItem: current?.quantitiesByItem ?? {},
    toggleItem,
    setItemQuantity,
    setItemShares,
    toggleSharePerson,
  }
}
