import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react'
import Character from '@/components/ui/Character'
import styles from './CharacterGauge.module.css'
import { createLiquid } from './liquid'

const SVG_NS = 'http://www.w3.org/2000/svg'
const SIZE = 201 // lado maior do personagem (Figma)
const EMPTY_COLOR = '#333333' // a forma apagada, antes de encher
const HEADROOM = 0.08 // folga para as ondas, em fração da altura do personagem
const BLINK_AFTER_OPEN = 650 // ms entre os olhos abrirem e a primeira piscada
const BLINK_DURATION = 180 // igual à animação de piscar do Character

/**
 * Progresso do pagamento no formato do personagem da jornada: a forma começa apagada e a
 * cor dele sobe por dentro, como um líquido despejado (ver `liquid.js`), conforme as pessoas
 * pagam. Cheio, os olhos abrem (até lá ficam fechados) e ele pisca.
 * @param {object} character Personagem da jornada (`@/state/character`).
 * @param {number} progress De 0 a 1: quanto da conta já foi pago.
 * @param {boolean} awake Olhos abertos.
 */
const CharacterGauge = forwardRef(function CharacterGauge(
  { character, progress, awake, ...props },
  ref,
) {
  const rootRef = useRef(null)
  const liquidRef = useRef(null)
  const uid = useId().replace(/:/g, '')
  const scale = SIZE / Math.max(character.width, character.height)
  const width = character.width * scale
  const height = character.height * scale

  // o mesmo desenho, com o corpo apagado e marcado (o líquido é recortado por ele)
  const gaugeCharacter = useMemo(
    () => ({
      ...character,
      markup: character.markup.replace(
        new RegExp(`fill="${character.color}"`, 'i'),
        `data-body="" fill="${EMPTY_COLOR}"`,
      ),
    }),
    [character],
  )

  // o líquido na cor do personagem, recortado pela forma do corpo
  useLayoutEffect(() => {
    const svg = rootRef.current?.querySelector('svg')
    const body = svg?.querySelector('[data-body]')
    if (!body) return undefined
    const [, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number)

    const defs =
      svg.querySelector('defs') ?? svg.appendChild(document.createElementNS(SVG_NS, 'defs'))
    const clip = document.createElementNS(SVG_NS, 'clipPath')
    clip.id = `${uid}-liquid`
    const shape = body.cloneNode()
    shape.removeAttribute('data-body')
    clip.appendChild(shape)
    defs.appendChild(clip)

    const surface = document.createElementNS(SVG_NS, 'path')
    surface.setAttribute('fill', character.color)
    const liquid = document.createElementNS(SVG_NS, 'g')
    liquid.setAttribute('clip-path', `url(#${clip.id})`)
    liquid.appendChild(surface)
    body.after(liquid)

    liquidRef.current = createLiquid(surface, {
      width: w,
      height: h,
      headroom: h * HEADROOM,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    })
    return () => {
      liquidRef.current?.stop()
      liquidRef.current = null
      clip.remove()
      liquid.remove()
    }
  }, [gaugeCharacter, character.color, uid])

  // cada pagamento despeja mais líquido
  useEffect(() => {
    liquidRef.current?.fill(progress)
  }, [progress, gaugeCharacter])

  // olhos abertos: uma piscada dupla, como quem acorda
  useEffect(() => {
    const eyes = rootRef.current?.firstElementChild
    if (!awake || !eyes || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      return undefined
    }
    const timers = []
    const blink = (at) => {
      timers.push(setTimeout(() => (eyes.dataset.blinking = 'true'), at))
      timers.push(setTimeout(() => delete eyes.dataset.blinking, at + BLINK_DURATION))
    }
    blink(BLINK_AFTER_OPEN)
    blink(BLINK_AFTER_OPEN + BLINK_DURATION + 120)
    return () => timers.forEach(clearTimeout)
  }, [awake])

  return (
    <div
      ref={(element) => {
        rootRef.current = element
        if (typeof ref === 'function') ref(element)
        else if (ref) ref.current = element
      }}
      className={styles.gauge}
      data-awake={awake || undefined}
      style={{ width, height }}
      {...props}
    >
      <Character character={gaugeCharacter} className={styles.character} />
    </div>
  )
})

export default CharacterGauge
