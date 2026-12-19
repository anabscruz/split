import Button from '@/components/ui/Button'
import styles from './BottomNav.module.css'

/**
 * Rodapé fixo com o botão verde de avançar, na largura toda da tela.
 * Voltar fica na seta do header. Sem nextLabel, não mostra nada.
 * @param {boolean} [hidden] Esconde com animação (e tira do foco do teclado).
 * @param {number} [rightInset] Distância do botão até a borda direita, em px.
 * @param {number} [leftInset] Distância do botão até a borda esquerda, em px.
 * @param {number} [bottomInset] Distância do botão até a base da tela, em px.
 */
export default function BottomNav({
  nextLabel,
  onNext,
  hidden = false,
  rightInset = 24,
  leftInset = 24,
  bottomInset = 24,
}) {
  if (!nextLabel) return null

  return (
    <nav
      className={styles.nav}
      data-hidden={hidden ? 'true' : 'false'}
      inert={hidden}
      style={{
        '--right-inset': `${rightInset}px`,
        '--left-inset': `${leftInset}px`,
        '--bottom-inset': `${bottomInset}px`,
      }}
    >
      <Button fullWidth onClick={onNext} className={styles.next}>
        {nextLabel}
      </Button>
    </nav>
  )
}
