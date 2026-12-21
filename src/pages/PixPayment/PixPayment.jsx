import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import Button from '@/components/ui/Button'
import { getBill, getPaymentStatus } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { getMyItems, getMyTotals } from '@/utils/myBill'
import { buildPixPayload } from '@/utils/pixPayload'
import BouncingShape from './BouncingShape'
import PixQrCode from './PixQrCode'
import styles from './PixPayment.module.css'

// No protótipo o pagamento é simulado: ele "chega" um tempo depois de copiar o código,
// ou sozinho, como se alguém tivesse lido o QR code em outro celular.
const CONFIRM_AFTER_COPY = 2500 // ms
const CONFIRM_AFTER_OPEN = 12000 // ms
const COPIED_FEEDBACK = 2000 // ms

// Confirmação: o selo vira "Pagamento confirmado", a tela some e segue para /pago.
const LEAVE_DELAY = 900 // ms entre a confirmação e a troca de tela (ver .content no CSS)

/** Pagamento com Pix: QR code, "copia e cola" e a confirmação animada. */
export default function PixPayment() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  // quem já pagou: carregado aqui para a tela /pago abrir sem esperar
  const [status, setStatus] = useState(null)
  const [copied, setCopied] = useState(false)
  const [isConfirmed, setIsConfirmed] = useState(false)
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

  function confirmPayment() {
    setIsConfirmed(true)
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

  // depois que a tela some, segue para /pago levando a conta já carregada
  useEffect(() => {
    if (!isConfirmed) return
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timer = setTimeout(
      () =>
        navigate('/pago', {
          replace: true,
          state: { preloaded: { bill, status } },
        }),
      reducedMotion ? 1200 : LEAVE_DELAY,
    )
    return () => clearTimeout(timer)
  }, [isConfirmed, navigate, bill, status])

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
      <div className={styles.screen}>
        <BouncingShape isLeaving={isConfirmed} />
        <div inert={isConfirmed}>
          <BillHeader title={bill.title} onBack={() => navigate('/pagamento')} />
        </div>

        <main className={styles.content} data-confirmed={isConfirmed} inert={isConfirmed}>
          <div className={styles.status} role="status">
            <p className={styles.chip} data-confirmed={isConfirmed}>
              <span className={styles.dot} aria-hidden="true" />
              {isConfirmed ? 'Pagamento confirmado' : 'Aguardando pagamento'}
            </p>
          </div>

          <div className={styles.code}>
            <div className={styles.qr}>
              <PixQrCode value={pixCode} className={styles.qrImage} />
            </div>
            <p className={styles.expires}>Esse código expira em 12 minutos</p>
          </div>
        </main>

        {/* copiar código no lugar do botão principal das outras telas; Google Pay logo acima */}
        <div className={styles.actions} data-confirmed={isConfirmed} inert={isConfirmed}>
          <Button variant="secondary" fullWidth onClick={confirmPayment}>
            Pagar Google Pay
          </Button>
          <Button fullWidth onClick={copyCode} aria-live="polite">
            {copied ? 'Código copiado' : 'Copiar código pix'}
          </Button>
        </div>
      </div>
    </div>
  )
}
