import { useEffect, useRef, useState } from 'react'
import styles from './FirstAccessHint.module.css'

const STORAGE_KEY = 'split:review-hint-seen'

/**
 * Dica do primeiro acesso à conferência: escurece a tela e mostra uma mão tocando,
 * com a explicação do gesto logo abaixo. Some com qualquer toque (ou Esc / Enter) e não volta nesta sessão.
 */
export default function FirstAccessHint() {
  const [isOpen, setIsOpen] = useState(() => !sessionStorage.getItem(STORAGE_KEY))
  const [isClosing, setIsClosing] = useState(false)
  const hintRef = useRef(null)

  useEffect(() => {
    if (isOpen) hintRef.current?.focus()
  }, [isOpen])

  if (!isOpen) return null

  function close() {
    if (isClosing) return
    sessionStorage.setItem(STORAGE_KEY, 'true')
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) setIsOpen(false)
    else setIsClosing(true)
  }

  return (
    <button
      ref={hintRef}
      type="button"
      className={styles.overlay}
      data-closing={isClosing}
      onClick={close}
      onKeyDown={(event) => event.key === 'Escape' && close()}
      onAnimationEnd={(event) => {
        if (event.target === event.currentTarget && isClosing) setIsOpen(false)
      }}
      aria-label="Toque os itens que você consumiu para adicionar à sua conta. Toque para começar."
    >
      <span className={styles.gesture} aria-hidden="true">
        <span className={styles.ripple} />
        <svg className={styles.hand} viewBox="5 5 15 19" width="44" height="56">
          {/* mão apontando: a ponta do dedo fica no topo, onde nasce a onda do toque */}
          <path
            d="M18.84 15.87l-4.54-2.26c-.17-.07-.35-.11-.54-.11H13v-6c0-.83-.67-1.5-1.5-1.5S10 6.67 10 7.5v10.74l-3.43-.72c-.08-.01-.15-.03-.24-.03-.31 0-.59.13-.79.33l-.79.8 4.94 4.94c.27.27.65.44 1.06.44h6.79c.75 0 1.33-.55 1.44-1.28l.75-5.27c.01-.07.02-.14.02-.2 0-.62-.38-1.16-.91-1.38z"
            fill="#fff"
            stroke="#000"
            strokeWidth="0.6"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      <span className={styles.card}>
        Toque os itens que você consumiu para adicionar à sua conta
      </span>
    </button>
  )
}
