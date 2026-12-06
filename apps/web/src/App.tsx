const priorities = [
  { label: "Critical dates", detail: "Renewals, expirations and notice windows", status: "Coming in milestone 3" },
  { label: "Lease register", detail: "Agreements, counterparties and locations", status: "Coming in milestone 3" },
  { label: "Rent schedule", detail: "Recurring charges and payment milestones", status: "Coming in milestone 3" }
];

export function App() {
  return <main className="shell">
    <nav><div className="brand"><span className="brand-mark">L</span> LeasePilot</div><span className="environment">FOUNDATION PREVIEW</span></nav>
    <section className="hero">
      <p className="eyebrow">COMMERCIAL LEASE OPERATIONS</p>
      <h1>Clarity across every<br /><em>lease commitment.</em></h1>
      <p className="intro">A focused workspace for property owners and occupiers to bring agreements, obligations and important dates into one operational view.</p>
      <div className="hero-meta"><span className="pulse" /> Platform foundation initialized <span className="dot">·</span> Lease operations are planned, not yet enabled</div>
    </section>
    <section className="panel">
      <div className="section-head"><div><p className="eyebrow">PRODUCT ROADMAP</p><h2>Built around the lease lifecycle</h2></div><span className="count">03 MODULES</span></div>
      <div className="modules">{priorities.map((item, index) => <article className="module" key={item.label}><span className="number">0{index + 1}</span><div><h3>{item.label}</h3><p>{item.detail}</p><small>{item.status}</small></div><span className="arrow">↗</span></article>)}</div>
    </section>
    <footer><span>LEASEPILOT / ENTERPRISE FOUNDATION</span><span>Designed for accountable lease administration</span></footer>
  </main>;
}
