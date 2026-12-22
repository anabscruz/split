/**
 * Superfície de um líquido num recipiente, desenhada num <path> de SVG a cada quadro.
 *
 * A superfície é uma fileira de colunas presas ao nível do líquido por molas, e cada
 * coluna puxa as vizinhas: um empurrão vira ondas que se espalham, batem nas paredes, voltam
 * e perdem força aos poucos. Cada pagamento é um despejo: o nível sobe acompanhando o fluxo
 * (rápido no começo, assentando no fim), a superfície se agita onde o líquido cai e o volume
 * todo balança de um lado para o outro até parar.
 */

const COLUMNS = 36
const TENSION = 0.03 // força que puxa cada coluna de volta ao nível
const DAMPING = 0.035 // quanto o movimento perde por quadro
const SPREAD = 0.22 // quanto cada coluna puxa as vizinhas (velocidade das ondas)
const SPREAD_PASSES = 4
const POUR_RATE = 0.045 // fração do que falta subir a cada quadro (o fluxo do despejo)
const SPLASH = 0.9 // força do líquido caindo na superfície, por unidade de altura subida
const SLOSH = 0.035 // balanço do volume todo, por unidade de altura subida
const RIPPLE = 0.012 // agitação leve com o líquido parado (em unidades do desenho)
const STEP = 1000 / 60

/**
 * @param {SVGPathElement} path Onde desenhar o líquido (preenchido na cor dele).
 * @param {{ width: number, height: number, headroom: number, reducedMotion: boolean }} box
 *   Tamanho do desenho; headroom: folga acima e abaixo, para as ondas não aparecerem com o
 *   recipiente vazio ou cheio.
 * @returns {{ fill(progress: number): void, stop(): void }}
 */
export function createLiquid(path, { width, height, headroom, reducedMotion }) {
  const heights = new Float32Array(COLUMNS) // deslocamento de cada coluna em relação ao nível
  const speeds = new Float32Array(COLUMNS)
  const pull = new Float32Array(COLUMNS)
  const empty = height + headroom
  const full = -headroom
  let level = empty // y da superfície em repouso (cresce para baixo)
  let target = empty
  let pourAt = 0.3 // onde o líquido cai, em fração da largura
  let frame = null
  let last = 0
  let pending = 0

  const levelFor = (progress) => empty + (full - empty) * Math.min(Math.max(progress, 0), 1)

  function step() {
    // o nível acompanha o fluxo do despejo
    const rise = (target - level) * POUR_RATE
    level += rise
    if (rise < -0.01) {
      // o líquido que cai empurra a superfície para baixo onde ele chega...
      const center = pourAt * (COLUMNS - 1)
      for (let i = 0; i < COLUMNS; i++) {
        const distance = (i - center) / 2.2
        speeds[i] -= rise * SPLASH * Math.exp(-distance * distance) * (0.6 + Math.random() * 0.8)
      }
      // ...e o volume que entra de um lado faz tudo balançar (primeiro modo do recipiente)
      for (let i = 0; i < COLUMNS; i++) {
        speeds[i] -=
          rise * SLOSH * Math.cos((Math.PI * i) / (COLUMNS - 1)) * (pourAt < 0.5 ? 1 : -1)
      }
    }

    // um tremor mínimo, para a superfície nunca ficar congelada
    speeds[Math.floor(Math.random() * COLUMNS)] += (Math.random() - 0.5) * RIPPLE * height * 0.05

    for (let i = 0; i < COLUMNS; i++) {
      speeds[i] += -TENSION * heights[i] - DAMPING * speeds[i]
      heights[i] += speeds[i]
    }
    // as ondas passam de coluna em coluna; nas pontas (as paredes) elas voltam
    for (let pass = 0; pass < SPREAD_PASSES; pass++) {
      for (let i = 0; i < COLUMNS; i++) {
        pull[i] = 0
        if (i > 0) pull[i] += SPREAD * (heights[i - 1] - heights[i])
        if (i < COLUMNS - 1) pull[i] += SPREAD * (heights[i + 1] - heights[i])
      }
      for (let i = 0; i < COLUMNS; i++) {
        speeds[i] += pull[i]
        heights[i] += pull[i]
      }
    }
  }

  function draw() {
    const x = (i) => ((i / (COLUMNS - 1)) * width).toFixed(1)
    const y = (i) => (level + heights[i]).toFixed(1)
    // curva suave: passa pelo meio de cada par de colunas, com a coluna como controle
    let d = `M ${x(0)} ${y(0)}`
    for (let i = 1; i < COLUMNS - 1; i++) {
      const midX = (((i + 0.5) / (COLUMNS - 1)) * width).toFixed(1)
      const midY = (level + (heights[i] + heights[i + 1]) / 2).toFixed(1)
      d += ` Q ${x(i)} ${y(i)} ${midX} ${midY}`
    }
    const bottom = (height + headroom * 3).toFixed(1)
    d += ` L ${x(COLUMNS - 1)} ${y(COLUMNS - 1)} L ${width} ${bottom} L 0 ${bottom} Z`
    path.setAttribute('d', d)
  }

  function loop(now) {
    // passos fixos de simulação, qualquer que seja a taxa de quadros da tela
    pending = Math.min(pending + (last ? now - last : STEP), STEP * 4)
    last = now
    while (pending >= STEP) {
      step()
      pending -= STEP
    }
    draw()
    frame = requestAnimationFrame(loop)
  }

  if (!reducedMotion) frame = requestAnimationFrame(loop)
  else draw()

  return {
    fill(progress) {
      const next = levelFor(progress)
      if (next < target - 0.5) pourAt = 0.15 + Math.random() * 0.25 // cai sempre de um lado
      if (Math.random() < 0.5 && next < target - 0.5) pourAt = 1 - pourAt
      target = next
      if (reducedMotion) {
        level = target
        draw()
      }
    },
    stop() {
      if (frame) cancelAnimationFrame(frame)
    },
  }
}
