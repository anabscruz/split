import { useEffect, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { useLocation } from 'react-router'
import starDark from '@/assets/shapes/star-dark.svg'
import BillHeader from '@/components/ui/BillHeader'
import { getBill, getPaymentStatus } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { getCharacter } from '@/state/character'
import { CURRENT_USER_ID } from '@/mocks/users'
import { formatCurrency } from '@/utils/formatCurrency'
import { getJourney } from '@/state/journey'
import { getBillTotal, getMyItems, getMyTotals } from '@/utils/myBill'
import { getPaidBefore, splitPayments } from '@/utils/payments'
import CharacterPile from './CharacterPile'
import PayerList from './PayerList'
import styles from './Paid.module.css'

const FIRST_PAY_DELAY = 1800 // ms até a próxima pessoa pagar, depois de você
const PAY_INTERVAL = 2400 // ms entre um pagamento e o próximo
const SETTLE_DELAY = 1400 // ms com a barra cheia antes de ela virar a bolinha
const COLLAPSE_DURATION = 800 // ms da barra encolhendo até a bolinha (ver .fill no CSS)

const prefersReducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * Troca o estado deslizando cada pessoa da lista "Pendente" para a "Pago" (View
 * Transitions). Sem suporte no navegador, ou com movimento reduzido, troca direto.
 */
function withTransition(update) {
  if (!document.startViewTransition || document.hidden || prefersReducedMotion()) {
    update()
    return
  }
  // a troca acontece mesmo se a transição for interrompida (ex.: aba em segundo plano)
  const transition = document.startViewTransition(() => flushSync(update))
  transition.ready.catch(() => {})
}

/**
 * Tela de pago, com um atalho para apresentações: a tecla R recomeça a tela do início
 * (os pagamentos, a barra e o final), sem refazer a jornada.
 */
export default function Paid() {
  const [run, setRun] = useState(0)

  useEffect(() => {
    const onKeyDown = (event) => {
      const isTyping = event.target.closest?.('input, textarea, [contenteditable]')
      if (event.key.toLowerCase() !== 'r' || event.ctrlKey || event.metaKey || isTyping) return
      setRun((current) => current + 1)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return <PaidScreen key={run} />
}

/**
 * Acompanhamento do pagamento: a barra enche na cor do personagem da jornada conforme as
 * pessoas pagam, e cada uma passa da lista "Pendente" para a "Pago". Quando todos pagam,
 * a barra encolhe numa bolinha, que cresce e vira o personagem; a tela apaga e os
 * personagens dos grupos caem e se empilham na base.
 */
function PaidScreen() {
  // vindo do Pix: a conta já carregada, para a tela abrir sem espera
  const [preloaded] = useState(useLocation().state?.preloaded ?? null)
  const [data, setData] = useState(preloaded)
  const [journey] = useState(getJourney)
  const [character] = useState(getCharacter)
  // quantas pessoas já pagaram (null: ainda não sabemos quem pagou antes de você)
  const [paidCount, setPaidCount] = useState(null)
  // paying → collapsing (barra vira bolinha) → pile (personagens caem)
  const [phase, setPhase] = useState('paying')
  // onde ficou a bolinha: o personagem cresce dali
  const [dotRect, setDotRect] = useState(null)
  const fillRef = useRef(null)
  const bill = data?.bill ?? null
  const { selectedIds, sharesByItem, quantitiesByItem } = useSplitSelection(bill)

  const isPreloaded = Boolean(preloaded)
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
  const payments = useMemo(() => {
    if (!data) return []
    // abrindo /pago direto (ex.: para rever o final), sem nada na sua conta: você paga uma
    // parte igual à dos outros
    const myShare =
      myTotal > 0
        ? myTotal
        : Math.round((getBillTotal(data.bill) / data.status.payments.length) * 100) / 100
    return splitPayments(data.status.payments, myShare, data.bill, journey)
  }, [data, myTotal, journey])

  // quem pagou antes e você já estão em "Pago" quando a tela abre
  const myIndex = payments.findIndex((payment) => payment.userId === CURRENT_USER_ID)
  const initialCount = myIndex >= 0 ? myIndex + 1 : bill ? getPaidBefore(bill, journey).length : 0
  const count = paidCount ?? initialCount
  const isAllPaid = payments.length > 0 && count >= payments.length

  // as demais pessoas pagam uma de cada vez; com todos pagos, a barra vira a bolinha
  useEffect(() => {
    if (!bill || phase !== 'paying') return undefined
    const reduced = prefersReducedMotion()
    if (!isAllPaid) {
      const delay = count === initialCount ? FIRST_PAY_DELAY : PAY_INTERVAL
      const timer = setTimeout(() => withTransition(() => setPaidCount(count + 1)), delay)
      return () => clearTimeout(timer)
    }
    const timer = setTimeout(() => setPhase(reduced ? 'pile' : 'collapsing'), SETTLE_DELAY)
    return () => clearTimeout(timer)
  }, [bill, phase, count, initialCount, isAllPaid])

  useEffect(() => {
    if (phase !== 'collapsing') return undefined
    const timer = setTimeout(() => {
      setDotRect(fillRef.current?.getBoundingClientRect() ?? null)
      setPhase('pile')
    }, COLLAPSE_DURATION)
    return () => clearTimeout(timer)
  }, [phase])

  const paidList = payments.slice(0, count)
  const pendingList = payments.slice(count)
  const paid = paidList.reduce((sum, payment) => sum + payment.amount, 0)
  const progress = billTotal > 0 ? Math.min(paid / billTotal, 1) : 0

  return (
    <div className={styles.page}>
      <main
        className={styles.screen}
        aria-busy={!data}
        data-phase={phase}
        style={{ '--character-color': character.color }}
      >
        {data && (
          <>
            {/* data-dim: o que apaga quando a barra vira o personagem (a barra cheia não) */}
            <div className={styles.content}>
              {/* depois do pagamento o header leva o menu no lugar da seta de voltar */}
              {/* no final o header volta, por cima dos personagens, com o menu */}
              <div className={styles.top} data-dim>
                <BillHeader title={data.bill.title} withMenu />
              </div>

              <section
                className={styles.progress}
                aria-label="Pagamento da conta"
                inert={phase === 'pile'}
              >
                <div
                  className={styles.bar}
                  role="progressbar"
                  aria-label="Pago"
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(progress * 100)}
                  // os valores não aparecem na tela, mas leitores de tela continuam ouvindo
                  aria-valuetext={`${formatCurrency(paid)} pagos de ${formatCurrency(billTotal)}`}
                >
                  <span className={styles.track} data-dim />
                  <span ref={fillRef} className={styles.fill} style={{ '--progress': progress }} />
                </div>
              </section>

              <div className={styles.lists} data-dim inert={phase === 'pile'}>
                {pendingList.length > 0 && (
                  <PayerList id="pending" title="Pendente" payments={pendingList} isPending />
                )}
                <PayerList id="paid" title="Pago" payments={paidList} />
              </div>
            </div>

            {/* estado final (Figma): título e a estrela escura atrás dos personagens */}
            <div className={styles.finished} aria-live="polite">
              {phase === 'pile' && (
                <>
                  <img
                    src={starDark}
                    alt=""
                    width="249.69"
                    height="245.06"
                    className={styles.finishedStar}
                  />
                  <h2 className={styles.finishedTitle}>
                    Evento
                    <br />
                    finalizado
                  </h2>
                </>
              )}
            </div>

            {phase === 'pile' && <CharacterPile hero={character} from={dotRect} />}
          </>
        )}
      </main>
    </div>
  )
}
