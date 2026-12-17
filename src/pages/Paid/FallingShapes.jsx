import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import blobShape from '@/assets/shapes/blob-cyan.svg'
import { formatCurrency } from '@/utils/formatCurrency'
import { createShape, radiusForAmount } from './shapes'
import styles from './FallingShapes.module.css'

const { Engine, Composite, Bodies, Body, Mouse, MouseConstraint, Events, Query } = Matter

const DROP_INTERVAL = 3000 // ms entre a entrada de cada forma
const FIRST_DROP_DELAY = 600 // ms antes da primeira
const FLOOR_OPEN_DELAY = 2500 // ms depois da última forma até o chão sumir
const WALL = 200 // espessura das paredes invisíveis
// onde cada forma entra, em fração da largura (as formas caem e se acomodam no fundo)
const DROP_X = [0.62, 0.22, 0.82, 0.45, 0.3, 0.7]

/**
 * Formas que caem do topo e se empilham no fundo, com física real (Matter.js).
 * Cada forma leva a foto de quem pagou e o valor; quanto maior o valor, maior a forma.
 * Dá para pegar as formas com o mouse ou o dedo, arrastar e arremessar.
 * Quando todos pagaram, o chão some e as formas caem para fora da tela.
 * @param {number} [landedCount] Quantas das primeiras formas já estão no chão quando a tela
 *   abre (quem pagou antes de você).
 * @param {{ x: number, y: number, size: number }} [entry] Onde a forma seguinte já está quando
 *   a tela abre (o círculo da confirmação do Pix): ela cai dali, sem esperar, e cresce do
 *   tamanho `size` (diâmetro, em px) até o seu tamanho na tela.
 * @param {(count: number) => void} [onDrop] Chamado a cada forma que entra, com quantas já caíram.
 * @param {() => void} [onCleared] Chamado quando a última forma sai pela borda de baixo.
 */
export default function FallingShapes({ payments, landedCount = 0, entry, onDrop, onCleared }) {
  const containerRef = useRef(null)
  const elementsRef = useRef([])
  const onDropRef = useRef(onDrop)
  const onClearedRef = useRef(onCleared)

  useEffect(() => {
    onDropRef.current = onDrop
    onClearedRef.current = onCleared
  }, [onDrop, onCleared])

  useEffect(() => {
    const container = containerRef.current
    const engine = Engine.create({ gravity: { y: 1 } })
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const shapes = [] // { shape, element }
    const maxAmount = getMaxAmount(payments)
    const timers = []
    let frame = null

    // chão e paredes laterais, sem teto: as formas entram por cima
    let walls = []
    let isFloorOpen = false
    function placeWalls() {
      const { clientWidth: w, clientHeight: h } = container
      Composite.remove(engine.world, walls)
      walls = [
        Bodies.rectangle(-WALL / 2, 0, WALL, h * 4, { isStatic: true }),
        Bodies.rectangle(w + WALL / 2, 0, WALL, h * 4, { isStatic: true }),
      ]
      if (!isFloorOpen) {
        walls.push(Bodies.rectangle(w / 2, h + WALL / 2, w + WALL * 2, WALL, { isStatic: true }))
      }
      Composite.add(engine.world, walls)
    }
    placeWalls()

    // todos pagaram: o chão some e as formas caem juntas para fora da tela
    function openFloor() {
      isFloorOpen = true
      placeWalls()
    }

    // arrastar e arremessar: a forma segue o ponteiro como se presa por um elástico
    // e, ao soltar, mantém a velocidade do gesto
    const mouse = Mouse.create(container)
    // o Matter escuta a rodinha do mouse e impede a rolagem da página: não precisamos disso
    container.removeEventListener('wheel', mouse.mousewheel)
    container.removeEventListener('mousewheel', mouse.mousewheel)
    container.removeEventListener('DOMMouseScroll', mouse.mousewheel)
    const mouseConstraint = MouseConstraint.create(engine, {
      mouse,
      constraint: { stiffness: 0.2, damping: 0.1, render: { visible: false } },
    })
    Composite.add(engine.world, mouseConstraint)
    Events.on(mouseConstraint, 'startdrag', () => (container.dataset.dragging = 'true'))
    Events.on(mouseConstraint, 'enddrag', () => delete container.dataset.dragging)

    // cursor de "pegar" só quando o ponteiro está sobre uma forma
    function updateHover() {
      const bodies = shapes.map(({ shape }) => shape.body)
      const isOverShape = Query.point(bodies, mouse.position).length > 0
      container.dataset.hover = isOverShape ? 'true' : 'false'
    }

    function render() {
      for (const { shape, element } of shapes) {
        const { position, angle } = shape.body
        const half = shape.size / 2
        element.style.transform = `translate(${position.x - half}px, ${position.y - half}px) rotate(${angle - shape.baseAngle}rad)`
      }
    }

    function drop(index) {
      const element = elementsRef.current[index]
      if (!element) return
      const width = container.clientWidth
      const payment = payments[index]
      const fromEntry = index === landedCount && entry
      const x = fromEntry ? entry.x : DROP_X[index % DROP_X.length] * width
      const shape = createShape(payment.shape, x, 0, radiusForAmount(payment.amount, maxAmount))
      if (index < landedCount) {
        // já pagou antes: começa parada no chão
        Body.setPosition(shape.body, { x, y: container.clientHeight - shape.size / 2 })
      } else if (fromEntry) {
        // continua de onde o círculo do Pix parou, reto, só caindo
        Body.setPosition(shape.body, { x, y: entry.y })
      } else {
        // começa logo acima da tela, levemente inclinada e girando
        Body.setPosition(shape.body, { x, y: -shape.size / 2 - 10 })
        Body.setAngle(shape.body, shape.baseAngle + (index % 2 ? 0.25 : -0.2))
        Body.setAngularVelocity(shape.body, index % 2 ? -0.02 : 0.025)
      }
      Composite.add(engine.world, shape.body)
      shapes.push({ shape, element })
      element.hidden = false
      onDropRef.current?.(shapes.length)
    }

    function loop() {
      Engine.update(engine, 1000 / 60)
      render()
      updateHover()
      // depois que a última forma sai pela borda de baixo, não há mais o que animar
      const height = container.clientHeight
      const isEmpty =
        isFloorOpen &&
        shapes.length === payments.length &&
        shapes.every(({ shape }) => shape.body.position.y - shape.size > height)
      if (isEmpty) {
        frame = null
        onClearedRef.current?.()
        return
      }
      frame = requestAnimationFrame(loop)
    }

    if (reducedMotion) {
      // sem animação: simula tudo de uma vez e mostra o resultado final
      payments.forEach((_, index) => {
        drop(index)
        for (let step = 0; step < 90; step++) Engine.update(engine, 1000 / 60)
      })
      for (let step = 0; step < 240; step++) Engine.update(engine, 1000 / 60)
      render()
      // sem a queda final: o fechamento entra logo em seguida, no lugar das formas
      if (payments.length > 0) timers.push(setTimeout(() => onClearedRef.current?.(), 1500))
    } else {
      let lastDelay = 0
      payments.forEach((_, index) => {
        // quem já pagou e a forma vinda do Pix entram na hora; as demais seguem o ritmo de sempre
        const waiting = index - landedCount - (entry ? 1 : 0)
        const slot = entry ? waiting + 1 : waiting // depois da sua forma, espera a vez dela
        const delay = waiting < 0 ? 0 : FIRST_DROP_DELAY + slot * DROP_INTERVAL
        lastDelay = Math.max(lastDelay, delay)
        timers.push(setTimeout(() => drop(index), delay))
      })
      if (payments.length > 0) timers.push(setTimeout(openFloor, lastDelay + FLOOR_OPEN_DELAY))
    }
    // a simulação continua rodando para as formas poderem ser arremessadas
    frame = requestAnimationFrame(loop)

    const resizeObserver = new ResizeObserver(placeWalls)
    resizeObserver.observe(container)

    return () => {
      timers.forEach(clearTimeout)
      if (frame) cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      Mouse.clearSourceEvents(mouse)
      Events.off(mouseConstraint)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    }
  }, [payments, landedCount, entry])

  const maxAmount = getMaxAmount(payments)

  return (
    <div ref={containerRef} className={styles.stage} aria-hidden="true">
      {payments.map((payment, index) => (
        <ShapeView
          key={payment.userId}
          ref={(element) => {
            elementsRef.current[index] = element
          }}
          payment={payment}
          radius={radiusForAmount(payment.amount, maxAmount)}
          entrySize={index === landedCount ? entry?.size : undefined}
        />
      ))}
    </div>
  )
}

function getMaxAmount(payments) {
  return Math.max(...payments.map((payment) => payment.amount))
}

function ShapeView({ ref, payment, radius, entrySize }) {
  // só para saber tamanho e desenho; o corpo de verdade é criado ao cair
  const shape = createShape(payment.shape, 0, 0, radius)
  const half = shape.size / 2

  return (
    <div
      ref={ref}
      className={styles.shape}
      style={{ width: shape.size, height: shape.size }}
      hidden
    >
      <div
        className={styles.inner}
        data-entry={entrySize ? 'true' : undefined}
        style={entrySize ? { '--entry-scale': entrySize / shape.size } : undefined}
      >
        {shape.isBlob ? (
          <div
            className={styles.blob}
            style={{
              backgroundColor: payment.color,
              maskImage: `url("${blobShape}")`,
              WebkitMaskImage: `url("${blobShape}")`,
            }}
          />
        ) : (
          <svg viewBox={`${-half} ${-half} ${shape.size} ${shape.size}`} className={styles.svg}>
            {shape.path ? (
              <path d={shape.path} fill={payment.color} />
            ) : (
              <circle r={half} fill={payment.color} />
            )}
          </svg>
        )}

        <div className={styles.content}>
          <img
            src={payment.person.avatar}
            alt=""
            className={styles.avatar}
            style={{ width: shape.avatarSize, height: shape.avatarSize }}
          />
          <span className={styles.amount} style={{ fontSize: shape.fontSize }}>
            {formatCurrency(payment.amount)}
          </span>
        </div>
      </div>
    </div>
  )
}
