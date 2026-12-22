import { useEffect, useLayoutEffect, useRef } from 'react'
import checkCircleIcon from '@/assets/icons/check-circle.svg'
import closeIcon from '@/assets/icons/close-small.svg'
import Button from '@/components/ui/Button'
import { useFlipReorder } from '@/hooks/useFlipReorder'
import { formatItemPrice } from '@/utils/formatCurrency'
import styles from './ItemDetailSheet.module.css'

/**
 * Card na base da tela com os detalhes do item em foco. Abre com a lista das pessoas do
 * evento; tocar numa pessoa inclui (ou tira) ela da divisão do item.
 * Item com mais de uma unidade na nota: entra inteiro (todas as unidades), dividido do
 * mesmo jeito; o preço do card é o das unidades somadas.
 *
 * @param {(choice: {mode: 'toggle'}) => void} onConfirm
 * @param {{ phase: 'enter' | 'exit', step: 1 | -1 } | null} slide Troca de item por swipe: o card
 *   sai para o lado do gesto (exit) ou entra pelo lado oposto (enter). Sem ele, sobe da base.
 * @param {() => void} onSlideEnd Chamado quando a saída lateral termina.
 * @param {(height: number) => void} [onHeightChange] Altura do card sempre que ela muda
 *   (ex.: a lista de pessoas abrindo), para a foto do item ficar acima dele.
 */
export default function ItemDetailSheet({
  item,
  isAdded,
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

  return (
    <section
      ref={sheetRef}
      className={styles.sheet}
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
      <div className={styles.top}>
        <div className={styles.info}>
          <h2 id="item-detail-title" className={styles.name}>
            {item.name}
            {/* a quantidade aparece no label sobre a foto; aqui fica só para leitores de tela */}
            {hasUnits && <span className={styles.srOnly}>, {item.quantity} unidades na nota</span>}
          </h2>
          <p className={styles.price}>{formatItemPrice(item, item.price * item.quantity)}</p>
        </div>
        <CloseButton onClose={onClose} />
      </div>

      <div className={styles.bottom}>
        <SharePeople
          currentUser={currentUser}
          people={people}
          sharedWithIds={sharedWithIds}
          onTogglePerson={onTogglePerson}
        />
        <Button fullWidth className={styles.confirm} onClick={() => onConfirm({ mode: 'toggle' })}>
          {isAdded ? 'Remover da conta' : 'Adicionar à conta'}
        </Button>
      </div>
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
