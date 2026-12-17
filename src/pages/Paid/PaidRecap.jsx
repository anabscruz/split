import { CURRENT_USER_ID } from '@/mocks/users'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './PaidRecap.module.css'

const RING_SIZE = 220 // px
const RING_RADIUS = 101 // raio da linha do anel, em px
const RING_STROKE = 18
const RING_DURATION = 1.2 // s para o anel se desenhar inteiro
const RING_DELAY = 0.3 // s até o anel começar

const firstName = (person) => person.name.split(' ')[0]

/**
 * Fechamento da conta, depois que as formas caem: um anel com quanto cada pessoa pagou
 * (cada trecho na cor da forma dela) e a lista com os valores.
 * O anel se desenha de cima, no sentido horário; cada foto aparece quando o trecho dela passa.
 */
export default function PaidRecap({ payments, total }) {
  // você primeiro; as demais na ordem em que pagaram
  const ordered = [
    ...payments.filter((payment) => payment.userId === CURRENT_USER_ID),
    ...payments.filter((payment) => payment.userId !== CURRENT_USER_ID),
  ]
  const sum = ordered.reduce((acc, payment) => acc + payment.amount, 0) || 1

  // início e tamanho de cada trecho, em % do anel
  let start = 0
  const segments = ordered.map((payment) => {
    const length = (payment.amount / sum) * 100
    const segment = { payment, start, length }
    start += length
    return segment
  })

  return (
    <section className={styles.recap} aria-label="Conta paga">
      <div className={styles.ring} style={{ width: RING_SIZE, height: RING_SIZE }}>
        <svg
          className={styles.ringSvg}
          viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
          width={RING_SIZE}
          height={RING_SIZE}
          aria-hidden="true"
        >
          {segments.map(({ payment, start, length }) => (
            <circle
              key={payment.userId}
              className={styles.segment}
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              pathLength="100"
              fill="none"
              stroke={payment.color}
              strokeWidth={RING_STROKE}
              strokeDasharray={`${length} ${100 - length}`}
              strokeDashoffset={-start}
              style={{
                animationDuration: `${(length / 100) * RING_DURATION}s`,
                animationDelay: `${RING_DELAY + (start / 100) * RING_DURATION}s`,
              }}
            />
          ))}
        </svg>

        {segments.map(({ payment, start, length }) => {
          // foto no meio do trecho, em cima da linha do anel
          const angle = ((start + length / 2) / 100) * 2 * Math.PI
          const x = RING_SIZE / 2 + Math.sin(angle) * RING_RADIUS
          const y = RING_SIZE / 2 - Math.cos(angle) * RING_RADIUS
          return (
            <span
              key={payment.userId}
              className={styles.avatar}
              style={{
                left: x,
                top: y,
                animationDelay: `${RING_DELAY + ((start + length / 2) / 100) * RING_DURATION}s`,
              }}
            >
              <img src={payment.person.avatar} alt="" />
            </span>
          )
        })}

        <p className={styles.total} aria-label={`Total pago: ${formatCurrency(total)}`}>
          {formatCurrency(total)}
        </p>
      </div>

      <div className={styles.breakdown}>
        <h2 className={styles.caption}>Quanto cada um pagou</h2>
        <ul className={styles.list}>
          {ordered.map((payment, index) => (
            <li
              key={payment.userId}
              className={styles.row}
              style={{ animationDelay: `${RING_DELAY + RING_DURATION + index * 0.08}s` }}
            >
              <span className={styles.name}>
                <span
                  className={styles.dot}
                  style={{ backgroundColor: payment.color }}
                  aria-hidden="true"
                />
                {firstName(payment.person)}
              </span>
              <span>{formatCurrency(payment.amount)}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
