import { useEffect, useMemo, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import Button from '@/components/ui/Button'
import { getBill, getPaymentStatus } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { CURRENT_USER_ID, users } from '@/mocks/users'
import { createShape, radiusForAmount } from '@/pages/Paid/shapes'
import { randomWeights, splitPayments } from '@/pages/Paid/splitPayments'
import { formatCurrency } from '@/utils/formatCurrency'
import { getBillTotal, getMyItems, getMyTotals } from '@/utils/myBill'
import { buildPixPayload } from '@/utils/pixPayload'
import PixQrCode from './PixQrCode'
import styles from './PixPayment.module.css'

// No protótipo o pagamento é simulado: ele "chega" um tempo depois de copiar o código,
// ou sozinho, como se alguém tivesse lido o QR code em outro celular.
const CONFIRM_AFTER_COPY = 2500 // ms
const CONFIRM_AFTER_OPEN = 12000 // ms
const COPIED_FEEDBACK = 2000 // ms

// Animação de confirmação (ver .burst no CSS): a tela some, o círculo verde se forma onde
// estava o QR code, sobe encolhendo e cai na tela /pago, onde vira a sua forma.
const BURST_SIZE = 297 // diâmetro do círculo, em px
const BURST_LIFT = 110 // quanto o círculo sobe antes de cair, em px
const BURST_DURATION = 3050 // ms até ir para a tela /pago (fim da subida)

const WALLETS = [
  { id: 'google-pay', label: 'Pagar Google Pay' },
  { id: 'apple-pay', label: 'Pagar Apple Pay' },
]

const me = users.find((user) => user.id === CURRENT_USER_ID)

/** Pagamento com Pix: QR code, "copia e cola" e a confirmação animada. */
export default function PixPayment() {
  const navigate = useNavigate()
  const location = useLocation()
  const [bill, setBill] = useState(null)
  // quem já pagou: carregado aqui para a tela /pago abrir sem esperar
  const [status, setStatus] = useState(null)
  // "Mudar forma de pagamento" mostra as carteiras digitais no lugar do link
  const [showWallets, setShowWallets] = useState(Boolean(location.state?.showWallets))
  const [copied, setCopied] = useState(false)
  // posição do círculo de confirmação (centro do QR code); null enquanto aguarda o pagamento
  const [burst, setBurst] = useState(null)
  const screenRef = useRef(null)
  const qrRef = useRef(null)
  const { selectedIds, sharesByItem, quantitiesByItem } = useSplitSelection(bill)

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getPaymentStatus()]).then(([billData, statusData]) => {
      if (ignore) return
      setBill(billData)
      setStatus(statusData)
    })
    return () => {
      ignore = true
    }
  }, [])

  const total = bill
    ? getMyTotals(bill.fees, getMyItems(bill.items, selectedIds, sharesByItem, quantitiesByItem))
        .total
    : 0
  const pixCode = useMemo(() => buildPixPayload(total), [total])
  const isConfirmed = burst !== null

  function confirmPayment() {
    if (!screenRef.current || !qrRef.current) return
    const screenBox = screenRef.current.getBoundingClientRect()
    const qrBox = qrRef.current.getBoundingClientRect()
    // os valores das outras pessoas são sorteados já aqui, para saber o tamanho exato
    // da sua forma em /pago: o círculo encolhe até ele, e a troca de tela não aparece
    const weights = randomWeights(8)
    const payments = splitPayments(status.payments, total, getBillTotal(bill), weights)
    const mine = payments.find((payment) => payment.userId === CURRENT_USER_ID)
    const maxAmount = Math.max(...payments.map((payment) => payment.amount))
    const shape = mine
      ? createShape(mine.shape, 0, 0, radiusForAmount(mine.amount, maxAmount))
      : { size: BURST_SIZE / 2, avatarSize: 38, fontSize: 12 }
    // só a primeira confirmação conta
    setBurst(
      (current) =>
        current ?? {
          x: qrBox.left + qrBox.width / 2 - screenBox.left,
          y: qrBox.top + qrBox.height / 2 - screenBox.top,
          shape,
          weights,
        },
    )
  }
  const confirmRef = useRef(confirmPayment)
  useEffect(() => {
    confirmRef.current = confirmPayment
  })

  // pagamento simulado: confirma sozinho depois de um tempo na tela, ou logo depois de copiar
  const [hasCopied, setHasCopied] = useState(false)
  useEffect(() => {
    if (!bill) return
    const timer = setTimeout(
      () => confirmRef.current(),
      hasCopied ? CONFIRM_AFTER_COPY : CONFIRM_AFTER_OPEN,
    )
    return () => clearTimeout(timer)
  }, [bill, hasCopied])

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), COPIED_FEEDBACK)
    return () => clearTimeout(timer)
  }, [copied])

  // depois da animação, segue para /pago levando a posição do círculo:
  // a sua forma começa a cair dali
  useEffect(() => {
    if (!burst) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(
      () =>
        navigate('/pago', {
          replace: true,
          state: reducedMotion
            ? null
            : {
                entry: { x: burst.x, y: burst.y - BURST_LIFT, size: burst.shape.size },
                preloaded: { bill, status },
                weights: burst.weights,
              },
        }),
      reducedMotion ? 1200 : BURST_DURATION,
    )
    return () => clearTimeout(timer)
  }, [burst, navigate, bill, status])

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(pixCode)
    } catch {
      // sem acesso à área de transferência: segue o fluxo do protótipo mesmo assim
    }
    setCopied(true)
    setHasCopied(true)
  }

  if (!bill) {
    return <div className={styles.page} aria-busy="true" />
  }

  return (
    <div className={styles.page}>
      <div ref={screenRef} className={styles.screen}>
        <BillHeader
          title={bill.title}
          amount={total}
          progress={bill.progress}
          onAmountClick={isConfirmed ? undefined : () => navigate('/pagamento')}
        />

        <main className={styles.content} data-confirmed={isConfirmed} inert={isConfirmed}>
          <div className={styles.status} role="status">
            {showWallets && !isConfirmed ? (
              <p className={styles.value}>Valor: {formatCurrency(total)}</p>
            ) : (
              <p className={styles.chip} data-confirmed={isConfirmed}>
                <span className={styles.dot} aria-hidden="true" />
                {isConfirmed ? 'Pagamento confirmado' : 'Aguardando pagamento'}
              </p>
            )}
          </div>

          <div className={styles.code}>
            <div ref={qrRef} className={styles.qr}>
              <PixQrCode value={pixCode} className={styles.qrImage} />
            </div>
            <p className={styles.expires}>Esse código expira em 12 minutos</p>
          </div>

          <div className={styles.actions}>
            <Button fullWidth onClick={copyCode} aria-live="polite">
              {copied ? 'Código copiado' : 'Copiar código pix'}
            </Button>
            {showWallets ? (
              WALLETS.map((wallet) => (
                <Button key={wallet.id} variant="secondary" fullWidth onClick={confirmPayment}>
                  {wallet.label}
                </Button>
              ))
            ) : (
              <button type="button" className={styles.link} onClick={() => setShowWallets(true)}>
                Mudar forma de pagamento
              </button>
            )}
          </div>
        </main>

        <div className={styles.nav} data-confirmed={isConfirmed} inert={isConfirmed}>
          <BottomNav backLabel="Voltar para o resumo" onBack={() => navigate('/pagamento')} />
        </div>

        {burst && (
          <div
            className={styles.burst}
            style={{
              left: burst.x,
              top: burst.y,
              '--burst-size': `${BURST_SIZE}px`,
              // tamanho final igual ao da sua forma em /pago; foto, valor e espaço entre eles
              // compensam a escala para chegarem às medidas de lá
              '--burst-end-scale': burst.shape.size / BURST_SIZE,
              '--burst-lift': `${-BURST_LIFT}px`,
              '--burst-avatar': `${(burst.shape.avatarSize * BURST_SIZE) / burst.shape.size}px`,
              '--burst-font': `${(burst.shape.fontSize * BURST_SIZE) / burst.shape.size}px`,
              '--burst-gap': `${(8 * BURST_SIZE) / burst.shape.size}px`,
            }}
            aria-hidden="true"
          >
            <svg viewBox="0 0 100 100" className={styles.ring}>
              <circle cx="50" cy="50" r="45.6" pathLength="1" />
            </svg>
            <div className={styles.disk}>
              <img src={me.avatar} alt="" className={styles.avatar} />
              <span className={styles.amount}>{formatCurrency(total)}</span>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
