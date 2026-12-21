// Quem já pagou a conta, na ordem em que os pagamentos chegam (dados fictícios).
// `color` é a bolinha de cada pessoa na lista de quem pagou (tela /pago); `shape` é a
// forma da confirmação do Pix (a sua é o círculo verde).
// Os valores não ficam aqui: você paga a sua parte (calculada na conferência); as demais
// pessoas dividem o restante da conta.
export const paymentStatus = {
  payments: [
    { userId: 'me', shape: 'circle', color: '#7DFF9B' },
    { userId: 'u1', shape: 'blob', color: '#7DF3FF' },
    { userId: 'u4', shape: 'triangle', color: '#B07DFE' },
    { userId: 'u2', shape: 'pentagon', color: '#FF8C7D' },
  ],
}
