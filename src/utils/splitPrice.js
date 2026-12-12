/**
 * Quanto cada pessoa paga de um item dividido.
 * @param {number} price Valor do item.
 * @param {number} otherPeopleCount Quantas pessoas dividem o item além de você.
 */
export function getMyShare(price, otherPeopleCount = 0) {
  return price / (1 + otherPeopleCount)
}
