import { useEffect, useRef, useState } from 'react'
import Character from '@/components/ui/Character'
import { getCharacter } from '@/state/character'
import styles from './BouncingShape.module.css'

const SCALE = 144 / 150 // desenhado em 150px no Figma, exibido com 144px
const SPEED = 140 // px por segundo, em cada eixo
const TURN = [14, 28] // graus que ele vira a cada batida (sorteado nesse intervalo)
const TURN_DURATION = 0.5 // s para completar a virada
const CORNER_WINDOW = 0.2 // s: batidas mais próximas que isso contam como uma só
const OUTLINE_POINTS = 72 // pontos do contorno usados para saber o que encosta na borda

// a virada é rápida no impacto e assenta devagar
const easeOut = (t) => 1 - (1 - t) ** 3

/** Contorno do corpo (primeiro desenho do SVG), em px, relativo ao centro da caixa. */
function getOutline(path, width, height) {
  const length = path.getTotalLength()
  return Array.from({ length: OUTLINE_POINTS }, (_, index) => {
    const point = path.getPointAtLength((length * index) / OUTLINE_POINTS)
    return { x: point.x * SCALE - width / 2, y: point.y * SCALE - height / 2 }
  })
}

// o quanto o corpo vai para cada lado do centro, já virado: é isso que encosta nas bordas
function getExtent(outline, degrees) {
  const radians = (degrees * Math.PI) / 180
  const cos = Math.cos(radians)
  const sin = Math.sin(radians)
  const xs = outline.map((p) => p.x * cos - p.y * sin)
  const ys = outline.map((p) => p.x * sin + p.y * cos)
  return {
    left: -Math.min(...xs),
    right: Math.max(...xs),
    top: -Math.min(...ys),
    bottom: Math.max(...ys),
  }
}

/**
 * O personagem da jornada atravessando o fundo da tela em linha reta e rebatendo nas
 * bordas, como uma bola de pinball. A cada batida ele vira um pouco, para o lado em que
 * a batida o empurra, e segue assim até a próxima. Pisca e olha em volta; fica atrás do
 * conteúdo e sem receber toques.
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
    // uma folga em volta)
    const path = element.querySelector('svg path')
    const outline = path
      ? getOutline(path, width, height)
      : [
          { x: -width / 2, y: -height / 2 },
          { x: width / 2, y: height / 2 },
        ]

    // posição do centro da caixa do desenho (o eixo da virada)
    let x = stage.clientWidth * 0.3
    let y = stage.clientHeight * 0.35
    let vx = SPEED
    let vy = SPEED * 1.15 // inclinação levemente diferente de 45° para variar o caminho
    let last = null
    let frame = null
    // virada: de `turnFrom` até `turnTo` graus
    let angle = 0
    let turnFrom = 0
    let turnTo = 0
    let turnTime = TURN_DURATION

    function place() {
      element.style.transform = `translate(${x - width / 2}px, ${y - height / 2}px) rotate(${angle}deg)`
    }

    // o sentido vem do atrito com a borda: batendo no chão indo para a direita, vira no
    // sentido horário (o produto vetorial entre a normal da borda e a velocidade)
    function turn(normalX, normalY) {
      // duas bordas quase juntas (um canto) valem uma virada só
      if (turnTime < CORNER_WINDOW) return
      const direction = Math.sign(normalX * vy - normalY * vx) || 1
      turnFrom = angle
      turnTo = angle + direction * (TURN[0] + Math.random() * (TURN[1] - TURN[0]))
      turnTime = 0
    }

    function loop(now) {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      x += vx * dt
      y += vy * dt
      turnTime = Math.min(turnTime + dt, TURN_DURATION)
      angle = turnFrom + (turnTo - turnFrom) * easeOut(turnTime / TURN_DURATION)

      // limites para o centro, com o corpo já virado
      const extent = getExtent(outline, angle)
      const minX = extent.left
      const maxX = stage.clientWidth - extent.right
      const minY = extent.top
      const maxY = stage.clientHeight - extent.bottom

      // bate quando o corpo encosta na borda indo em direção a ela; se a virada o empurrar
      // para fora, só volta para dentro
      let wall = null
      if (x <= minX && vx < 0) wall = [1, 0]
      else if (x >= maxX && vx > 0) wall = [-1, 0]
      else if (y <= minY && vy < 0) wall = [0, 1]
      else if (y >= maxY && vy > 0) wall = [0, -1]
      if (wall) turn(...wall)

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
