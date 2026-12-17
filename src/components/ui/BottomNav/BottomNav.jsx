import arrowLeft from '@/assets/icons/arrow-left.svg'
import arrowRight from '@/assets/icons/arrow-right.svg'
import Button from '@/components/ui/Button'
import styles from './BottomNav.module.css'

/**
 * Navegação fixa no rodapé: seta de voltar à esquerda e botão verde de avançar à direita.
 * Sem nextLabel, mostra só a seta de voltar.
 * @param {boolean} [hidden] Esconde com animação (e tira do foco do teclado).
 * @param {number} [rightInset] Distância do botão verde até a borda direita, em px.
 * @param {number} [leftInset] Distância da seta de voltar até a borda esquerda, em px.
 * @param {number} [bottomInset] Distância dos botões até a base da tela, em px.
 */
export default function BottomNav({
  backLabel = 'Voltar',
  onBack,
  nextLabel,
  onNext,
  hidden = false,
  rightInset = 24,
  leftInset = 24,
  bottomInset = 24,
}) {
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
      <Button
        variant="outline"
        size="md"
        icon={arrowLeft}
        onClick={onBack}
        aria-label={backLabel}
      />
      {nextLabel && (
        <Button size="md" icon={arrowRight} onClick={onNext} className={styles.next}>
          {nextLabel}
        </Button>
      )}
    </nav>
  )
}
