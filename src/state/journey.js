/**
 * As duas jornadas do protótipo:
 * - 'scan': quem envia a nota. Começa pela leitura e faz o primeiro pagamento;
 * - 'join': quem já está no grupo depois da nota enviada. Vai direto para a conferência.
 *
 * A home decide a jornada (pela conta, ou por ?jornada=1 / ?jornada=2 na URL) e a guarda
 * na sessão, para as outras telas saberem para onde voltar.
 */
const STORAGE_KEY = 'split:journey'
const FROM_PARAM = { 1: 'scan', 2: 'join' }

/**
 * Jornada escolhida na home: o parâmetro da URL; sem ele, a que já está em andamento
 * na sessão (ex.: ao voltar da conferência); sem nenhuma, a do estado da conta.
 */
export function resolveJourney(bill, param) {
  return (
    FROM_PARAM[param] ?? sessionStorage.getItem(STORAGE_KEY) ?? (bill.isScanned ? 'join' : 'scan')
  )
}

export function saveJourney(journey) {
  sessionStorage.setItem(STORAGE_KEY, journey)
}

/** Jornada atual; sem nenhuma guardada (ex.: link direto para a conferência), a de quem envia a nota. */
export function getJourney() {
  return sessionStorage.getItem(STORAGE_KEY) === 'join' ? 'join' : 'scan'
}
