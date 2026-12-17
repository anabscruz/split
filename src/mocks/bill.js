// Dados gerais da conta usada nas telas de conferência e pagamento.
// A história segue a foto da nota (src/assets/photos/receipt.jpg): almoço de 7 pessoas.
// Quatro usam o app (Você, Lucas, Bruna e Ana, em ./users.js) e três não:
// a pessoa que divide a costela com o Lucas, o filho da Bruna e mais uma.
// Os itens consumidos ficam em ./items.json: um por produto, com a quantidade da nota
// e o valor unitário. Ao adicionar, cada pessoa escolhe quantas unidades consumiu.
// Subtotal: R$ 479,90 (o sorvete saiu de cortesia, como o desconto da nota; pão e refis,
// também cortesia na nota, nem entram). Com 12% de serviço: R$ 537,49, o total da nota.
export const bill = {
  id: 'almoco-em-familia',
  title: 'Almoço em família',
  // a nota ainda não foi enviada: é a jornada 1 (quem envia a nota e paga primeiro).
  // Com true, é a jornada 2: quem entra no grupo já vê o valor e vai direto à conferência.
  // Para testar sem mudar aqui, abra a home com ?jornada=1 ou ?jornada=2.
  isScanned: false,
  // na jornada 2, quem enviou a nota: já pagou a parte dele antes de você chegar
  // (a linha embaixo do header começa com esse valor e a forma dele já está em /pago)
  sentBy: 'u1',
  // pessoas no almoço que não usam o app (o "+3" ao lado dos avatares): 4 + 3 = 7 lugares
  guestsWithoutApp: 3,
  // itens que já estariam na sua conta ao abrir a conferência, por exemplo:
  // { itemId: 'fries', sharedWith: ['u1', 'u2'] }
  // { itemId: 'cha-de-limao', quantity: 2 }
  // Vazio: sua parte começa em R$ 0.
  initialSelection: [],
  // o que as outras pessoas estão fazendo nos itens agora, na conferência:
  // - editingBy: alguém está com o item aberto ("Bruna está editando");
  // - ownerIds: o item já está na conta dessas pessoas.
  // Em ambos os casos o item fica esmaecido e você não consegue abri-lo, e ele conta
  // como da pessoa no que ela paga em /pago.
  // Lucas pediu a costela para ele e para quem não usa o app; o frango infantil é do
  // filho da Bruna; a Sprite é da Ana.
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
