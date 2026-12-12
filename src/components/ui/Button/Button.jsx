import styles from './Button.module.css'

/**
 * Botão base do protótipo.
 * @param {'primary' | 'secondary'} variant
 */
export default function Button({ variant = 'primary', type = 'button', className = '', ...props }) {
  const classes = [styles.button, styles[variant], className].filter(Boolean).join(' ')
  return <button type={type} className={classes} {...props} />
}
