import archDark from '@/assets/shapes/arch-dark.svg'
import starDark from '@/assets/shapes/star-dark.svg'
import triangleDark from '@/assets/shapes/triangle-dark.svg'

/**
 * Formas escuras do fundo da home. As posições ficam no Home.module.css; o giro fica aqui
 * porque a tela de leitura continua o movimento delas como balões a partir desse ângulo.
 */
export const HOME_SHAPES = [
  { id: 'triangle', src: triangleDark, rotate: 16.38 },
  { id: 'star', src: starDark, rotate: 0 },
  { id: 'arch', src: archDark, rotate: 30 },
]
