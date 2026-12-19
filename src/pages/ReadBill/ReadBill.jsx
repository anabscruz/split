import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import receiptPhoto from '@/assets/photos/receipt.jpg'
import BillHeader from '@/components/ui/BillHeader'
import Button from '@/components/ui/Button'
import { getBill, getEventPeople } from '@/services/api'
import BalloonShapes from './BalloonShapes'
import { playIntro } from './introAnimation'
import styles from './ReadBill.module.css'

/**
 * Leitura da conta: a câmera, com a foto da nota na tela inteira e o botão de captura.
 * No produto real, o app leria os itens por OCR; no protótipo a foto é fixa e o botão
 * segue para a conferência.
 *
 * Vindo da home, a tela entra com uma transição: as formas sobem como balões, o título
 * vai para o header e a foto sobe de baixo da tela.
 */
export default function ReadBill() {
  const navigate = useNavigate()
  const location = useLocation()
  const screenRef = useRef(null)
  // posições da home (só na chegada vinda de lá); guardadas aqui para sobreviver à limpeza do histórico
  const [intro] = useState(() => location.state?.intro ?? null)
  const [data, setData] = useState(() => intro?.data ?? null)
  const [balloonsUp, setBalloonsUp] = useState(Boolean(intro))
  // título e botão da home, que sobem e somem na chegada
  const [ghostCta, setGhostCta] = useState(Boolean(intro))
  const hasData = Boolean(data)

  useEffect(() => {
    if (hasData) return
    let ignore = false
    getBill().then((bill) => {
      if (!ignore) setData({ bill })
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
    return playIntro(screenRef.current, () => setGhostCta(false))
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

  // captura: a tela sobe e some antes de abrir a conferência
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

  const { bill } = data
  const ctaRect = intro?.rects.cta
  const titleRect = intro?.rects.title

  return (
    <div className={styles.page}>
      <div ref={screenRef} className={styles.screen}>
        {balloonsUp && <BalloonShapes shapes={intro.shapes} onDone={hideBalloons} />}

        {/* a foto ocupa a tela inteira, como o visor da câmera */}
        <figure className={styles.photo} data-intro="photo">
          <img src={receiptPhoto} alt="Foto da nota do restaurante" />
        </figure>

        {/* o header fica sobre a foto, com o degradê para o título não se perder nela */}
        <div className={styles.header}>
          <BillHeader title={bill.title} onBack={() => navigate('/')} />
        </div>

        <button
          type="button"
          className={styles.shutter}
          onClick={goToReview}
          aria-label="Ler nota"
          data-intro="shutter"
        />

        {/* o título grande da home sobe junto com as formas e some */}
        {ghostCta && titleRect && (
          <p
            className={styles.ghostTitle}
            style={{ left: titleRect.x, top: titleRect.y, width: titleRect.w }}
            data-intro="title"
            aria-hidden="true"
          >
            {bill.title}
          </p>
        )}

        {/* o botão da home sobe junto com as formas e some */}
        {ghostCta && ctaRect && (
          <div
            className={styles.ghostCta}
            style={{ left: ctaRect.x, top: ctaRect.y, width: ctaRect.w }}
            data-intro="cta"
            aria-hidden="true"
            inert
          >
            <Button fullWidth tabIndex={-1}>
              Enviar nota
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}
