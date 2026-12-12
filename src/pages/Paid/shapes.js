import Matter from 'matter-js'

const { Bodies, Body } = Matter

// Tamanho das formas: a ÁREA é proporcional ao valor pago (é assim que o olho compara tamanhos).
const MAX_RADIUS = 80 // raio de um círculo de quem pagou o maior valor (px)
const MIN_RADIUS = 34 // limite inferior, para a foto e o valor sempre caberem

// Cada forma é ajustada depois de criada para ter a mesma área de um círculo de raio
// `equivalentRadius`, então formas diferentes com o mesmo valor ocupam o mesmo espaço.
const SHAPES = {
  blob: {}, // forma ondulada da home: fisicamente é um círculo
  circle: {},
  pentagon: { sides: 5, chamfer: 0.2 },
  triangle: { sides: 3, chamfer: 0.22 },
}

const BODY_OPTIONS = {
  restitution: 0.35, // quanto quica
  friction: 0.4,
  frictionAir: 0.012,
  density: 0.002,
}

/** Raio de círculo equivalente para um valor, dado o maior valor pago. */
export function radiusForAmount(amount, maxAmount) {
  return Math.max(MIN_RADIUS, MAX_RADIUS * Math.sqrt(amount / maxAmount))
}

/**
 * Cria o corpo físico de uma forma e o desenho correspondente.
 * O desenho (`path`) é gerado a partir dos vértices do próprio corpo,
 * então o que se vê é exatamente o que colide.
 * @param {number} equivalentRadius Tamanho da forma (ver radiusForAmount).
 */
export function createShape(kind, x, y, equivalentRadius) {
  const spec = SHAPES[kind]
  const radius = equivalentRadius
  let body

  if (spec.sides) {
    body = Bodies.polygon(x, y, spec.sides, radius, {
      ...BODY_OPTIONS,
      chamfer: { radius: radius * spec.chamfer },
    })
    // gira 90° para ficar com a ponta para cima e a base reta, como no Figma
    Body.rotate(body, Math.PI / 2)
  } else {
    body = Bodies.circle(x, y, radius, BODY_OPTIONS)
  }

  // escala para a área ficar igual à do círculo equivalente
  const scale = Math.sqrt((Math.PI * equivalentRadius ** 2) / body.area)
  Body.scale(body, scale, scale)

  const baseAngle = body.angle
  const points = body.vertices.map((vertex) => ({
    x: vertex.x - body.position.x,
    y: vertex.y - body.position.y,
  }))
  const extent = Math.ceil(Math.max(...points.map((p) => Math.hypot(p.x, p.y))))

  return {
    body,
    baseAngle,
    size: extent * 2,
    // foto e texto acompanham o tamanho (no Figma: foto de 46px numa forma de raio ~80)
    avatarSize: Math.round(Math.max(26, equivalentRadius * 0.58)),
    fontSize: Math.round(Math.max(12, equivalentRadius * 0.2)),
    path: spec.sides
      ? `M${points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join('L')}Z`
      : null,
    isBlob: kind === 'blob',
  }
}
