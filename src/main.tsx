import { createRoot } from 'react-dom/client'
import '@fontsource/poppins/latin-500.css'
import '@fontsource/poppins/latin-600.css'
import '@fontsource-variable/roboto/wght.css'
import './tema.css'
import './app.css'
import { App } from './App'
createRoot(document.getElementById('root')!).render(<App />)
