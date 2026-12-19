import almoco from '@/assets/characters/almoco.svg'
import almocoMarkup from '@/assets/characters/almoco.svg?raw'
import aniversario from '@/assets/characters/aniversario.svg'
import aniversarioMarkup from '@/assets/characters/aniversario.svg?raw'
import churrasco from '@/assets/characters/churrasco.svg'
import churrascoMarkup from '@/assets/characters/churrasco.svg?raw'
import estrela from '@/assets/characters/estrela.svg'
import estrelaMarkup from '@/assets/characters/estrela.svg?raw'
import pizza from '@/assets/characters/pizza.svg'
import pizzaMarkup from '@/assets/characters/pizza.svg?raw'

/**
 * Personagens possíveis de uma jornada. Cada jornada recebe um, sorteado quando começa,
 * que a acompanha até o fim; em alguns momentos ele dita a forma ou a cor da tela.
 * - src: o desenho como imagem (parado); markup: o mesmo SVG em texto, para animar os olhos;
 * - color: cor do corpo;
 * - shape: forma do corpo (para telas que desenham a forma sem os olhos);
 * - width/height: tamanho do desenho no Figma (a estrela é um pouco maior que os outros).
 */
export const CHARACTERS = [
  {
    id: 'almoco',
    src: almoco,
    markup: almocoMarkup,
    color: '#ffeb92',
    shape: 'circle',
    width: 150,
    height: 150,
  },
  {
    id: 'estrela',
    src: estrela,
    markup: estrelaMarkup,
    color: '#7df3ff',
    shape: 'star',
    width: 175,
    height: 184,
  },
  {
    id: 'pizza',
    src: pizza,
    markup: pizzaMarkup,
    color: '#c5a4f6',
    shape: 'arch',
    width: 150,
    height: 150,
  },
  {
    id: 'aniversario',
    src: aniversario,
    markup: aniversarioMarkup,
    color: '#9cf6c6',
    shape: 'circle',
    width: 150,
    height: 150,
  },
  {
    id: 'churrasco',
    src: churrasco,
    markup: churrascoMarkup,
    color: '#ff8c80',
    shape: 'rounded-square',
    width: 150,
    height: 150,
  },
]

const STORAGE_KEY = 'split:character'
let startedThisLoad = false

function pickRandom() {
  const character = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)]
  sessionStorage.setItem(STORAGE_KEY, character.id)
}

/**
 * Personagem da jornada mostrada na home. Uma jornada nova (ainda sem personagem na sessão,
 * ou aberta por ?jornada=1 / ?jornada=2) sorteia um; ao voltar para a home no meio da
 * jornada, continua o mesmo.
 * @param {string | null} journeyParam O ?jornada= da URL.
 */
export function startCharacter(journeyParam) {
  // o sorteio pelo parâmetro acontece uma vez por carregamento (o StrictMode chama duas vezes)
  const isNewJourney = journeyParam && !startedThisLoad
  if (isNewJourney || !sessionStorage.getItem(STORAGE_KEY)) {
    startedThisLoad = true
    pickRandom()
  }
  return getCharacter()
}

/** Personagem da jornada atual; sem nenhum na sessão (ex.: link direto), o primeiro. */
export function getCharacter() {
  const id = sessionStorage.getItem(STORAGE_KEY)
  return CHARACTERS.find((character) => character.id === id) ?? CHARACTERS[0]
}
