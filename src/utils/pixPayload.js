// Código "Pix copia e cola" (BR Code): o mesmo texto vai no QR code.
// Os dados do recebedor são fictícios: o código tem o formato certo, mas não paga ninguém.
const RECEIVER = {
  key: '5f8c2a6e-3b1d-4e7a-9c0f-2d6b8a4e1c73',
  name: 'SPLIT PROTOTIPO',
  city: 'SAO PAULO',
}

// cada campo é ID (2 dígitos) + tamanho (2 dígitos) + valor
const field = (id, value) => `${id}${String(value.length).padStart(2, '0')}${value}`

/** CRC16-CCITT (polinômio 0x1021, início 0xFFFF), exigido no fim do BR Code. */
function crc16(text) {
  let crc = 0xffff
  for (const char of text) {
    crc ^= char.charCodeAt(0) << 8
    for (let bit = 0; bit < 8; bit++) {
      crc = crc & 0x8000 ? (crc << 1) ^ 0x1021 : crc << 1
      crc &= 0xffff
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, '0')
}

/** Monta o código Pix para pagar `amount` reais. */
export function buildPixPayload(amount, txid = 'SPLIT001') {
  const payload = [
    field('00', '01'), // versão do formato
    field('26', field('00', 'br.gov.bcb.pix') + field('01', RECEIVER.key)),
    field('52', '0000'), // categoria do recebedor
    field('53', '986'), // moeda: real
    field('54', amount.toFixed(2)),
    field('58', 'BR'),
    field('59', RECEIVER.name),
    field('60', RECEIVER.city),
    field('62', field('05', txid)),
  ].join('')
  const withCrcId = `${payload}6304`
  return withCrcId + crc16(withCrcId)
}
