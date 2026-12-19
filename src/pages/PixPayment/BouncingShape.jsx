import { useEffect, useRef, useState } from 'react'
import Character from '@/components/ui/Character'
import { getCharacter } from '@/state/character'
import styles from './BouncingShape.module.css'

const SCALE = 144 / 150 // desenhado em 150px no Figma, exibido com 144px
const SPEED = 140 // px por segundo, em cada eixo

/**
 * O personagem da jornada atravessando o fundo da tela em linha reta e rebatendo nas
 * bordas, como uma bola de pinball. Fica em pé (sem girar), piscando e olhando em volta;
 * atrás do conteúdo e sem receber toques.
 * @param {boolean} [isLeaving] Some aos poucos (quando o pagamento é confirmado).
 */
export default function BouncingShape({ isLeaving = false }) {
  const stageRef = useRef(null)
  const itemRef = useRef(null)
  const [character] = useState(getCharacter)
  const width = character.width * SCALE
  const height = character.height * SCALE

  useEffect(() => {
    const stage = stageRef.current
    const element = itemRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // o que encosta nas bordas é o corpo, não a caixa do desenho (a estrela e o arco têm
    // uma folga em volta): primeiro desenho do SVG, em px da tela
    const body = element.querySelector('svg path')?.getBBox()
    const edge = body
      ? {
          left: body.x * SCALE,
          right: width - (body.x + body.width) * SCALE,
          top: body.y * SCALE,
          bottom: height - (body.y + body.height) * SCALE,
        }
      : { left: 0, right: 0, top: 0, bottom: 0 }

    // posição do canto da caixa do desenho
    let x = stage.clientWidth * 0.3 - width / 2
    let y = stage.clientHeight * 0.35 - height / 2
    let vx = SPEED
    let vy = SPEED * 1.15 // inclinação levemente diferente de 45° para variar o caminho
    let last = null
    let frame = null

    function place() {
      element.style.transform = `translate(${x}px, ${y}px)`
    }

    function loop(now) {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      const minX = -edge.left
      const maxX = stage.clientWidth - width + edge.right
      const minY = -edge.top
      const maxY = stage.clientHeight - height + edge.bottom
      x += vx * dt
      y += vy * dt

      // bate quando o corpo encosta na borda indo em direção a ela
      if (x <= minX) {
        x = minX
        vx = Math.abs(vx)
      } else if (x >= maxX) {
        x = maxX
        vx = -Math.abs(vx)
      }
      if (y <= minY) {
        y = minY
        vy = Math.abs(vy)
      } else if (y >= maxY) {
        y = maxY
        vy = -Math.abs(vy)
      }
      place()
      frame = requestAnimationFrame(loop)
    }

    place()
    if (!reducedMotion) frame = requestAnimationFrame(loop)
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [width, height])

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-leaving={isLeaving || undefined}
      aria-hidden="true"
    >
      <div ref={itemRef} className={styles.item} style={{ width, height }}>
        <Character character={character} className={styles.character} />
      </div>
    </div>
  )
}
