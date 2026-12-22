import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router'
import Button from '@/components/ui/Button'
import closeIcon from '@/assets/icons/close-plain.svg'
import menuIcon from '@/assets/icons/menu.svg'
import menuShapesIcon from '@/assets/icons/menu-shapes.svg'
import settingsIcon from '@/assets/icons/settings.svg'
import { unreadNotifications } from '@/mocks/notifications'
import styles from './MenuButton.module.css'
import RecentGroups from './RecentGroups'

/**
 * Começa uma jornada do zero: recarrega o app (a seleção de itens fica só na memória) e a
 * home sorteia um personagem novo.
 * @param {1 | 2} journey 1: quem envia a nota; 2: quem entra num grupo já criado.
 */
function startJourney(journey) {
  window.location.assign(`/?jornada=${journey}`)
}

/**
 * Botão de menu. Abre o menu em tela cheia: grupos recentes (um personagem por grupo),
 * entrar em um grupo e iniciar um novo. Com notificação não lida, o hambúrguer mostra a
 * bolinha vermelha sobre o ícone.
 * @param {'hamburger' | 'shapes'} [variant] `shapes`: ícone das quatro formas coloridas,
 *   usado no header depois do pagamento (sem a bolinha).
 */
export default function MenuButton({ variant = 'hamburger' }) {
  const navigate = useNavigate()
  // closed → open → closing (animação de saída) → closed
  const [phase, setPhase] = useState('closed')
  // posição do ícone das formas ao abrir: dali saem os personagens dos grupos
  const [iconRect, setIconRect] = useState(null)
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

  const openCurrentGroup = () => {
    close()
    navigate('/')
  }

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={styles.trigger}
        data-variant={variant}
        onClick={() => {
          const icon = variant === 'shapes' ? triggerRef.current?.querySelector('img') : null
          setIconRect(icon ? icon.getBoundingClientRect() : null)
          setPhase('open')
        }}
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
                className={styles.iconButton}
                onClick={close}
                aria-label="Fechar menu"
              >
                <img src={closeIcon} alt="" width="24" height="24" />
              </button>
              {/* configurações ainda não têm tela */}
              <button
                type="button"
                className={styles.iconButton}
                onClick={close}
                aria-label="Configurações"
              >
                <img src={settingsIcon} alt="" width="24" height="24" />
              </button>
            </div>

            <h2 className={styles.heading}>Grupos recentes</h2>
            <div className={styles.groups}>
              <RecentGroups onOpenCurrent={openCurrentGroup} iconRect={iconRect} />
            </div>

            {/* a última fica no lugar do botão principal das outras telas */}
            <div className={styles.actions}>
              <Button variant="secondary" fullWidth onClick={() => startJourney(2)}>
                Entrar em um grupo
              </Button>
              <Button variant="secondary" fullWidth onClick={() => startJourney(1)}>
                Iniciar novo grupo
              </Button>
            </div>
          </div>,
          document.body,
        )}
    </>
  )
}
