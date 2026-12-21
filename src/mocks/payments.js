// Quem já pagou a conta, na ordem em que os pagamentos chegam (dados fictícios).
// `color` é a bolinha de cada pessoa na lista de quem pagou (tela /pago).
// Os valores não ficam aqui: você paga a sua parte (calculada na conferência); as demais
// pessoas dividem o restante da conta.
export const paymentStatus = {
  payments: [
    { userId: 'me', color: '#7DFF9B' },
    { userId: 'u1', color: '#7DF3FF' },
    { userId: 'u4', color: '#B07DFE' },
    { userId: 'u2', color: '#FF8C7D' },
  ],
}
