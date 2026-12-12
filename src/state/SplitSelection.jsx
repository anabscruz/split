import { useState } from 'react'
import { SplitSelectionContext } from './splitSelectionContext'

/**
 * Guarda o que você adicionou à sua conta e com quem divide cada item.
 * Fica acima das rotas, então a seleção continua igual ao ir da conferência
 * para o pagamento e voltar ("Editar divisão").
 */
export function SplitSelectionProvider({ children }) {
  // null até a conta carregar; aí começa com os itens que já estavam na sua conta
  const [selection, setSelection] = useState(null)
  return (
    <SplitSelectionContext value={{ selection, setSelection }}>{children}</SplitSelectionContext>
  )
}
