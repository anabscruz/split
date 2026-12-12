// Distribui os itens num "mural" maior que a tela, inspirado no Figma.
// O mural é uma grade de células com variação aleatória (mas sempre igual a cada carregamento)
// para os itens parecerem soltos, e linhas alternadas deslocadas meia célula.

const COLUMNS = 3
const CELL_WIDTH = 230
const CELL_HEIGHT = 210
const PADDING = 110 // margem entre a borda do mural e o centro dos itens da borda
const JITTER = 36 // deslocamento máximo de cada item dentro da célula (px)

// Pseudo-aleatório determinístico: o mesmo índice gera sempre o mesmo número entre -1 e 1.
function noise(seed) {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return (x - Math.floor(x)) * 2 - 1
}

export function getItemPosition(index) {
  const column = index % COLUMNS
  const row = Math.floor(index / COLUMNS)
  const rowShift = row % 2 === 1 ? CELL_WIDTH / 2 : 0

  return {
    left: PADDING + column * CELL_WIDTH + rowShift + noise(index + 1) * JITTER,
    top: PADDING + row * CELL_HEIGHT + noise(index + 101) * JITTER,
  }
}

/** Tamanho total do mural para `count` itens (px). */
export function getWorldSize(count) {
  const rows = Math.max(1, Math.ceil(count / COLUMNS))
  return {
    width: PADDING * 2 + (COLUMNS - 1) * CELL_WIDTH + CELL_WIDTH / 2,
    height: PADDING * 2 + (rows - 1) * CELL_HEIGHT,
  }
}

/** Duração e atraso da flutuação de cada item, variando para não se moverem em sincronia. */
export function getFloatTiming(index) {
  return {
    '--float-duration': `${6 + (noise(index + 201) + 1) * 2.5}s`,
    '--float-delay': `${noise(index + 301) * 4}s`,
  }
}
