import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import Character from '@/components/ui/Character'
import { CHARACTERS } from '@/state/character'
import styles from './CharacterPile.module.css'

const { Engine, Composite, Bodies, Body, Mouse, MouseConstraint, Events } = Matter

const SIZE = 140 // lado maior de cada personagem, em px
const SHAPE_DURATION = 350 // ms da bolinha virando a forma do personagem, ainda na barra
const GROW_DURATION = 900 // ms da forma crescendo até o tamanho final
const GROW_DROP = 36 // quanto o personagem desce enquanto cresce, em px
const SETTLE_STEPS = 360 // passos de simulação para os outros grupos já estarem parados
const FADE_IN = 1200 // ms dos outros grupos aparecendo enquanto a tela apaga
// onde fica cada um dos outros grupos, em fração da largura, e a inclinação de cada um
const RESTING = [
  { x: 0.2, angle: -0.2 },
  { x: 0.8, angle: 0.25 },
  { x: 0.5, angle: 0.1 },
  { x: 0.3, angle: -0.3 },
]
const WALL = 200 // espessura das paredes invisíveis

const BODY_OPTIONS = { restitution: 0.3, friction: 0.5, frictionAir: 0.012, density: 0.002 }

/** Corpo físico aproximado do contorno de cada personagem (ver CHARACTERS[].shape). */
function createBody(character, x, y, width, height) {
  switch (character.shape) {
    case 'rounded-square':
      return Bodies.rectangle(x, y, width, height, {
        ...BODY_OPTIONS,
        chamfer: { radius: width * 0.22 },
      })
    case 'arch':
      // topo em meia-lua e base reta com cantos pouco arredondados
      return Bodies.rectangle(x, y, width, height, {
        ...BODY_OPTIONS,
        chamfer: { radius: [width / 2 - 1, width / 2 - 1, width * 0.06, width * 0.06] },
      })
    case 'star':
      // a estrela tem pontas curtas: um círculo um pouco menor que ela
      return Bodies.circle(x, y, Math.min(width, height) * 0.46, BODY_OPTIONS)
    default:
      return Bodies.circle(x, y, width / 2, BODY_OPTIONS)
  }
}

/** O personagem da jornada primeiro, depois os dos outros grupos. */
function pileOf(hero) {
  return [hero, ...CHARACTERS.filter((character) => character.id !== hero.id)]
}

function sizeOf(character) {
  const scale = SIZE / Math.max(character.width, character.height)
  return { width: character.width * scale, height: character.height * scale }
}

/**
 * Final do pagamento: a bolinha da barra vira a forma do personagem da jornada, que
 * cresce e cai
 * sobre os personagens dos outros grupos de que você já participou. Eles já estão
 * empilhados na base e aparecem enquanto a tela apaga. Física real (Matter.js): dá para
 * pegar, arrastar e arremessar os personagens.
 * @param {object} hero Personagem da jornada (cresce da bolinha).
 * @param {DOMRect | null} from Onde está a bolinha. Sem ela, o personagem já começa grande.
 */
export default function CharacterPile({ hero, from }) {
  const containerRef = useRef(null)
  const elementsRef = useRef([])
  const characters = pileOf(hero)

  useEffect(() => {
    const container = containerRef.current
    const elements = elementsRef.current
    const characters = pileOf(hero)
    const bounds = container.getBoundingClientRect()
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const engine = Engine.create({ gravity: { y: 1 } })
    const placed = [] // { body, element, width, height }
    const timers = []
    let frame = null

    let walls = []
    function placeWalls() {
      const { clientWidth: w, clientHeight: h } = container
      Composite.remove(engine.world, walls)
      walls = [
        Bodies.rectangle(-WALL / 2, 0, WALL, h * 4, { isStatic: true }),
        Bodies.rectangle(w + WALL / 2, 0, WALL, h * 4, { isStatic: true }),
        Bodies.rectangle(w / 2, h + WALL / 2, w + WALL * 2, WALL, { isStatic: true }),
      ]
      Composite.add(engine.world, walls)
    }
    placeWalls()

    // arrastar e arremessar: o personagem segue o ponteiro e, ao soltar, mantém a velocidade
    const mouse = Mouse.create(container)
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

    function render() {
      for (const { body, element, width, height } of placed) {
        const { x, y } = body.position
        element.style.transform = `translate(${x - width / 2}px, ${y - height / 2}px) rotate(${body.angle}rad)`
      }
    }

    function add(index, x, y, angle = 0) {
      const element = elements[index]
      const character = characters[index]
      const { width, height } = sizeOf(character)
      const body = createBody(character, x, y, width, height)
      Body.setAngle(body, angle)
      Composite.add(engine.world, body)
      placed.push({ body, element, width, height })
      element.hidden = false
    }

    // os outros grupos já estão parados na base: simula a queda deles antes de mostrar
    characters.slice(1).forEach((character, index) => {
      const { x, angle } = RESTING[index % RESTING.length]
      const height = sizeOf(character).height
      add(index + 1, x * bounds.width, bounds.height - height / 2 - index * height, angle)
    })
    for (let step = 0; step < SETTLE_STEPS; step++) Engine.update(engine, 1000 / 60)
    render()
    if (!reducedMotion) {
      elements.slice(1).forEach((element) => {
        element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN, easing: 'ease-out' })
      })
    }

    // o personagem da jornada fica no meio, logo abaixo de onde estava a bolinha
    const heroSize = sizeOf(hero)
    const heroX = bounds.width / 2
    const heroY = from ? from.top - bounds.top + from.height / 2 + GROW_DROP : heroSize.height

    function loop() {
      Engine.update(engine, 1000 / 60)
      render()
      frame = requestAnimationFrame(loop)
    }

    if (reducedMotion) {
      // sem animação: já mostra a pilha pronta
      add(0, heroX, heroY)
      for (let step = 0; step < SETTLE_STEPS; step++) Engine.update(engine, 1000 / 60)
      render()
    } else {
      const element = elements[0]
      element.hidden = false
      const target = `translate(${heroX - heroSize.width / 2}px, ${heroY - heroSize.height / 2}px)`
      element.style.transform = target
      if (from) {
        // primeiro, ainda na ponta da barra, a bolinha vira a forma do personagem (sem os
        // olhos); depois a forma vai para o meio crescendo, e os olhos abrem no fim
        const fromX = from.left - bounds.left + from.width / 2
        const fromY = from.top - bounds.top + from.height / 2
        const scale = from.width / Math.min(heroSize.width, heroSize.height)
        const start = `translate(${fromX - heroSize.width / 2}px, ${fromY - heroSize.height / 2}px) scale(${scale})`
        element.querySelector('[data-dot]').animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: SHAPE_DURATION,
          easing: 'ease-in-out',
        })
        element.animate([{ transform: start }, { transform: target }], {
          duration: GROW_DURATION,
          delay: SHAPE_DURATION,
          easing: 'cubic-bezier(0.34, 1.3, 0.64, 1)',
          fill: 'backwards',
        })
        element.querySelector('[data-eyes]')?.animate([{ opacity: 0 }, { opacity: 1 }], {
          duration: 250,
          delay: SHAPE_DURATION + GROW_DURATION - 250,
          fill: 'backwards',
        })
      }
      timers.push(
        setTimeout(
          () => {
            add(0, heroX, heroY)
            frame = requestAnimationFrame(loop)
          },
          from ? SHAPE_DURATION + GROW_DURATION : 0,
        ),
      )
    }
    if (reducedMotion) frame = requestAnimationFrame(loop)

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
      elements.forEach((element) => element && (element.hidden = true))
    }
  }, [hero, from])

  return (
    <div ref={containerRef} className={styles.stage} aria-hidden="true">
      {characters.map((character, index) => {
        const { width, height } = sizeOf(character)
        return (
          <div
            key={character.id}
            ref={(element) => {
              elementsRef.current[index] = element
            }}
            className={styles.item}
            style={{ width, height }}
            hidden
          >
            {/* a bolinha da barra, que some dando lugar à forma do personagem */}
            {index === 0 && (
              <span
                className={styles.dot}
                data-dot
                style={{ backgroundColor: character.color, opacity: 0 }}
              />
            )}
            <Character character={character} className={styles.character} />
          </div>
        )
      })}
    </div>
  )
}
