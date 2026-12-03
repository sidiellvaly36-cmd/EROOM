import { lazy, Suspense, useEffect, useMemo, useState } from 'react'
import './App.css'
import { measurePageResources, calculateReduction } from './utils/performance'
import type { PageMeasurement } from './types/performance'
import Navigation from './components/Navigation'
import PerformanceDashboard from './components/PerformanceDashboard'

const Home = lazy(() => import('./pages/Home'))
const Explore = lazy(() => import('./pages/Explore'))
const Resources = lazy(() => import('./pages/Resources'))
const Impact = lazy(() => import('./pages/Impact'))

const pages = [
  { id: 'home', label: 'Home', path: '/' },
  { id: 'explore', label: 'Explore', path: '/explore' },
  { id: 'resources', label: 'Resources', path: '/resources' },
  { id: 'impact', label: 'Impact', path: '/impact' },
] as const

type PageId = (typeof pages)[number]['id']

function getPageId(): PageId {
  return pages.find((page) => page.path === window.location.pathname)?.id ?? 'home'
}

export default function App() {
  const [pageId, setPageId] = useState<PageId>(getPageId)
  const [measurements, setMeasurements] = useState<Record<PageId, PageMeasurement>>(
    {} as Record<PageId, PageMeasurement>,
  )

  useEffect(() => {
    const handleNavigation = () => setPageId(getPageId())
    window.addEventListener('popstate', handleNavigation)
    return () => window.removeEventListener('popstate', handleNavigation)
  }, [])

  useEffect(() => {
    const timer = window.setTimeout(() => {
      setMeasurements((current) => ({
        ...current,
        [pageId]: measurePageResources(pageId),
      }))
    }, 900)
    return () => window.clearTimeout(timer)
  }, [pageId])

  const navigate = (path: string) => {
    window.history.pushState({}, '', path)
    setPageId(getPageId())
    window.scrollTo({ top: 0 })
  }

  const index = pages.findIndex((page) => page.id === pageId)
  const previous = index > 0 ? measurements[pages[index - 1].id] : undefined
  const reduction = useMemo(
    () => calculateReduction(previous, measurements[pageId]),
    [previous, measurements, pageId],
  )

  const Page =
    pageId === 'home' ? Home :
    pageId === 'explore' ? Explore :
    pageId === 'resources' ? Resources : Impact

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">Skip to main content</a>
      <Navigation pages={[...pages]} activeId={pageId} onNavigate={navigate} />
      <main id="main-content" tabIndex={-1}>
        <Suspense fallback={<div className="loading" role="status">Loading lightweight view...</div>}>
          <Page />
        </Suspense>
        <PerformanceDashboard
          pageLabel={pages[index].label}
          current={measurements[pageId]}
          previous={previous}
          reduction={reduction}
        />
      </main>
      <footer className="footer">
        <span>EROOM 2026</span>
        <span>Less Weight. More Web.</span>
      </footer>
    </div>
  )
}
