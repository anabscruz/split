// Dados gerais da conta usada nas telas de conferência e pagamento.
// Os itens consumidos ficam em ./items.json: um por produto, com a quantidade da nota
// e o valor unitário. Ao adicionar, cada pessoa escolhe quantas unidades consumiu.
// Subtotal: R$ 519,80 em 12 unidades.
export const bill = {
  id: 'happy-hour',
  title: 'Almoço em família',
  // a nota ainda não foi escaneada: é o primeiro acesso ao grupo, então o valor da conta
  // não é conhecido. Depois do escaneamento (true), quem entra no grupo já vê o valor na home.
  isScanned: false,
  // fração da conta já paga (a linha embaixo do header): ninguém pagou ainda.
  // Na tela /pago ela cresce conforme as formas de quem pagou vão caindo.
  progress: 0,
  // pessoas no evento que ainda não entraram no app (o "+5" ao lado dos avatares)
  guestsWithoutApp: 5,
  // itens que já estariam na sua conta ao abrir a conferência, por exemplo:
  // { itemId: 'fries', sharedWith: ['u1', 'u2'] }
  // { itemId: 'cha-de-limao', quantity: 2 }
  // Vazio: sua parte começa em R$ 0.
  initialSelection: [],
  // o que as outras pessoas estão fazendo nos itens agora, na conferência:
  // - editingBy: alguém está com o item aberto ("Bruna está editando");
  // - ownerIds: o item já está na conta dessas pessoas.
  // Em ambos os casos o item fica esmaecido e você não consegue abri-lo.
  othersActivity: [
    { itemId: 'kids-chicken', editingBy: 'u2' },
    { itemId: 'jr-f2-board', ownerIds: ['u1'] },
    { itemId: 'sprite', ownerIds: ['u4'] },
  ],
  // sua parte = seu consumo + taxas
  fees: {
    coverCharge: 0, // couvert artístico, por pessoa (0 = sem couvert)
    serviceRate: 0.12, // taxa de serviço sobre o consumo
  },
}
