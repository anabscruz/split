import { bill } from '@/mocks/bill'
import items from '@/mocks/items.json'
import { paymentStatus } from '@/mocks/payments'
import { CURRENT_USER_ID, users } from '@/mocks/users'

// Simula a latência de uma API real, para prototipar estados de carregamento.
const delay = (ms = 400) => new Promise((resolve) => setTimeout(resolve, ms))

// Quando houver backend, troque a implementação destas funções por chamadas reais (fetch).
export async function getUsers() {
  await delay()
  return structuredClone(users)
}

export async function getBill() {
  await delay()
  return structuredClone({ ...bill, items })
}

/** Pessoas do evento, separando quem está usando o app das demais. */
export async function getEventPeople() {
  await delay()
  const all = structuredClone(users)
  return {
    currentUser: all.find((user) => user.id === CURRENT_USER_ID),
    others: all.filter((user) => user.id !== CURRENT_USER_ID),
  }
}

/** Quem já pagou, quanto, e quanto ainda falta. */
export async function getPaymentStatus() {
  await delay()
  const { pending, payments } = structuredClone(paymentStatus)
  const people = structuredClone(users)
  return {
    pending,
    paid: payments.reduce((sum, payment) => sum + payment.amount, 0),
    payments: payments.map((payment) => ({
      ...payment,
      person: people.find((person) => person.id === payment.userId),
    })),
  }
}
