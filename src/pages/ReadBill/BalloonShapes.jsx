import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import styles from './BalloonShapes.module.css'

const { Engine, Composite, Bodies, Body, Events } = Matter

const STEP = 1000 / 60
const MAX_DURATION = 4000 // ms: garantia de que a camada some mesmo se algo travar

/*
 * Cada forma é um balão de hélio com "personalidade" própria:
 * - lift: empuxo (aceleração para cima). Com o atrito do ar, define a velocidade máxima;
 * - air: atrito do ar. Balões aceleram devagar até a velocidade de cruzeiro;
 * - delay: quando o balão é solto (ms), para não subirem todos juntos;
 * - sway: balanço lateral; bob: o empuxo oscila, então a velocidade varia na subida;
 * - spin: leve giro inicial.
 */
const BALLOONS = {
  triangle: { lift: 0.0013, air: 0.03, delay: 60, sway: 0.0002, bob: 0.3, spin: 0.005 },
  star: { lift: 0.0011, air: 0.032, delay: 0, sway: 0.00016, bob: 0.35, spin: -0.004 },
  character: { lift: 0.0016, air: 0.028, delay: 140, sway: 0.00022, bob: 0.4, spin: 0.003 },
  arch: { lift: 0.0022, air: 0.025, delay: 200, sway: 0.00012, bob: 0.25, spin: -0.003 },
}

/**
 * As formas e o personagem da home soltos como balões de hélio: sobem com velocidades
 * diferentes, balançando, e se esbarram (física do Matter.js) até sair pelo topo da tela.
 * @param {{id: string, src: string, rotate: number, x: number, y: number, w: number, h: number}[]} shapes
 *   Onde cada forma estava na home, com o desenho e o giro (graus) que tinha lá.
 * @param {() => void} onDone Chamado quando todas saíram da tela.
 */
export default function BalloonShapes({ shapes, onDone }) {
  const elementsRef = useRef({})

  useEffect(() => {
    const engine = Engine.create({ gravity: { x: 0, y: 0 } })
    const balloons = shapes.map((shape, index) => {
      const tuning = BALLOONS[shape.id] ?? BALLOONS.star
      const center = { x: shape.x + shape.w / 2, y: shape.y + shape.h / 2 }
      const options = {
        frictionAir: tuning.air,
        restitution: 0.5,
        friction: 0.05,
        density: 0.001,
        angle: (shape.rotate * Math.PI) / 180, // sai com o giro que tinha na home
      }
      // todas as formas são compactas: um círculo um pouco menor que a caixa
      const body = Bodies.circle(
        center.x,
        center.y,
        (Math.min(shape.w, shape.h) / 2) * 0.92,
        options,
      )
      return { shape, tuning, body, center, phase: index * 1.7, released: false }
    })
    Composite.add(
      engine.world,
      balloons.map((balloon) => balloon.body),
    )

    let elapsed = 0
    let frame = null
    let finished = false

    // empuxo de cada balão a cada passo; antes de soltar, o balão fica parado
    Events.on(engine, 'beforeUpdate', () => {
      for (const balloon of balloons) {
        const { body, tuning, phase } = balloon
        if (elapsed < tuning.delay) {
          Body.setVelocity(body, { x: 0, y: 0 })
          Body.setAngularVelocity(body, 0)
          Body.setPosition(body, balloon.center)
          continue
        }
        if (!balloon.released) {
          balloon.released = true
          Body.setAngularVelocity(body, tuning.spin)
        }
        const t = (elapsed - tuning.delay) / 1000
        const lift = tuning.lift * (1 + tuning.bob * Math.sin(t * 5 + phase))
        Body.applyForce(body, body.position, {
          x: body.mass * tuning.sway * Math.sin(t * 3.2 + phase),
          y: -body.mass * lift,
        })
      }
    })

    function render() {
      for (const { shape, body, center } of balloons) {
        const element = elementsRef.current[shape.id]
        if (!element) continue
        const dx = body.position.x - center.x
        const dy = body.position.y - center.y
        element.style.transform = `translate(${dx}px, ${dy}px) rotate(${body.angle}rad)`
      }
    }

    function loop() {
      Engine.update(engine, STEP)
      elapsed += STEP
      render()
      const allGone = balloons.every(({ body }) => body.bounds.max.y < -20)
      if ((allGone || elapsed > MAX_DURATION) && !finished) {
        finished = true
        onDone()
        return
      }
      frame = requestAnimationFrame(loop)
    }
    frame = requestAnimationFrame(loop)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      Events.off(engine)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
    }
  }, [shapes, onDone])

  return (
    <div className={styles.layer} aria-hidden="true">
      {shapes.map((shape) => (
        <img
          key={shape.id}
          ref={(element) => {
            elementsRef.current[shape.id] = element
          }}
          src={shape.src}
          alt=""
          className={styles.shape}
          style={{
            left: shape.x,
            top: shape.y,
            width: shape.w,
            height: shape.h,
            transform: `rotate(${shape.rotate}deg)`,
          }}
        />
      ))}
    </div>
  )
}
