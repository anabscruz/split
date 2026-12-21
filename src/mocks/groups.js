// Grupos recentes de quem está usando o app (dados fictícios), mostrados no menu, do mais
// recente para o mais antigo. Cada grupo tem o seu personagem (ver groupsWithCharacters).
// - current: a conta desta jornada. O menu só aparece depois do pagamento, então ela já
//   está finalizada;
// - status: 'invite' (convite novo), 'open' (conta aberta) ou 'closed' (conta finalizada).
export const recentGroups = [
  {
    id: 'aniversario',
    title: 'Aniversário da Bia',
    people: 15,
    status: 'invite',
    character: 'aniversario',
  },
  {
    id: 'almoco',
    title: 'Almoço em família',
    people: 4,
    status: 'closed',
    character: 'almoco',
    current: true,
  },
  {
    id: 'happy-hour',
    title: 'Happy hour da firma',
    people: 4,
    status: 'open',
    character: 'estrela',
  },
  { id: 'pizzaria', title: 'Pizzaria de sexta', people: 4, status: 'closed', character: 'pizza' },
  {
    id: 'churrasco',
    title: 'Churrasco de domingo',
    people: 8,
    status: 'open',
    character: 'churrasco',
  },
]
