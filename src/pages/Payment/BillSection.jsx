import { useId, useState } from 'react'
import chevronUp from '@/assets/icons/chevron-up.svg'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './Payment.module.css'

/** Bloco com título e total que abre e fecha a lista de valores (Consumo, Taxas). */
export default function BillSection({ title, total, children }) {
  const [isOpen, setIsOpen] = useState(true)
  const listId = useId()

  return (
    <section className={styles.section}>
      <h2 className={styles.sectionTitle}>
        <button
          type="button"
          className={styles.sectionToggle}
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-controls={listId}
        >
          <span>{title}</span>
          <span className={styles.sectionTotal}>{formatCurrency(total)}</span>
          <img
            src={chevronUp}
            alt=""
            width="24"
            height="24"
            className={styles.chevron}
            data-open={isOpen}
          />
        </button>
      </h2>
      <div className={styles.collapse} data-open={isOpen} id={listId} inert={!isOpen}>
        <dl className={styles.rows}>{children}</dl>
      </div>
    </section>
  )
}
