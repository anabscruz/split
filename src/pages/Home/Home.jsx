import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import addPersonIcon from '@/assets/icons/add-person.svg'
import blobCyan from '@/assets/shapes/blob-cyan.svg'
import circleYellow from '@/assets/shapes/circle-yellow.svg'
import dropPurple from '@/assets/shapes/drop-purple.svg'
import Button from '@/components/ui/Button'
import { getBill, getUsers } from '@/services/api'
import styles from './Home.module.css'

export default function Home() {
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

  return (
    <div className={styles.page}>
      <main className={styles.screen} aria-busy={!data}>
        {/* Formas decorativas */}
        <img src={circleYellow} alt="" className={`${styles.shape} ${styles.circle}`} />
        <img src={blobCyan} alt="" className={`${styles.shape} ${styles.blob}`} />
        <img src={dropPurple} alt="" className={`${styles.shape} ${styles.drop}`} />
        <div className={`${styles.shape} ${styles.pill}`} />

        {data && (
          <div className={styles.content}>
            <h1 className={styles.title}>{data.bill.title}</h1>

            <div className={styles.people}>
              <ul className={styles.avatars} aria-label="Pessoas na conta">
                {data.users.map((user) => (
                  <li key={user.id}>
                    <img src={user.avatar} alt={user.name} className={styles.avatar} />
                  </li>
                ))}
              </ul>
              <button type="button" className={styles.addPerson} aria-label="Adicionar pessoa">
                <img src={addPersonIcon} alt="" />
              </button>
            </div>

            <Button fullWidth onClick={() => navigate('/conferencia')}>
              Ler nota
            </Button>
          </div>
        )}
      </main>
    </div>
  )
}
