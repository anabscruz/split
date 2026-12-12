import arrowLeft from '@/assets/icons/arrow-left.svg'
import arrowRight from '@/assets/icons/arrow-right.svg'
import styles from './BottomNav.module.css'

/**
 * Navegação fixa no rodapé: seta de voltar à esquerda e botão verde de avançar à direita.
 * @param {boolean} [hidden] Esconde com animação (e tira do foco do teclado).
 * @param {number} [rightInset] Distância do botão verde até a borda direita, em px.
 */
export default function BottomNav({
  backLabel = 'Voltar',
  onBack,
  nextLabel,
  onNext,
  hidden = false,
  rightInset = 29,
}) {
  return (
    <nav
      className={styles.nav}
      data-hidden={hidden ? 'true' : 'false'}
      inert={hidden}
      style={{ '--right-inset': `${rightInset}px` }}
    >
      <button type="button" className={styles.backButton} onClick={onBack} aria-label={backLabel}>
        <img src={arrowLeft} alt="" width="17" height="13" />
      </button>
      <button type="button" className={styles.nextButton} onClick={onNext}>
        {nextLabel}
        <img src={arrowRight} alt="" width="17" height="13" />
      </button>
    </nav>
  )
}
