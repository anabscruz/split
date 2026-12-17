import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import addPersonIcon from '@/assets/icons/add-person.svg'
import Button from '@/components/ui/Button'
import { getBill, getUsers } from '@/services/api'
import { resolveJourney, saveJourney } from '@/state/journey'
import { formatCurrency } from '@/utils/formatCurrency'
import { getAvatarStack } from '@/utils/avatarStack'
import { getBillTotal } from '@/utils/myBill'
import styles from './Home.module.css'
import { HOME_SHAPES } from './homeShapes'

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const screenRef = useRef(null)
  const [data, setData] = useState(null)
  // quem envia a nota (1) ou quem só calcula a própria parte (2)
  const journey = data && resolveJourney(data.bill, searchParams.get('jornada'))
  // só quem usa o app aparece; num grupo grande, até 5 fotos e um "+N"
  const avatars = data && getAvatarStack(data.users)

  useEffect(() => {
    if (journey) saveJourney(journey)
  }, [journey])

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getUsers()]).then(([bill, users]) => {
      if (!ignore) setData({ bill, users })
    })
    return () => {
      ignore = true
    }
  }, [])

  // jornada 2: a nota já foi enviada por alguém, então vai direto escolher os itens
  function goToReview() {
    navigate('/conferencia')
  }

  // jornada 1, "Enviar nota": guarda onde está cada elemento para a tela de leitura continuar o movimento
  // (formas sobem como balões; título, fotos e botão de pessoas vão para o lugar final)
  function goToReading() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (reducedMotion) {
      navigate('/leitura')
      return
    }
    navigate('/leitura', { state: { intro: { data, ...measureLayout(screenRef.current) } } })
  }

  return (
    <div className={styles.page}>
      <main ref={screenRef} className={styles.screen} aria-busy={!data}>
        {/* Formas decorativas */}
        {HOME_SHAPES.map((shape) =>
          shape.src ? (
            <img
              key={shape.id}
              src={shape.src}
              alt=""
              data-shape={shape.id}
              className={`${styles.shape} ${styles[shape.id]}`}
            />
          ) : (
            <div
              key={shape.id}
              data-shape={shape.id}
              className={`${styles.shape} ${styles[shape.id]}`}
            />
          ),
        )}

        {data && (
          <div className={styles.content}>
            <div className={styles.heading}>
              <h1 className={styles.title} data-flip="title">
                {data.bill.title}
              </h1>
              {/* o valor só existe depois que alguém envia a nota */}
              {journey === 'join' && (
                <p className={styles.total}>
                  Valor da conta: {formatCurrency(getBillTotal(data.bill))}
                </p>
              )}
            </div>

            <div className={styles.people}>
              <ul className={styles.avatars} aria-label="Pessoas na conta">
                {/* até 5 fotos, a da esquerda por cima; quem passar disso vira um "+N" */}
                {avatars.visible.map((user, index) => (
                  <li key={user.id} style={{ zIndex: avatars.visible.length - index }}>
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className={styles.avatar}
                      data-flip={`avatar-${user.id}`}
                    />
                  </li>
                ))}
                {avatars.hiddenCount > 0 && (
                  <li
                    className={styles.more}
                    // por cima da última foto, para o número ficar inteiro
                    style={{ zIndex: avatars.visible.length + 1 }}
                    aria-label={`Mais ${avatars.hiddenCount} pessoas`}
                    data-flip="more"
                  >
                    +{avatars.hiddenCount}
                  </li>
                )}
              </ul>
              <button type="button" className={styles.addPerson} aria-label="Adicionar pessoa">
                <img src={addPersonIcon} alt="" />
              </button>
            </div>

            {journey === 'join' ? (
              <Button size="sm" className={styles.cta} onClick={goToReview}>
                Calcular minha parte
              </Button>
            ) : (
              <Button size="sm" className={styles.cta} onClick={goToReading} data-flip="cta">
                Enviar nota
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

/** Posição (relativa à tela) das formas e dos elementos que continuam na tela de leitura. */
function measureLayout(screen) {
  const origin = screen.getBoundingClientRect()
  const relative = (rect) => ({
    x: rect.left - origin.left,
    y: rect.top - origin.top,
    w: rect.width,
    h: rect.height,
  })

  const rects = {}
  for (const element of screen.querySelectorAll('[data-flip]')) {
    // no título, só a área do texto (o bloco ocupa a largura toda)
    const range = document.createRange()
    range.selectNodeContents(element)
    const rect =
      element.dataset.flip === 'title'
        ? range.getBoundingClientRect()
        : element.getBoundingClientRect()
    rects[element.dataset.flip] = relative(rect)
  }

  // formas: posição de layout, sem a flutuação
  const shapes = [...screen.querySelectorAll('[data-shape]')].map((element) => ({
    id: element.dataset.shape,
    x: element.offsetLeft,
    y: element.offsetTop,
    w: element.offsetWidth,
    h: element.offsetHeight,
  }))

  return { rects, shapes }
}
