import styles from './ProgressBar.module.css'

/**
 * Barra de progresso fina.
 * @param {number} value Progresso entre 0 e 1.
 */
export default function ProgressBar({ value, label = 'Progresso', className = '' }) {
  const clamped = Math.min(Math.max(value, 0), 1)
  const percent = Math.round(clamped * 100)

  return (
    <div
      className={[styles.track, className].filter(Boolean).join(' ')}
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
    >
      <div className={styles.fill} style={{ width: `${percent}%` }} />
    </div>
  )
}
