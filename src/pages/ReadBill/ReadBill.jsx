import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import addPersonIcon from '@/assets/icons/add-person.svg'
import receiptPhoto from '@/assets/photos/receipt.jpg'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import Button from '@/components/ui/Button'
import { getBill, getEventPeople, getUsers } from '@/services/api'
import BalloonShapes from './BalloonShapes'
import { playIntro } from './introAnimation'
import styles from './ReadBill.module.css'

/**
 * Leitura da conta: a foto da nota tirada pelo usuário. No produto real, o app
 * leria os itens por OCR; no protótipo a foto é fixa e "Ler nota" segue para a conferência.
 *
 * Vindo da home, a tela entra com uma transição: as formas sobem como balões e o título,
 * as fotos e o botão de pessoas saem de onde estavam na home até o lugar final.
 */
export default function ReadBill() {
  const navigate = useNavigate()
  const location = useLocation()
  const screenRef = useRef(null)
  // posições da home (só na chegada vinda de lá); guardadas aqui para sobreviver à limpeza do histórico
  const [intro] = useState(() => location.state?.intro ?? null)
  const [data, setData] = useState(() => intro?.data ?? null)
  const [balloonsUp, setBalloonsUp] = useState(Boolean(intro))
  const [ghostCta, setGhostCta] = useState(Boolean(intro))
  const hasData = Boolean(data)

  useEffect(() => {
    if (hasData) return
    let ignore = false
    Promise.all([getBill(), getUsers()]).then(([bill, users]) => {
      if (!ignore) setData({ bill, users })
    })
    return () => {
      ignore = true
    }
  }, [hasData])

  // ao recarregar a página, a transição não deve se repetir
  useEffect(() => {
    if (intro) navigate(location.pathname, { replace: true, state: null })
  }, [intro, navigate, location.pathname])

  useLayoutEffect(() => {
    if (!intro || !screenRef.current) return
    return playIntro(screenRef.current, intro.rects, () => setGhostCta(false))
  }, [intro])

  const hideBalloons = useCallback(() => setBalloonsUp(false), [])

  // dados da conferência carregados de antemão: ela abre já pronta, sem pausa entre as telas
  const reviewDataRef = useRef(null)
  useEffect(() => {
    reviewDataRef.current = Promise.all([getBill(), getEventPeople()]).then(([bill, people]) => ({
      bill,
      people,
    }))
  }, [])

  // "Ler nota": a tela sobe e some antes de abrir a conferência
  const isLeavingRef = useRef(false)
  function goToReview() {
    const screen = screenRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion || !screen) {
      navigate('/conferencia')
      return
    }
    if (isLeavingRef.current) return
    isLeavingRef.current = true
    screen.inert = true
    const leaving = screen.animate(
      [
        { transform: 'none', opacity: 1 },
        { transform: 'translateY(-80px)', opacity: 0 },
      ],
      { duration: 450, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
    ).finished
    Promise.all([leaving, reviewDataRef.current]).then(([, preloaded]) =>
      navigate('/conferencia', { state: { preloaded } }),
    )
  }

  if (!data) {
    return <div className={styles.page} aria-busy="true" />
  }

  const { bill, users } = data
  const ctaRect = intro?.rects.cta

  return (
    <div className={styles.page}>
      <div ref={screenRef} className={styles.screen}>
        {balloonsUp && <BalloonShapes shapes={intro.shapes} onDone={hideBalloons} />}

        <BillHeader
          title={bill.title}
          amount={0}
          progress={0}
          onAmountClick={() => navigate('/pagamento')}
        />

        <main className={styles.content}>
          <ul className={styles.avatars} aria-label="Pessoas na conta">
            {users.map((user) => (
              <li key={user.id} data-flip={`avatar-${user.id}`}>
                <img src={user.avatar} alt={user.name} className={styles.avatar} />
              </li>
            ))}
            {bill.guestsWithoutApp > 0 && (
              <li
                className={styles.more}
                aria-label={`Mais ${bill.guestsWithoutApp} pessoas`}
                data-flip="add"
              >
                {/* na chegada, o "+" do botão da home vira o número de pessoas */}
                {intro && (
                  <img src={addPersonIcon} alt="" className={styles.plusIcon} data-intro="plus" />
                )}
                <span data-intro="count">+{bill.guestsWithoutApp}</span>
              </li>
            )}
          </ul>

          <figure className={styles.photo} data-intro="photo">
            <img src={receiptPhoto} alt="Foto da nota do restaurante" />
          </figure>
        </main>

        <BottomNav
          onBack={() => navigate('/')}
          nextLabel="Ler nota"
          onNext={goToReview}
          leftInset={24}
          rightInset={24}
          bottomInset={32}
        />

        {/* o botão da home sobe junto com as formas e some */}
        {ghostCta && ctaRect && (
          <div
            className={styles.ghostCta}
            style={{ left: ctaRect.x, top: ctaRect.y, width: ctaRect.w }}
            data-intro="cta"
            aria-hidden="true"
            inert
          >
            <Button size="sm" fullWidth tabIndex={-1}>
              Calcular minha parte
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
