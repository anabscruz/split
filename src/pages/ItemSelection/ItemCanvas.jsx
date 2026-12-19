import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useInertialPan } from '@/hooks/useInertialPan'
import { formatItemPrice } from '@/utils/formatCurrency'
import { getCenterTransform, getFocusTransforms } from './focusLayout'
import { getFloatTiming, getItemPosition, getWorldSize } from './itemLayout'
import styles from './ItemCanvas.module.css'

const SWIPE_SLOP = 8 // px antes de decidir se o gesto é lateral ou vertical
const SWIPE_DISTANCE = 70 // px arrastados para trocar de item
const SWIPE_VELOCITY = 0.5 // px/ms: um arremesso rápido também troca

/**
 * Espaço arrastável em qualquer direção com os itens consumidos espalhados.
 * Tocar num item coloca ele em foco: ele vai para o centro e os demais se afastam.
 * Com um item em foco, arrastar para o lado (ou usar as setas do teclado) passa para o
 * item vizinho: o atual sai por um lado e o próximo entra pelo outro.
 * Cada item pode ter uma tag (quem está editando ou de quem ele é); itens de outras
 * pessoas ficam esmaecidos, não abrem e são pulados na navegação.
 */
export default function ItemCanvas({ items, tags, focusedId, onFocus, onNavigate, sheetHeight }) {
  const worldSize = getWorldSize(items.length)
  const isFocusing = focusedId !== null
  const { viewportRef, contentRef, wasDraggedRef, freeze } = useInertialPan(worldSize, {
    enabled: !isFocusing,
  })
  // foto do momento do clique, usada para calcular para onde cada item vai
  const [snapshot, setSnapshot] = useState(null)
  // swipe em andamento: quanto o item em foco foi arrastado (px)
  const [dragX, setDragX] = useState(0)
  const [isDragging, setIsDragging] = useState(false)
  const swipeRef = useRef(null) // { id, startX, startY, lastX, lastTime, velocity, horizontal }
  // item que acabou de sair pelo lado ({ id, offsetX, size }) e o que está entrando
  const [exiting, setExiting] = useState(null)
  const enteringRef = useRef(null) // { id, offsetX }

  const positions = Object.fromEntries(
    items.map((item, index) => [item.id, getItemPosition(index)]),
  )
  const transforms =
    isFocusing && snapshot ? getFocusTransforms(focusedId, snapshot, positions, sheetHeight) : null
  if (transforms) {
    transforms[focusedId].x += dragX
    if (exiting && exiting.id !== focusedId) {
      transforms[exiting.id] = getCenterTransform(
        positions[exiting.id],
        snapshot,
        exiting.size,
        sheetHeight,
        exiting.offsetX,
      )
    }
  }

  // o item que entra começa fora da tela, do lado oposto ao que o anterior saiu, e desliza ao centro
  useLayoutEffect(() => {
    const entering = enteringRef.current
    if (!entering || entering.id !== focusedId) return
    enteringRef.current = null
    const slot = viewportRef.current?.querySelector(`[data-id="${focusedId}"]`)
    if (!slot) return
    const finalTransform = slot.style.transform
    slot.style.transition = 'none'
    slot.style.transform = finalTransform.replace(
      /^translate\((-?[\d.]+)px/,
      (_, x) => `translate(${Number(x) + entering.offsetX}px`,
    )
    void slot.offsetWidth // aplica a posição inicial antes de animar
    slot.style.transition = ''
    slot.style.transform = finalTransform
  }, [focusedId, viewportRef])

  function measure(id) {
    const button = viewportRef.current?.querySelector(`[data-id="${id}"] button`)
    return { width: button.offsetWidth, height: button.offsetHeight }
  }

  /** Passa para o item seguinte (step 1) ou anterior (step -1), em ciclo. */
  function goToNeighbor(step) {
    // só os itens que você pode abrir (os de outras pessoas ficam de fora)
    const available = items.filter((item) => !tags[item.id]?.disabled || item.id === focusedId)
    const index = available.findIndex((item) => item.id === focusedId)
    const nextId = available[(index + step + available.length) % available.length].id
    if (nextId === focusedId) return
    const distance = snapshot.viewportWidth * 1.1
    const size = measure(nextId)
    setExiting({ id: focusedId, offsetX: -step * distance, size: measure(focusedId) })
    enteringRef.current = { id: nextId, offsetX: step * distance }
    setSnapshot((current) => ({ ...current, itemWidth: size.width, itemHeight: size.height }))
    setDragX(0)
    onNavigate(nextId, step)
  }

  useEffect(() => {
    if (!isFocusing) return
    function onKeyDown(event) {
      if (event.key === 'ArrowRight') goToNeighbor(1)
      else if (event.key === 'ArrowLeft') goToNeighbor(-1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  })

  function handleSwipeStart(event) {
    if (!isFocusing || !snapshot || event.button !== 0) return
    swipeRef.current = {
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      lastX: event.clientX,
      lastTime: event.timeStamp,
      velocity: 0,
      horizontal: null,
    }
  }

  function handleSwipeMove(event) {
    const swipe = swipeRef.current
    if (!swipe || swipe.id !== event.pointerId) return
    const dx = event.clientX - swipe.startX
    const dy = event.clientY - swipe.startY
    // decide a direção do gesto nos primeiros pixels: só o arrasto lateral troca de item
    if (swipe.horizontal === null) {
      if (Math.hypot(dx, dy) < SWIPE_SLOP) return
      swipe.horizontal = Math.abs(dx) > Math.abs(dy)
      if (swipe.horizontal) {
        // segue o dedo mesmo se ele sair da área (a captura falha se o ponteiro já foi solto)
        try {
          event.currentTarget.setPointerCapture(event.pointerId)
        } catch {
          // sem captura: o gesto continua normalmente dentro da área
        }
        setIsDragging(true)
      }
    }
    if (!swipe.horizontal) return
    const dt = event.timeStamp - swipe.lastTime || 16
    swipe.velocity = (event.clientX - swipe.lastX) / dt
    swipe.lastX = event.clientX
    swipe.lastTime = event.timeStamp
    setDragX(dx)
  }

  function handleSwipeEnd(event) {
    const swipe = swipeRef.current
    if (!swipe || swipe.id !== event.pointerId) return
    swipeRef.current = null
    if (!swipe.horizontal) return
    setIsDragging(false)
    const dx = event.clientX - swipe.startX
    const isFling = Math.abs(swipe.velocity) > SWIPE_VELOCITY
    if (Math.abs(dx) > SWIPE_DISTANCE || isFling) goToNeighbor(dx < 0 ? 1 : -1)
    else setDragX(0) // volta para o centro
  }

  function handleItemClick(event, id) {
    // o navegador pode disparar um clique ao final de um arrasto: ignora
    if (wasDraggedRef.current || isFocusing) return
    const pan = freeze()
    const button = event.currentTarget
    setSnapshot({
      panX: pan.x,
      panY: pan.y,
      viewportWidth: viewportRef.current.clientWidth,
      viewportHeight: viewportRef.current.clientHeight,
      itemWidth: button.offsetWidth,
      itemHeight: button.offsetHeight,
    })
    setExiting(null) // um novo foco começa sem item saindo pelo lado
    onFocus(id)
  }

  return (
    <div
      ref={viewportRef}
      className={styles.viewport}
      data-focusing={isFocusing}
      onPointerDown={handleSwipeStart}
      onPointerMove={handleSwipeMove}
      onPointerUp={handleSwipeEnd}
      onPointerCancel={handleSwipeEnd}
    >
      <ul ref={contentRef} className={styles.world} style={worldSize}>
        {items.map((item, index) => {
          const tag = tags[item.id]
          const isSelected = tag && !tag.disabled
          const isDisabled = !!tag?.disabled
          const isFocused = item.id === focusedId
          const isHidden = isFocusing && !isFocused
          const isDragged = isFocused && isDragging
          const transform = transforms?.[item.id]

          return (
            <li
              key={item.id}
              data-id={item.id}
              className={styles.slot}
              data-dragging={isDragged}
              data-focused={isFocused}
              data-hidden={isHidden}
              inert={isHidden}
              style={{
                ...positions[item.id],
                transform: transform
                  ? `translate(${transform.x}px, ${transform.y}px) translate(-50%, -50%) scale(${transform.scale})`
                  : undefined,
                // o label de quantidade desfaz a escala do item em foco: fica sempre do mesmo tamanho
                '--focus-scale': transform?.scale ?? 1,
              }}
            >
              <div className={styles.float} style={getFloatTiming(index)}>
                <button
                  type="button"
                  className={styles.item}
                  data-selected={isSelected && !isFocused}
                  data-disabled={isDisabled}
                  aria-disabled={isDisabled || undefined}
                  aria-label={`${item.name}, ${item.quantity > 1 ? `${item.quantity} unidades, ${formatItemPrice(item)} cada` : formatItemPrice(item)}${tag ? `, ${tag.description}` : ''}`}
                  onClick={(event) => !isDisabled && handleItemClick(event, item.id)}
                >
                  {item.image ? (
                    // imagens exportadas em 2x: o srcSet faz serem exibidas no tamanho do Figma
                    <img
                      src={item.image}
                      srcSet={`${item.image} 2x`}
                      alt=""
                      className={styles.image}
                      draggable={false}
                    />
                  ) : (
                    // item ainda sem imagem: um círculo com o nome
                    <span className={styles.placeholder} aria-hidden="true">
                      {item.name}
                    </span>
                  )}
                </button>
                {/* item aberto com mais de uma unidade na nota: a quantidade sobre a foto */}
                {isFocused && item.quantity > 1 && (
                  <span className={`${styles.tag} ${styles.quantityTag}`} aria-hidden="true">
                    {item.quantity} unidades
                  </span>
                )}
                {tag && (
                  <span className={styles.tag} data-hidden={isFocused} aria-hidden="true">
                    <img src={tag.avatar} alt="" className={styles.tagAvatar} />
                    {tag.label}
                  </span>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
