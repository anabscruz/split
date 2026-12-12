import { useEffect, useRef } from 'react'

const DRAG_THRESHOLD = 6 // px antes de considerar que é arrasto (e não toque)
const FRICTION = 0.94 // quanto da velocidade sobra a cada quadro (60fps): maior = desliza mais
const OVERSCROLL_RESISTANCE = 0.35 // resistência ao puxar além do limite
// Mola que traz de volta para dentro dos limites (unidades por ms²).
// Rigidez para voltar em ~0,4s; amortecimento crítico para não quicar.
const SPRING_STIFFNESS = 0.00025
const SPRING_DAMPING = 2 * Math.sqrt(SPRING_STIFFNESS)
const MIN_VELOCITY = 0.01 // px/ms abaixo do qual o movimento para

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max)
}

/**
 * Permite arrastar um conteúdo maior que sua área visível em qualquer direção,
 * com inércia ao soltar e efeito elástico nas bordas.
 *
 * Retorna refs para o container visível (`viewportRef`) e para o conteúdo que se move
 * (`contentRef`), além de `wasDraggedRef`, que fica `true` logo após um arrasto
 * (útil para ignorar o clique que o navegador dispara ao soltar), e `freeze()`, que para
 * o movimento e devolve a posição atual (`{ x, y }`).
 *
 * @param {{ width: number, height: number }} contentSize Tamanho do conteúdo em px.
 * @param {{ enabled?: boolean }} options Com `enabled: false` o arrasto fica desligado.
 */
export function useInertialPan(contentSize, { enabled = true } = {}) {
  const viewportRef = useRef(null)
  const contentRef = useRef(null)
  const wasDraggedRef = useRef(false)
  const enabledRef = useRef(enabled)
  const controlsRef = useRef(null)

  useEffect(() => {
    enabledRef.current = enabled
  }, [enabled])

  useEffect(() => {
    const viewport = viewportRef.current
    const content = contentRef.current
    if (!viewport || !content) return

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const position = { x: 0, y: 0 }
    const velocity = { x: 0, y: 0 }
    let bounds = { minX: 0, maxX: 0, minY: 0, maxY: 0 }
    let pointer = null // { id, startX, startY, lastX, lastY, lastTime, dragging }
    let frame = null
    let lastFrameTime = 0

    function render() {
      content.style.transform = `translate3d(${position.x}px, ${position.y}px, 0)`
    }

    function computeBounds() {
      const { clientWidth, clientHeight } = viewport
      const minX = Math.min(0, clientWidth - contentSize.width)
      const minY = Math.min(0, clientHeight - contentSize.height)
      bounds = { minX, maxX: 0, minY, maxY: 0 }
    }

    // Distância para fora dos limites (0 quando está dentro).
    function overflow(axis) {
      const min = axis === 'x' ? bounds.minX : bounds.minY
      const max = axis === 'x' ? bounds.maxX : bounds.maxY
      const value = position[axis]
      if (value < min) return value - min
      if (value > max) return value - max
      return 0
    }

    function step(time) {
      const dt = Math.min(time - lastFrameTime, 32) || 16
      lastFrameTime = time
      const decay = Math.pow(FRICTION, dt / 16)

      let moving = false
      for (const axis of ['x', 'y']) {
        const out = overflow(axis)
        if (out !== 0) {
          // fora do limite: mola puxando de volta
          velocity[axis] += (-SPRING_STIFFNESS * out - SPRING_DAMPING * velocity[axis]) * dt
        } else {
          velocity[axis] *= decay
        }
        position[axis] += velocity[axis] * dt

        if (Math.abs(velocity[axis]) > MIN_VELOCITY || Math.abs(overflow(axis)) > 0.5) {
          moving = true
        } else {
          velocity[axis] = 0
          position[axis] =
            axis === 'x'
              ? clamp(position.x, bounds.minX, bounds.maxX)
              : clamp(position.y, bounds.minY, bounds.maxY)
        }
      }

      render()
      frame = moving ? requestAnimationFrame(step) : null
    }

    function startMomentum() {
      if (frame) cancelAnimationFrame(frame)
      if (reducedMotion) {
        velocity.x = 0
        velocity.y = 0
      }
      lastFrameTime = performance.now()
      frame = requestAnimationFrame(step)
    }

    function onPointerDown(event) {
      if (!enabledRef.current || pointer || event.button !== 0) return
      if (frame) cancelAnimationFrame(frame)
      frame = null
      velocity.x = 0
      velocity.y = 0
      wasDraggedRef.current = false
      pointer = {
        id: event.pointerId,
        startX: event.clientX,
        startY: event.clientY,
        lastX: event.clientX,
        lastY: event.clientY,
        lastTime: event.timeStamp,
        dragging: false,
      }
    }

    function onPointerMove(event) {
      if (!pointer || event.pointerId !== pointer.id) return

      if (!pointer.dragging) {
        const distance = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY)
        if (distance < DRAG_THRESHOLD) return
        // só captura o ponteiro quando vira arrasto, para toques simples chegarem aos botões
        pointer.dragging = true
        wasDraggedRef.current = true
        viewport.setPointerCapture(event.pointerId)
        viewport.dataset.dragging = 'true'
      }

      const dx = event.clientX - pointer.lastX
      const dy = event.clientY - pointer.lastY
      const dt = Math.max(event.timeStamp - pointer.lastTime, 1)

      position.x += overflow('x') !== 0 ? dx * OVERSCROLL_RESISTANCE : dx
      position.y += overflow('y') !== 0 ? dy * OVERSCROLL_RESISTANCE : dy

      // média móvel da velocidade, para a inércia não depender de um único evento
      velocity.x = velocity.x * 0.6 + (dx / dt) * 0.4
      velocity.y = velocity.y * 0.6 + (dy / dt) * 0.4

      pointer.lastX = event.clientX
      pointer.lastY = event.clientY
      pointer.lastTime = event.timeStamp
      render()
    }

    function onPointerEnd(event) {
      if (!pointer || event.pointerId !== pointer.id) return
      const { dragging, lastTime } = pointer
      pointer = null
      delete viewport.dataset.dragging
      if (!dragging) return
      // se o dedo ficou parado antes de soltar, não há inércia
      if (event.timeStamp - lastTime > 80) {
        velocity.x = 0
        velocity.y = 0
      }
      startMomentum()
    }

    // Itens focados pelo teclado podem fazer o navegador rolar o container: anula e usa o pan.
    function onScroll() {
      position.x -= viewport.scrollLeft
      position.y -= viewport.scrollTop
      viewport.scrollLeft = 0
      viewport.scrollTop = 0
      startMomentum()
    }

    controlsRef.current = {
      freeze() {
        if (frame) cancelAnimationFrame(frame)
        frame = null
        pointer = null
        delete viewport.dataset.dragging
        velocity.x = 0
        velocity.y = 0
        position.x = clamp(position.x, bounds.minX, bounds.maxX)
        position.y = clamp(position.y, bounds.minY, bounds.maxY)
        render()
        return { x: position.x, y: position.y }
      },
    }

    computeBounds()
    // começa com o mural centralizado na horizontal, colado no topo
    position.x = (bounds.minX + bounds.maxX) / 2
    position.y = bounds.maxY
    render()

    const resizeObserver = new ResizeObserver(() => {
      computeBounds()
      startMomentum()
    })
    resizeObserver.observe(viewport)

    viewport.addEventListener('pointerdown', onPointerDown)
    viewport.addEventListener('pointermove', onPointerMove)
    viewport.addEventListener('pointerup', onPointerEnd)
    viewport.addEventListener('pointercancel', onPointerEnd)
    viewport.addEventListener('scroll', onScroll)

    return () => {
      if (frame) cancelAnimationFrame(frame)
      resizeObserver.disconnect()
      viewport.removeEventListener('pointerdown', onPointerDown)
      viewport.removeEventListener('pointermove', onPointerMove)
      viewport.removeEventListener('pointerup', onPointerEnd)
      viewport.removeEventListener('pointercancel', onPointerEnd)
      viewport.removeEventListener('scroll', onScroll)
    }
  }, [contentSize.width, contentSize.height])

  const freeze = () => controlsRef.current?.freeze() ?? { x: 0, y: 0 }

  return { viewportRef, contentRef, wasDraggedRef, freeze }
}
