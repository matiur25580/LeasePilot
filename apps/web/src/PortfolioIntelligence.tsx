import { useEffect, useState, type FormEvent } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:4000/api/v1";
type Reminder = { id: string; title: string; description?: string; dueAt: string; priority: "low" | "normal" | "high"; status: "open" | "completed" | "dismissed"; leaseId: string | null };
type Summary = { generatedAt: string; totals: { leases: number; active: number; draft: number; expiringIn30Days: number; openReminders: number; overdueReminders: number; overdueObligations: number }; expiringSoon: Array<{ leaseReference: string; title: string; endDate: string }>; upcomingCriticalDates: Array<{ leaseReference: string; title: string; date: string; kind: string; description?: string }>; overdueObligations: Array<{ leaseReference: string; title: string; dueDate: string; description: string; status: string }> };

export function PortfolioIntelligence({ token, organizationId, role }: { token: string; organizationId: string; role: string }) {
  const [summary, setSummary] = useState<Summary | null>(null);
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [dueAt, setDueAt] = useState("");
  const [priority, setPriority] = useState<"low" | "normal" | "high">("normal");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canWrite = ["owner", "admin", "lease_manager"].includes(role);

  async function call(path: string, options: RequestInit = {}) {
    const response = await fetch(API + path, { ...options, credentials: "include", headers: { "Content-Type": "application/json", Authorization: "Bearer " + token, ...options.headers } });
    const data = response.status === 204 ? null : await response.json();
    if (!response.ok) throw new Error(data?.error?.message ?? "Request failed");
    return data;
  }
  async function load() {
    try {
      const [dashboard, reminderData] = await Promise.all([
        call("/organizations/" + organizationId + "/portfolio/summary"),
        call("/organizations/" + organizationId + "/reminders?status=open&limit=50")
      ]);
      setSummary(dashboard);
      setReminders(reminderData.items);
      setError("");
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to load portfolio intelligence"); }
  }
  useEffect(() => { void load(); }, [organizationId, token]);

  async function createReminder(event: FormEvent) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      await call("/organizations/" + organizationId + "/reminders", { method: "POST", body: JSON.stringify({ title, description: description || undefined, dueAt: new Date(dueAt).toISOString(), priority }) });
      setTitle(""); setDescription(""); setDueAt(""); setPriority("normal"); setNotice("Reminder created."); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to create reminder"); }
    finally { setBusy(false); }
  }
  async function completeReminder(reminder: Reminder) {
    setBusy(true); setError(""); setNotice("");
    try {
      await call("/organizations/" + organizationId + "/reminders/" + reminder.id, { method: "PATCH", body: JSON.stringify({ status: "completed" }) });
      setNotice("Reminder marked complete."); await load();
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Unable to update reminder"); }
    finally { setBusy(false); }
  }

  return <section className="portfolio-intelligence">
    <div className="section-head"><div><p className="eyebrow">MILESTONE 4 · PORTFOLIO INTELLIGENCE</p><h2>Portfolio overview</h2><p className="muted">Operational signals across this organization, generated from its lease records.</p></div><button className="secondary" onClick={() => void load()} disabled={busy}>Refresh</button></div>
    {error && <p className="message error" role="alert">{error}</p>}{notice && <p className="message" role="status">{notice}</p>}
    {summary ? <>
      <div className="portfolio-metrics">
        <article><span>Total leases</span><strong>{summary.totals.leases}</strong></article>
        <article><span>Active leases</span><strong>{summary.totals.active}</strong></article>
        <article><span>Expiring in 30 days</span><strong>{summary.totals.expiringIn30Days}</strong></article>
        <article><span>Open reminders</span><strong>{summary.totals.openReminders}</strong></article>
        <article><span>Overdue reminders</span><strong>{summary.totals.overdueReminders}</strong></article>
        <article><span>Overdue obligations</span><strong>{summary.totals.overdueObligations}</strong></article>
      </div>
      <div className="portfolio-columns">
        <section><h3>Lease expirations · next 30 days</h3>{summary.expiringSoon.length ? summary.expiringSoon.map(item => <article className="portfolio-item" key={item.leaseReference}><b>{item.title}</b><small>{item.leaseReference} · {new Date(item.endDate).toLocaleDateString()}</small></article>) : <p className="muted">No active leases are due to expire in the next 30 days.</p>}</section>
        <section><h3>Critical dates · next 90 days</h3>{summary.upcomingCriticalDates.length ? summary.upcomingCriticalDates.map((item, index) => <article className="portfolio-item" key={item.leaseReference + item.kind + index}><b>{item.description || item.kind.replaceAll("_", " ")}</b><small>{item.title} · {new Date(item.date).toLocaleDateString()}</small></article>) : <p className="muted">No upcoming critical dates recorded for the next 90 days.</p>}</section>
        <section><h3>Overdue obligations</h3>{summary.overdueObligations.length ? summary.overdueObligations.map((item, index) => <article className="portfolio-item" key={item.leaseReference + index}><b>{item.description}</b><small>{item.title} · due {new Date(item.dueDate).toLocaleDateString()}</small></article>) : <p className="muted">No overdue open obligations found.</p>}</section>
      </div>
    </> : <p className="muted">Loading portfolio metrics…</p>}
    <div className="reminder-workspace"><div><h3>Operational reminders</h3><p className="muted">Track follow-ups that need attention. Reminders do not send email or external notifications.</p></div>
      {canWrite && <form className="lease-form" onSubmit={createReminder}><label>Reminder title<input required minLength={3} maxLength={180} value={title} onChange={event => setTitle(event.target.value)} placeholder="Confirm renewal notice requirements" /></label><label>Due date and time<input required type="datetime-local" value={dueAt} onChange={event => setDueAt(event.target.value)} /></label><label>Priority<select value={priority} onChange={event => setPriority(event.target.value as typeof priority)}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></select></label><label>Description (optional)<input maxLength={1000} value={description} onChange={event => setDescription(event.target.value)} /></label><button disabled={busy || !dueAt}>Add reminder</button></form>}
      <div className="lease-cards">{reminders.length ? reminders.map(reminder => <article key={reminder.id}><div className="lease-card-head"><div><b>{reminder.title}</b><small>{new Date(reminder.dueAt).toLocaleString()} · {reminder.priority} priority</small>{reminder.description && <small>{reminder.description}</small>}</div>{canWrite && <button className="secondary" disabled={busy} onClick={() => void completeReminder(reminder)}>Complete</button>}</div></article>) : <p className="muted">No open reminders for this organization.</p>}</div>
    </div>
    <p className="fine-print">Metrics are derived from stored records and do not represent legal advice, accounting, payment status or automated notifications. Times use the browser's local timezone for display.</p>
  </section>;
}
