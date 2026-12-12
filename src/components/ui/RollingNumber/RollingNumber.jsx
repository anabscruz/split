import styles from './RollingNumber.module.css'

const DIGITS = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '9']

/**
 * Texto em que cada dígito é uma "roleta" de 0 a 9: quando o valor muda,
 * os números rolam até o novo valor (como um contador de odômetro).
 * @param {string} value Texto já formatado, ex.: "R$ 26,20".
 */
export default function RollingNumber({ value, className = '' }) {
  const chars = [...value]

  return (
    <span className={[styles.root, className].filter(Boolean).join(' ')}>
      <span className={styles.srOnly}>{value}</span>
      <span className={styles.visual} aria-hidden="true">
        {chars.map((char, index) => {
          // chave contada da direita: as casas (unidade, dezena…) mantêm a mesma roleta
          // quando o número ganha um dígito, então só a casa nova aparece
          const key = chars.length - index
          const digit = DIGITS.indexOf(char)
          if (digit === -1) {
            return (
              <span key={`c${key}`} className={styles.char}>
                {char === ' ' || char === ' ' ? ' ' : char}
              </span>
            )
          }
          return (
            <span key={`d${key}`} className={styles.digit}>
              <span className={styles.reel} style={{ '--digit': digit }}>
                {DIGITS.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </span>
            </span>
          )
        })}
      </span>
    </span>
  )
}
