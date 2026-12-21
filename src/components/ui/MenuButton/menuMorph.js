// Abertura do menu (técnica FLIP): as formas do ícone do menu viram os personagens dos dois
// primeiros grupos (os que aparecem na tela), saindo do lugar delas no ícone e crescendo até
// o tamanho final. Os outros grupos, fora da tela, ficam onde estão.

const ICON_SIZE = 30 // lado do ícone menu-shapes.svg

// onde fica cada forma no ícone de 30 × 30 (ver src/assets/icons/menu-shapes.svg)
const ICON_SHAPES = {
  churrasco: { x: 0, y: 0, w: 13.5, h: 13.5 }, // quadrado coral
  almoco: { x: 16.5, y: 0, w: 13.5, h: 13.5 }, // círculo amarelo
  estrela: { x: 0, y: 16.5, w: 13.5, h: 13.5 }, // estrela ciano
  pizza: { x: 16.5, y: 16.5, w: 13.5, h: 13.5 }, // arco lilás
}

const MOVE = { duration: 750, easing: 'cubic-bezier(0.65, 0, 0.25, 1)', fill: 'backwards' }
const STAGGER = 50 // ms entre um personagem e o próximo
const FLYING = 2 // quantos grupos, a partir do primeiro, saem do ícone

/**
 * @param {HTMLElement} carousel Lista do carrossel; cada personagem tem data-character.
 * @param {DOMRect} icon Posição do ícone do menu na tela.
 * @returns {() => void} Cancela as animações.
 */
export function playMenuMorph(carousel, icon) {
  const scale = icon.width / ICON_SIZE
  const animations = []
  const run = (element, keyframes, options) => {
    if (element) animations.push(element.animate(keyframes, options))
  }

  const characters = [...carousel.querySelectorAll('[data-character]')].slice(0, FLYING)
  characters.forEach((element, index) => {
    const delay = index * STAGGER
    const to = element.getBoundingClientRect()
    const shape = ICON_SHAPES[element.dataset.character]

    if (shape) {
      // do tamanho da forma no ícone até o final, sem distorcer
      const from = {
        x: icon.left + shape.x * scale,
        y: icon.top + shape.y * scale,
        w: shape.w * scale,
        h: shape.h * scale,
      }
      const ratio = Math.max(from.w / to.width, from.h / to.height)
      const dx = from.x + from.w / 2 - (to.left + (to.width * ratio) / 2)
      const dy = from.y + from.h / 2 - (to.top + (to.height * ratio) / 2)
      run(
        element,
        [
          { transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${ratio})` },
          { transformOrigin: '0 0', transform: 'none' },
        ],
        { ...MOVE, delay },
      )
    } else {
      // personagem que não está no ícone: surge no lugar, crescendo
      run(
        element,
        [
          { opacity: 0, transform: 'scale(0.6)' },
          { opacity: 1, transform: 'none' },
        ],
        { ...MOVE, delay: delay + 250 },
      )
    }

    // as formas do ícone não têm olhos: eles abrem quando o personagem chega
    run(element.querySelector('[data-eyes]'), [{ opacity: 0 }, { opacity: 1 }], {
      duration: 250,
      delay: delay + MOVE.duration - 150,
      fill: 'backwards',
    })
  })

  // nome e estado de cada grupo aparecem depois
  for (const text of carousel.querySelectorAll('[data-morph-text]')) {
    run(
      text,
      [
        { opacity: 0, transform: 'translateY(8px)' },
        { opacity: 1, transform: 'none' },
      ],
      { duration: 400, delay: MOVE.duration - 100, easing: 'ease-out', fill: 'backwards' },
    )
  }

  // o carrossel corta o que sai dele (a rolagem lateral também corta em cima e embaixo):
  // durante o voo, os personagens podem passar por fora
  // cada abertura só desfaz a própria liberação (em desenvolvimento, o React roda o efeito
  // duas vezes, e o fim cancelado da primeira chega depois do começo da segunda)
  const token = String(performance.now())
  carousel.dataset.flying = token
  const land = () => {
    if (carousel.dataset.flying === token) delete carousel.dataset.flying
  }
  Promise.all(animations.map((animation) => animation.finished)).then(land, land)

  return () => {
    animations.forEach((animation) => animation.cancel())
    land()
  }
}
