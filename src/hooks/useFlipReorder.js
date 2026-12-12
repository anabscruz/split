import { useLayoutEffect, useRef } from 'react'

/**
 * Anima elementos de uma lista quando a ordem deles muda (técnica FLIP):
 * cada elemento sai da posição antiga e desliza até a nova.
 *
 * Uso:
 *   const { register, capture } = useFlipReorder(order)
 *   - em cada item: `ref={register(id)}`
 *   - chame `capture()` logo antes da mudança que reordena a lista (ex.: no clique)
 * `order` deve mudar sempre que a ordem mudar (ex.: os ids juntos numa string).
 */
export function useFlipReorder(order, { duration = 450 } = {}) {
  const elementsRef = useRef(new Map()) // id -> elemento
  const capturedRef = useRef(null) // id -> posição na tela antes da mudança
  const animationsRef = useRef([])

  function capture() {
    const positions = new Map()
    for (const [id, element] of elementsRef.current) {
      const rect = element.getBoundingClientRect()
      positions.set(id, { x: rect.left, y: rect.top })
    }
    capturedRef.current = positions
  }

  useLayoutEffect(() => {
    const previousPositions = capturedRef.current
    capturedRef.current = null
    if (!previousPositions) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    // a posição capturada já inclui animações em andamento, então elas podem parar aqui
    for (const animation of animationsRef.current) animation.cancel()

    animationsRef.current = []
    for (const [id, element] of elementsRef.current) {
      const previous = previousPositions.get(id)
      if (!previous) continue
      const rect = element.getBoundingClientRect()
      const dx = previous.x - rect.left
      const dy = previous.y - rect.top
      if (Math.abs(dx) < 1 && Math.abs(dy) < 1) continue

      animationsRef.current.push(
        element.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], {
          duration,
          easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
        }),
      )
    }
  }, [order, duration])

  const register = (id) => (element) => {
    if (element) elementsRef.current.set(id, element)
    else elementsRef.current.delete(id)
  }

  return { register, capture }
}
