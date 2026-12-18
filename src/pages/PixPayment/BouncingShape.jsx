import { useEffect, useRef, useState } from 'react'
import blobShape from '@/assets/shapes/blob-cyan.svg'
import { paymentStatus } from '@/mocks/payments'
import { createShape } from '@/pages/Paid/shapes'
import styles from './BouncingShape.module.css'

const RADIUS = 72 // tamanho da forma (raio de círculo equivalente, em px)
const SPEED = 140 // px por segundo, em cada eixo
const SPIN = 0.6 // rad por segundo

// as mesmas formas e cores da tela /pago, na mesma ordem
const VARIANTS = paymentStatus.payments.map(({ shape: kind, color }) => {
  const shape = createShape(kind, 0, 0, RADIUS)
  // contorno usado nas batidas: os vértices do polígono (o corpo foi criado em 0,0);
  // círculo e blob batem pelo raio
  const points = shape.path ? shape.body.vertices.map(({ x, y }) => ({ x, y })) : null
  return { color, shape, points }
})

// o quanto a forma vai para cada lado do centro, já girada: é isso que encosta nas bordas
function getExtent({ shape, points }, angle) {
  if (!points) {
    const radius = shape.size / 2
    return { left: radius, right: radius, top: radius, bottom: radius }
  }
  const cos = Math.cos(angle)
  const sin = Math.sin(angle)
  const xs = points.map((p) => p.x * cos - p.y * sin)
  const ys = points.map((p) => p.x * sin + p.y * cos)
  return {
    left: -Math.min(...xs),
    right: Math.max(...xs),
    top: -Math.min(...ys),
    bottom: Math.max(...ys),
  }
}

// a caixa do desenho comporta qualquer forma; o centro dela é o centro da forma
const BOX = Math.max(...VARIANTS.map((variant) => variant.shape.size))

/**
 * Uma forma que atravessa o fundo da tela em linha reta e rebate nas bordas, como uma
 * bola de pinball. A cada batida ela vira a próxima forma (e cor) da tela /pago.
 * Fica atrás do conteúdo e não recebe toques.
 * @param {boolean} [isLeaving] Some aos poucos (quando o pagamento é confirmado).
 */
export default function BouncingShape({ isLeaving = false }) {
  const stageRef = useRef(null)
  const shapeRef = useRef(null)
  const [variantIndex, setVariantIndex] = useState(0)

  useEffect(() => {
    const stage = stageRef.current
    const element = shapeRef.current
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // posição do centro da forma
    let x = stage.clientWidth * 0.3
    let y = stage.clientHeight * 0.35
    let vx = SPEED
    let vy = SPEED * 1.15 // inclinação levemente diferente de 45° para variar o caminho
    let angle = 0
    let variant = 0
    let last = null
    let frame = null

    function place() {
      element.style.transform = `translate(${x - BOX / 2}px, ${y - BOX / 2}px) rotate(${angle}rad)`
    }

    function loop(now) {
      const dt = last === null ? 0 : Math.min((now - last) / 1000, 0.05)
      last = now
      const width = stage.clientWidth
      const height = stage.clientHeight
      x += vx * dt
      y += vy * dt
      angle += SPIN * dt

      // bate quando a borda real da forma (girada) encosta na tela indo em direção a ela;
      // se o giro ou a troca de forma a empurrarem para fora, só volta para dentro
      const extent = getExtent(VARIANTS[variant], angle)
      let hit = false
      if (x - extent.left <= 0) {
        x = extent.left
        if (vx < 0) {
          vx = -vx
          hit = true
        }
      } else if (x + extent.right >= width) {
        x = width - extent.right
        if (vx > 0) {
          vx = -vx
          hit = true
        }
      }
      if (y - extent.top <= 0) {
        y = extent.top
        if (vy < 0) {
          vy = -vy
          hit = true
        }
      } else if (y + extent.bottom >= height) {
        y = height - extent.bottom
        if (vy > 0) {
          vy = -vy
          hit = true
        }
      }
      // um canto conta como uma batida só
      if (hit) {
        variant = (variant + 1) % VARIANTS.length
        setVariantIndex(variant)
      }
      place()
      frame = requestAnimationFrame(loop)
    }

    place()
    if (!reducedMotion) frame = requestAnimationFrame(loop)
    return () => {
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])

  const { color, shape } = VARIANTS[variantIndex]
  const half = shape.size / 2

  return (
    <div
      ref={stageRef}
      className={styles.stage}
      data-leaving={isLeaving || undefined}
      aria-hidden="true"
    >
      <div ref={shapeRef} className={styles.shape} style={{ width: BOX, height: BOX }}>
        {/* a key nova a cada batida reinicia a animação de troca */}
        <div key={variantIndex} className={styles.inner}>
          {shape.isBlob ? (
            <div
              className={styles.blob}
              style={{
                width: shape.size,
                height: shape.size,
                backgroundColor: color,
                maskImage: `url("${blobShape}")`,
                WebkitMaskImage: `url("${blobShape}")`,
              }}
            />
          ) : (
            <svg
              viewBox={`${-half} ${-half} ${shape.size} ${shape.size}`}
              width={shape.size}
              height={shape.size}
            >
              {shape.path ? <path d={shape.path} fill={color} /> : <circle r={half} fill={color} />}
            </svg>
          )}
        </div>
      </div>
    </div>
  )
}
