import { useLayoutEffect, useRef } from 'react'
import { CHARACTERS, getCharacter } from '@/state/character'
import { recentGroups } from '@/mocks/groups'
import Character from '@/components/ui/Character'
import { playMenuMorph } from './menuMorph'
import styles from './RecentGroups.module.css'

const CHARACTER_SIZE = 254 // lado maior do personagem no card, em px

const STATUS_LABEL = {
  invite: 'convite novo',
  open: 'conta aberta',
  closed: 'conta finalizada',
}

/**
 * Personagem de cada grupo: o da conta atual é o sorteado para esta jornada; o grupo que
 * normalmente teria esse personagem fica com o que sobrou. Assim, cada personagem aparece
 * uma vez só, cada um associado a um evento.
 */
function groupsWithCharacters() {
  const current = getCharacter()
  const [first, ...others] = recentGroups
  const swapped = first.character
  return [
    { ...first, character: current },
    ...others.map((group) => ({
      ...group,
      character: CHARACTERS.find(
        (character) =>
          character.id === (group.character === current.id ? swapped : group.character),
      ),
    })),
  ]
}

/**
 * Carrossel de grupos recentes do menu: um personagem por grupo, com o nome e o estado da
 * conta embaixo. Convite novo tem a bolinha verde; conta aberta, a laranja; conta
 * finalizada, nenhuma. O primeiro é a conta desta jornada e leva de volta para ela.
 * @param {() => void} onOpenCurrent Abre a conta desta jornada.
 * @param {DOMRect | null} [iconRect] Posição do ícone do menu: na abertura, as formas dele
 *   viram os personagens (ver menuMorph.js). Sem ele, os grupos só sobem.
 */
export default function RecentGroups({ onOpenCurrent, iconRect = null }) {
  const listRef = useRef(null)
  const groups = groupsWithCharacters()
  const morph = Boolean(iconRect) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches

  useLayoutEffect(() => {
    if (!morph || !listRef.current) return
    return playMenuMorph(listRef.current, iconRect)
  }, [morph, iconRect])

  return (
    <ul
      ref={listRef}
      className={styles.carousel}
      data-morph={morph || undefined}
      aria-label="Grupos recentes"
    >
      {groups.map((group, index) => {
        const { character } = group
        const scale = CHARACTER_SIZE / Math.max(character.width, character.height)
        const status = STATUS_LABEL[group.status]
        const label = `${group.title}, ${group.people} pessoas, ${status}`
        const content = (
          <>
            <span className={styles.stage}>
              <Character
                character={character}
                data-character={character.id}
                style={{ width: character.width * scale, height: character.height * scale }}
              />
            </span>
            <span className={styles.title} data-morph-text>
              {group.title}
            </span>
            <span className={styles.sub} data-morph-text>
              {group.status !== 'closed' && (
                <span className={styles.dot} data-status={group.status} aria-hidden="true" />
              )}
              {group.people} pessoas · {status}
            </span>
          </>
        )

        return (
          <li key={group.id} className={styles.slide} style={{ '--index': index }}>
            {index === 0 ? (
              <button
                type="button"
                className={styles.card}
                onClick={onOpenCurrent}
                aria-label={label}
              >
                {content}
              </button>
            ) : (
              <div className={styles.card} role="group" aria-label={label}>
                {content}
              </div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
