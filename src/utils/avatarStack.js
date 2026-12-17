// Quantas fotos cabem lado a lado antes de virarem um "+N" (home e tela de leitura).
export const MAX_AVATARS = 5

/**
 * Fotos de quem está na divisão: até MAX_AVATARS; o restante vira um círculo "+N".
 * Ex.: 12 pessoas → 5 fotos e "+7"; 4 pessoas → 4 fotos e nada mais.
 */
export function getAvatarStack(users, max = MAX_AVATARS) {
  return { visible: users.slice(0, max), hiddenCount: Math.max(users.length - max, 0) }
}
