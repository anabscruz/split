import { useEffect, useState } from 'react'
import { getBill, getPaymentStatus } from '@/services/api'
import { formatCurrency } from '@/utils/formatCurrency'
import FallingShapes from './FallingShapes'
import styles from './Paid.module.css'

/** Acompanhamento de pagamento: quem já pagou cai na tela como uma forma colorida. */
export default function Paid() {
  const [data, setData] = useState(null)

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getPaymentStatus()]).then(([bill, status]) => {
      if (!ignore) setData({ bill, status })
    })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <div className={styles.page}>
      <main className={styles.screen} aria-busy={!data}>
        {data && (
          <>
            <section className={styles.summary}>
              <h1 className={styles.title}>{data.bill.title}</h1>
              <dl className={styles.totals}>
                <div className={styles.row}>
                  <dt>Pago</dt>
                  <dd>{formatCurrency(data.status.paid)}</dd>
                </div>
                <div className={styles.row}>
                  <dt>Pendente</dt>
                  <dd>{formatCurrency(data.status.pending)}</dd>
                </div>
              </dl>
            </section>

            <FallingShapes payments={data.status.payments} />

            {/* versão em texto de quem pagou, para leitores de tela */}
            <ul className={styles.srOnly}>
              {data.status.payments.map((payment) => (
                <li key={payment.userId}>
                  {payment.person.name} pagou {formatCurrency(payment.amount)}
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </div>
  )
}
