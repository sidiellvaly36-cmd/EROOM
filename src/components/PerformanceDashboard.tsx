import type { PageMeasurement } from '../types/performance'
import { formatBytes } from '../utils/performance'

interface Reduction {
  status: 'PASS' | 'FAIL' | 'INSUFFICIENT DATA'
  percentage: number | null
}

export default function PerformanceDashboard({
  pageLabel,
  current,
  previous,
  reduction,
}: {
  pageLabel: string
  current?: PageMeasurement
  previous?: PageMeasurement
  reduction: Reduction
}) {
  const statusClass = reduction.status === 'PASS' ? 'pass' : reduction.status === 'FAIL' ? 'fail' : ''
  return (
    <section className="container dashboard" aria-labelledby="performance-title">
      <div className="dashboard-header">
        <h2 id="performance-title" style={{ margin: 0, fontSize: '1.1rem' }}>Performance dashboard</h2>
        <span className={`status ${statusClass}`}>{reduction.status}</span>
      </div>
      <div className="dashboard-grid">
        <div className="metric"><span>Current page</span><strong>{pageLabel}</strong></div>
        <div className="metric"><span>Transferred</span><strong>{current ? formatBytes(current.transferBytes) : 'Measuring...'}</strong></div>
        <div className="metric"><span>Requests</span><strong>{current?.requests ?? '—'}</strong></div>
        <div className="metric"><span>Reduction</span><strong>{reduction.percentage === null ? 'Insufficient data' : `${reduction.percentage.toFixed(1)}%`}</strong></div>
        <div className="metric"><span>JavaScript</span><strong>{formatBytes(current?.breakdown.javascript ?? 0)}</strong></div>
        <div className="metric"><span>CSS</span><strong>{formatBytes(current?.breakdown.css ?? 0)}</strong></div>
        <div className="metric"><span>Images</span><strong>{formatBytes(current?.breakdown.image ?? 0)}</strong></div>
        <div className="metric"><span>Previous page</span><strong>{previous ? formatBytes(previous.transferBytes) : 'Not yet'}</strong></div>
      </div>
      <p className="method">
        Cold-cache measurements should use <code>PerformanceNavigationTiming</code> and <code>PerformanceResourceTiming</code>.
        Transfer size is used for the comparison; zeros, cached responses, and browser-hidden timing data are reported rather than treated as exact.
        Encoded and decoded sizes are shown separately in browser DevTools.
      </p>
    </section>
  )
}
