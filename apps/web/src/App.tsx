import { useEffect, useState } from "react";
import { LeaseOperations } from "./LeaseOperations.js";
import { PortfolioIntelligence } from "./PortfolioIntelligence.js";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";
type Org = { id: string; name: string; role: string };
type Profile = { id: string; name: string; email: string };
type Mode = "login" | "register";

export function App() {
  const [mode, setMode] = useState<Mode>("register");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [organizationName, setOrganizationName] = useState("");
  const [token, setToken] = useState("");
  const [profile, setProfile] = useState<Profile | null>(null);
  const [organizations, setOrganizations] = useState<Org[]>([]);
  const [selectedOrg, setSelectedOrg] = useState<Org | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function request(path: string, options: RequestInit = {}, accessToken = token) {
    const response = await fetch(`${API}${path}`, {
      ...options, credentials: "include",
      headers: { "Content-Type": "application/json", ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}), ...options.headers }
    });
    const data = response.status === 204 ? {} : await response.json();
    if (!response.ok) throw new Error(data.error?.message ?? "The request could not be completed.");
    return data;
  }
  async function hydrate(accessToken: string) {
    const data = await request("/auth/me", {}, accessToken);
    setProfile(data.user);
    setOrganizations(data.organizations);
  }
  useEffect(() => {
    let active = true;
    fetch(`${API}/auth/refresh`, { method: "POST", credentials: "include" })
      .then(async (r) => { if (!r.ok) return null; return r.json(); })
      .then(async (data) => { if (active && data?.accessToken) { setToken(data.accessToken); await hydrate(data.accessToken); } })
      .catch(() => undefined);
    return () => { active = false; };
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    try {
      const path = mode === "register" ? "/auth/register" : "/auth/login";
      const body = mode === "register" ? { name, email, password, organizationName } : { email, password };
      const data = await request(path, { method: "POST", body: JSON.stringify(body) }, "");
      setToken(data.accessToken);
      if (data.user) setProfile(data.user);
      await hydrate(data.accessToken);
      setMessage("Your secure workspace is ready.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Unable to continue."); }
    finally { setBusy(false); }
  }
  async function logout() {
    try { await request("/auth/logout", { method: "POST" }, ""); } finally { setToken(""); setProfile(null); setOrganizations([]); setSelectedOrg(null); }
  }
  async function createOrganization() {
    const value = window.prompt("New organization name");
    if (!value?.trim()) return;
    try { await request("/auth/organizations", { method: "POST", body: JSON.stringify({ name: value }) }); await hydrate(token); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Unable to create organization."); }
  }

  return <main className="shell">
    <nav><div className="brand"><span className="brand-mark">L</span> LeasePilot</div><span className="environment">{profile ? "SECURE WORKSPACE" : "IDENTITY PREVIEW"}</span></nav>
    <section className="hero">
      <p className="eyebrow">COMMERCIAL LEASE OPERATIONS</p>
      <h1>Clarity across every<br /><em>lease commitment.</em></h1>
      <p className="intro">A focused workspace for property owners and occupiers to bring agreements, obligations and important dates into one operational view.</p>
      <div className="hero-meta"><span className="pulse" /> Lease operations and portfolio administration <span className="dot">·</span> Property, counterparty and lease registers</div>
    </section>
    {profile ? <section className="panel workspace">
      <div className="section-head"><div><p className="eyebrow">YOUR ACCOUNT</p><h2>Welcome back, {profile.name}</h2><p className="muted">{profile.email}</p></div><button className="secondary" onClick={logout}>Sign out</button></div>
      {selectedOrg && token ? <><LeaseOperations token={token} organizationId={selectedOrg.id} role={selectedOrg.role} onBack={() => setSelectedOrg(null)} /><PortfolioIntelligence token={token} organizationId={selectedOrg.id} role={selectedOrg.role} /></> : <><div className="section-head org-head"><div><p className="eyebrow">ORGANIZATION ACCESS</p><h2>Your workspaces</h2></div><button onClick={createOrganization}>＋ New organization</button></div>
      <div className="org-grid">{organizations.map((org) => <article className="org-card" key={org.id}><span className="org-icon">⌂</span><div><h3>{org.name}</h3><p>{org.role.replace("_", " ")}</p></div><button className="secondary" onClick={() => setSelectedOrg(org)}>Open portfolio</button></article>)}</div>
      <p className="note">Membership and roles are resolved by the API. Selecting an organization never grants access by itself.</p></>}
    </section> : <section className="panel auth-panel">
      <div className="auth-copy"><p className="eyebrow">IDENTITY & TENANCY</p><h2>{mode === "register" ? "Create your workspace" : "Welcome back"}</h2><p className="muted">One account for your lease portfolio teams, with organization membership enforced server-side.</p>
      <div className="security-points"><span>✓ Passwords securely hashed</span><span>✓ Rotating HttpOnly sessions</span><span>✓ Organization-scoped roles</span></div></div>
      <div className="auth-form-wrap">
        <div className="tabs"><button className={mode === "register" ? "active" : ""} onClick={() => setMode("register")}>Create account</button><button className={mode === "login" ? "active" : ""} onClick={() => setMode("login")}>Sign in</button></div>
        <form onSubmit={submit}>
          {mode === "register" && <label>Full name<input required minLength={2} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} placeholder="Your name" /></label>}
          <label>Work email<input required type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" /></label>
          <label>Password<input required type="password" minLength={12} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 12 characters" /></label>
          {mode === "register" && <label>Organization name<input required minLength={2} maxLength={120} value={organizationName} onChange={(e) => setOrganizationName(e.target.value)} placeholder="Company or portfolio" /></label>}
          <button className="submit" disabled={busy}>{busy ? "Please wait…" : mode === "register" ? "Create secure workspace" : "Sign in securely"}</button>
        </form>
        {message && <p className="message" role="status">{message}</p>}
        <p className="fine-print">By continuing, use only authorized business information. Multi-factor authentication and account recovery are not yet available.</p>
      </div>
    </section>}
    <section className="roadmap"><div className="section-head"><div><p className="eyebrow">PRODUCT ROADMAP</p><h2>Built around the lease lifecycle</h2></div><span className="count">04 MODULES</span></div>
      <div className="modules">{[{label:"Critical dates",detail:"Renewals, expirations and notice windows"},{label:"Lease register",detail:"Agreements, counterparties and locations"},{label:"Rent schedule",detail:"Recurring charges and payment milestones"},{label:"Portfolio intelligence",detail:"Operational dashboard, reminders and overdue signals"}].map((item,index)=><article className="module" key={item.label}><span className="number">0{index+1}</span><div><h3>{item.label}</h3><p>{item.detail}</p><small>Milestone delivered</small></div><span className="arrow">↗</span></article>)}</div>
    </section>
    <footer><span>LEASEPILOT / LEASE OPERATIONS</span><span>Designed for accountable lease administration</span></footer>
  </main>;
}