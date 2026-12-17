import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './index.css'
import { instalarPase } from './lib/sesion'
import { SesionZoho } from './components/SesionZoho'

// "Entrar con Zoho": agrega el pase a las llamadas a las funciones (docs/DISENO_AUTH_ZOHO.md).
instalarPase()

ReactDOM.createRoot(document.getElementById('app')!).render(
  <React.StrictMode>
    <App />
    <SesionZoho />
  </React.StrictMode>,
)
