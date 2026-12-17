import chevronRight from '@/assets/icons/chevron-right.svg'
import MenuButton from '@/components/ui/MenuButton'
import RollingNumber from '@/components/ui/RollingNumber'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './BillHeader.module.css'

/**
 * Header das telas da conta: menu, nome do evento, sua parte e, na borda de
 * baixo, o progresso da divisão.
 * @param {number} [amount] Sua parte. Sem ele, o header mostra só o nome e o progresso.
 * @param {string} [detail] Texto discreto à direita, no lugar da sua parte (ex.: "4 pessoas").
 * @param {() => void} [onAmountClick] Se informado, o valor vira um botão (com a seta).
 */
export default function BillHeader({ title, amount, detail, progress, onAmountClick }) {
  const percent = Math.round(Math.min(Math.max(progress, 0), 1) * 100)
  const amountText = (
    <span className={styles.amount} aria-live="polite">
      <RollingNumber value={formatCurrency(amount)} />
    </span>
  )

  return (
    <header className={styles.header}>
      <div className={styles.lead}>
        <MenuButton />
        <h1 className={styles.title}>{title}</h1>
      </div>
      {detail && <p className={styles.detail}>{detail}</p>}
      {amount === undefined ? null : onAmountClick ? (
        <button
          type="button"
          className={styles.amountButton}
          onClick={onAmountClick}
          aria-label={`Minha parte: ${formatCurrency(amount)}. Ver resumo e pagar`}
        >
          {amountText}
          <img src={chevronRight} alt="" width="24" height="24" />
        </button>
      ) : (
        <p className={styles.amountButton} aria-label={`Minha parte: ${formatCurrency(amount)}`}>
          {amountText}
        </p>
      )}
      <div
        className={styles.progress}
        role="progressbar"
        aria-label="Progresso da divisão"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className={styles.progressFill} style={{ width: `${percent}%` }} />
      </div>
    </header>
  )
}
