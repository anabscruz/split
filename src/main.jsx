import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
import PhoneFrame from '@/app/PhoneFrame'
import '@fontsource-variable/inter'
import '@/styles/global.css'

// Numa tela grande (ex.: apresentação), o app abre dentro de um emulador de celular.
// Dentro do emulador, no celular de verdade ou com ?moldura=0, o app aparece sozinho.
const isInsideFrame = window.self !== window.top
const wantsFrame =
  !isInsideFrame &&
  new URLSearchParams(window.location.search).get('moldura') !== '0' &&
  window.matchMedia('(min-width: 600px)').matches

createRoot(document.getElementById('root')).render(
  <StrictMode>{wantsFrame ? <PhoneFrame src={window.location.href} /> : <App />}</StrictMode>,
)
