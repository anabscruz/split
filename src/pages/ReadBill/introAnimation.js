// Chegada vinda da home: título e botão da home sobem e somem (as formas sobem como
// balões, em BalloonShapes); a foto sobe de baixo e o resto da tela aparece depois.

const RISE = { duration: 1300, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' }
const FADE_IN = { duration: 400, easing: 'ease-out', fill: 'backwards' }

/**
 * @param {HTMLElement} screen A tela de leitura.
 * @param {() => void} onCtaGone Chamado quando o botão da home terminou de sumir.
 * @returns {() => void} Cancela as animações.
 */
export function playIntro(screen, onCtaGone) {
  const origin = screen.getBoundingClientRect()
  const query = (selector) => screen.querySelector(selector)
  const animations = []
  const run = (element, keyframes, options) => {
    if (!element) return null
    const animation = element.animate(keyframes, options)
    animations.push(animation)
    return animation
  }

  // título grande da home: sobe e some, junto com as formas; o do header aparece no lugar
  run(
    query('[data-intro="title"]'),
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-200px)', opacity: 0 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
  )
  run(
    query('header h1'),
    [
      { opacity: 0, transform: 'translateY(12px)' },
      { opacity: 1, transform: 'none' },
    ],
    { ...FADE_IN, delay: 700 },
  )

  // a foto da nota sobe de baixo da tela
  const photo = query('[data-intro="photo"]')
  if (photo) {
    const distance = origin.height - (photo.getBoundingClientRect().top - origin.top)
    run(photo, [{ transform: `translateY(${distance}px)` }, { transform: 'none' }], {
      ...RISE,
      delay: 300,
      fill: 'backwards',
    })
  }

  // botão da home: sobe e some
  const cta = run(
    query('[data-intro="cta"]'),
    [
      { transform: 'none', opacity: 1 },
      { transform: 'translateY(-160px)', opacity: 0 },
    ],
    { duration: 700, easing: 'cubic-bezier(0.5, 0, 0.75, 0)', fill: 'forwards' },
  )
  cta?.finished.then(onCtaGone, () => {})

  // o resto da tela de leitura aparece depois
  run(query('header button'), [{ opacity: 0 }, { opacity: 1 }], { ...FADE_IN, delay: 800 })
  run(
    query('[data-intro="shutter"]'),
    [
      { opacity: 0, transform: 'translateY(24px)' },
      { opacity: 1, transform: 'none' },
    ],
    { ...FADE_IN, delay: 1000 },
  )

  return () => animations.forEach((animation) => animation.cancel())
}
