import { CURRENT_USER_ID } from '@/mocks/users'
import { formatCurrency } from '@/utils/formatCurrency'
import styles from './PayerList.module.css'

const firstName = (payment) =>
  payment.userId === CURRENT_USER_ID ? 'Você' : payment.person.name.split(' ')[0]

/**
 * Lista de quem já pagou ou ainda vai pagar, com o total da lista no título.
 * Quem pagou leva a bolinha na cor dele e o valor pago; quem falta, só o contorno e o nome
 * (a parte dele ainda pode mudar). O total do título é o que falta para fechar a conta.
 * Cada pessoa tem um nome de View Transition: ao pagar, ela desliza de uma lista para a outra.
 * @param {'paid' | 'pending'} id
 * @param {boolean} [isPending]
 */
export default function PayerList({ id, title, payments, isPending = false }) {
  const total = payments.reduce((sum, payment) => sum + payment.amount, 0)
  const headingId = `payers-${id}`

  return (
    <section
      className={styles.section}
      aria-labelledby={headingId}
      style={{ viewTransitionName: `payers-${id}` }}
    >
      <h2 id={headingId} className={styles.heading}>
        <span>{title}</span>
        <span>{formatCurrency(total)}</span>
      </h2>
      <ul className={styles.list}>
        {payments.map((payment) => (
          <li
            key={payment.userId}
            className={styles.row}
            style={{ viewTransitionName: `payer-${payment.userId}` }}
          >
            <span className={styles.name}>
              <span
                className={styles.dot}
                data-pending={isPending || undefined}
                style={isPending ? undefined : { backgroundColor: payment.color }}
                aria-hidden="true"
              />
              {firstName(payment)}
            </span>
            {/* quem ainda não pagou pode estar escolhendo o que consumiu: sem valor */}
            {!isPending && <span>{formatCurrency(payment.amount)}</span>}
          </li>
        ))}
      </ul>
    </section>
  )
}
