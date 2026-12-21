// Grupos recentes de quem está usando o app (dados fictícios), mostrados no menu.
// O primeiro é a conta desta jornada; cada grupo tem o seu personagem (ver groupsWithCharacters).
// status: 'invite' (convite novo), 'open' (conta aberta) ou 'closed' (conta finalizada)
export const recentGroups = [
  { id: 'almoco', title: 'Almoço em família', people: 4, status: 'invite', character: 'almoco' },
  {
    id: 'happy-hour',
    title: 'Happy hour da firma',
    people: 4,
    status: 'open',
    character: 'estrela',
  },
  { id: 'pizzaria', title: 'Pizzaria de sexta', people: 4, status: 'closed', character: 'pizza' },
  {
    id: 'aniversario',
    title: 'Aniversário da Bia',
    people: 15,
    status: 'closed',
    character: 'aniversario',
  },
  {
    id: 'churrasco',
    title: 'Churrasco de domingo',
    people: 8,
    status: 'open',
    character: 'churrasco',
  },
]
