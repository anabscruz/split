import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import { getBill, getEventPeople } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { formatCurrency, formatItemPrice } from '@/utils/formatCurrency'
import { getMyItems, getMyTotals } from '@/utils/myBill'
import BillSection from './BillSection'
import styles from './Payment.module.css'

/** "você e Lucas", "você, Lucas e Ana" */
function joinNames(names) {
  return `${names.slice(0, -1).join(', ')} e ${names.at(-1)}`
}

/** Resumo da sua parte (consumo + taxas); "Pagar" leva ao Pix. */
export default function Payment() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  const [people, setPeople] = useState(null)
  const { selectedIds, sharesByItem, quantitiesByItem } = useSplitSelection(bill)

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getEventPeople()]).then(([billData, peopleData]) => {
      if (ignore) return
      setBill(billData)
      setPeople(peopleData)
    })
    return () => {
      ignore = true
    }
  }, [])

  if (!bill || !people) {
    return <div className={styles.page} aria-busy="true" />
  }

  const myItems = getMyItems(bill.items, selectedIds, sharesByItem, quantitiesByItem)
  const { consumption, feeLines: fees, feesTotal, total } = getMyTotals(bill.fees, myItems)

  const nameOf = (personId) =>
    people.others.find((person) => person.id === personId)?.name.split(' ')[0] ?? 'alguém'

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <BillHeader title={bill.title} onBack={() => navigate('/conferencia')} />

        <main className={styles.content}>
          <BillSection title="Consumo" total={consumption}>
            {myItems.length === 0 && (
              <div className={`${styles.row} ${styles.itemRow}`}>
                <dt>Nenhum item adicionado</dt>
                <dd />
              </div>
            )}
            {myItems.map((item) => {
              const isShared = item.sharedWith.length > 0
              return (
                <div key={item.id} className={`${styles.row} ${styles.itemRow}`}>
                  <dt>
                    {item.myQuantity > 1 && `${item.myQuantity}× `}
                    {item.name}
                  </dt>
                  <dd>{formatItemPrice(item, item.myShare)}</dd>
                  {/* texto de apoio sempre visível nos itens divididos */}
                  {isShared && (
                    <p className={styles.helpText}>
                      {formatCurrency(item.amount)} dividido entre{' '}
                      {joinNames(['você', ...item.sharedWith.map(nameOf)])}
                    </p>
                  )}
                </div>
              )
            })}
          </BillSection>

          <BillSection title="Taxas" total={feesTotal}>
            {fees.map((fee) => (
              <div key={fee.id} className={styles.row}>
                <dt>{fee.label}</dt>
                <dd>{formatCurrency(fee.value)}</dd>
              </div>
            ))}
          </BillSection>
        </main>

        {/* o Pix é a forma padrão; as outras ficam em "Mudar forma de pagamento", na tela do Pix */}
        <BottomNav
          nextLabel={total > 0 ? `Pagar ${formatCurrency(total)}` : undefined}
          onNext={() => navigate('/pagamento/pix')}
        />
      </div>
    </div>
  )
}
