import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import addPersonIcon from '@/assets/icons/add-person.svg'
import checkCircleIcon from '@/assets/icons/check-circle.svg'
import closeIcon from '@/assets/icons/close-small.svg'
import minusIcon from '@/assets/icons/minus.svg'
import Button from '@/components/ui/Button'
import { useFlipReorder } from '@/hooks/useFlipReorder'
import { formatItemPrice } from '@/utils/formatCurrency'
import styles from './ItemDetailSheet.module.css'

/**
 * Card na base da tela com os detalhes do item em foco.
 *
 * Item com uma unidade: o card já abre com a lista das pessoas do evento; tocar numa pessoa
 * inclui (ou tira) ela da divisão do item.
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
 * @param {(height: number) => void} [onHeightChange] Altura do card sempre que ela muda
 *   (ex.: a lista de pessoas abrindo), para a foto do item ficar acima dele.
 */
export default function ItemDetailSheet({
  item,
  isAdded,
  addedQuantity = 1,
  currentUser,
  people,
  sharedWithIds,
  onTogglePerson,
  onConfirm,
  onClose,
  slide = null,
  onSlideEnd,
  onHeightChange,
}) {
  const isExiting = slide?.phase === 'exit'
  const sheetRef = useRef(null)
  const hasUnits = item.quantity > 1
  // etapas do item com várias unidades: 'choose' → 'quantity' | 'split'
  const [step, setStep] = useState('choose')
  const [quantity, setQuantity] = useState(addedQuantity)

  // avisa a altura do card a cada mudança (inclusive durante a animação da lista)
  useLayoutEffect(() => {
    const sheet = sheetRef.current
    if (!sheet || !onHeightChange) return
    onHeightChange(sheet.offsetHeight)
    const observer = new ResizeObserver(() => onHeightChange(sheet.offsetHeight))
    observer.observe(sheet)
    return () => observer.disconnect()
  }, [onHeightChange])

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

  const sharing = (
    <SharePeople
      currentUser={currentUser}
      people={people}
      sharedWithIds={sharedWithIds}
      onTogglePerson={onTogglePerson}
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
          {/* a quantidade aparece no label sobre a foto; aqui fica só para leitores de tela */}
          <div className={styles.top}>
            <div className={styles.info}>
              <h2 id="item-detail-title" className={styles.name}>
                {item.name}
                <span className={styles.srOnly}>, {item.quantity} unidades na nota</span>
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
                  fullWidth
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
 * Lista de quem divide o item: uma linha por pessoa, com o marcador à direita.
 * "Você" vem sempre primeiro e marcado; as pessoas incluídas vêm logo depois, na ordem
 * em que foram escolhidas.
 */
function SharePeople({ currentUser, people, sharedWithIds, onTogglePerson }) {
  const sharedWith = sharedWithIds
    .map((id) => people.find((person) => person.id === id))
    .filter(Boolean)
  const orderedPeople = [
    ...sharedWith,
    ...people.filter((person) => !sharedWithIds.includes(person.id)),
  ]
  const flip = useFlipReorder(orderedPeople.map((person) => person.id).join(','))

  return (
    <ul className={styles.people} aria-label="Dividir com">
      <li className={styles.person} style={{ '--i': 0 }}>
        <div className={styles.personRow}>
          <img src={currentUser.avatar} alt="" className={styles.personAvatar} />
          <span className={styles.personName}>Você</span>
          <Marker checked />
        </div>
      </li>
      {orderedPeople.map((person, index) => {
        const isShared = sharedWithIds.includes(person.id)
        return (
          <li key={person.id} className={styles.person} style={{ '--i': index + 1 }}>
            <button
              type="button"
              ref={flip.register(person.id)}
              className={styles.personRow}
              aria-pressed={isShared}
              aria-label={person.name}
              onClick={() => {
                flip.capture()
                onTogglePerson(person.id)
              }}
            >
              <img src={person.avatar} alt="" className={styles.personAvatar} />
              <span className={styles.personName}>{person.name.split(' ')[0]}</span>
              <Marker checked={isShared} />
            </button>
          </li>
        )
      })}
    </ul>
  )
}

/** Marcador redondo: verde com check quando a pessoa está na divisão, só o contorno quando não. */
function Marker({ checked }) {
  return (
    <span className={styles.marker} data-checked={checked} aria-hidden="true">
      {checked && <img src={checkCircleIcon} alt="" width="24" height="24" />}
    </span>
  )
}
