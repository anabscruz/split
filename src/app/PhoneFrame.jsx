import { useEffect, useRef, useState } from 'react'
import styles from './PhoneFrame.module.css'

// O app é desenhado num frame de 402 × 874 (iPhone 17 no Figma); a moldura tem 12px de borda.
const SCREEN = { width: 402, height: 874 }
const BEZEL = 12
const FRAME = { width: SCREEN.width + BEZEL * 2, height: SCREEN.height + BEZEL * 2 }
const MARGIN = 32 // espaço mínimo em volta do celular, em px

/** Quanto o celular encolhe para caber inteiro na janela (nunca aumenta). */
function getScale() {
  return Math.min(
    1,
    (window.innerHeight - MARGIN * 2) / FRAME.height,
    (window.innerWidth - MARGIN * 2) / FRAME.width,
  )
}

/**
 * Emulador de celular para apresentar o protótipo numa tela grande: o app roda num iframe
 * do tamanho do iPhone, então altura de tela, rolagem e elementos fixos funcionam como no
 * aparelho. O iframe abre o mesmo endereço (ex.: /?jornada=1) e, lá dentro, o app aparece
 * sem moldura.
 */
export default function PhoneFrame({ src }) {
  const [scale, setScale] = useState(getScale)
  const iframeRef = useRef(null)

  useEffect(() => {
    const onResize = () => setScale(getScale())
    window.addEventListener('resize', onResize)
    return () => window.removeEventListener('resize', onResize)
  }, [])

  // atalhos do protótipo (ex.: R para rever a tela de pago) funcionam mesmo sem ter
  // clicado no celular: a tecla é repassada para o app lá dentro
  useEffect(() => {
    const onKeyDown = (event) => {
      const app = iframeRef.current?.contentWindow
      if (!app) return
      app.dispatchEvent(
        new app.KeyboardEvent('keydown', {
          key: event.key,
          ctrlKey: event.ctrlKey,
          metaKey: event.metaKey,
        }),
      )
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  return (
    <div className={styles.page}>
      {/* ocupa o tamanho já reduzido, para o celular ficar centralizado */}
      <div
        className={styles.slot}
        style={{ width: FRAME.width * scale, height: FRAME.height * scale }}
      >
        <div
          className={styles.phone}
          style={{
            width: FRAME.width,
            height: FRAME.height,
            padding: BEZEL,
            transform: `scale(${scale})`,
          }}
        >
          <iframe
            ref={iframeRef}
            className={styles.screen}
            src={src}
            title="Protótipo do Split"
            width={SCREEN.width}
            height={SCREEN.height}
          />
        </div>
      </div>
    </div>
  )
}
