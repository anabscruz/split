// Chegada vinda da home (técnica FLIP): cada elemento começa onde estava na home
// e anima até a posição e o tamanho finais desta tela.

const MOVE = { duration: 1100, easing: 'cubic-bezier(0.65, 0, 0.25, 1)' }
const RISE = { duration: 1300, easing: 'cubic-bezier(0.5, 0, 0.2, 1)' }
const FADE_IN = { duration: 400, easing: 'ease-out', fill: 'backwards' }

/**
 * @param {HTMLElement} screen A tela de leitura.
 * @param {Record<string, {x: number, y: number, w: number, h: number}>} rects Posições na home.
 * @param {() => void} onCtaGone Chamado quando o botão da home terminou de sumir.
 * @returns {() => void} Cancela as animações.
 */
export function playIntro(screen, rects, onCtaGone) {
  const origin = screen.getBoundingClientRect()
  const query = (selector) => screen.querySelector(selector)
  const animations = []
  const run = (element, keyframes, options) => {
    if (!element) return null
    const animation = element.animate(keyframes, options)
    animations.push(animation)
    return animation
  }

  // de onde estava na home até aqui; `uniform` mantém a proporção (texto não distorce)
  function flip(element, from, options, uniform = false) {
    if (!element || !from) return
    const to = element.getBoundingClientRect()
    const scaleX = from.w / to.width
    const scaleY = uniform ? scaleX : from.h / to.height
    const dx = from.x - (to.left - origin.left)
    const dy = from.y - (to.top - origin.top)
    run(
      element,
      [
        {
          transformOrigin: '0 0',
          transform: `translate(${dx}px, ${dy}px) scale(${scaleX}, ${scaleY})`,
        },
        { transformOrigin: '0 0', transform: 'none' },
      ],
      { ...options, fill: 'backwards' },
    )
  }

  // título: de 32px no centro para 20px no header
  flip(query('header h1'), rects.title, MOVE, true)

  // fotos: todas juntas, como um bloco; o botão de pessoas vai junto e encosta nelas
  const groupDelay = 60
  for (const element of screen.querySelectorAll('[data-flip^="avatar-"]')) {
    flip(element, rects[element.dataset.flip], { ...MOVE, delay: groupDelay })
  }
  flip(query('[data-flip="add"]'), rects.add, { ...MOVE, delay: groupDelay })
  // "+" vira o número de pessoas fora da foto
  const swap = { duration: 300, delay: groupDelay + 600, easing: 'ease-in-out' }
  run(query('[data-intro="plus"]'), [{ opacity: 1 }, { opacity: 0 }], { ...swap, fill: 'both' })
  run(query('[data-intro="count"]'), [{ opacity: 0 }, { opacity: 1 }], {
    ...swap,
    fill: 'backwards',
  })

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
  run(query('header [role="progressbar"]'), [{ opacity: 0 }, { opacity: 1 }], {
    ...FADE_IN,
    delay: 800,
  })
  run(
    query('nav'),
    [
      { opacity: 0, transform: 'translateY(24px)' },
      { opacity: 1, transform: 'none' },
    ],
    { ...FADE_IN, delay: 1000 },
  )

  return () => animations.forEach((animation) => animation.cancel())
}
