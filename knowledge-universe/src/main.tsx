import '@fontsource-variable/familjen-grotesk'
import '@fontsource-variable/atkinson-hyperlegible-next'
import '@fontsource-variable/atkinson-hyperlegible-mono'
import './styles.css'
import { createRoot } from 'react-dom/client'
import App from '@/app/App'
import { connectRepository } from '@/store/progress'
import { ErrorBoundary } from '@/ui/ErrorBoundary'

void connectRepository()
createRoot(document.getElementById('root')!).render(<ErrorBoundary><App /></ErrorBoundary>)
