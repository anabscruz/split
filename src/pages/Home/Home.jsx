import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router'
import Button from '@/components/ui/Button'
import { getUsers } from '@/services/api'
import styles from './Home.module.css'

export default function Home() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    let ignore = false
    getUsers().then((data) => {
      if (!ignore) {
        setUsers(data)
        setIsLoading(false)
      }
    })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <section className={styles.home}>
      <h1 className={styles.title}>Split</h1>
      <p className={styles.subtitle}>Protótipo para o laboratório de Product Design.</p>

      <div className={styles.card}>
        <h2 className={styles.cardTitle}>Pessoas (dados mockados)</h2>
        {isLoading ? (
          <p className={styles.muted}>Carregando…</p>
        ) : (
          <ul className={styles.list}>
            {users.map((user) => (
              <li key={user.id}>{user.name}</li>
            ))}
          </ul>
        )}
      </div>

      <div className={styles.actions}>
        <Button onClick={() => navigate('/conferencia')}>Começar</Button>
        <Button variant="secondary">Saiba mais</Button>
      </div>
    </section>
  )
}
