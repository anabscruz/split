import styles from './Button.module.css'

/**
 * Botão padrão do projeto. Use sempre ele, para todos os botões terem
 * a mesma fonte, peso, cores, cantos e respostas ao toque.
 *
 * @param {'primary' | 'secondary' | 'outline'} [variant] primary: verde; secondary: contorno verde;
 *   outline: contorno branco sobre preto.
 * @param {'lg' | 'md' | 'sm'} [size] lg: 51px de altura (ações principais); md: 42px (navegação do rodapé);
 *   sm: 35px, texto 16px.
 * @param {string} [icon] Ícone depois do texto (ou sozinho, sem texto — aí informe aria-label).
 * @param {boolean} [fullWidth] Ocupa toda a largura disponível.
 */
export default function Button({
  variant = 'primary',
  size = 'lg',
  icon,
  fullWidth = false,
  type = 'button',
  className = '',
  children,
  ...props
}) {
  const classes = [
    styles.button,
    styles[variant],
    styles[size],
    fullWidth && styles.fullWidth,
    !children && styles.iconOnly,
    className,
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <button type={type} className={classes} {...props}>
      {children}
      {icon && <img src={icon} alt="" width="17" height="13" className={styles.icon} />}
    </button>
  )
}
