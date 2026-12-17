"use client";

import { useEffect, useRef, useState, type FormEvent, type ReactNode } from "react";
import {
  ArrowDownUp, ArrowRight, Ban, Check, ChevronRight, CircleAlert, CircleCheck,
  ClipboardList, Clock3, Database, FileText, GitBranch, Inbox, LayoutDashboard,
  LoaderCircle, Plus, RefreshCw, Search, ShieldCheck, Sparkles, X,
} from "lucide-react";
import {
  actionLabels, createRequestSchema, type Action, type CreateRequestInput,
  type RequestRecord, type Role, type Status, type User,
} from "@/lib/domain";
import { availableActions } from "@/lib/workflow";

type Session = { user: User | null; storage: "memory" | "supabase"; aiEnabled: boolean };
type Filter = "All" | Status;
type ApiErrorBody = { error: { message: string; code: string } };

class ApiError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

async function api<T>(url: string, options?: RequestInit): Promise<T> {
  const response = await fetch(url, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
    cache: "no-store",
  });
  const body = await response.json() as { data: T } | ApiErrorBody;
  if (!response.ok || "error" in body) {
    throw new ApiError("error" in body ? body.error.message : "The request failed.", response.status);
  }
  return body.data;
}

function messageOf(error: unknown) {
  return error instanceof Error ? error.message : "Something went wrong.";
}

const filters: Filter[] = ["All", "Draft", "Submitted", "Approved", "Rejected", "Cancelled"];

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric" }).format(new Date(date));
}

function requestCode(id: string) {
  return "REQ-" + id.slice(-6).toUpperCase();
}

function StatusBadge({ status }: { status: Status }) {
  return <span className={`status status-${status.toLowerCase()}`}><span />{status}</span>;
}

function Modal({ title, subtitle, children, onClose }: {
  title: string; subtitle?: string; children: ReactNode; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => { element?.close(); };
  }, []);
  return (
    <dialog ref={dialog} className="modal" aria-label={title} onCancel={(event) => { event.preventDefault(); onClose(); }}
      onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="modal-content">
        <div className="modal-header">
          <div><h2>{title}</h2>{subtitle && <p>{subtitle}</p>}</div>
          <button className="icon-button" aria-label="Close dialog" onClick={onClose}><X size={20} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function CreateRequestModal({ aiEnabled, onClose, onCreate }: {
  aiEnabled: boolean;
  onClose: () => void;
  onCreate: (input: CreateRequestInput) => Promise<void>;
}) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [notes, setNotes] = useState("");
  const [showAI, setShowAI] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [extracted, setExtracted] = useState(false);

  async function extract() {
    setError("");
    setExtracting(true);
    setExtracted(false);
    try {
      const fields = await api<CreateRequestInput>("/api/extract", {
        method: "POST", body: JSON.stringify({ text: notes }),
      });
      setTitle(fields.title);
      setDescription(fields.description);
      setExtracted(true);
    } catch (error) {
      setError(messageOf(error));
    } finally {
      setExtracting(false);
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    const result = createRequestSchema.safeParse({ title, description });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setSaving(true);
    try {
      await onCreate(result.data);
    } catch (error) {
      setError(messageOf(error));
      setSaving(false);
    }
  }

  return (
    <Modal title="Create a request" subtitle="Save a draft and submit it when you're ready." onClose={() => { if (!saving) onClose(); }}>
      <form onSubmit={submit}>
        <div className="modal-body">
          <button className="ai-banner" type="button" disabled={!aiEnabled || saving} onClick={() => setShowAI(!showAI)}>
            <span className="ai-icon"><Sparkles size={19} /></span>
            <span><strong>Draft with AI</strong><small>{aiEnabled ? "Turn notes into structured request details" : "AI extraction is not configured"}</small></span>
            <ChevronRight size={17} className={showAI ? "rotated" : ""} />
          </button>
          {showAI && (
            <div className="ai-panel">
              <label htmlFor="notes">Paste your request notes</label>
              <textarea id="notes" value={notes} onChange={(event) => setNotes(event.target.value)} maxLength={8000} rows={4}
                placeholder="e.g. Our team needs a new project management subscription for six months…" />
              <button className="button secondary" type="button" onClick={extract} disabled={extracting || saving || notes.trim().length < 10}>
                {extracting ? <LoaderCircle size={16} className="spin" /> : <Sparkles size={16} />} {extracting ? "Extracting…" : "Extract details"}
              </button>
              {extracted && <p className="success-text" role="status"><Check size={15} /> Details extracted. Review the fields below.</p>}
            </div>
          )}
          <label htmlFor="title">Request title <span className="required">*</span></label>
          <input id="title" required maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="e.g. Software subscription renewal" />
          <label htmlFor="description">Description <span className="required">*</span></label>
          <textarea id="description" required rows={5} maxLength={4000} value={description} onChange={(event) => setDescription(event.target.value)}
            placeholder="Describe what you need and why it requires approval." />
          <div className="field-meta"><span>Include enough context for your reviewer.</span><span>{description.length}/4000</span></div>
          {error && <div className="error-box" role="alert"><CircleAlert size={17} />{error}</div>}
        </div>
        <div className="modal-footer">
          <button type="button" className="button secondary" disabled={saving} onClick={onClose}>Cancel</button>
          <button type="submit" className="button primary" disabled={saving || extracting}>
            {saving ? <LoaderCircle size={16} className="spin" /> : <Plus size={17} />} Save draft
          </button>
        </div>
      </form>
    </Modal>
  );
}

function DetailsModal({ request, user, onClose, onAction, pending }: {
  request: RequestRecord; user: User; onClose: () => void;
  onAction: (request: RequestRecord, action: Action) => Promise<void>; pending: boolean;
}) {
  const [error, setError] = useState("");
  const allowed = availableActions(request, user);
  return (
    <Modal title={request.title} subtitle={requestCode(request.id)} onClose={onClose}>
      <div className="modal-body detail-body">
        <div className="detail-status"><StatusBadge status={request.status} /><span>Created {formatDate(request.createdAt)}</span></div>
        <div className="detail-description"><h3>Description</h3><p>{request.description}</p></div>
        <div className="detail-meta">
          <div><span>Created by</span><strong>{request.createdBy === user.id ? user.name : "Alex Morgan"}</strong></div>
          <div><span>Last updated</span><strong>{formatDate(request.updatedAt)}</strong></div>
        </div>
        {error && <div className="error-box" role="alert"><CircleAlert size={17} />{error}</div>}
      </div>
      <div className="modal-footer details-footer">
        <button className="button secondary" onClick={onClose}>Close</button>
        {allowed.map((action) => (
          <button
            key={action}
            className={`button ${action === "cancel" || action === "reject" ? "danger" : "primary"}`}
            disabled={pending}
            onClick={async () => {
              setError("");
              try { await onAction(request, action); } catch (error) { setError(messageOf(error)); }
            }}
          >
            {pending ? <LoaderCircle size={16} className="spin" /> : action === "approve" ? <Check size={16} /> : action === "submit" ? <ArrowRight size={16} /> : <X size={16} />}
            {actionLabels[action]}
          </button>
        ))}
      </div>
    </Modal>
  );
}

function WorkflowModal({ onClose }: { onClose: () => void }) {
  return (
    <Modal title="Request workflow" subtitle="Every transition is validated on the server." onClose={onClose}>
      <div className="modal-body workflow-guide">
        <div className="workflow-step"><StatusBadge status="Draft" /><p>Created by a Creator. Submit for review or cancel.</p></div>
        <ArrowRight size={18} className="workflow-arrow" />
        <div className="workflow-step"><StatusBadge status="Submitted" /><p>Reviewers can approve or reject. The Creator can still cancel.</p></div>
        <ArrowRight size={18} className="workflow-arrow" />
        <div className="workflow-step"><div className="terminal-badges"><StatusBadge status="Approved" /><StatusBadge status="Rejected" /><StatusBadge status="Cancelled" /></div><p>Final decisions are terminal. A new request can be created if needed.</p></div>
      </div>
      <div className="modal-footer"><button className="button primary" onClick={onClose}>Got it</button></div>
    </Modal>
  );
}

export function Dashboard() {
  const [session, setSession] = useState<Session | null>(null);
  const [requests, setRequests] = useState<RequestRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [pending, setPending] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [toast, setToast] = useState<{ text: string; error: boolean } | null>(null);
  const [filter, setFilter] = useState<Filter>("All");
  const [query, setQuery] = useState("");
  const [newest, setNewest] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [showGuide, setShowGuide] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function initialize() {
      try {
        let next = await api<Session>("/api/session");
        if (!next.user) next = await api<Session>("/api/session", { method: "POST", body: JSON.stringify({ role: "Creator" }) });
        if (!active) return;
        setSession(next);
        const data = await api<RequestRecord[]>("/api/requests");
        if (active) setRequests(data);
      } catch (error) {
        if (active) setLoadError(messageOf(error));
      } finally {
        if (active) setLoading(false);
      }
    }
    void initialize();
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4500);
    return () => clearTimeout(timer);
  }, [toast]);

  async function refresh() {
    setLoading(true);
    setLoadError("");
    try {
      setRequests(await api<RequestRecord[]>("/api/requests"));
    } catch (error) {
      setLoadError(messageOf(error));
    } finally {
      setLoading(false);
    }
  }

  async function switchRole(role: Role) {
    if (session?.user?.role === role || busy) return;
    setBusy(true);
    setSelectedId(null);
    setShowCreate(false);
    setFilter("All");
    setLoadError("");
    try {
      const next = await api<Session>("/api/session", { method: "POST", body: JSON.stringify({ role }) });
      setSession(next);
      setRequests([]);
      await refresh();
    } catch (error) {
      setToast({ text: messageOf(error), error: true });
    } finally {
      setBusy(false);
    }
  }

  async function create(input: CreateRequestInput) {
    const record = await api<RequestRecord>("/api/requests", { method: "POST", body: JSON.stringify(input) });
    setRequests((old) => [record, ...old]);
    setShowCreate(false);
    setFilter("All");
    setQuery("");
    setToast({ text: "Draft created successfully.", error: false });
  }

  async function transition(record: RequestRecord, action: Action) {
    setPending(true);
    try {
      const updated = await api<RequestRecord>(`/api/requests/${record.id}`, { method: "PATCH", body: JSON.stringify({ action }) });
      setRequests((old) => old.map((item) => item.id === updated.id ? updated : item));
      setToast({ text: `Request ${updated.status.toLowerCase()} successfully.`, error: false });
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) await refresh();
      throw error;
    } finally {
      setPending(false);
    }
  }

  const user = session?.user;
  const isCreator = user?.role === "Creator";
  const count = (status: Status) => requests.filter((request) => request.status === status).length;
  const visible = requests
    .filter((request) => (filter === "All" || request.status === filter) && `${request.title} ${request.description} ${requestCode(request.id)}`.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => newest ? b.createdAt.localeCompare(a.createdAt) : a.createdAt.localeCompare(b.createdAt));
  const selected = requests.find((request) => request.id === selectedId);
  const statCards = [
    { label: "Total requests", value: requests.length, icon: ClipboardList, color: "blue", hint: "All visible requests", filter: "All" },
    { label: "Pending review", value: count("Submitted"), icon: Clock3, color: "amber", hint: "Awaiting a decision", filter: "Submitted" },
    { label: "Approved", value: count("Approved"), icon: CircleCheck, color: "green", hint: "Successfully approved", filter: "Approved" },
    { label: isCreator ? "Drafts" : "Rejected", value: count(isCreator ? "Draft" : "Rejected"), icon: isCreator ? FileText : Ban, color: "slate", hint: isCreator ? "Ready to complete or submit" : "Declined requests", filter: isCreator ? "Draft" : "Rejected" },
  ] as const;

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand"><span className="brand-icon"><GitBranch size={23} strokeWidth={2.5} /></span><div>Request<span>Flow</span><small>WORKSPACE</small></div></div>
        <div className="nav-label">WORKSPACE</div>
        <nav className="sidebar-nav" aria-label="Workspace">
          <button className={filter === "All" ? "nav-active" : ""} onClick={() => setFilter("All")}><LayoutDashboard size={19} />Overview</button>
          <button className={filter === "Submitted" ? "nav-active" : ""} onClick={() => setFilter("Submitted")}><Inbox size={19} />{isCreator ? "In review" : "Review queue"}<span className="nav-counter">{count("Submitted")}</span></button>
          {isCreator && <button className={filter === "Draft" ? "nav-active" : ""} onClick={() => setFilter("Draft")}><FileText size={19} />Drafts<span className="nav-counter">{count("Draft")}</span></button>}
          <button className={filter === "Approved" ? "nav-active" : ""} onClick={() => setFilter("Approved")}><CircleCheck size={19} />Approved</button>
        </nav>
        <div className="sidebar-bottom">
          <button className="guide-link" onClick={() => setShowGuide(true)}><ShieldCheck size={19} /><span>Workflow guide</span><ChevronRight size={16} /></button>
          <div className="sidebar-user"><div className="avatar">{user?.name.split(" ").map((name) => name[0]).join("") || "RF"}</div><div><strong>{user?.name || "Demo workspace"}</strong><small>{user?.role || "Connecting…"}</small></div></div>
        </div>
      </aside>
      <div className="main-shell">
        <header className="topbar">
          <div className="breadcrumb"><span>Workspace</span><ChevronRight size={16} /><strong>Requests</strong></div>
          <div className="header-actions">
            <div className="role-switch" aria-label="Demo role">
              <span>Demo role</span>
              {(["Creator", "Reviewer"] as Role[]).map((role) => <button key={role} disabled={busy || !session || pending} aria-pressed={user?.role === role} onClick={() => switchRole(role)} className={user?.role === role ? "selected" : ""}>{role}</button>)}
            </div>
          </div>
        </header>
        <main className="dashboard">
          <div className="page-heading">
            <div>
              <div className="heading-context"><span className="live-dot" /> {isCreator ? "CREATOR WORKSPACE" : user ? "REVIEWER WORKSPACE" : "REQUEST WORKSPACE"}</div>
              <h1>{isCreator ? "Requests" : user ? "Review requests" : "Requests"}</h1>
              <p>{isCreator ? "Create, track, and manage your requests in one place." : user ? "Review submitted requests and make informed decisions." : "Manage requests through their approval workflow."}</p>
            </div>
            {isCreator && <button className="button primary new-request" disabled={busy} onClick={() => setShowCreate(true)}><Plus size={19} /> New request</button>}
          </div>
          <section className="stats-grid" aria-label="Request statistics">
            {statCards.map(({ label, value, icon: Icon, color, hint, filter: cardFilter }) => (
              <button className={`stat-card ${filter === cardFilter && filter !== "All" ? "stat-active" : ""}`} key={label} onClick={() => setFilter(cardFilter)}>
                <div className="stat-top"><span>{label}</span><span className={`stat-icon ${color}`}><Icon size={19} strokeWidth={2} /></span></div>
                <strong>{loading && requests.length === 0 ? "—" : value}</strong>
                <small>{hint}</small>
              </button>
            ))}
          </section>
          <section className="register">
            <div className="register-heading"><div><h2>Request register <span className="record-count">{visible.length}</span></h2><p>View request details and manage their status.</p></div><button className="icon-button refresh-button" onClick={refresh} disabled={loading || busy} aria-label="Refresh requests"><RefreshCw size={18} className={loading ? "spin" : ""} /></button></div>
            <div className="register-toolbar">
              <div className="filter-tabs" aria-label="Filter by status">
                {filters.filter((item) => isCreator || item !== "Draft").map((item) => (
                  <button key={item} className={filter === item ? "filter-active" : ""} onClick={() => setFilter(item)} aria-pressed={filter === item}>{item === "All" ? "All requests" : item}</button>
                ))}
              </div>
              <div className="search-box"><Search size={17} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search requests…" aria-label="Search requests" />{query && <button aria-label="Clear search" onClick={() => setQuery("")}><X size={15} /></button>}</div>
            </div>
            {loadError ? (
              <div className="empty-state"><CircleAlert size={28} /><h3>Unable to load requests</h3><p>{loadError}</p><button className="button secondary" onClick={() => session ? refresh() : window.location.reload()}><RefreshCw size={16} /> Try again</button></div>
            ) : loading ? (
              <div className="empty-state"><LoaderCircle className="spin" size={27} /><h3>Loading requests</h3></div>
            ) : visible.length ? (
              <div className="table-wrap">
                <table>
                  <thead><tr><th>Request</th><th>Status</th><th><button className="sort-button" onClick={() => setNewest(!newest)}>Created <ArrowDownUp size={14} /></button></th><th>Action</th></tr></thead>
                  <tbody>
                    {visible.map((request) => (
                      <tr key={request.id}>
                        <td className="request-cell"><div className="request-file"><FileText size={20} strokeWidth={1.7} /></div><div className="request-text"><button onClick={() => setSelectedId(request.id)}>{request.title}</button><small>{requestCode(request.id)}</small></div></td>
                        <td className="status-cell"><StatusBadge status={request.status} /></td>
                        <td className="date-cell">{formatDate(request.createdAt)}</td>
                        <td className="action-cell"><button className="view-button" onClick={() => setSelectedId(request.id)}>{request.status === "Submitted" && !isCreator ? "Review" : "View details"}<ChevronRight size={16} /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="empty-state"><Inbox size={30} /><h3>No matching requests</h3><p>{query ? "Try a different search term." : "There are no requests with this status."}</p>{isCreator && filter === "All" && <button className="button primary" onClick={() => setShowCreate(true)}><Plus size={16} /> Create request</button>}</div>
            )}
            <div className="register-footer"><span>Showing {visible.length} of {requests.length} requests</span><span className="storage-label"><Database size={14} /> {session?.storage === "supabase" ? loadError ? "Supabase unavailable" : loading ? "Connecting to Supabase" : "Supabase connected" : "Local demo storage"}</span></div>
          </section>
          <div className="dashboard-footnote"><ShieldCheck size={16} /><span>Role permissions and workflow rules are enforced by the API.</span><button onClick={() => setShowGuide(true)}>View workflow <ArrowRight size={14} /></button></div>
        </main>
      </div>
      {showCreate && <CreateRequestModal aiEnabled={session?.aiEnabled ?? false} onClose={() => setShowCreate(false)} onCreate={create} />}
      {showGuide && <WorkflowModal onClose={() => setShowGuide(false)} />}
      {selected && user && <DetailsModal key={selected.id} request={selected} user={user} onClose={() => setSelectedId(null)} onAction={transition} pending={pending} />}
      {toast && <div className={`toast ${toast.error ? "toast-error" : ""}`} role="status">{toast.error ? <CircleAlert size={20} /> : <CircleCheck size={20} />}<span>{toast.text}</span><button aria-label="Dismiss notification" onClick={() => setToast(null)}><X size={17} /></button></div>}
    </div>
  );
}
