import { useCallback, useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import { getBill, getEventPeople } from '@/services/api'
import useSplitSelection from '@/state/useSplitSelection'
import { formatCurrency } from '@/utils/formatCurrency'
import { getMyItems, getMyTotals } from '@/utils/myBill'
import { getJourney } from '@/state/journey'
import { getInitialProgress } from '@/utils/payments'
import FirstAccessHint from './FirstAccessHint'
import ItemCanvas from './ItemCanvas'
import ItemDetailSheet from './ItemDetailSheet'
import { getItemTags } from './itemTags'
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
  // troca de item por swipe: o card anterior sai para o lado do gesto e o novo entra pelo outro
  // ({ exitingId, step }, step 1 = próximo item, -1 = anterior)
  const [sheetSwap, setSheetSwap] = useState(null)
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
    setSheetSwap(null)
    setFocusedId(id)
  }, [])

  function swipeToItem(id, step) {
    setIsPeopleOpen(false)
    setSheetSwap({ exitingId: focusedId, step })
    setFocusedId(id)
  }

  const closeFocus = useCallback(() => {
    setIsPeopleOpen(false)
    setSheetSwap(null)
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
  const hasAmount = myTotal > 0
  const focusedItem = bill.items.find((item) => item.id === focusedId)
  // tags sobre os itens: quem está editando ou de quem o item já é
  const tags = getItemTags({
    items: bill.items,
    othersActivity: bill.othersActivity,
    selectedIds,
    sharesByItem,
    people,
  })
  const exitingItem =
    sheetSwap?.exitingId && sheetSwap.exitingId !== focusedId
      ? bill.items.find((item) => item.id === sheetSwap.exitingId)
      : null
  const sheetProps = (item) => ({
    item,
    isAdded: selectedIds.has(item.id),
    addedQuantity: quantitiesByItem[item.id] ?? 1,
    currentUser: people.currentUser,
    people: people.others,
    sharedWithIds: sharesByItem[item.id] ?? [],
    onClose: closeFocus,
  })
  const goToPayment = () => navigate('/pagamento')

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <BillHeader
          title={bill.title}
          amount={myTotal}
          progress={getInitialProgress(bill, getJourney())}
          // com R$ 0,00 não há o que pagar: o valor fica só informativo
          onAmountClick={hasAmount ? goToPayment : undefined}
        />

        <ItemCanvas
          items={bill.items}
          tags={tags}
          focusedId={focusedId}
          onFocus={openFocus}
          onNavigate={swipeToItem}
          isSheetExpanded={isPeopleOpen}
        />

        {/* setas só aparecem enquanto dá para navegar pelo mural (nenhum item em foco) */}
        <BottomNav
          // quem não enviou a nota chegou direto da home
          onBack={() => navigate(getJourney() === 'join' ? '/' : '/leitura')}
          // "Pagar" só aparece depois que algo entra na sua conta
          nextLabel={hasAmount ? `Pagar ${formatCurrency(myTotal)}` : undefined}
          onNext={goToPayment}
          hidden={!!focusedItem}
        />

        {/* card do item anterior saindo para o lado do swipe (só visual, sem interação) */}
        {focusedItem && exitingItem && (
          <ItemDetailSheet
            key={exitingItem.id}
            {...sheetProps(exitingItem)}
            onTogglePerson={() => {}}
            isPeopleOpen={false}
            onTogglePeople={() => {}}
            onConfirm={() => {}}
            slide={{ phase: 'exit', step: sheetSwap.step }}
            // tira só o card que saiu: o novo mantém a animação de entrada até o fim
            onSlideEnd={() => setSheetSwap((swap) => swap && { ...swap, exitingId: null })}
          />
        )}

        {focusedItem && (
          <ItemDetailSheet
            key={focusedItem.id}
            {...sheetProps(focusedItem)}
            onTogglePerson={(personId) => toggleSharePerson(focusedId, personId)}
            isPeopleOpen={isPeopleOpen}
            onTogglePeople={() => setIsPeopleOpen((open) => !open)}
            onConfirm={confirmFocusedItem}
            slide={sheetSwap ? { phase: 'enter', step: sheetSwap.step } : null}
          />
        )}

        {/* primeiro acesso: explica que é só tocar nos itens */}
        <FirstAccessHint />
      </div>
    </div>
  )
}
