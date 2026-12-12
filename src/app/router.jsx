import { createBrowserRouter } from 'react-router'
import AppLayout from '@/components/layout/AppLayout'
import Home from '@/pages/Home'
import ItemSelection from '@/pages/ItemSelection'
import NotFound from '@/pages/NotFound'

// Para adicionar uma nova tela de protótipo:
// 1. crie a pasta em src/pages/NomeDaTela
// 2. registre a rota aqui dentro de `children`
export const router = createBrowserRouter([
  {
    path: '/',
    element: <AppLayout />,
    children: [
      { index: true, element: <Home /> },
      { path: '*', element: <NotFound /> },
    ],
  },
  {
    // Tela mobile em tela cheia, fora do layout padrão.
    path: '/conferencia',
    element: <ItemSelection />,
  },
])
