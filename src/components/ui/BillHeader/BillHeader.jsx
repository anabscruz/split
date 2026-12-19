import { useNavigate } from 'react-router'
import arrowLeft from '@/assets/icons/arrow-left.svg'
import MenuButton from '@/components/ui/MenuButton'
import styles from './BillHeader.module.css'

/**
 * Header das telas da conta: seta de voltar e o nome do evento, sobre um degradê preto.
 * Depois do pagamento a seta dá lugar ao menu (ícone das formas), sem o degradê.
 * @param {() => void} [onBack] Para onde a seta leva. Sem ele, volta uma tela no histórico.
 * @param {boolean} [withMenu] Versão pós-pagamento: menu no lugar da seta.
 */
export default function BillHeader({ title, onBack, withMenu = false }) {
  const navigate = useNavigate()

  return (
    <header className={styles.header} data-variant={withMenu ? 'menu' : 'default'}>
      {withMenu ? (
        <MenuButton variant="shapes" />
      ) : (
        <button
          type="button"
          className={styles.back}
          onClick={onBack ?? (() => navigate(-1))}
          aria-label="Voltar"
        >
          <img src={arrowLeft} alt="" width="17" height="13" />
        </button>
      )}
      <h1 className={styles.title}>{title}</h1>
    </header>
  )
}
