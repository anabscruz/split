// Cálculos da transição de foco: o item clicado vai para o centro e os demais se afastam.

const FOCUS_MAX_WIDTH = 256 // largura do item em foco no Figma
const FOCUS_MAX_HEIGHT = 220 // limite de altura para itens altos (garrafas, latas)
const SHEET_BOTTOM = 24 // distância do card de detalhes até a base da tela (px)
const DEFAULT_SHEET_HEIGHT = 285 // altura do card antes de ele ser medido (px)
const TOP_GAP = 16 // espaço mínimo entre o header e o item (px)
const SHEET_GAP = 24 // espaço mínimo entre o item e o card (px)
const MIN_FOCUS_HEIGHT = 96 // com o card muito alto, o item encolhe até no máximo esta altura
const TOP_SHARE = 0.25 // parte da sobra de espaço que fica acima do item (o resto fica abaixo)
const PUSH_DISTANCE = 720 // quanto os outros itens se afastam (px), o suficiente para sair da tela

/**
 * Transform que leva um item da sua posição no mural ao espaço livre entre o header e o
 * card, mais perto do header. Quando o card cresce (lista de pessoas aberta), o item sobe junto e,
 * se não couber, encolhe: nunca fica por baixo do card.
 * @param origin Posição (centro) do item no mural.
 * @param snapshot Pan e área visível no momento do foco.
 * @param size Largura e altura do item, sem escala.
 * @param sheetHeight Altura atual do card de detalhes (px); sem ela, usa a do card fechado.
 * @param offsetX Deslocamento horizontal extra (px), usado no swipe entre itens.
 */
export function getCenterTransform(origin, snapshot, size, sheetHeight, offsetX = 0) {
  const sheetTop = snapshot.viewportHeight - SHEET_BOTTOM - (sheetHeight ?? DEFAULT_SHEET_HEIGHT)
  const areaBottom = sheetTop - SHEET_GAP
  const available = Math.max(areaBottom - TOP_GAP, MIN_FOCUS_HEIGHT)
  const scale = Math.min(
    FOCUS_MAX_WIDTH / size.width,
    FOCUS_MAX_HEIGHT / size.height,
    available / size.height,
  )
  // a sobra de espaço fica mais embaixo que em cima: o item fica perto do header, como no Figma
  const height = size.height * scale
  const top = TOP_GAP + (available - height) * TOP_SHARE
  const targetX = snapshot.viewportWidth / 2 - snapshot.panX
  const targetY = top + height / 2 - snapshot.panY
  return {
    x: targetX - origin.left + offsetX,
    y: targetY - origin.top,
    scale,
  }
}

/**
 * Calcula os transforms de cada item para o estado de foco.
 * @param snapshot Foto do momento do clique: posição do pan, tamanho da área visível e do item.
 * @param positions Posição (centro) de cada item no mural, por id.
 * @param sheetHeight Altura atual do card de detalhes (px).
 */
export function getFocusTransforms(focusedId, snapshot, positions, sheetHeight) {
  const origin = positions[focusedId]
  const size = { width: snapshot.itemWidth, height: snapshot.itemHeight }

  const transforms = {}
  for (const [id, position] of Object.entries(positions)) {
    if (id === focusedId) {
      transforms[id] = getCenterTransform(origin, snapshot, size, sheetHeight)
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
