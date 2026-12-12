import { useEffect, useRef } from 'react'
import avatarMe from '@/assets/avatars/me.png'
import addPersonIcon from '@/assets/icons/add-person.svg'
import closeIcon from '@/assets/icons/close-small.svg'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './ItemDetailSheet.module.css'

/** Card na base da tela com os detalhes do item em foco. */
export default function ItemDetailSheet({ item, isAdded, onConfirm, onClose }) {
  const sheetRef = useRef(null)

  // leva o foco do teclado para o card e permite fechar com Esc
  useEffect(() => {
    sheetRef.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <section
      ref={sheetRef}
      className={styles.sheet}
      role="dialog"
      aria-labelledby="item-detail-title"
      tabIndex={-1}
    >
      <div className={styles.top}>
        <div className={styles.info}>
          <h2 id="item-detail-title" className={styles.name}>
            {item.name}
          </h2>
          <p className={styles.price}>{formatCurrency(item.price)}</p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar detalhes"
        >
          <img src={closeIcon} alt="" />
        </button>
      </div>

      <div className={styles.bottom}>
        <div className={styles.people}>
          <img src={avatarMe} alt="Você" className={styles.avatar} />
          <button type="button" className={styles.addPerson} aria-label="Dividir com outra pessoa">
            <img src={addPersonIcon} alt="" />
          </button>
        </div>
        <button type="button" className={styles.confirm} onClick={onConfirm}>
          {isAdded ? 'Remover da conta' : 'Adicionar à conta'}
        </button>
      </div>
    </section>
  )
}
