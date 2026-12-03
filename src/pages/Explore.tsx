export default function Explore() {
  return (
    <section className="container explore-page" aria-labelledby="explore-title">
      <p className="eyebrow">Page 2 · Explore</p>
      <h1 id="explore-title" style={{ fontSize: 'clamp(2.8rem,6vw,5.5rem)' }}>Cut the unnecessary.</h1>
      <div className="explore-grid">
        <div>
          <p className="lede">
            The web becomes lighter when each request has a clear purpose. Start with structure,
            then remove dependencies, fonts and decorative media before optimizing the rest.
          </p>
          <article className="card" style={{ marginTop: '1.5rem' }}>
            <h2>Optimization sequence</h2>
            <ol>
              <li>Measure transferred resources</li>
              <li>Remove unused code</li>
              <li>Compress and defer assets</li>
              <li>Retest with a cold cache</li>
            </ol>
          </article>
        </div>
        <aside className="mini-map" aria-label="Optimization priorities">
          <h2>Priorities</h2>
          <div className="bar-list">
            {[['JavaScript','82'],['Images','64'],['CSS','48'],['Fonts','32']].map(([label, value]) =>
              <div className="bar-row" key={label}>
                <span>{label}</span><span className="bar"><i style={{ width: `${value}%` }} /></span><span>{value}%</span>
              </div>
            )}
          </div>
        </aside>
      </div>
    </section>
  )
}
