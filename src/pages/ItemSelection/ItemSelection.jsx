import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import closeIcon from '@/assets/icons/close.svg'
import ProgressBar from '@/components/ui/ProgressBar'
import { getBill } from '@/services/api'
import { formatCurrency } from '@/utils/formatCurrency'
import ItemCanvas from './ItemCanvas'
import styles from './ItemSelection.module.css'

export default function ItemSelection() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  const [selectedIds, setSelectedIds] = useState(() => new Set())

  useEffect(() => {
    let ignore = false
    getBill().then((data) => {
      if (!ignore) setBill(data)
    })
    return () => {
      ignore = true
    }
  }, [])

  function toggleItem(id) {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  if (!bill) {
    return <div className={styles.page} aria-busy="true" />
  }

  const selectedTotal = bill.items
    .filter((item) => selectedIds.has(item.id))
    .reduce((sum, item) => sum + item.price, 0)
  const myTotal = bill.myPartialTotal + selectedTotal

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <header className={styles.header}>
          <div className={styles.heading}>
            <h1 className={styles.title}>{bill.title}</h1>
            <ProgressBar value={bill.progress} label="Progresso da divisão" />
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

        <ItemCanvas items={bill.items} selectedIds={selectedIds} onToggle={toggleItem} />
      </div>
    </div>
  )
}
