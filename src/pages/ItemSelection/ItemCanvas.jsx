import { useState } from 'react'
import { useInertialPan } from '@/hooks/useInertialPan'
import { formatCurrency } from '@/utils/formatCurrency'
import { getFocusTransforms } from './focusLayout'
import { getFloatTiming, getItemPosition, getWorldSize } from './itemLayout'
import styles from './ItemCanvas.module.css'

/**
 * Espaço arrastável em qualquer direção com os itens consumidos espalhados.
 * Tocar num item coloca ele em foco: ele vai para o centro e os demais se afastam.
 */
export default function ItemCanvas({ items, selectedIds, focusedId, onFocus, isSheetExpanded }) {
  const worldSize = getWorldSize(items.length)
  const isFocusing = focusedId !== null
  const { viewportRef, contentRef, wasDraggedRef, freeze } = useInertialPan(worldSize, {
    enabled: !isFocusing,
  })
  // foto do momento do clique, usada para calcular para onde cada item vai
  const [snapshot, setSnapshot] = useState(null)

  const positions = Object.fromEntries(
    items.map((item, index) => [item.id, getItemPosition(index)]),
  )
  const transforms =
    isFocusing && snapshot
      ? getFocusTransforms(focusedId, snapshot, positions, isSheetExpanded)
      : null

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
    onFocus(id)
  }

  return (
    <div ref={viewportRef} className={styles.viewport} data-focusing={isFocusing}>
      <ul ref={contentRef} className={styles.world} style={worldSize}>
        {items.map((item, index) => {
          const isSelected = selectedIds.has(item.id)
          const isFocused = item.id === focusedId
          const isHidden = isFocusing && !isFocused
          const transform = transforms?.[item.id]

          return (
            <li
              key={item.id}
              className={styles.slot}
              data-focused={isFocused}
              data-hidden={isHidden}
              inert={isHidden}
              style={{
                ...positions[item.id],
                transform: transform
                  ? `translate(${transform.x}px, ${transform.y}px) translate(-50%, -50%) scale(${transform.scale})`
                  : undefined,
              }}
            >
              <div className={styles.float} style={getFloatTiming(index)}>
                <button
                  type="button"
                  className={styles.item}
                  data-selected={isSelected && !isFocused}
                  aria-label={`${item.name}, ${item.quantity > 1 ? `${item.quantity} unidades, ${formatCurrency(item.price)} cada` : formatCurrency(item.price)}${isSelected ? ', na sua conta' : ''}`}
                  onClick={(event) => handleItemClick(event, item.id)}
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
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
