import Matter from 'matter-js'
import { useEffect, useRef } from 'react'
import Character from '@/components/ui/Character'
import { CHARACTERS } from '@/state/character'
import styles from './CharacterPile.module.css'

const { Engine, Composite, Bodies, Body, Mouse, MouseConstraint, Events } = Matter

const HERO_SIZE = 201 // lado maior do personagem da jornada, o maior da pilha (Figma)
const HERO_X = 0.25 // onde ele fica sem o progresso de onde cair (à esquerda, como no Figma)
const HERO_PUSH = -2.2 // empurrão para a esquerda ao cair, para parar perto de onde o Figma o põe
// a queda do personagem da jornada: mais elástico que os outros (quica ao chegar) e quase
// sem resistência do ar
const HERO_BODY = { restitution: 0.62, frictionAir: 0.004 }
const BOUNCE_SPEED = 4 // velocidade mínima (px por passo) de uma batida que quica
// quanto da velocidade de chegada volta para cima em cada quique (a pilha, macia e solta,
// absorveria tudo: o quique é dado direto no personagem)
const BOUNCES = [0.5, 0.26]
const BOUNCE_GAP = 320 // ms mínimos entre um quique e outro (batidas seguidas contam uma vez)
const SETTLE_STEPS = 360 // passos de simulação para os outros grupos já estarem parados
const FADE_IN = 1200 // ms dos outros grupos aparecendo enquanto a tela apaga
// Os outros grupos, por forma do personagem: tamanho (lado maior, em px), onde ficam
// (fração da largura) e a inclinação, como no Figma. Dois círculos: o segundo usa o
// segundo lugar da lista.
const RESTING = {
  circle: [
    { size: 166, x: 0.79, angle: 0 },
    { size: 160, x: 0.2, angle: -0.35 },
  ],
  star: [{ size: 111, x: 0.47, angle: -0.2 }],
  arch: [{ size: 100, x: 0.5, angle: 0.32 }],
  'rounded-square': [{ size: 65, x: 0.9, angle: 0.33 }],
}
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

function sizeOf(character, size) {
  const scale = size / Math.max(character.width, character.height)
  return { width: character.width * scale, height: character.height * scale }
}

/**
 * Tamanho, lugar e inclinação de cada personagem: o da jornada primeiro e maior; os dos
 * outros grupos do maior para o menor (os menores se acomodam por cima).
 */
function pileOf(hero) {
  const used = {}
  const others = CHARACTERS.filter((character) => character.id !== hero.id).map((character) => {
    const slots = RESTING[character.shape]
    const index = used[character.shape] ?? 0
    used[character.shape] = index + 1
    return { character, ...slots[Math.min(index, slots.length - 1)] }
  })
  others.sort((a, b) => b.size - a.size)
  return [{ character: hero, size: HERO_SIZE, x: HERO_X, angle: 0 }, ...others].map((item) => ({
    ...item,
    ...sizeOf(item.character, item.size),
  }))
}

/**
 * Final do pagamento: o personagem da jornada, cheio e de olhos abertos, cai de onde estava
 * o progresso sobre os personagens dos outros grupos de que você já participou. Eles já
 * estão empilhados na base e aparecem enquanto a tela apaga. Física real (Matter.js): dá
 * para pegar, arrastar e arremessar os personagens.
 * @param {object} hero Personagem da jornada.
 * @param {DOMRect | null} from Onde estava o personagem do progresso. Sem ele, cai do topo.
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
    const engine = Engine.create({ gravity: { y: 1.7 } }) // mais forte: a queda não flutua
    const placed = [] // { body, element, width, height }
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
      const { character, width, height } = characters[index]
      const body = createBody(character, x, y, width, height)
      Body.setAngle(body, angle)
      Composite.add(engine.world, body)
      placed.push({ body, element, width, height })
      element.hidden = false
    }

    // os outros grupos já estão parados na base: simula a queda deles antes de mostrar
    let stackTop = bounds.height
    characters.slice(1).forEach(({ x, angle, height }, index) => {
      add(index + 1, x * bounds.width, stackTop - height / 2, angle)
      stackTop -= height
    })
    for (let step = 0; step < SETTLE_STEPS; step++) Engine.update(engine, 1000 / 60)
    render()
    if (!reducedMotion) {
      elements.slice(1).forEach((element) => {
        element.animate([{ opacity: 0 }, { opacity: 1 }], { duration: FADE_IN, easing: 'ease-out' })
      })
    }

    // o personagem da jornada parte de onde estava o progresso (do mesmo tamanho)
    const heroSize = characters[0]
    const heroX = from ? from.left - bounds.left + from.width / 2 : HERO_X * bounds.width
    const heroY = from ? from.top - bounds.top + from.height / 2 : heroSize.height

    function loop() {
      Engine.update(engine, 1000 / 60)
      render()
      frame = requestAnimationFrame(loop)
    }

    add(0, heroX, heroY)
    if (reducedMotion) {
      // sem animação: já mostra a pilha pronta
      for (let step = 0; step < SETTLE_STEPS; step++) Engine.update(engine, 1000 / 60)
    } else if (from) {
      const hero = placed.at(-1)
      Object.assign(hero.body, HERO_BODY)
      Body.setVelocity(hero.body, { x: HERO_PUSH, y: 0 })

      // a cada batida forte, ele volta para cima com parte da velocidade de chegada
      let bounces = 0
      let bounceSpeed = 0
      let lastBounce = -Infinity
      Events.on(engine, 'collisionStart', ({ pairs }) => {
        const hit = pairs.some(({ bodyA, bodyB }) => bodyA === hero.body || bodyB === hero.body)
        const now = engine.timing.timestamp
        const { y } = hero.body.velocity
        if (
          !hit ||
          bounces >= BOUNCES.length ||
          y < BOUNCE_SPEED ||
          now - lastBounce < BOUNCE_GAP
        ) {
          return
        }
        // a batida é avaliada antes da física resolver o choque; o quique sai no fim do passo
        bounceSpeed = y * BOUNCES[bounces]
        bounces += 1
        lastBounce = now
      })
      Events.on(engine, 'afterUpdate', () => {
        if (!bounceSpeed) return
        Body.setVelocity(hero.body, { x: hero.body.velocity.x * 0.7, y: -bounceSpeed })
        bounceSpeed = 0
      })
    }
    render()
    frame = requestAnimationFrame(loop)

    const resizeObserver = new ResizeObserver(placeWalls)
    resizeObserver.observe(container)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      Mouse.clearSourceEvents(mouse)
      Events.off(mouseConstraint)
      Events.off(engine)
      Composite.clear(engine.world, false)
      Engine.clear(engine)
      elements.forEach((element) => element && (element.hidden = true))
    }
  }, [hero, from])

  return (
    <div ref={containerRef} className={styles.stage} aria-hidden="true">
      {characters.map(({ character, width, height }, index) => {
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
            <Character character={character} className={styles.character} />
          </div>
        )
      })}
    </div>
  )
}
