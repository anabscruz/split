import { createBrowserRouter } from 'react-router'
import AppLayout from '@/components/layout/AppLayout'
import Home from '@/pages/Home'
import ItemSelection from '@/pages/ItemSelection'
import NotFound from '@/pages/NotFound'
import Paid from '@/pages/Paid'
import Payment from '@/pages/Payment'
import PixPayment from '@/pages/PixPayment'
import ReadBill from '@/pages/ReadBill'

// Para adicionar uma nova tela de protótipo:
// 1. crie a pasta em src/pages/NomeDaTela
// 2. registre a rota aqui
export const router = createBrowserRouter([
  // Telas mobile em tela cheia
  { path: '/', element: <Home /> },
  { path: '/leitura', element: <ReadBill /> },
  { path: '/conferencia', element: <ItemSelection /> },
  { path: '/pagamento', element: <Payment /> },
  { path: '/pagamento/pix', element: <PixPayment /> },
  { path: '/pago', element: <Paid /> },

  // Demais páginas usam o layout padrão (com cabeçalho)
  {
    element: <AppLayout />,
    children: [{ path: '*', element: <NotFound /> }],
  },
])
