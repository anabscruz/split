import { useEffect } from 'react'

const DRAG_THRESHOLD = 5 // px até um clique virar arraste
const FLING_SPEED = 0.4 // px/ms: soltando mais rápido que isso, vai para o grupo seguinte

/**
 * Arrastar um carrossel com o mouse, como no toque: o conteúdo segue o ponteiro e, ao
 * soltar, encaixa no item mais perto do centro (ou no seguinte, se o gesto foi rápido).
 * No toque e na caneta fica a rolagem nativa do navegador.
 * Um arraste não conta como clique no item onde ele começou.
 * @param {React.RefObject<HTMLElement>} ref O elemento que rola (com scroll-snap).
 */
export default function useDragScroll(ref) {
  useEffect(() => {
    const scroller = ref.current
    if (!scroller) return undefined
    let drag = null

    function onPointerDown(event) {
      if (event.pointerType !== 'mouse' || event.button !== 0) return
      if (scroller.hasAttribute('data-flying')) return // personagens ainda chegando do ícone
      drag = {
        id: event.pointerId,
        startX: event.clientX,
        startScroll: scroller.scrollLeft,
        lastX: event.clientX,
        lastTime: event.timeStamp,
        speed: 0,
        moved: false,
      }
    }

    function onPointerMove(event) {
      if (!drag || event.pointerId !== drag.id) return
      const dx = event.clientX - drag.startX
      if (!drag.moved) {
        if (Math.abs(dx) < DRAG_THRESHOLD) return
        drag.moved = true
        scroller.setPointerCapture(drag.id)
        // sem o encaixe enquanto arrasta: o conteúdo segue o ponteiro livremente
        scroller.dataset.dragging = ''
      }
      const elapsed = event.timeStamp - drag.lastTime
      if (elapsed > 0) drag.speed = (event.clientX - drag.lastX) / elapsed
      drag.lastX = event.clientX
      drag.lastTime = event.timeStamp
      scroller.scrollLeft = drag.startScroll - dx
    }

    function onPointerUp(event) {
      if (!drag || event.pointerId !== drag.id) return
      const { moved, speed } = drag
      drag = null
      if (!moved) return

      // item mais perto do centro; num gesto rápido, o seguinte na direção dele
      const slides = [...scroller.children]
      const center = scroller.scrollLeft + scroller.clientWidth / 2
      const centers = slides.map((slide) => slide.offsetLeft + slide.offsetWidth / 2)
      let index = centers.reduce(
        (best, value, i) =>
          Math.abs(value - center) < Math.abs(centers[best] - center) ? i : best,
        0,
      )
      const direction = speed < -FLING_SPEED ? 1 : speed > FLING_SPEED ? -1 : 0
      if (direction && Math.sign(centers[index] - center) !== direction) index += direction
      index = Math.min(Math.max(index, 0), slides.length - 1)

      scroller.scrollTo({
        left: centers[index] - scroller.clientWidth / 2,
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      })
      // o encaixe volta quando a rolagem termina (antes disso, puxaria para o item errado)
      const restore = () => delete scroller.dataset.dragging
      if ('onscrollend' in window) scroller.addEventListener('scrollend', restore, { once: true })
      else setTimeout(restore, 400)

      // o clique que fecha o arraste não abre o grupo onde ele começou
      const swallow = (click) => {
        click.preventDefault()
        click.stopPropagation()
      }
      scroller.addEventListener('click', swallow, { capture: true, once: true })
      setTimeout(() => scroller.removeEventListener('click', swallow, { capture: true }), 0)
    }

    // sem arrastar as imagens dos personagens nem selecionar o texto
    const onDragStart = (event) => event.preventDefault()

    scroller.addEventListener('pointerdown', onPointerDown)
    scroller.addEventListener('pointermove', onPointerMove)
    scroller.addEventListener('pointerup', onPointerUp)
    scroller.addEventListener('pointercancel', onPointerUp)
    scroller.addEventListener('dragstart', onDragStart)
    return () => {
      scroller.removeEventListener('pointerdown', onPointerDown)
      scroller.removeEventListener('pointermove', onPointerMove)
      scroller.removeEventListener('pointerup', onPointerUp)
      scroller.removeEventListener('pointercancel', onPointerUp)
      scroller.removeEventListener('dragstart', onDragStart)
    }
  }, [ref])
}
