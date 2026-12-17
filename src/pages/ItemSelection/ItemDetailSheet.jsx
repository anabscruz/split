import { useEffect, useRef, useState } from 'react'
import addPersonIcon from '@/assets/icons/add-person.svg'
import arrowLeft from '@/assets/icons/arrow-left.svg'
import checkIcon from '@/assets/icons/check.svg'
import closeIcon from '@/assets/icons/close-small.svg'
import minusIcon from '@/assets/icons/minus.svg'
import Button from '@/components/ui/Button'
import { useFlipReorder } from '@/hooks/useFlipReorder'
import { formatItemPrice } from '@/utils/formatCurrency'
import styles from './ItemDetailSheet.module.css'

/**
 * Card na base da tela com os detalhes do item em foco.
 *
 * Item com uma unidade: o botão "+" abre a lista das outras pessoas do evento (o card cresce
 * para cima); tocar numa pessoa inclui (ou tira) ela da divisão do item.
 *
 * Item com mais de uma unidade na nota: o card pergunta como adicionar.
 * - "Selecionar quantidade": escolhe quantas unidades você consumiu;
 * - "Dividir com pessoas": divide o valor de todas as unidades com outras pessoas;
 * - "Adicionar valor integral": todas as unidades ficam na sua conta.
 *
 * @param {(choice: {mode: 'toggle' | 'quantity' | 'split' | 'full' | 'remove', quantity?: number}) => void} onConfirm
 * @param {{ phase: 'enter' | 'exit', step: 1 | -1 } | null} slide Troca de item por swipe: o card
 *   sai para o lado do gesto (exit) ou entra pelo lado oposto (enter). Sem ele, sobe da base.
 * @param {() => void} onSlideEnd Chamado quando a saída lateral termina.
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
  slide = null,
  onSlideEnd,
}) {
  const isExiting = slide?.phase === 'exit'
  const sheetRef = useRef(null)
  const hasUnits = item.quantity > 1
  // etapas do item com várias unidades: 'choose' → 'quantity' | 'split'
  const [step, setStep] = useState('choose')
  const [quantity, setQuantity] = useState(addedQuantity)

  // leva o foco do teclado para o card e permite fechar com Esc
  useEffect(() => {
    if (isExiting) return
    sheetRef.current?.focus()
    function onKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [onClose, isExiting])

  function backToChoice() {
    if (isPeopleOpen) onTogglePeople()
    setStep('choose')
  }

  const sharing = (
    <SharePeople
      currentUser={currentUser}
      people={people}
      sharedWithIds={sharedWithIds}
      onTogglePerson={onTogglePerson}
      isPeopleOpen={isPeopleOpen}
      onTogglePeople={onTogglePeople}
      centered={hasUnits}
    />
  )

  return (
    <section
      ref={sheetRef}
      className={styles.sheet}
      data-units={hasUnits}
      data-slide={slide ? `${slide.phase}-${slide.step > 0 ? 'next' : 'prev'}` : undefined}
      inert={isExiting}
      aria-hidden={isExiting || undefined}
      onAnimationEnd={(event) => {
        if (isExiting && event.target === event.currentTarget) onSlideEnd?.()
      }}
      role="dialog"
      aria-labelledby="item-detail-title"
      tabIndex={-1}
    >
      {hasUnits ? (
        <>
          <div className={styles.unitsTop}>
            <span className={styles.unitsBadge} aria-label={`${item.quantity} unidades na nota`}>
              {item.quantity}
            </span>
            <div className={styles.info}>
              <h2 id="item-detail-title" className={styles.unitsName}>
                {item.name}
              </h2>
              <p className={styles.price}>{formatItemPrice(item, item.price * item.quantity)}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <hr className={styles.divider} />

          {step === 'choose' && (
            <div className={styles.choices}>
              <Button variant="secondary" fullWidth onClick={() => setStep('quantity')}>
                Selecionar quantidade
              </Button>
              <Button variant="secondary" fullWidth onClick={() => setStep('split')}>
                Dividir com pessoas
              </Button>
              <Button variant="secondary" fullWidth onClick={() => onConfirm({ mode: 'full' })}>
                Adicionar valor integral
              </Button>
              {isAdded && (
                <button
                  type="button"
                  className={styles.removeLink}
                  onClick={() => onConfirm({ mode: 'remove' })}
                >
                  Remover da conta
                </button>
              )}
            </div>
          )}

          {step !== 'choose' && (
            <div className={styles.stepBody}>
              {step === 'quantity' ? (
                <div
                  className={styles.stepper}
                  role="group"
                  aria-label="Quantas unidades você consumiu"
                >
                  <button
                    type="button"
                    className={styles.minus}
                    onClick={() => setQuantity((value) => value - 1)}
                    disabled={quantity <= 1}
                    aria-label="Diminuir quantidade"
                  >
                    <img src={minusIcon} alt="" width="24" height="24" />
                  </button>
                  <output className={styles.quantity} aria-live="polite">
                    {quantity}
                  </output>
                  <button
                    type="button"
                    className={styles.plus}
                    onClick={() => setQuantity((value) => value + 1)}
                    disabled={quantity >= item.quantity}
                    aria-label="Aumentar quantidade"
                  >
                    <img src={addPersonIcon} alt="" />
                  </button>
                </div>
              ) : (
                sharing
              )}

              <div className={styles.stepNav}>
                <Button
                  variant="outline"
                  size="md"
                  icon={arrowLeft}
                  className={styles.back}
                  onClick={backToChoice}
                  aria-label="Voltar para as opções"
                />
                <Button
                  size="md"
                  className={styles.add}
                  onClick={() =>
                    onConfirm(
                      step === 'quantity' ? { mode: 'quantity', quantity } : { mode: 'split' },
                    )
                  }
                >
                  Adicionar à conta
                </Button>
              </div>
            </div>
          )}
        </>
      ) : (
        <>
          <div className={styles.top}>
            <div className={styles.info}>
              <h2 id="item-detail-title" className={styles.name}>
                {item.name}
              </h2>
              <p className={styles.price}>{formatItemPrice(item)}</p>
            </div>
            <CloseButton onClose={onClose} />
          </div>
          <hr className={styles.divider} />

          <div className={styles.bottom}>
            {sharing}
            <Button
              fullWidth
              className={styles.confirm}
              onClick={() => onConfirm({ mode: 'toggle' })}
            >
              {isAdded ? 'Remover da conta' : 'Adicionar à conta'}
            </Button>
          </div>
        </>
      )}
    </section>
  )
}

function CloseButton({ onClose }) {
  return (
    <button type="button" className={styles.close} onClick={onClose} aria-label="Fechar detalhes">
      <img src={closeIcon} alt="" />
    </button>
  )
}

/**
 * Você e as pessoas que dividem o item; o "+" abre a lista das pessoas do evento.
 * Na lista, as pessoas incluídas ficam sempre no início, na ordem em que foram escolhidas.
 */
function SharePeople({
  currentUser,
  people,
  sharedWithIds,
  onTogglePerson,
  isPeopleOpen,
  onTogglePeople,
  centered,
}) {
  const sharedWith = sharedWithIds
    .map((id) => people.find((person) => person.id === id))
    .filter(Boolean)
  const orderedPeople = [
    ...sharedWith,
    ...people.filter((person) => !sharedWithIds.includes(person.id)),
  ]
  const flip = useFlipReorder(orderedPeople.map((person) => person.id).join(','))

  return (
    <div className={styles.shareBlock}>
      <div className={styles.sharing} data-centered={centered}>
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
    </div>
  )
}
