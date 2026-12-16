const firstName = (person) => person.name.split(' ')[0]

/**
 * Tag de cada item na conferência: quem está editando ou de quem ele já é.
 * - Outra pessoa editando: foto + "{nome} está editando"; o item fica desabilitado.
 * - Na conta de outras pessoas: foto + nome ("Lucas", "Lucas e mais 1"); desabilitado.
 * - Na sua conta: sua foto + "Você", ou "Você e mais N" quando dividido.
 * @returns {{ [itemId]: { avatar, label, description, disabled } }} (description: para leitores de tela)
 */
export function getItemTags({ items, othersActivity = [], selectedIds, sharesByItem, people }) {
  const byId = Object.fromEntries(people.others.map((person) => [person.id, person]))
  const tags = {}

  for (const activity of othersActivity) {
    if (activity.editingBy) {
      const editor = byId[activity.editingBy]
      tags[activity.itemId] = {
        avatar: editor.avatar,
        label: `${firstName(editor)} está editando`,
        description: `${firstName(editor)} está editando, indisponível`,
        disabled: true,
      }
    } else if (activity.ownerIds?.length) {
      const [first, ...rest] = activity.ownerIds.map((id) => byId[id])
      tags[activity.itemId] = {
        avatar: first.avatar,
        label: rest.length ? `${firstName(first)} e mais ${rest.length}` : firstName(first),
        description: `na conta de ${[first, ...rest].map(firstName).join(', ')}, indisponível`,
        disabled: true,
      }
    }
  }

  for (const item of items) {
    if (!selectedIds.has(item.id) || tags[item.id]) continue
    const sharedCount = sharesByItem[item.id]?.length ?? 0
    tags[item.id] = {
      avatar: people.currentUser.avatar,
      label: sharedCount ? `Você e mais ${sharedCount}` : 'Você',
      description: sharedCount
        ? `na sua conta, dividido com mais ${sharedCount} ${sharedCount === 1 ? 'pessoa' : 'pessoas'}`
        : 'na sua conta',
      disabled: false,
    }
  }

  return tags
}
