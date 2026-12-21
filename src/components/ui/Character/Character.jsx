import { useId, useLayoutEffect, useMemo, useRef } from 'react'
import styles from './Character.module.css'

const SVG_NS = 'http://www.w3.org/2000/svg'
const GAZE_EVERY = [1200, 3200] // ms entre uma olhada e outra
const BLINK_EVERY = [2200, 5000] // ms entre uma piscada e outra
const BLINK_DURATION = 180 // igual à animação no CSS

const between = ([min, max]) => min + Math.random() * (max - min)

/**
 * Personagem da jornada com os olhos vivos: pisca de vez em quando e muda a direção do
 * olhar (as pupilas deslizam dentro do olho, sem sair dele).
 * O desenho vem do SVG do Figma; os olhos são o grupo "Olhos", com um grupo por olho
 * (o branco primeiro, a pupila depois).
 * @param {{ markup: string }} character Personagem de `@/state/character`.
 */
export default function Character({ character, className, ...props }) {
  const ref = useRef(null)
  const uid = useId().replace(/:/g, '')

  // ids únicos (pode haver mais de um personagem na página) e o grupo dos olhos marcado
  const markup = useMemo(
    () =>
      character.markup
        .replace('id="Olhos"', 'data-eyes=""')
        .replace(/clip0_1_17/g, `${uid}-clip`)
        .replace(new RegExp(` id="(?!${uid}-)[^"]*"`, 'g'), ''),
    [character.markup, uid],
  )

  useLayoutEffect(() => {
    const root = ref.current
    const svg = root?.querySelector('svg')
    const eyes = [...(svg?.querySelector('[data-eyes]')?.children ?? [])]
    if (!svg || eyes.length === 0) return

    // a pupila fica recortada pelo branco do olho: ao olhar para o canto, ela some aos poucos
    const defs =
      svg.querySelector('defs') ?? svg.appendChild(document.createElementNS(SVG_NS, 'defs'))
    function clipPupil(eye, white, pupil, index) {
      const clip = document.createElementNS(SVG_NS, 'clipPath')
      clip.id = `${uid}-eye-${index}`
      clip.appendChild(white.cloneNode())
      defs.appendChild(clip)
      const holder = document.createElementNS(SVG_NS, 'g')
      holder.setAttribute('clip-path', `url(#${clip.id})`)
      pupil.replaceWith(holder)
      holder.appendChild(pupil)
      eye.classList.add(styles.eye)
      pupil.classList.add(styles.pupil)
    }

    let range = null
    eyes.forEach((eye, index) => {
      const [white, pupil] = eye.querySelectorAll('path')
      if (!white || !pupil) return
      // o StrictMode roda o efeito duas vezes no mesmo desenho: monta o recorte uma vez só
      if (!eye.classList.contains(styles.eye)) clipPupil(eye, white, pupil, index)

      // até onde a pupila pode ir para cada lado (os dois olhos têm o mesmo formato); a
      // folga é igual nos dois lados, porque a ponta fina do olho fica à esquerda em uns
      // personagens e à direita em outros
      if (!range) {
        const w = white.getBBox()
        const p = pupil.getBBox()
        const radius = p.width / 2
        const center = p.x + radius
        range = {
          min: w.x + radius * 1.7 - center,
          max: w.x + w.width - radius * 1.7 - center,
        }
      }
    })

    if (!range || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const timers = new Set()
    const later = (fn, delay) => {
      const timer = setTimeout(() => {
        timers.delete(timer)
        fn()
      }, delay)
      timers.add(timer)
    }

    function blink(twice = false) {
      root.dataset.blinking = 'true'
      later(() => {
        delete root.dataset.blinking
        if (twice) later(() => blink(false), 120)
      }, BLINK_DURATION)
    }

    let gaze = 0
    function look() {
      // um ponto novo, longe o bastante do atual para o movimento ser percebido
      let next = gaze
      while (Math.abs(next - gaze) < (range.max - range.min) * 0.3) {
        next = range.min + Math.random() * (range.max - range.min)
      }
      gaze = next
      root.style.setProperty('--gaze-x', `${gaze}px`)
      root.style.setProperty('--gaze-y', `${Math.round(Math.random() * 4 - 2)}px`)
      // às vezes pisca junto com a virada de olhar
      if (Math.random() < 0.25) blink()
      later(look, between(GAZE_EVERY))
    }

    function scheduleBlink() {
      later(() => {
        if (!root.dataset.blinking) blink(Math.random() < 0.2)
        scheduleBlink()
      }, between(BLINK_EVERY))
    }

    later(look, 900)
    scheduleBlink()
    return () => timers.forEach(clearTimeout)
  }, [markup, uid])

  return (
    <div
      ref={ref}
      className={`${styles.character} ${className ?? ''}`}
      aria-hidden="true"
      dangerouslySetInnerHTML={{ __html: markup }}
      {...props}
    />
  )
}
