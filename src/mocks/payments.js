// Quem já pagou a conta, na ordem em que os pagamentos chegam (dados fictícios).
// `shape` define a forma que cada pessoa ganha na tela /pago.
// Os valores não ficam aqui: você paga a sua parte (calculada na conferência) e é a
// primeira a cair; as demais pessoas dividem o restante da conta em valores aleatórios.
export const paymentStatus = {
  payments: [
    { userId: 'me', shape: 'triangle', color: '#B07DFE' },
    { userId: 'u1', shape: 'blob', color: '#7DF3FF' },
    { userId: 'u4', shape: 'circle', color: '#7DFF9B' },
    { userId: 'u2', shape: 'pentagon', color: '#FF8C7D' },
  ],
}
