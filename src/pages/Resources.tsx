export default function Resources() {
  const resources = [
    ['Browser APIs', 'Observe navigation and resource timing without external libraries.'],
    ['Semantic HTML', 'Use native structure instead of a rendering-heavy component framework.'],
    ['CSS only', 'Use layout and visualization primitives without animation dependencies.'],
    ['Cold cache', 'Compare cold loads and report cached or hidden transfer information.'],
  ]
  return (
    <section className="container resources-page" aria-labelledby="resources-title">
      <p className="eyebrow">Page 3 · Resources</p>
      <h1 id="resources-title" style={{ fontSize: 'clamp(2.8rem,6vw,5.5rem)' }}>Text first. Always useful.</h1>
      <div className="resource-list">
        {resources.map(([title, description]) =>
          <article key={title}>
            <h2>{title}</h2>
            <p>{description}</p>
          </article>
        )}
      </div>
    </section>
  )
}
