import { RouterProvider } from 'react-router'
import { SplitSelectionProvider } from '@/state/SplitSelection'
import { router } from './router'

export default function App() {
  return (
    <SplitSelectionProvider>
      <RouterProvider router={router} />
    </SplitSelectionProvider>
  )
}
