export default function Home() {
  return (
    <>
      <section className="container hero" aria-labelledby="home-title">
        <div>
          <p className="eyebrow">Éco-conception · Nuit de l'Info 2026</p>
          <h1 id="home-title">Less weight.<br /><span>More web.</span></h1>
          <p className="lede">
            EROOM demonstrates that useful digital experiences can become progressively lighter,
            preserving access, clarity and performance at every step.
          </p>
          <div className="actions">
            <a className="button" href="/explore">Explore the method</a>
            <a className="button secondary" href="#concept">Discover EROOM</a>
          </div>
        </div>
        <div className="eco-visual" role="img" aria-label="A green sphere representing a lighter digital footprint">
          <div className="orb" aria-hidden="true">e</div>
        </div>
      </section>
      <section className="container stats" aria-label="Project statistics">
        <div className="stat"><strong>4</strong><span>progressive experiences</span></div>
        <div className="stat"><strong>33%</strong><span>minimum target reduction</span></div>
        <div className="stat"><strong>0</strong><span>tracking scripts</span></div>
      </section>
      <section className="container section" id="concept">
        <p className="eyebrow">The EROOM concept</p>
        <h2>Sustainable technology, deliberately designed</h2>
        <div className="content-grid">
          <article className="card">
            <h3>Measure first</h3>
            <p>Use browser timing APIs and real transferred bytes. Separate transfer size, encoded size and decoded size.</p>
          </article>
          <article className="card">
            <h3>Remove what is not useful</h3>
            <p>Replace heavy dependencies and decorative assets with semantic HTML, CSS and native browser capabilities.</p>
          </article>
          <article className="card">
            <h3>Preserve the essential</h3>
            <p>Keep useful content, keyboard access, readable contrast and a complete navigation experience.</p>
          </article>
        </div>
      </section>
    </>
  )
}
