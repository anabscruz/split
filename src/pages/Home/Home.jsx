import { useEffect, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import Button from '@/components/ui/Button'
import Character from '@/components/ui/Character'
import { getBill, getUsers } from '@/services/api'
import { startCharacter } from '@/state/character'
import { resolveJourney, saveJourney } from '@/state/journey'
import { getAvatarStack } from '@/utils/avatarStack'
import styles from './Home.module.css'
import { HOME_SHAPES } from './homeShapes'

const CHARACTER_SCALE = 216 / 150

// o centro do personagem fica no ponto do Figma (ver .character no CSS), seja qual for o tamanho
function getCharacterBox(character) {
  const width = character.width * CHARACTER_SCALE
  const height = character.height * CHARACTER_SCALE
  return { width, height, marginLeft: -width / 2, marginTop: -height / 2 }
}

export default function Home() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const screenRef = useRef(null)
  const [data, setData] = useState(null)
  // personagem da jornada: sorteado quando ela começa, o mesmo até o fim
  const [character] = useState(() => startCharacter(searchParams.get('jornada')))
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
  // (formas e personagem sobem como balões; título e botão sobem e somem)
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
        {/* Formas escuras do fundo */}
        {HOME_SHAPES.map((shape) => (
          <img
            key={shape.id}
            src={shape.src}
            alt=""
            data-shape={shape.id}
            data-rotate={shape.rotate}
            className={`${styles.shape} ${styles[shape.id]}`}
            style={{ rotate: `${shape.rotate}deg` }}
          />
        ))}

        {/* Personagem da jornada (no Figma, desenhado em 150px e exibido em 216px), piscando e olhando em volta */}
        <Character
          character={character}
          data-shape="character"
          data-src={character.src}
          data-rotate={0}
          className={`${styles.shape} ${styles.character}`}
          style={getCharacterBox(character)}
        />

        {data && (
          <div className={styles.content}>
            <h1 className={styles.title} data-flip="title">
              {data.bill.title}
            </h1>

            {/* até 5 fotos, a da esquerda por cima; quem passar disso vira um "+N" */}
            <ul className={styles.avatars} aria-label="Pessoas na conta">
              {avatars.visible.map((user, index) => (
                <li key={user.id} style={{ zIndex: avatars.visible.length - index }}>
                  <img src={user.avatar} alt={user.name} className={styles.avatar} />
                </li>
              ))}
              {avatars.hiddenCount > 0 && (
                <li
                  className={styles.more}
                  // por cima da última foto, para o número ficar inteiro
                  style={{ zIndex: avatars.visible.length + 1 }}
                  aria-label={`Mais ${avatars.hiddenCount} pessoas`}
                >
                  +{avatars.hiddenCount}
                </li>
              )}
            </ul>
          </div>
        )}

        {/* mesmo lugar do botão principal das outras telas (24px das bordas e da base) */}
        {data && (
          <div className={styles.cta}>
            {journey === 'join' ? (
              <Button fullWidth onClick={goToReview}>
                Calcular minha parte
              </Button>
            ) : (
              <Button fullWidth onClick={goToReading} data-flip="cta">
                Enviar nota
              </Button>
            )}
          </div>
        )}
      </main>
    </div>
  )
}

/** Posição (relativa à tela) das formas e dos elementos que a tela de leitura anima na chegada. */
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
    rects[element.dataset.flip] = relative(element.getBoundingClientRect())
  }

  // formas e personagem: posição de layout (sem a flutuação), desenho e giro
  const shapes = [...screen.querySelectorAll('[data-shape]')].map((element) => ({
    id: element.dataset.shape,
    // o personagem é desenhado na página (olhos animados); o balão usa a imagem parada dele
    src: element.dataset.src ?? element.getAttribute('src'),
    rotate: Number(element.dataset.rotate) || 0,
    x: element.offsetLeft,
    y: element.offsetTop,
    w: element.offsetWidth,
    h: element.offsetHeight,
  }))

  return { rects, shapes }
}
