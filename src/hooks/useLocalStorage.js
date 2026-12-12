import { useEffect, useState } from 'react'

/**
 * Igual ao useState, mas persiste o valor no localStorage.
 * Útil para protótipos que precisam "lembrar" dados entre recarregamentos.
 */
export function useLocalStorage(key, initialValue) {
  const [value, setValue] = useState(() => {
    try {
      const stored = localStorage.getItem(key)
      return stored !== null ? JSON.parse(stored) : initialValue
    } catch {
      return initialValue
    }
  })

  useEffect(() => {
    localStorage.setItem(key, JSON.stringify(value))
  }, [key, value])

  return [value, setValue]
}
