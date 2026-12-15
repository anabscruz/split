import blobCyan from '@/assets/shapes/blob-cyan.svg'
import circleYellow from '@/assets/shapes/circle-yellow.svg'
import dropPurple from '@/assets/shapes/drop-purple.svg'

/**
 * Formas decorativas da home. As posições ficam no Home.module.css;
 * aqui fica o desenho, usado também quando elas sobem como balões (tela de leitura).
 */
export const HOME_SHAPES = [
  { id: 'circle', src: circleYellow },
  { id: 'blob', src: blobCyan },
  { id: 'drop', src: dropPurple },
  { id: 'pill', color: '#ff8c7d', radius: 159 },
]
