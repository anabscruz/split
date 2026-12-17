import { useEffect, useMemo, useState } from 'react'
import { useLocation } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import RollingNumber from '@/components/ui/RollingNumber'
import { getBill, getPaymentStatus } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { CURRENT_USER_ID } from '@/mocks/users'
import { formatCurrency } from '@/utils/formatCurrency'
import { getBillTotal, getMyItems, getMyTotals } from '@/utils/myBill'
import FallingShapes from './FallingShapes'
import styles from './Paid.module.css'
import { randomWeights, splitPayments } from './splitPayments'

/**
 * Acompanhamento de pagamento: quem já pagou cai na tela como uma forma colorida.
 * Você é a primeira, com a sua parte; as demais pessoas completam o total da conta.
 */
export default function Paid() {
  // vindo do Pix: onde estava o círculo da confirmação (a sua forma cai dali), a conta já
  // carregada e os valores já sorteados, para a tela abrir sem espera nem salto de tamanho
  const [fromPix] = useState(useLocation().state ?? {})
  const entry = fromPix.entry ?? null
  const [data, setData] = useState(fromPix.preloaded ?? null)
  // quantas formas já caíram: a barra de progresso cresce com o valor delas
  const [droppedCount, setDroppedCount] = useState(0)
  // sorteados uma vez por visita: quanto cada outra pessoa paga do restante
  const [weights] = useState(() => fromPix.weights ?? randomWeights(8))
  const bill = data?.bill ?? null
  const { selectedIds, sharesByItem, quantitiesByItem } = useSplitSelection(bill)

  const isPreloaded = Boolean(fromPix.preloaded)
  useEffect(() => {
    if (isPreloaded) return
    let ignore = false
    Promise.all([getBill(), getPaymentStatus()]).then(([bill, status]) => {
      if (!ignore) setData({ bill, status })
    })
    return () => {
      ignore = true
    }
  }, [isPreloaded])

  const billTotal = bill ? getBillTotal(bill) : 0
  const myTotal = bill
    ? getMyTotals(bill.fees, getMyItems(bill.items, selectedIds, sharesByItem, quantitiesByItem))
        .total
    : 0
  const payments = useMemo(
    () => (data ? splitPayments(data.status.payments, myTotal, billTotal, weights) : []),
    [data, myTotal, billTotal, weights],
  )

  // "Pago", "Pendente" e a barra acompanham as formas que já caíram
  const paid = payments.slice(0, droppedCount).reduce((sum, payment) => sum + payment.amount, 0)
  const pending = Math.max(billTotal - paid, 0)
  const progress = billTotal > 0 ? paid / billTotal : 0

  return (
    <div className={styles.page}>
      <main className={styles.screen} aria-busy={!data}>
        {data && (
          <>
            {/* header das outras telas, sem a sua parte: a barra cresce a cada pagamento */}
            <div className={styles.header}>
              <BillHeader title={data.bill.title} progress={progress} />
            </div>

            <section className={styles.summary} data-enter={entry ? 'true' : undefined}>
              <h1 className={styles.title}>{data.bill.title}</h1>
              <dl className={styles.totals}>
                <div className={styles.row}>
                  <dt>Pago</dt>
                  {/* os números rolam a cada pagamento, como a sua parte no header */}
                  <dd>
                    <RollingNumber value={formatCurrency(paid)} />
                  </dd>
                </div>
                <div className={styles.row}>
                  <dt>Pendente</dt>
                  <dd>
                    <RollingNumber value={formatCurrency(pending)} />
                  </dd>
                </div>
              </dl>
            </section>

            <FallingShapes
              payments={payments}
              // só a sua forma sai do círculo do Pix (sem parte a pagar, ela nem aparece)
              entry={payments[0]?.userId === CURRENT_USER_ID ? entry : null}
              onDrop={setDroppedCount}
            />

            {/* versão em texto de quem pagou, para leitores de tela */}
            <ul className={styles.srOnly}>
              {payments.map((payment) => (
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
