import { useEffect, useState } from 'react'
import './App.css'
import { measurePageResources } from './utils/performance'
import type { PageMeasurement } from './types/performance'
import Navigation from './components/Navigation'
import PerformanceDashboard from './components/PerformanceDashboard'
import Home from './pages/Home'

export default function App() {
  const [measurement, setMeasurement] = useState<PageMeasurement>()

  useEffect(() => {
    const timer = window.setTimeout(() => setMeasurement(measurePageResources('home')), 900)
    return () => window.clearTimeout(timer)
  }, [])

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Navigation />
      <main id="main-content" tabIndex={-1}>
        <Home />
        <PerformanceDashboard current={measurement} />
      </main>
      <footer className="footer">
        <span>EROOM 2026</span>
        <span>Less Weight. More Web.</span>
      </footer>
    </div>
  )
}
