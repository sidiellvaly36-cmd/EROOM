export default function Impact() {
  return (
    <section className="container impact-page" aria-labelledby="impact-title">
      <p className="eyebrow">Page 4 · Impact</p>
      <div className="impact-grid">
        <div>
          <h1 id="impact-title" style={{ fontSize: 'clamp(2.8rem,6vw,5.5rem)' }}>Less transfer. More access.</h1>
          <p className="lede">
            A lighter page can load faster, consume less energy and remain usable across slower networks
            and older devices.
          </p>
          <p>Impact is claimed only after a reproducible measurement supports it.</p>
        </div>
        <div className="impact-meter" role="img" aria-label="Illustrative descending resource weight bars">
          <i style={{ height: '100%' }} /><i style={{ height: '67%' }} /><i style={{ height: '44%' }} /><i style={{ height: '29%' }} />
        </div>
      </div>
    </section>
  )
}
