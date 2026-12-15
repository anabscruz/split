// Dados gerais da conta usada nas telas de conferência e pagamento.
// Os itens consumidos ficam em ./items.json.
export const bill = {
  id: 'happy-hour',
  title: 'Happy hour da firma',
  progress: 0.37,
  // pessoas no evento que ainda não entraram no app (o "+5" ao lado dos avatares)
  guestsWithoutApp: 5,
  // itens que já estariam na sua conta ao abrir a conferência, por exemplo:
  // { itemId: 'batata-com-queijo-e-bacon', sharedWith: ['u1', 'u2'] }
  // Vazio: sua parte começa só com o couvert.
  initialSelection: [],
  fees: {
    coverCharge: 15, // couvert artístico, por pessoa
    serviceRate: 0.1, // taxa de serviço sobre o consumo
  },
}
