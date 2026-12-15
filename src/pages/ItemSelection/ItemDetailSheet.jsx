import { useEffect, useRef, useState } from 'react'
import addPersonIcon from '@/assets/icons/add-person.svg'
import checkIcon from '@/assets/icons/check.svg'
import closeIcon from '@/assets/icons/close-small.svg'
import Button from '@/components/ui/Button'
import { useFlipReorder } from '@/hooks/useFlipReorder'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './ItemDetailSheet.module.css'

/**
 * Card na base da tela com os detalhes do item em foco.
 * O botão "+" abre a lista das outras pessoas do evento; o card cresce para cima.
 * Tocar numa pessoa da lista inclui (ou tira) ela da divisão do item. Na lista, as pessoas
 * incluídas ficam sempre no início, na ordem em que foram escolhidas.
 * Se a nota tem mais de uma unidade do item, dá para escolher quantas você consumiu.
 */
export default function ItemDetailSheet({
  item,
  isAdded,
  addedQuantity = 1,
  currentUser,
  people,
  sharedWithIds,
  onTogglePerson,
  isPeopleOpen,
  onTogglePeople,
  onConfirm,
  onClose,
}) {
  const sheetRef = useRef(null)
  const [quantity, setQuantity] = useState(addedQuantity)
  const hasUnits = item.quantity > 1
  const confirmLabel = !isAdded
    ? 'Adicionar à conta'
    : quantity !== addedQuantity
      ? 'Atualizar conta'
      : 'Remover da conta'
  const sharedWith = sharedWithIds
    .map((id) => people.find((person) => person.id === id))
    .filter(Boolean)
  const orderedPeople = [
    ...sharedWith,
    ...people.filter((person) => !sharedWithIds.includes(person.id)),
  ]
  const flip = useFlipReorder(orderedPeople.map((person) => person.id).join(','))

  // leva o foco do teclado para o card e permite fechar com Esc
  useEffect(() => {
    sheetRef.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose])

  return (
    <section
      ref={sheetRef}
      className={styles.sheet}
      role="dialog"
      aria-labelledby="item-detail-title"
      tabIndex={-1}
    >
      <div className={styles.top}>
        <div className={styles.info}>
          <h2 id="item-detail-title" className={styles.name}>
            {item.name}
          </h2>
          <p className={styles.price}>
            {hasUnits
              ? `${formatCurrency(item.price)} cada · ${item.quantity} na nota`
              : formatCurrency(item.price)}
          </p>
        </div>
        <button
          type="button"
          className={styles.close}
          onClick={onClose}
          aria-label="Fechar detalhes"
        >
          <img src={closeIcon} alt="" />
        </button>
      </div>

      <div className={styles.bottom}>
        <div className={styles.sharing}>
          {/* Você e as pessoas que dividem o item, sobrepostas */}
          <ul className={styles.sharedWith} aria-label="Dividindo este item">
            {[currentUser, ...sharedWith].map((person, index, list) => (
              // a foto mais à esquerda fica por cima
              <li
                key={person.id}
                className={styles.sharedPerson}
                style={{ zIndex: list.length - index }}
              >
                <img src={person.avatar} alt={person.name} className={styles.avatar} />
              </li>
            ))}
          </ul>
          <button
            type="button"
            className={styles.addPerson}
            onClick={onTogglePeople}
            aria-label={isPeopleOpen ? 'Fechar lista de pessoas' : 'Adicionar pessoas'}
            aria-expanded={isPeopleOpen}
            aria-controls="event-people"
          >
            <img src={addPersonIcon} alt="" />
          </button>

          {hasUnits && (
            <div
              className={styles.stepper}
              role="group"
              aria-label="Quantas unidades você consumiu"
            >
              <button
                type="button"
                className={styles.stepButton}
                onClick={() => setQuantity((value) => value - 1)}
                disabled={quantity <= 1}
                aria-label="Diminuir quantidade"
              >
                −
              </button>
              <output className={styles.quantity} aria-live="polite">
                {quantity}
              </output>
              <button
                type="button"
                className={styles.stepButton}
                onClick={() => setQuantity((value) => value + 1)}
                disabled={quantity >= item.quantity}
                aria-label="Aumentar quantidade"
              >
                +
              </button>
            </div>
          )}
        </div>

        {/* A lista abre com a altura crescendo aos poucos (grid 0fr → 1fr). */}
        <div className={styles.peopleReveal} data-open={isPeopleOpen} inert={!isPeopleOpen}>
          <div className={styles.peopleClip}>
            <ul id="event-people" className={styles.people} aria-label="Pessoas no evento">
              {orderedPeople.map((person, index) => {
                const isShared = sharedWithIds.includes(person.id)
                return (
                  <li key={person.id} className={styles.person} style={{ '--i': index }}>
                    <button
                      type="button"
                      ref={flip.register(person.id)}
                      className={styles.personButton}
                      aria-pressed={isShared}
                      onClick={() => {
                        flip.capture()
                        onTogglePerson(person.id)
                      }}
                    >
                      <span className={styles.personPhoto}>
                        <img src={person.avatar} alt="" className={styles.avatar} />
                        {isShared && (
                          <span className={styles.check}>
                            <img src={checkIcon} alt="" />
                          </span>
                        )}
                      </span>
                      <span className={styles.personName}>{person.name}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        </div>

        <Button fullWidth className={styles.confirm} onClick={() => onConfirm(quantity)}>
          {confirmLabel}
        </Button>
      </div>
    </section>
  )
}
