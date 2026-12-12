import { useInertialPan } from '@/hooks/useInertialPan'
import { formatCurrency } from '@/utils/formatCurrency'
import { getFloatTiming, getItemPosition, getWorldSize } from './itemLayout'
import styles from './ItemCanvas.module.css'

/**
 * Espaço arrastável em qualquer direção com os itens consumidos espalhados.
 * Tocar num item alterna a seleção; arrastar move o espaço.
 */
export default function ItemCanvas({ items, selectedIds, onToggle }) {
  const worldSize = getWorldSize(items.length)
  const { viewportRef, contentRef, wasDraggedRef } = useInertialPan(worldSize)

  function handleItemClick(id) {
    // o navegador pode disparar um clique ao final de um arrasto: ignora
    if (wasDraggedRef.current) return
    onToggle(id)
  }

  return (
    <div ref={viewportRef} className={styles.viewport}>
      <ul ref={contentRef} className={styles.world} style={worldSize}>
        {items.map((item, index) => {
          const isSelected = selectedIds.has(item.id)

          return (
            <li key={item.id} className={styles.slot} style={getItemPosition(index)}>
              <div className={styles.float} style={getFloatTiming(index)}>
                <button
                  type="button"
                  className={styles.item}
                  data-selected={isSelected}
                  aria-pressed={isSelected}
                  aria-label={`${item.name}, ${formatCurrency(item.price)}`}
                  onClick={() => handleItemClick(item.id)}
                >
                  <img src={item.image} alt="" className={styles.image} draggable={false} />
                </button>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
