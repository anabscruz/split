// Acompanhamento de pagamentos da conta (dados fictícios).
// `shape` define a forma que cada pessoa ganha na tela /pago.
export const paymentStatus = {
  pending: 40,
  payments: [
    { userId: 'u1', amount: 40, shape: 'blob', color: '#7DF3FF' },
    { userId: 'u4', amount: 35, shape: 'circle', color: '#7DFF9B' },
    { userId: 'u2', amount: 40, shape: 'pentagon', color: '#FF8C7D' },
    { userId: 'me', amount: 20, shape: 'triangle', color: '#B07DFE' },
  ],
}
