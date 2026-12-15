import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import { getBill, getEventPeople } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { getMyItems, getMyTotals } from '@/utils/myBill'
import ItemCanvas from './ItemCanvas'
import ItemDetailSheet from './ItemDetailSheet'
import styles from './ItemSelection.module.css'

export default function ItemSelection() {
  const navigate = useNavigate()
  const location = useLocation()
  // vindo da tela de leitura, os dados já chegam carregados (a tela abre sem pausa)
  const [preloaded] = useState(() => location.state?.preloaded ?? null)
  const [bill, setBill] = useState(preloaded?.bill ?? null)
  const [people, setPeople] = useState(preloaded?.people ?? null)
  const [focusedId, setFocusedId] = useState(null)
  const [isPeopleOpen, setIsPeopleOpen] = useState(false)
  // o card entra mais rápido quando o item veio de um swipe (o item já está em foco)
  const [isSwiping, setIsSwiping] = useState(false)
  // o que está na sua conta fica num estado compartilhado com a tela de pagamento
  const {
    selectedIds,
    sharesByItem,
    quantitiesByItem,
    toggleItem,
    setItemQuantity,
    setItemShares,
    toggleSharePerson,
  } = useSplitSelection(bill)

  useEffect(() => {
    if (preloaded) return
    let ignore = false
    Promise.all([getBill(), getEventPeople()]).then(([billData, peopleData]) => {
      if (ignore) return
      setBill(billData)
      setPeople(peopleData)
    })
    return () => {
      ignore = true
    }
  }, [preloaded])

  const openFocus = useCallback((id) => {
    setIsPeopleOpen(false)
    setIsSwiping(false)
    setFocusedId(id)
  }, [])

  const swipeToItem = useCallback((id) => {
    setIsPeopleOpen(false)
    setIsSwiping(true)
    setFocusedId(id)
  }, [])

  const closeFocus = useCallback(() => {
    setIsPeopleOpen(false)
    setFocusedId(null)
  }, [])

  /**
   * Confirmação do card de detalhes.
   * - toggle: item de uma unidade, adiciona ou remove;
   * - quantity: só as unidades que você consumiu, sem dividir;
   * - split: todas as unidades, divididas com as pessoas escolhidas no card;
   * - full: todas as unidades só na sua conta;
   * - remove: tira da sua conta.
   */
  function confirmFocusedItem({ mode, quantity }) {
    const item = bill.items.find((entry) => entry.id === focusedId)
    const isAdded = selectedIds.has(focusedId)
    if (mode === 'toggle' || mode === 'remove') {
      if (mode === 'toggle' || isAdded) toggleItem(focusedId)
    } else {
      setItemQuantity(focusedId, mode === 'quantity' ? quantity : item.quantity)
      if (mode !== 'split') setItemShares(focusedId, [])
      if (!isAdded) toggleItem(focusedId)
    }
    closeFocus()
  }

  if (!bill || !people) {
    return <div className={styles.page} aria-busy="true" />
  }

  // sua parte: couvert (se houver) desde o início + cada item (valor ÷ pessoas na divisão) com a taxa de serviço
  const myItems = getMyItems(bill.items, selectedIds, sharesByItem, quantitiesByItem)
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
          onNavigate={swipeToItem}
          isSheetExpanded={isPeopleOpen}
        />

        {/* setas só aparecem enquanto dá para navegar pelo mural (nenhum item em foco) */}
        <BottomNav
          onBack={() => navigate('/leitura')}
          nextLabel="Pagar"
          onNext={goToPayment}
          hidden={!!focusedItem}
        />

        {focusedItem && (
          <ItemDetailSheet
            key={focusedItem.id}
            item={focusedItem}
            isAdded={selectedIds.has(focusedItem.id)}
            addedQuantity={quantitiesByItem[focusedItem.id] ?? 1}
            currentUser={people.currentUser}
            people={people.others}
            sharedWithIds={sharesByItem[focusedItem.id] ?? []}
            onTogglePerson={(personId) => toggleSharePerson(focusedId, personId)}
            isPeopleOpen={isPeopleOpen}
            onTogglePeople={() => setIsPeopleOpen((open) => !open)}
            onConfirm={confirmFocusedItem}
            onClose={closeFocus}
            quickEnter={isSwiping}
          />
        )}
      </div>
    </div>
  )
}
