import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import receiptPhoto from '@/assets/photos/receipt.jpg'
import BillHeader from '@/components/ui/BillHeader'
import BottomNav from '@/components/ui/BottomNav'
import { getBill, getUsers } from '@/services/api'
import styles from './ReadBill.module.css'

/**
 * Leitura da conta: a foto da nota tirada pelo usuário. No produto real, o app
 * leria os itens por OCR; no protótipo a foto é fixa e "Ler nota" segue para a conferência.
 */
export default function ReadBill() {
  const navigate = useNavigate()
  const [data, setData] = useState(null)

  useEffect(() => {
    let ignore = false
    Promise.all([getBill(), getUsers()]).then(([bill, users]) => {
      if (!ignore) setData({ bill, users })
    })
    return () => {
      ignore = true
    }
  }, [])

  if (!data) {
    return <div className={styles.page} aria-busy="true" />
  }

  const { bill, users } = data

  return (
    <div className={styles.page}>
      <div className={styles.screen}>
        <BillHeader
          title={bill.title}
          amount={0}
          progress={0}
          onAmountClick={() => navigate('/pagamento')}
        />

        <main className={styles.content}>
          <ul className={styles.avatars} aria-label="Pessoas na conta">
            {users.map((user) => (
              <li key={user.id}>
                <img src={user.avatar} alt={user.name} className={styles.avatar} />
              </li>
            ))}
            {bill.guestsWithoutApp > 0 && (
              <li className={styles.more} aria-label={`Mais ${bill.guestsWithoutApp} pessoas`}>
                +{bill.guestsWithoutApp}
              </li>
            )}
          </ul>

          <figure className={styles.photo}>
            <img src={receiptPhoto} alt="Foto da nota do restaurante" />
          </figure>
        </main>

        <BottomNav
          onBack={() => navigate('/')}
          nextLabel="Ler nota"
          onNext={() => navigate('/conferencia')}
          rightInset={17}
        />
      </div>
    </div>
  )
}
