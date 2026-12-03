// Plain links: every other page is standalone HTML, loaded by full-page navigation.
export default function Navigation() {
  return (
    <header className="nav">
      <div className="container nav-inner">
        <a className="brand" href="/">
          <span className="brand-mark" aria-hidden="true">e</span>EROOM
        </a>
        <nav className="nav-links" aria-label="Primary navigation">
          <a href="/" aria-current="page">Home</a>
          <a href="/explore">Explore</a>
          <a href="/resources">Resources</a>
          <a href="/impact">Impact</a>
        </nav>
      </div>
    </header>
  )
}
