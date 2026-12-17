import { useEffect, useMemo, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import RollingNumber from '@/components/ui/RollingNumber'
import { getBill, getPaymentStatus } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { CURRENT_USER_ID } from '@/mocks/users'
import { formatCurrency } from '@/utils/formatCurrency'
import { getJourney } from '@/state/journey'
import { getBillTotal, getMyItems, getMyTotals } from '@/utils/myBill'
import { getPaidBefore, splitPayments } from '@/utils/payments'
import FallingShapes from './FallingShapes'
import PaidRecap from './PaidRecap'
import styles from './Paid.module.css'

/**
 * Acompanhamento de pagamento: quem já pagou cai na tela como uma forma colorida.
 * Na jornada 1 você é a primeira; na 2, a forma de quem enviou a nota já está lá.
 * Depois de você, as demais pessoas completam o total da conta. Quando todos pagam, o chão
 * some, as formas caem para fora da tela e entra o fechamento com quanto cada um pagou.
 */
export default function Paid() {
  // vindo do Pix: onde estava o círculo da confirmação (a sua forma cai dali) e a conta já
  // carregada, para a tela abrir sem espera nem salto de tamanho
  const [fromPix] = useState(useLocation().state ?? {})
  const entry = fromPix.entry ?? null
  const [data, setData] = useState(fromPix.preloaded ?? null)
  // quantas formas já caíram: a barra de progresso cresce com o valor delas
  const [droppedCount, setDroppedCount] = useState(0)
  // as formas já saíram da tela: mostra o fechamento da conta
  const [isCleared, setIsCleared] = useState(false)
  const navigate = useNavigate()
  const [journey] = useState(getJourney)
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
    () => (data ? splitPayments(data.status.payments, myTotal, data.bill, journey) : []),
    [data, myTotal, journey],
  )
  // quem pagou antes de você já está no chão quando a tela abre
  const landedCount = bill ? getPaidBefore(bill, journey).length : 0
  const myIndex = payments.findIndex((payment) => payment.userId === CURRENT_USER_ID)

  // "Pago", "Pendente" e a barra acompanham as formas que já caíram
  const paid = payments.slice(0, droppedCount).reduce((sum, payment) => sum + payment.amount, 0)
  const pending = Math.max(billTotal - paid, 0)
  const progress = billTotal > 0 ? paid / billTotal : 0

  return (
    <div className={styles.page}>
      <main className={styles.screen} aria-busy={!data}>
        {data && (
          <>
            {/* header das outras telas, com a sua parte: a barra cresce a cada pagamento */}
            <div className={styles.header}>
              <BillHeader
                title={data.bill.title}
                amount={isCleared ? undefined : myTotal}
                detail={isCleared ? `${payments.length} pessoas` : undefined}
                progress={progress}
              />
            </div>

            <section
              className={styles.summary}
              data-enter={entry ? 'true' : undefined}
              data-leaving={isCleared ? 'true' : undefined}
              aria-hidden={isCleared}
            >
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

            {isCleared ? (
              <>
                <PaidRecap payments={payments} total={paid} />
                <BottomNav backLabel="Voltar ao início" onBack={() => navigate('/')} />
              </>
            ) : (
              <FallingShapes
                payments={payments}
                landedCount={landedCount}
                // só a sua forma sai do círculo do Pix, e só se vier logo depois de quem já pagou
                entry={myIndex === landedCount ? entry : null}
                onDrop={setDroppedCount}
                onCleared={() => setIsCleared(true)}
              />
            )}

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
