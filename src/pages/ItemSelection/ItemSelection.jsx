import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import arrowLeft from '@/assets/icons/arrow-left.svg'
import arrowRight from '@/assets/icons/arrow-right.svg'
import BillHeader from '@/components/ui/BillHeader'
import { getBill, getEventPeople } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { getMyItems, getMyTotals } from '@/utils/myBill'
import ItemCanvas from './ItemCanvas'
import ItemDetailSheet from './ItemDetailSheet'
import styles from './ItemSelection.module.css'

export default function ItemSelection() {
  const navigate = useNavigate()
  const [bill, setBill] = useState(null)
  const [people, setPeople] = useState(null)
  const [focusedId, setFocusedId] = useState(null)
  const [isPeopleOpen, setIsPeopleOpen] = useState(false)
  // o que está na sua conta fica num estado compartilhado com a tela de pagamento
  const { selectedIds, sharesByItem, toggleItem, toggleSharePerson } = useSplitSelection(bill)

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

  const openFocus = useCallback((id) => {
    setIsPeopleOpen(false)
    setFocusedId(id)
  }, [])

  const closeFocus = useCallback(() => {
    setIsPeopleOpen(false)
    setFocusedId(null)
  }, [])

  function toggleFocusedItem() {
    toggleItem(focusedId)
    closeFocus()
  }

  if (!bill || !people) {
    return <div className={styles.page} aria-busy="true" />
  }

  // sua parte: couvert desde o início + cada item (valor ÷ pessoas na divisão) com a taxa de serviço
  const myItems = getMyItems(bill.items, selectedIds, sharesByItem)
  const myTotal = getMyTotals(bill.fees, myItems).total
  const focusedItem = bill.items.find((item) => item.id === focusedId)
  const goToPayment = () => navigate('/pagamento')

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <BillHeader
          title={bill.title}
          amount={myTotal}
          progress={bill.progress}
          onAmountClick={goToPayment}
        />

        <ItemCanvas
          items={bill.items}
          selectedIds={selectedIds}
          focusedId={focusedId}
          onFocus={openFocus}
          isSheetExpanded={isPeopleOpen}
        />

        {/* setas só aparecem enquanto dá para navegar pelo mural (nenhum item em foco) */}
        <nav
          className={styles.nav}
          data-hidden={focusedItem ? 'true' : 'false'}
          inert={!!focusedItem}
        >
          <button
            type="button"
            className={styles.backButton}
            onClick={() => navigate('/')}
            aria-label="Voltar"
          >
            <img src={arrowLeft} alt="" width="17" height="13" />
          </button>
          <button type="button" className={styles.payButton} onClick={goToPayment}>
            Pagar
            <img src={arrowRight} alt="" width="17" height="13" />
          </button>
        </nav>

        {focusedItem && (
          <ItemDetailSheet
            key={focusedItem.id}
            item={focusedItem}
            isAdded={selectedIds.has(focusedItem.id)}
            currentUser={people.currentUser}
            people={people.others}
            sharedWithIds={sharesByItem[focusedItem.id] ?? []}
            onTogglePerson={(personId) => toggleSharePerson(focusedId, personId)}
            isPeopleOpen={isPeopleOpen}
            onTogglePeople={() => setIsPeopleOpen((open) => !open)}
            onConfirm={toggleFocusedItem}
            onClose={closeFocus}
          />
        )}
      </div>
    </div>
  )
}
