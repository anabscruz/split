import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import closeIcon from '@/assets/icons/close.svg'
import ProgressBar from '@/components/ui/ProgressBar'
import { getBill } from '@/services/api'
import { formatCurrency } from '@/utils/formatCurrency'
import ItemCanvas from './ItemCanvas'
import ItemDetailSheet from './ItemDetailSheet'
import styles from './ItemSelection.module.css'

export default function ItemSelection() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  const [selectedIds, setSelectedIds] = useState(() => new Set())
  const [focusedId, setFocusedId] = useState(null)

  useEffect(() => {
    let ignore = false
    getBill().then((data) => {
      if (!ignore) setBill(data)
    })
    return () => {
      ignore = true
    }
  }, [])

  const closeFocus = useCallback(() => setFocusedId(null), [])

  function toggleFocusedItem() {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(focusedId)) next.delete(focusedId)
      else next.add(focusedId)
      return next
    })
    closeFocus()
  }

  if (!bill) {
    return <div className={styles.page} aria-busy="true" />
  }

  const selectedTotal = bill.items
    .filter((item) => selectedIds.has(item.id))
    .reduce((sum, item) => sum + item.price, 0)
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
          onFocus={setFocusedId}
        />

        {focusedItem && (
          <ItemDetailSheet
            key={focusedItem.id}
            item={focusedItem}
            isAdded={selectedIds.has(focusedItem.id)}
            onConfirm={toggleFocusedItem}
            onClose={closeFocus}
          />
        )}
      </div>
    </div>
  )
}
