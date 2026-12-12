import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import closeIcon from '@/assets/icons/close.svg'
import ProgressBar from '@/components/ui/ProgressBar'
import { getBill, getEventPeople } from '@/services/api'
import { formatCurrency } from '@/utils/formatCurrency'
import { getMyShare } from '@/utils/splitPrice'
import ItemCanvas from './ItemCanvas'
import ItemDetailSheet from './ItemDetailSheet'
import styles from './ItemSelection.module.css'

export default function ItemSelection() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  const [people, setPeople] = useState(null)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [focusedId, setFocusedId] = useState(null)
  const [isPeopleOpen, setIsPeopleOpen] = useState(false)
  // com quem cada item é dividido: { [itemId]: [personId, ...] }, na ordem em que foram adicionadas
  const [sharesByItem, setSharesByItem] = useState({})

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getEventPeople()]).then(([billData, peopleData]) => {
      if (ignore) return
      setBill(billData)
      setPeople(peopleData)
    })
    return () => {
      ignore = true
    }
  }, [])

  const openFocus = useCallback((id) => {
    setIsPeopleOpen(false)
    setFocusedId(id)
  }, [])

  const closeFocus = useCallback(() => {
    setIsPeopleOpen(false)
    setFocusedId(null)
  }, [])

  function toggleFocusedItem() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(focusedId)) next.delete(focusedId)
      else next.add(focusedId)
      return next
    })
    closeFocus()
  }

  function toggleSharePerson(personId) {
    setSharesByItem((prev) => {
      const current = prev[focusedId] ?? []
      const next = current.includes(personId)
        ? current.filter((id) => id !== personId)
        : [...current, personId]
      return { ...prev, [focusedId]: next }
    })
  }

  if (!bill || !people) {
    return <div className={styles.page} aria-busy="true" />
  }

  // cada item adicionado entra com a sua parte: valor ÷ (você + pessoas na divisão)
  const selectedTotal = bill.items
    .filter((item) => selectedIds.has(item.id))
    .reduce((sum, item) => sum + getMyShare(item.price, sharesByItem[item.id]?.length), 0)
  const myTotal = bill.myPartialTotal + selectedTotal
  const focusedItem = bill.items.find((item) => item.id === focusedId)

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <h1 className={styles.title}>{bill.title}</h1>
            <ProgressBar
              value={bill.progress}
              label="Progresso da divisão"
              className={styles.progress}
            />
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={() => navigate('/')}
            aria-label="Fechar"
          >
            <img src={closeIcon} alt="" />
          </button>
        </header>

        <div className={styles.summary}>
          <span>Minha parte parcial</span>
          <span aria-live="polite">{formatCurrency(myTotal)}</span>
        </div>

        <ItemCanvas
          items={bill.items}
          selectedIds={selectedIds}
          focusedId={focusedId}
          onFocus={openFocus}
          isSheetExpanded={isPeopleOpen}
        />

        {focusedItem && (
          <ItemDetailSheet
            key={focusedItem.id}
            item={focusedItem}
            isAdded={selectedIds.has(focusedItem.id)}
            currentUser={people.currentUser}
            people={people.others}
            sharedWithIds={sharesByItem[focusedItem.id] ?? []}
            onTogglePerson={toggleSharePerson}
            isPeopleOpen={isPeopleOpen}
            onTogglePeople={() => setIsPeopleOpen((open) => !open)}
            onConfirm={toggleFocusedItem}
            onClose={closeFocus}
          />
        )}
      </div>
    </div>
  )
}
