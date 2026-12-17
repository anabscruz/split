import ana from '@/assets/avatars/ana.webp'
import bruna from '@/assets/avatars/bruna.webp'
import lucas from '@/assets/avatars/lucas.webp'
import me from '@/assets/avatars/me.png'

// Id de quem está usando o app (a "Você" da lista abaixo).
export const CURRENT_USER_ID = 'me'

// Pessoas que estão no evento (dados fictícios).
export const users = [
  { id: 'u1', name: 'Lucas Santos', avatar: lucas },
  { id: 'u2', name: 'Bruna Gonçalves', avatar: bruna },
  { id: CURRENT_USER_ID, name: 'Você', avatar: me },
  { id: 'u4', name: 'Ana Silva', avatar: ana },
]
