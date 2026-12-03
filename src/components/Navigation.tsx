interface PageLink {
  id: string
  label: string
  path: string
}

export default function Navigation({
  pages,
  activeId,
  onNavigate,
}: {
  pages: PageLink[]
  activeId: string
  onNavigate: (path: string) => void
}) {
  return (
    <header className="nav">
      <div className="container nav-inner">
        <button className="brand" onClick={() => onNavigate('/')} style={{ border: 0, background: 'transparent', cursor: 'pointer' }}>
          <span className="brand-mark" aria-hidden="true">e</span>EROOM
        </button>
        <nav className="nav-links" aria-label="Primary navigation">
          {pages.map((page) => (
            <button
              key={page.id}
              type="button"
              aria-current={activeId === page.id ? 'page' : undefined}
              onClick={() => onNavigate(page.path)}
            >
              {page.label}
            </button>
          ))}
        </nav>
      </div>
    </header>
  )
}
