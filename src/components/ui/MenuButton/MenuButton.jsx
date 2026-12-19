import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import logo from '@/assets/brand/logo.svg'
import closeIcon from '@/assets/icons/close-plain.svg'
import menuIcon from '@/assets/icons/menu.svg'
import menuShapesIcon from '@/assets/icons/menu-shapes.svg'
import { unreadNotifications } from '@/mocks/notifications'
import styles from './MenuButton.module.css'

// Por enquanto só "Início" tem tela; os demais itens apenas fecham o menu.
const ITEMS = [
  { label: 'Início', to: '/' },
  { label: 'Grupos' },
  { label: 'Atividades' },
  { label: 'Minha conta' },
  { label: 'Notificações', badge: true },
]

/**
 * Botão de menu. Abre o menu em tela cheia; com notificação não lida, o hambúrguer
 * mostra a bolinha vermelha sobre o ícone.
 * @param {'hamburger' | 'shapes'} [variant] `shapes`: ícone das quatro formas coloridas,
 *   usado no header depois do pagamento (sem a bolinha).
 */
export default function MenuButton({ variant = 'hamburger' }) {
  const navigate = useNavigate()
  // closed → open → closing (animação de saída) → closed
  const [phase, setPhase] = useState('closed')
  const triggerRef = useRef(null)
  const closeRef = useRef(null)
  const hasNotification = unreadNotifications > 0
  // a bolinha só aparece no hambúrguer; o ícone das formas fica sem ela
  const showDot = hasNotification && variant !== 'shapes'

  const close = () => setPhase((current) => (current === 'open' ? 'closing' : current))

  useEffect(() => {
    if (phase !== 'open') return undefined
    closeRef.current?.focus()
    const onKeyDown = (event) => {
      if (event.key === 'Escape') close()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase])

  const handleAnimationEnd = (event) => {
    if (event.target !== event.currentTarget || phase !== 'closing') return
    setPhase('closed')
    triggerRef.current?.focus()
  }

  const handleItemClick = (item) => {
    close()
    if (item.to) navigate(item.to)
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        data-variant={variant}
        onClick={() => setPhase('open')}
        aria-label={showDot ? 'Abrir menu (há notificações novas)' : 'Abrir menu'}
        aria-haspopup="dialog"
        aria-expanded={phase === 'open'}
      >
        {variant === 'shapes' ? (
          <img src={menuShapesIcon} alt="" width="30" height="30" />
        ) : (
          <img src={menuIcon} alt="" width="24" height="24" />
        )}
        {showDot && <span className={styles.dot} aria-hidden="true" />}
      </button>

      {phase !== 'closed' &&
        createPortal(
          <div
            className={styles.menu}
            data-phase={phase}
            role="dialog"
            aria-modal="true"
            aria-label="Menu"
            onAnimationEnd={handleAnimationEnd}
          >
            <div className={styles.top}>
              <button
                ref={closeRef}
                type="button"
                className={styles.close}
                onClick={close}
                aria-label="Fechar menu"
              >
                <img src={closeIcon} alt="" width="24" height="24" />
              </button>
            </div>

            <img src={logo} alt="Split" className={styles.logo} />

            <nav aria-label="Menu principal" className={styles.nav}>
              <ul className={styles.list}>
                {ITEMS.map((item, index) => (
                  <li key={item.label} style={{ '--index': index }}>
                    <button
                      type="button"
                      className={styles.item}
                      onClick={() => handleItemClick(item)}
                    >
                      {item.label}
                      {item.badge && hasNotification && (
                        <span
                          className={styles.badge}
                          aria-label={`${unreadNotifications} não lidas`}
                        >
                          {unreadNotifications}
                        </span>
                      )}
                    </button>
                  </li>
                ))}
              </ul>
            </nav>
          </div>,
          document.body,
        )}
    </>
  )
}
