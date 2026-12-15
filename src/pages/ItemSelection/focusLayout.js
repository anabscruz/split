// Cálculos da transição de foco: o item clicado vai para o centro e os demais se afastam.

const FOCUS_MAX_WIDTH = 256 // largura do item em foco no Figma
const FOCUS_MAX_HEIGHT = 220 // limite de altura para itens altos (garrafas, latas)
const SHEET_SPACE = 309 // altura ocupada pelo card de detalhes na base da tela (px)
const FOCUS_Y_OFFSET = 16 // ajuste fino para bater com a posição do Figma
const EXPANDED_SHEET_EXTRA = 112 // quanto o card cresce com a lista de pessoas: o item sobe metade disso
const PUSH_DISTANCE = 720 // quanto os outros itens se afastam (px), o suficiente para sair da tela

/**
 * Transform que leva um item da sua posição no mural ao centro do espaço acima do card.
 * @param origin Posição (centro) do item no mural.
 * @param snapshot Pan e área visível no momento do foco.
 * @param size Largura e altura do item, sem escala.
 * @param offsetX Deslocamento horizontal extra (px), usado no swipe entre itens.
 */
export function getCenterTransform(origin, snapshot, size, isSheetExpanded = false, offsetX = 0) {
  const targetX = snapshot.viewportWidth / 2 - snapshot.panX
  const sheetSpace = SHEET_SPACE + (isSheetExpanded ? EXPANDED_SHEET_EXTRA : 0)
  const targetY = (snapshot.viewportHeight - sheetSpace) / 2 + FOCUS_Y_OFFSET - snapshot.panY
  return {
    x: targetX - origin.left + offsetX,
    y: targetY - origin.top,
    scale: Math.min(FOCUS_MAX_WIDTH / size.width, FOCUS_MAX_HEIGHT / size.height),
  }
}

/**
 * Calcula os transforms de cada item para o estado de foco.
 * @param snapshot Foto do momento do clique: posição do pan, tamanho da área visível e do item.
 * @param positions Posição (centro) de cada item no mural, por id.
 * @param isSheetExpanded Se o card de detalhes está aberto com a lista de pessoas.
 */
export function getFocusTransforms(focusedId, snapshot, positions, isSheetExpanded = false) {
  const origin = positions[focusedId]
  const size = { width: snapshot.itemWidth, height: snapshot.itemHeight }

  const transforms = {}
  for (const [id, position] of Object.entries(positions)) {
    if (id === focusedId) {
      transforms[id] = getCenterTransform(origin, snapshot, size, isSheetExpanded)
      continue
    }
    // empurra para longe do item em foco, na direção em que cada um já está
    const dx = position.left - origin.left
    const dy = position.top - origin.top
    const length = Math.hypot(dx, dy) || 1
    transforms[id] = {
      x: (dx / length) * PUSH_DISTANCE,
      y: (dy / length) * PUSH_DISTANCE,
      scale: 1,
    }
  }
  return transforms
}
