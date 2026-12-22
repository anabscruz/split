import { forwardRef, useEffect, useId, useLayoutEffect, useMemo, useRef } from 'react'
import Character from '@/components/ui/Character'
import styles from './CharacterGauge.module.css'

const SVG_NS = 'http://www.w3.org/2000/svg'
const SIZE = 201 // lado maior do personagem (Figma)
const EMPTY_COLOR = '#333333' // a forma apagada, antes de encher
const WAVE = 0.045 // altura da onda do líquido, em fração da altura do personagem
const BLINK_AFTER_OPEN = 650 // ms entre os olhos abrirem e a primeira piscada
const BLINK_DURATION = 180 // igual à animação de piscar do Character

/**
 * Progresso do pagamento no formato do personagem da jornada: a forma começa apagada e a
 * cor dele sobe por dentro, como um líquido, conforme as pessoas pagam. Cheio, os olhos
 * abrem (até lá ficam fechados) e ele pisca.
 * @param {object} character Personagem da jornada (`@/state/character`).
 * @param {number} progress De 0 a 1: quanto da conta já foi pago.
 * @param {boolean} awake Olhos abertos.
 */
const CharacterGauge = forwardRef(function CharacterGauge(
  { character, progress, awake, ...props },
  ref,
) {
  const rootRef = useRef(null)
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

  // o líquido: uma onda na cor do personagem, recortada pela forma do corpo
  useLayoutEffect(() => {
    const svg = rootRef.current?.querySelector('svg')
    const body = svg?.querySelector('[data-body]')
    if (!body) return undefined
    const [, , w, h] = svg.getAttribute('viewBox').split(/\s+/).map(Number)
    const a = h * WAVE

    const defs =
      svg.querySelector('defs') ?? svg.appendChild(document.createElementNS(SVG_NS, 'defs'))
    const clip = document.createElementNS(SVG_NS, 'clipPath')
    clip.id = `${uid}-liquid`
    const shape = body.cloneNode()
    shape.removeAttribute('data-body')
    clip.appendChild(shape)
    defs.appendChild(clip)

    // duas ondas de largura w (de -w a w); deslizando w para a direita, o ciclo se repete
    const wave = document.createElementNS(SVG_NS, 'path')
    wave.setAttribute(
      'd',
      `M ${-w} 0 Q ${-w * 0.75} ${-2 * a} ${-w / 2} 0 T 0 0 T ${w / 2} 0 T ${w} 0 V ${h + 3 * a} H ${-w} Z`,
    )
    wave.setAttribute('fill', character.color)
    wave.classList.add(styles.wave)
    const level = document.createElementNS(SVG_NS, 'g')
    level.classList.add(styles.level)
    level.appendChild(wave)
    const liquid = document.createElementNS(SVG_NS, 'g')
    liquid.setAttribute('clip-path', `url(#${clip.id})`)
    liquid.appendChild(level)
    body.after(liquid)

    const root = rootRef.current
    root.style.setProperty('--wave', `${w}px`)
    // vazio: a crista da onda logo abaixo da base; cheio: o vale logo acima do topo
    root.style.setProperty('--empty', `${h + a}px`)
    root.style.setProperty('--full', `${-a}px`)
    return () => {
      clip.remove()
      liquid.remove()
    }
  }, [gaugeCharacter, character.color, uid])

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
      style={{ width, height, '--progress': progress }}
      {...props}
    >
      <Character character={gaugeCharacter} className={styles.character} />
    </div>
  )
})

export default CharacterGauge
